import assert from 'node:assert/strict';
import test from 'node:test';
import { serializeCampaign, deserializeCampaign } from '../../utils/storage.ts';
import { addMonths } from '../calendar.ts';
import { advanceEconomyAndConstruction, proposeConstruction, setConstructionStatus } from '../construction.ts';
import { cancelBusinessMeasure, enactBusinessIntervention } from '../enterprises/interventions.ts';
import { advanceInitiatives } from '../initiatives.ts';
import { acknowledgeVote, castPlenaryVote, proposeBill, proposalUnavailable } from '../legislation.ts';
import { ordinaryLawWait } from '../legislativeStability.ts';
import { currentValue, sum, taxActive } from '../policies.ts';
import { advanceRealTimeMinutes } from '../simulation.ts';
import type { GameState } from '../types.ts';
import { createInitialGameState } from '../worldData.ts';
import { configureCredit, dueTotal, executeDebt, interestDue, quoteDebt, representative } from './debt.ts';
import { post, principal, total } from './ledger.ts';
import { closeFinance } from './model.ts';
import { reports, vatProjectionBasis } from './reports.ts';
import { financeIssuers, fiscalSignalsForActors } from './signals.ts';
import { commitments, ministryPlans, setFunding } from './spending.ts';
import { annualVatRevenueChange, householdAccounts, ordinaryReceipts } from './taxes.ts';

const start = () => createInitialGameState('playing',42);
function month(s:GameState) {
  return advanceEconomyAndConstruction({...s,currentDate:addMonths(s.currentDate.slice(0,7)+'-01',1)});
}
function near(a:number,b:number) { assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b); }
const cash=(s:GameState)=>s.nations[s.playerNationId].treasury;
const drain=(s:GameState)=>post(s,[{kind:'adquisición',item:'Activo de control',amount:cash(s)}]);
const aid={kind:'asistencia',creditor:'fondo',amount:40} as const;
const borrow={kind:'emisión',creditor:'nacional',amount:12} as const;

test('el alta de deuda histórica conserva la caja y los cobros se concilian exactamente una vez',()=>{
  const s=start(),f=s.finance!;
  near(cash(s),245);
  near(principal(f.debts),1750*1.005);
  near(dueTotal(f.debts,'2027-02-01'),0);
  near(dueTotal(f.debts,'2027-03-01'),1750*1.005/60);
  assert.equal(f.entries.length,0);
  const closed=month(s),book=closed.finance!,p=book.monthly[0];
  const businesses=closed.enterprises!.history.monthly.at(-1)!.fiscal;
  near(p.sources.sociedades,businesses.tax);
  near(p.sources.Dividendos,businesses.dividends);
  near(p.sources.arancel,sum(closed.exchange!.products.map(x=>x.tariff)));
  near(p.interest,interestDue(f.debts));
  near(p.interestPaid,p.interest);
  near(total(p.sources),p.income);
  near(p.taxes,p.income-p.sources.Dividendos-p.sources['Tasas, rentas y otros ingresos']);
  near(total(p.ministries),p.expense);
  near(total(p.lines),p.expense);
  assert.equal(Object.keys(p.ministries).length,17);
  near(p.opening+p.receipts-p.payments,p.cash);
  near(cash(s)+sum(book.entries.map(e=>e.cash)),cash(closed));
  const assessment = book.creditAssessment!;
  assert.equal(assessment.date, p.date);
  assert.equal(assessment.value, book.confidence);
  near(assessment.target, Math.min(100, Math.max(0, assessment.base + sum(assessment.factors.map(factor => factor.value)))));
  near(book.confidence, Math.round((assessment.previous * .82 + assessment.target * .18) * 100) / 100);
  assert.equal(new Set(book.entries.map(e=>e.id)).size,book.entries.length);
  assert.equal(closeFinance(closed),closed);
  assert.equal(f.monthly.length,0);
});

