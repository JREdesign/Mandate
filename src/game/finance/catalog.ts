export const PRESIDENTIAL_SALARY = 'Sueldo presidencial';
export const JUDICIAL_FINES = 'Multas judiciales';
export const USD_PER_LEDGER_UNIT = 1_000_000_000;
export const usdToLedger = (usd: number) => usd / USD_PER_LEDGER_UNIT;
export const ledgerToUSD = (amount: number) => Math.round(amount * USD_PER_LEDGER_UNIT);

/** Keys are ordinary law IDs. The enacted text is the only mutable tax schedule. */
export const TAX_BASES: Record<string, string> = {
  iva: 'Se cobra sobre las compras de hogares y turistas, con tipos reducidos y exenciones.',
  irpf: 'Se cobra sobre las rentas del trabajo. El tipo superior se aplica al tramo de mayores ingresos.',
  sociedades: 'Se cobra sobre los beneficios de las empresas tras aplicar las exenciones. Puede influir en sus inversiones.',
  'cotizacion-trabajador': 'Salarios sujetos a cotización. Una subida puede reducir la renta disponible.',
  'cotizacion-patronal': 'Aportación de las empresas sobre los salarios, hasta un tope. Afecta al coste de contratar.',
  carburantes: 'Se cobra por tonelada de combustible consumido. Afecta al coste del transporte.',
  'impuesto-carbono': 'Se cobra por las emisiones gravadas. Puede encarecer la producción que usa mucha energía.',
  patrimonio: 'Se calcula sobre el patrimonio privado estimado de las empresas, descontadas sus deudas.',
  tabaco: 'Fracción estimada del consumo final de los hogares destinada al tabaco.',
  alcohol: 'Fracción estimada del consumo final de los hogares destinada a bebidas alcohólicas.',
  arancel: 'Se cobra sobre las importaciones gravadas de fuera de la UE. Si hay un arancel pactado con un país, se aplica el pactado.',
  peajes: 'Cuota por kilómetro en los tramos directamente sujetos al peaje público.',
  matriculacion: 'Tipo sobre el valor estimado de las nuevas matriculaciones sujetas al impuesto.',
  circulacion: 'Cuota anual sobre el parque de vehículos sujeto al impuesto.',
};
export const isTaxReceipt = (id: string) => id !== 'peajes' && Object.hasOwn(TAX_BASES, id);
export const inactiveAtStart = ['tabaco', 'alcohol'];
