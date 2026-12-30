import { ArrowLeft, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { economyBalancePeriod, formatSpanishNumber } from '../game/concepts';
import { DEVELOPMENT_MONTHLY_ADJUSTMENT, developmentReading } from '../game/economy/development';
import type { GameState } from '../game/types';
import { EconomicFactor, EconomyDetail } from './EconomyReadings';
import { TradeFigure, tradePercent } from './TradeProduct';

export const developmentHelp = {
  national: 'Promedio del desarrollo de las regiones en una escala de 0 a 100. Las regiones con más habitantes tienen más peso.',
  regional: 'Nivel de 0 a 100 que cambia gradualmente con la tecnología, la producción, el empleo, la cualificación y la diversidad de la economía regional.',
};

const factors = {
  base: ['Base común', 'Todas las regiones parten de 12 puntos en el cálculo del objetivo.'],
  technology: ['Tecnología', 'Cada punto del nivel tecnológico nacional aporta 0,28 puntos. Se usa el nivel disponible al calcular el balance.'],
  income: ['PIB real por habitante', 'Cada 2.500 USD anuales de PIB real por habitante aportan un punto, hasta 27.'],
  productivity: ['Productividad por ocupado', 'Cada 12.000 USD anuales de PIB real por ocupado aportan un punto, hasta 9.'],
  employment: ['Empleo', 'La proporción de la población activa que trabaja aporta hasta 10 puntos.'],
  qualification: ['Cualificación', 'La proporción de la población activa con cualificación alta aporta hasta 18 puntos.'],
  diversity: ['Diversidad económica', 'El reparto del valor añadido entre los seis sectores favorece el desarrollo. El aporte es máximo si todos tienen el mismo peso.'],
} as const;
const score = (value: number) => `${formatSpanishNumber(value, 2)} / 100`;
const points = (value: number) => `${value > 0 ? '+' : ''}${formatSpanishNumber(value, 2)} puntos`;

export function DevelopmentExplanation({ state, regionId, suspended, onClose }: {
  state: GameState; regionId?: string; suspended?: boolean; onClose: () => void;
}) {
  const [selected, select] = useState(regionId);
  const economy = state.territorialEconomy;
  const reading = economy && developmentReading(economy, selected);
  if (!economy || !reading) return null;
  const region = selected ? economy.regions[selected] : undefined;
  const period = economyBalancePeriod(reading.opening ? undefined : reading.snapshot.date);
  const title = region ? `Desarrollo regional · ${region.name}` : 'Desarrollo nacional';
  return <EconomyDetail title={title} subtitle={period} icon={TrendingUp} suspended={suspended} onClose={onClose}>
    {selected && !regionId && <button className="trade-link" type="button" onClick={() => select(undefined)}>
      <ArrowLeft size={15} aria-hidden="true" /> Volver al desarrollo nacional
    </button>}
    <p>{region ? developmentHelp.regional : developmentHelp.national}</p>
    <dl className="trade-overview-numbers">
      <TradeFigure label="Desarrollo efectivo" value={score(reading.effective)}
        help={`${period}. Nivel observado que usa la simulación. ${region ? developmentHelp.regional : developmentHelp.national}`} />
      {reading.target !== undefined && <TradeFigure label="Desarrollo objetivo" value={score(reading.target)}
        help={`${period}. Nivel hacia el que empujan las condiciones de ese balance. ${region ? 'Suma los factores y aplica el límite de 0 a 100.'
          : 'Pondera por población el objetivo de cada región, después de aplicar sus propios límites.'}`} />}
      {reading.initialScore !== undefined && <TradeFigure label="Desarrollo al iniciar la campaña" value={score(reading.initialScore)}
        help="Valor de referencia guardado al iniciar la campaña. Sirve para comparar la trayectoria del territorio." />}
    </dl>
    {reading.factors ? <section className="economy-explanation-factors">
      <h3>Factores del desarrollo objetivo</h3>
      <p>{region ? 'Cada barra muestra los puntos aportados y el máximo para ese factor.'
        : 'Cada fila pondera por población los puntos que aporta ese factor en las regiones.'}</p>
      <dl>{reading.factors.map(row => {
        const [label, help] = factors[row.id];
        const input = 'input' in row ? row.input : undefined;
        const source = input === undefined ? '' : row.id === 'income' || row.id === 'productivity'
          ? ` El balance registra ${formatSpanishNumber(input, 0)} USD reales a ritmo anual por ${row.id === 'income' ? 'habitante' : 'ocupado'}.`
          : row.id === 'technology' ? ` El nivel utilizado fue ${score(input)}.`
            : ` En el balance, la proporción fue del ${formatSpanishNumber(input, 2)} %.`;
        return <EconomicFactor key={row.id} label={label} displayValue={`${formatSpanishNumber(row.points, 2)} / ${formatSpanishNumber(row.limit, 2)}`}
          ratio={row.points / row.limit} help={help + source} />;
      })}</dl>
      <p>{Math.abs(reading.limitChange ?? 0) >= .005
        ? `El límite de 0 a 100 ${region ? 'de la región' : 'que se aplica en cada región'} ajusta la suma en ${points(reading.limitChange!)}. Las cifras se muestran redondeadas.`
        : 'El objetivo se limita a la escala de 0 a 100. Las cifras de cada factor se muestran redondeadas.'}</p>
    </section> : <p className="trade-opening-note">Este balance conserva el nivel observado. Los datos para explicar el objetivo se registrarán en el próximo balance mensual.</p>}
    <section className="economy-explanation-factors">
      <h3>Cómo cambia con el tiempo</h3>
      <p>Cada mes, una región recorre el {tradePercent(DEVELOPMENT_MONTHLY_ADJUSTMENT)} de la distancia entre su desarrollo efectivo y su objetivo de ese mes.
        {!region && ' El índice nacional recoge ese movimiento y los cambios en el peso de la población de cada región.'}</p>
      {reading.previousScore !== undefined && reading.previousDate && <p>
        {reading.previousWasOpening ? 'Desde el inicio' : `Desde el ${economyBalancePeriod(reading.previousDate).toLocaleLowerCase('es')}`} pasó
        de <strong>{score(reading.previousScore)}</strong> a <strong>{score(reading.effective)}</strong>.
        {reading.previousReweighted !== undefined && Math.abs(reading.previousReweighted - reading.previousScore) >= .005
          && ` Los cambios de población aportaron ${points(reading.previousReweighted - reading.previousScore)} y la evolución de los índices regionales aportó ${points(reading.effective - reading.previousReweighted)}.`}
      </p>}
    </section>
    {!selected && <section className="economy-explanation-factors">
      <h3>Peso de las regiones</h3>
      <p>La cuota de población de cada región se multiplica por su desarrollo efectivo. Los aportes sumados dan el resultado nacional.</p>
      <ul className="development-weights">{reading.rows.sort((a, b) => b.weight - a.weight).map(row => <li key={row.id}>
        <button className="trade-link" type="button" onClick={() => select(row.id)}>{economy.regions[row.id].name}</button>
        <span>{tradePercent(row.weight)} de la población</span>
        <strong>{formatSpanishNumber(row.weight * row.figures.development, 2)} puntos</strong>
      </li>)}</ul>
    </section>}
  </EconomyDetail>;
}