test('la financiación de un déficit, su renovación y amortización separan cuenta fiscal y caja',()=>{
  const deficit=post(start(),[{kind:'gasto',amount:5,item:'Servicio'}]);
  const s=executeDebt(deficit,borrow);
  near(cash(s),252);
  near(s.finance!.current.balance,-5);
  const debtId=s.finance!.debts.at(-1)!.id;
  const renewed=executeDebt(s,{kind:'refinanciación',debtId,creditor:'exterior',amount:8});
  near(cash(renewed),cash(s));
  near(renewed.finance!.current.debt,s.finance!.current.debt);
  near(renewed.finance!.debts.find(d=>d.id===debtId)!.principal,4);
  const paid=executeDebt(renewed,{...borrow,kind:'amortización',amount:4,debtId});
  near(paid.finance!.current.balance,-5);
  near(cash(paid),248);
  near(paid.finance!.current.debt,deficit.finance!.current.debt+8);
  assert.equal(paid.finance!.debts.find(d=>d.id===debtId)?.status,'liquidada');
  assert.equal(executeDebt(paid,{...borrow,amount:Infinity}),paid);
  assert.ok(paid.newsFeed.some(n=>n.headline.includes('refinanciación')));
  assert.ok(paid.civic.pendingRepercussions.length>=3);
  assert.ok(quoteDebt(start(),aid).error);
});

test('intervención y subvención reservada, desembolso, recuperación y cancelación parcial',()=>{
  const s=start(),target={companyId:'amadeus'};
  const credit=enactBusinessIntervention(s,{target,instrument:'prestamo',amount:.12,months:6});
  const program=enactBusinessIntervention(credit,{target,instrument:'subsidio',amount:.12,months:3});
  near(cash(s)-cash(program),.24);
  near(program.finance!.current.expense,0);
  near(total(commitments(program)),.12);
  const m=month(program),f=m.finance!,p=f.monthly[0];
  near(sum(f.entries.filter(e=>e.kind==='ejecución').map(e=>e.amount)),.04);
  const stats=m.enterprises!.history.monthly.at(-1)!.fiscal;
  near(sum(f.entries.filter(e=>e.kind==='recuperación').map(e=>e.amount)),stats.loanPrincipal);
  near(p.sources['Intereses cobrados'],stats.interest);
  near(p.opening+p.balance-.24+.04+stats.loanPrincipal,cash(m));
  const stop=cancelBusinessMeasure(m,m.enterprises!.measures.at(-1)!.id);
  near(cash(stop)-cash(m),.08);
  near(stop.finance!.current.income,0);
  near(total(commitments(stop)),0);
});

test('la compra, nacionalización y venta de capital cambian la caja sin inflar el resultado fiscal',()=>{
  let s=start();
  const target={companyId:'inditex'};
  for (const instrument of ['comprar','vender','nacionalizar','privatizar'] as const) {
    const before=s;
    s=enactBusinessIntervention(before,{target,instrument,amount:2});
    const acquisition=instrument==='comprar'||instrument==='nacionalizar';
    const entry=s.finance!.entries.at(-1)!;
    assert.equal(s.finance!.entries.length,before.finance!.entries.length+1);
    assert.equal(entry.kind,acquisition?'adquisición':'recuperación');
    assert.equal(entry.entity,target.companyId);
    assert.equal(entry.ref,s.enterprises!.measures.at(-1)!.id);
    near(cash(s)-cash(before),entry.amount*(acquisition?-1:1));
    near(s.finance!.current.income,0);
    near(s.finance!.current.expense,0);
    near(s.finance!.current.balance,0);
  }
  near(s.enterprises!.companies[target.companyId].publicShare,0);

  // The smaller market for this activity cannot fund a full resale.
  const second={companyId:'amadeus'};
  const acquired=enactBusinessIntervention(start(),{target:second,instrument:'nacionalizar'});
  near(acquired.enterprises!.companies[second.companyId].publicShare,1);
  assert.equal(enactBusinessIntervention(acquired,{target:second,instrument:'privatizar'}),acquired);
});

