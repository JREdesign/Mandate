import type { MinistryId } from '../ministries';

// Referencias EDP y Eurostat, adaptadas a la escala del escenario. Véase docs/hacienda-publica.md.
export const SPAIN_FISCAL_REFERENCE = [
  { year: 2022, gdp: 1375.863, income: .417, balance: -.046, debt: 1.093, taxes: .373, interest: 31.775 },
  { year: 2023, gdp: 1496.277, income: .421, balance: -.033, debt: 1.053, taxes: .369, interest: 35.551 },
  { year: 2024, gdp: 1598.588, income: .422, balance: -.032, debt: 1.014, taxes: .372, interest: 38.903 },
  { year: 2025, gdp: 1690.012, income: .429, balance: -.024, debt: 1.005, taxes: .381, interest: 40.432 },
  // 2026 estimado. El PIB, la deuda y la caja finales se anclan a la apertura del escenario.
  { year: 2026, gdp: 1780.669, income: .434, balance: -.026, debt: .992, taxes: .378, interest: 44.592 },
] as const;

// Pesos sobre las figuras representadas por el motor. Se normalizan al total tributario.
export const SPAIN_HISTORICAL_TAX_WEIGHTS = {
  irpf: 24.7, iva: 18.5, sociedades: 8.5, 'cotizacion-patronal': 28, 'cotizacion-trabajador': 8,
  carburantes: 2.4, 'impuesto-carbono': .3, patrimonio: .9, arancel: .3,
};

// Adaptación aproximada de las funciones COFOG a las carteras. Los intereses se imputan aparte a Hacienda.
export const SPAIN_HISTORICAL_SPENDING_WEIGHTS = {
  exteriores: 1.5, hacienda: 3.2, interior: 4.2, defensa: 2.8, economia: 2.7, justicia: 1.6,
  educacion: 9.5, trabajo: 6, 'medio-ambiente': 2.1, sanidad: 15, agricultura: 1.8,
  industria: 2.2, ciencia: 1.5, transporte: 6.5, cultura: 2, 'asuntos-sociales': 36, vivienda: 1.3,
} satisfies Record<MinistryId, number>;

// Perfil estacional estimado para repartir los agregados anuales del escenario entre los doce cierres.
export const SPAIN_HISTORICAL_MONTH_WEIGHTS = {
  income: [.94, .96, .98, 1, .97, 1.025, 1.055, .96, .99, 1.045, 1.01, 1.065],
  expense: [.96, .96, .985, .98, .99, 1.075, .98, .965, .99, .995, 1.02, 1.10],
};
