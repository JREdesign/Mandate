/** Keys are ordinary law IDs. The enacted text is the only mutable tax schedule. */
export const TAX_BASES: Record<string, string> = {
  iva: 'Consumo final servido y gasto turístico, ajustados por exenciones y tipos reducidos.',
  irpf: 'Rentas del trabajo por cualificación. El tipo superior solo grava el tramo alto.',
  sociedades: 'Beneficio positivo después de exenciones. Puede modificar la inversión y la implantación exterior.',
  'cotizacion-trabajador': 'Salarios sujetos a cotización. Una subida puede reducir la renta disponible.',
  'cotizacion-patronal': 'Masa salarial con tope. Modifica costes de contratación y márgenes.',
  carburantes: 'Toneladas de derivados consumidos en usos finales. Afecta al coste del transporte.',
  'impuesto-carbono': 'Emisiones sujetas. Puede encarecer la producción intensiva en energía.',
  patrimonio: 'Estimación de grandes patrimonios a partir del capital empresarial neto privado.',
  tabaco: 'Fracción estimada del consumo final de los hogares destinada al tabaco.',
  alcohol: 'Fracción estimada del consumo final de los hogares destinada a bebidas alcohólicas.',
  arancel: 'Importaciones extracomunitarias sujetas. El tipo bilateral prevalece sobre la referencia.',
};
export const inactiveAtStart = ['tabaco', 'alcohol'];