test('la obra se liquida por frente una vez y la cancelación solo libera el compromiso vivo',()=>{
  const regionId='ES-ANDALUCIA';
  const s=proposeConstruction(start(),{kind:'fotovoltaica',capacity:50,regionId,location:{lon:-5.7,lat:37.4}});
  const m=month(s),p=m.construction!.projects[0],book=m.finance!.monthly[0];
  assert.ok(p.spent>0);
  near(book.works[regionId],p.spent);
  near(book.lines['industria/Obras'],p.spent);
  near(total(commitments(m,regionId)),p.cost-p.spent);
  const cancelled=setConstructionStatus(m,p.id,'cancelado');
  near(cash(cancelled),cash(m));
  near(total(commitments(cancelled)),0);
  near(cancelled.finance!.entries.at(-1)!.amount,p.cost-p.spent);
  near(cancelled.finance!.monthly[0].expense,book.expense);
});

test('los atrasos se devengan una vez y se recuperan con asistencia limitada',()=>{
  let s=month(configureCredit(drain(start()),false,0));
  const p=s.finance!.monthly[0];
  assert.ok(p.arrears>0 && s.finance!.distress===1);
  near(p.arrears,p.expense-p.income);
  near(cash(s),0);
  const request=executeDebt(s,aid);
  near(request.finance!.current.income,0);
  near(cash(request),40);
  assert.equal(executeDebt(request,aid),request);
  const recovered=month(request);
  near(recovered.finance!.current.arrears+recovered.finance!.current.overdue,0);
  near(sum(recovered.finance!.entries.filter(e=>e.kind==='atrasos').map(e=>e.cash)),-p.arrears);
  assert.equal(recovered.finance!.distress,0);
  const initial=s.nations[s.playerNationId].stability;
  s=month(month(s));
  assert.equal(s.finance!.distress,3);
  assert.ok(s.finance!.current.overdue>0 && s.nations[s.playerNationId].stability<initial);
  const observation=fiscalSignalsForActors(s).find(o=>o.situationId.includes('acreedor'))!;
  assert.ok(financeIssuers(s,observation).length);
  assert.ok(advanceInitiatives(s).initiatives!.entries.some(e=>e.objective.kind==='finance'));
  const helped=executeDebt(s,{...aid,amount:.5,grant:true});
  near(helped.finance!.current.debt,s.finance!.current.debt);
  near(helped.finance!.current.income,.5);
  const limited=month(configureCredit(drain(start()),true,.01));
  near(limited.finance!.monthly[0].issued,limited.finance!.current.nominal*.0001);
  assert.ok(limited.finance!.distress);
});

test('la regularización solo se anuncia al salir de un episodio de impago', () => {
  const inDistress = month(configureCredit(drain(start()),false,0));
  const recovered = month(executeDebt(inDistress,aid));
  assert.equal(inDistress.finance!.distress,1);
  assert.equal(recovered.finance!.distress,0);
  const isRecovery = (news: GameState['newsFeed'][number]) => news.headline === 'Regularización de pagos';
  assert.equal(recovered.newsFeed.filter(isRecovery).length,1);
  // Sales of a reserve asset leave enough cash to avoid any new instance of default.
  let normal = post(recovered,[{ kind:'recuperación', item:'Activo de control', amount:500 }]);
  for (let i=0;i<8;i++) {
    normal = month(normal);
    assert.equal(normal.finance!.distress,0);
  }
  assert.equal(normal.newsFeed.filter(isRecovery).length,1);
});

