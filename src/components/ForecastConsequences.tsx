import { Activity, CarFront, ChartNoAxesCombined, Clock3, Cpu, Factory, Fuel, LockKeyhole, Scale, ShieldCheck, Truck, UserRound, UsersRound, Wallet } from 'lucide-react';
import { ISSUES } from '../game/civicData';
import { ACTIVITY_BY_ID } from '../game/economy/activities';
import type { evaluateLawForecast, ForecastSignal } from '../game/lawForecast';
import { Explain } from './Explain';
import { LawConsequences, type LawConsequence } from './LawConsequences';

const signals = {
  purchase: ['Poder adquisitivo', Wallet, 'mejorar la capacidad de compra', 'reducir la capacidad de compra', true],
  prices: ['Presión sobre los precios', ChartNoAxesCombined, 'aumentar la presión fiscal sobre los precios', 'aliviar la presión fiscal sobre los precios', false],
  employmentCost: ['Cotizaciones y empleo', Factory, 'encarecer la contratación', 'abaratar la contratación', false],
  growth: ['Actividad económica', ChartNoAxesCombined, 'estimular la actividad', 'reducir el impulso a la actividad', true],
  stability: ['Estabilidad', Activity, 'favorecer la estabilidad', 'debilitar la estabilidad', true],
  technology: ['Tecnología', Cpu, 'favorecer la capacidad tecnológica', 'reducir la capacidad tecnológica', true],
  opinion: ['Popularidad', UserRound, 'favorecer a la Presidencia', 'perjudicar a la Presidencia', true],
  safety: ['Seguridad vial', ShieldCheck, 'mejorar la seguridad vial estimada', 'aumentar el riesgo vial', true],
  coverage: ['Cobertura del transporte', Activity, 'ampliar el acceso al transporte público', 'reducir el acceso al transporte público', true],
  freight: ['Transporte de mercancías', Truck, 'facilitar el transporte de mercancías', 'dificultar la distribución de mercancías', true],
  road: ['Movilidad por carretera', CarFront, 'facilitar los desplazamientos', 'restringir los desplazamientos', true],
  fuel: ['Demanda de combustible', Fuel, 'aumentar el consumo de combustible en carretera', 'reducir el consumo de combustible en carretera', false],
  automation: ['Automatización', Cpu, 'facilitar la incorporación de vehículos autónomos', 'retrasar la incorporación de vehículos autónomos', true],
  fleet: ['Automoción', CarFront, 'favorecer la demanda de vehículos', 'reducir la demanda de vehículos', true],
  incidence: ['Incidencia delictiva', ShieldCheck, 'aumentar la delincuencia estimada', 'reducir la delincuencia estimada', false],
  trust: ['Confianza policial', UserRound, 'reforzar la confianza ciudadana', 'debilitar la confianza ciudadana', true],
  problemUse: ['Consumo problemático', Activity, 'elevar la presión asistencial', 'aliviar la presión asistencial', false],
  illegalMarket: ['Mercado ilegal', ShieldCheck, 'favorecer los canales ilícitos', 'reducir el peso del mercado ilegal', false],
  arrivals: ['Entradas migratorias', UserRound, 'aumentar las entradas a igualdad de condiciones', 'reducir las entradas a igualdad de condiciones', true],
  exploitation: ['Exposición a la explotación', ShieldCheck, 'aumentar la exposición a la explotación', 'reducir la exposición a la explotación', false],
  digitalAccess: ['Acceso a Internet', Cpu, 'ampliar el acceso', 'reducir el acceso', true],
  courtDelay: ['Tiempo de resolución', Clock3, 'alargar el tiempo de espera para resolver los asuntos', 'acortar el tiempo de espera para resolver los asuntos', false],
  prisonOccupancy: ['Ocupación penitenciaria', LockKeyhole, 'aumentar la presión sobre las plazas', 'aliviar la presión sobre las plazas', false],
  justiceTrust: ['Confianza en la Justicia', Scale, 'reforzar la confianza en el sistema judicial', 'debilitar la confianza en el sistema judicial', true],
  rehabilitation: ['Reinserción efectiva', UsersRound, 'mejorar el acceso a los programas de reinserción', 'reducir el acceso a los programas de reinserción', true],
} as const satisfies Record<ForecastSignal['id'], readonly [string, LawConsequence['Icon'], string, string, boolean]>;

export function ForecastConsequences({ forecast }: { forecast?: ReturnType<typeof evaluateLawForecast> }) {
  const items = forecast?.effects.map(({ id, change, detail }): LawConsequence => {
    const [title, Icon, upwards, downwards, upGood] = signals[id];
    const rises = change > 0;
    return { id, title, Icon, direction: rises ? 'up' : 'down', tone: id === 'arrivals' ? 'risk' : rises === upGood ? 'favorable' : 'unfavorable',
      detail: 'Podría ' + (rises ? upwards : downwards) + '.', explanation: detail };
  });
  const activities = [...new Set(forecast?.effects.flatMap(effect => effect.activities ?? []))];
  return <div className="law-consequence-stack">
    <LawConsequences items={items} />
    {forecast && <Explain title="Ámbitos afectados" content={<>
      <span className="tooltip-copy">Asuntos que preocupan a la población y que están relacionados con esta propuesta.</span>
      {activities.length > 0 && <span className="tooltip-copy">Actividades económicas para las que se prevén cambios: {activities.map(id => ACTIVITY_BY_ID[id].name).join(', ')}.</span>}
    </>}>
      <small>{forecast.issues.map(issue => ISSUES[issue]).join(' · ')}</small>
    </Explain>}
  </div>;
}