test('el tipo cero y la supresión conservan la misma ley, efectos, historial y recaudación', () => {
  const initial = start();
  initial.constitution.provisions['poder-legislativo'] = 'ejecutivo';
  assert.equal(proposeBill(initial, 'alcohol', 0), initial);
  const introduced = proposeBill(initial, 'alcohol', 10);
  assert.ok(taxActive(introduced.civic, 'alcohol'));
  const taxed = month(introduced);
  assert.ok(taxed.finance!.monthly[0].sources.alcohol > 0);
  assert.equal(proposeBill(taxed, 'alcohol', 0), taxed);
  assert.equal(proposeBill(taxed, 'alcohol', 0, true), taxed);

  const repealDate = addMonths(initial.currentDate, 6);
  const eligible = { ...taxed, currentDate: repealDate };
  const suppressed = proposeBill(eligible, 'alcohol', 0);
  assert.notEqual(suppressed, eligible);
  assert.deepEqual(suppressed, proposeBill(eligible, 'alcohol', 0, true));
  assert.equal(taxActive(suppressed.civic, 'alcohol'), false);
  assert.equal(currentValue(suppressed.civic, 'alcohol'), 0);
  assert.equal(suppressed.civic.history[0].previousValue, 10);
  assert.deepEqual(suppressed.finance, taxed.finance);
  assert.equal(ordinaryReceipts(suppressed).find(row => row.item === 'alcohol')?.amount, 0);
  const legacyZero = deserializeCampaign(serializeCampaign({ ...suppressed, civic: {
    ...suppressed.civic, enacted: { ...suppressed.civic.enacted, alcohol: { ...suppressed.civic.enacted.alcohol, taxAction: 'modificar' } },
  } }));
  assert.equal(taxActive(legacyZero.civic, 'alcohol'), false);
  assert.deepEqual(ordinaryReceipts(legacyZero), ordinaryReceipts(suppressed));
  const closed = month(suppressed);
  assert.equal(closed.finance!.monthly.at(-1)!.sources.alcohol, undefined);
  assert.equal(closed.finance!.monthly[0].sources.alcohol, taxed.finance!.monthly[0].sources.alcohol);

  const restored = deserializeCampaign(serializeCampaign(closed));
  assert.equal(proposeBill(restored, 'alcohol', 12), restored);
  assert.equal(ordinaryLawWait(restored, 'alcohol')?.until, addMonths(repealDate, 6));
  assert.deepEqual(restored.finance, JSON.parse(JSON.stringify(closed.finance)));
  const reopened = proposeBill({ ...restored, currentDate: addMonths(repealDate, 6) }, 'alcohol', 12);
  assert.equal(currentValue(reopened.civic, 'alcohol'), 12);
  assert.ok(taxActive(reopened.civic, 'alcohol'));
  assert.deepEqual(reopened.civic.history.map(entry => entry.taxAction), ['crear', 'suprimir', 'crear']);
  assert.ok(reopened.civic.history.every(entry => entry.authority === 'ejecutiva' && entry.lawId === 'alcohol'));
  assert.ok(month(reopened).finance!.monthly.at(-1)!.sources.alcohol > 0);
});

test('el Parlamento resuelve con el calendario y conserva las consecuencias del rechazo',()=>{
  for (const blocked of [true,false]) {
    const s=start();
    const proposal=proposeBill(s,'tabaco',15);
    assert.ok(!taxActive(proposal.civic,'tabaco'));
    assert.ok(proposalUnavailable(proposal,'tabaco',5));
    const vote=advanceRealTimeMinutes(proposal,9*1440).nextState;
    const id=vote.civic.bills[0].id;
    assert.equal(vote.currentDate,vote.civic.bills[0].voteDate);
    if(blocked) vote.politics.brokenPactIds=vote.politics.parties.map(p=>p.id);
    const result=castPlenaryVote(vote,id);
    const record=result.civic.history[0];
    assert.equal(record.status,blocked?'rechazada':'aprobada');
    if(blocked) assert.ok(record.popularityChange!<0);
    assert.equal(taxActive(result.civic,'tabaco'),!blocked);
    assert.ok(result.civic.pendingRepercussions.some(r=>r.id==='pleno-'+id));
    const recorded = acknowledgeVote(result, id);
    const until = addMonths(record.date, blocked ? 3 : 6);
    assert.equal(ordinaryLawWait(recorded, 'tabaco')?.until, until);
    assert.equal(proposeBill(recorded, 'tabaco', 20), recorded);
    assert.equal(proposeBill(recorded, 'tabaco', 0, true), recorded);
    assert.notEqual(proposeBill(recorded, 'irpf', 47), recorded);
    const eligible = { ...recorded, currentDate: until };
    assert.notEqual(proposeBill(eligible, 'tabaco', 20), eligible);
  }
  const s=start();
  s.politics.playerRole='oposicion';
  assert.equal(proposeBill(s,'iva',12),s);
  assert.equal(executeDebt(s,borrow),s);
  assert.equal(setFunding(s,'educacion',120),s);
});

test('la financiación y el IVA usan sus bases, los representantes no son titulares del principal',()=>{
  const s=start(),plans=ministryPlans(s);
  const edited=setFunding(s,'educacion',130);
  near(cash(s),cash(edited));
  near(ministryPlans(edited).educacion.monthly-plans.educacion.monthly,plans.educacion.discretionary*.3);
  assert.equal(edited.finance!.capacity.educacion,undefined);
  const p=month(edited),a=householdAccounts(p);
  assert.ok(a.incomeTax/a.gross<.45);
  const receipts=ordinaryReceipts(p);
  near(receipts.find(l=>l.item==='iva')!.amount,(a.households+a.travel)*.54*.21);
  const lender=representative(s,'nacional')!;
  assert.ok(lender.publicProfile?.categories.includes('acreedores'));
  const principalBefore=principal(s.finance!.debts);
  lender.retiredOn=s.currentDate;
  assert.equal(representative(s,'nacional'),undefined);
  near(principal(s.finance!.debts),principalBefore);
});

test('la ficha del IVA compara los ingresos del cierre a idéntica actividad sin cambiar la ley', () => {
  const initial = start();
  const opening = vatProjectionBasis(initial)!;
  assert.equal(opening.opening, true);
  assert.ok(opening.consumption > 0);
  assert.equal(initial.exchange!.products.length, 0);
  assert.equal(initial.finance!.entries.length, 0);
  assert.equal(cash(initial), 245);

  const state = month(initial);
  const basis = vatProjectionBasis(state)!;
  assert.equal(basis.opening, false);
  const vat = (s: GameState) => ordinaryReceipts(s).find(line => line.item === 'iva')!.amount;
  const current = currentValue(state.civic, 'iva');
  const monthly = vat(state);
  assert.ok(monthly > 0);
  for (const rate of [18, 30, current, 0]) {
    const hypothetical = {
      ...state,
      civic: { ...state.civic, enacted: { ...state.civic.enacted, iva: { lawId: 'iva', amended: false, value: rate } } },
    };
    near(annualVatRevenueChange(basis.consumption, current, rate), (vat(hypothetical) - monthly) * 12);
  }
  const pending = proposeBill(state, 'iva', 18);
  assert.equal(pending.civic.bills[0].value, 18);
  assert.equal(currentValue(pending.civic, 'iva'), current);
  assert.deepEqual(vatProjectionBasis(pending), basis);
  assert.equal(pending.finance, state.finance);
  assert.equal(vatProjectionBasis({ ...state, exchange: undefined }), undefined);
});

test('un ejercicio consolida flujos, conserva stocks y no suma previsiones',()=>{
  let s=start();
  for(let i=0;i<12;i++) s=month(s);
  const f=s.finance!,p=f.annual[0];
  near(p.income,sum(f.monthly.map(m=>m.income)));
  near(p.interest,sum(f.monthly.map(m=>m.interest)));
  near(p.cash,cash(s));
  near(p.debt,principal(f.debts));
  near(p.opening+p.receipts-p.payments,p.cash);
  assert.ok(f.entries.every(e=>e.date>='2027-11-01'));
  assert.ok(f.archive.every(e=>e.milestone));
  assert.equal(reports(s).previous,p);
  near(reports(s).ytd.income,0);
});
