import type { Sector } from './families';

// Selección de companyData.ts de Nomenclátor y cinco campos adicionales.
function words(brand: string, prefixes: string, endings: string) {
  return { brand: brand.split(' '), prefixes: prefixes.split(' '), endings: endings.split(' ') };
}

export const lexicalFields = {
  tech: words('Nexo Pulso Vértice Códice Órbita Trama Malla Vector Bit Nube',
    'Vel Nuv Kin Syn Vor Lum Zet Nex', 'ora io ex is on um ara os eria oris entia ena tron'),
  finance: words('Ábaco Firme Caudal Balanza Cima Norte Áureo Sólido Índice Eje',
    'Fin Val Mon Cap Aur Ver Trez Balan Solv Num', 'ita ix ora io ex um is eo ia on alia entia ena'),
  food: words('Brava Sal Brasa Oliva Miga Cosecha Savia Grano Rama Humo',
    'Sab Gastr Arom Culin Frut Miel Zest Nect Oliv Pulp Tost', 'ia ea or um in ara ola ina is eo eria aria ena'),
  construction: words('Planta Trazo Arco Bloque Sillar Línea Patio Escala Viga Módulo',
    'Ark Mod Form Kubo Plin Vol Estr Tect Lin Geom Dom', 'is os um ia ix on ea ium or us eria alia entia'),
  health: words('Savia Pulso Célula Lumen Calma Alba Aura Raíz Brote Núcleo',
    'Bio Vit Gen Med Cur San Cel Hel Neu Omn Klin', 'ix ia is on um ara ova ex in ea os elia etis ana'),
  industry: words('Eje Vértice Vulcano Atlas Prisma Fénix Vector Delta Ancla Norte',
    'Log Kar Mov Forj Vect Tran Met Ind Rot Pul Flet', 'ix ex on or is ia um ium alia entia oria ena'),
  fashion: words('Trama Hilo Lino Seda Vela Pliegue Corte Tinte Borde Tela',
    'Vel Sed Mod Lin Aest Nuv Sor Vist Tiss Orl', 'ia is elle ora in ea io um ella iana etti'),
  energy: words('Solana Viento Cauce Rayo Brisa Marea Faro Cima Alba Luz',
    'Sol Vol Heli Aer Eco Ter Lum Ener Foton', 'is ix ia on um ex io ea or alia entia era nova'),
  culture: words('Folio Tinta Pliego Verso Margen Índice Códice Glosa Prosa Voz',
    'Fol Lex Nar Ver Lit Pag Son Edit Kult Crom', 'ia is on um io ex or ea ix os aria elia ana'),
  education: words('Ágora Brújula Faro Aula Núcleo Senda Cima Nexo Prisma Raíz',
    'Edu Ment Cogn Did Sapi Skol Klas Acad Lern Clar Pens', 'ia is on um io ex or ea ix os aria entia ena'),
  agro: words('Surco Colina Prado Vega Pradoalto Senda Linde Valle Pradoverde Rocío', 'Agro Surc Veg Camp Mont Vall Fin Fert', 'iana aris ina ora eo al nova era ena alia'),
  trade: words('Ágora Faro Plaza Feria Mercado Puerta Galería Avenida', 'Merc Vend Sur Com Sum Ver Vitr', 'al ia is ora ar ena ina'),
  travel: words('Brisa Rumbo Mirador Estela Horizonte Vela Bahía Costa Marea Oasis', 'Mar Sol Aur Avia Rum Alt Viaj Host', 'aris ela ia ora eo is alia ena etta anta'),
  services: words('Norte Vía Prisma Base Faro Punto Vértice Foro Escala', 'Gest Lex Serv Balan Ver Solv Nor', 'ia is um ora ex ar eo'),
  transport: words('Estela Logia Puerto Riel Muelle Ancla Ruta Tránsito Puente', 'Log Mov Trans Rot Vect Nav Via', 'ix ia aris ora eo on is alia eria ena'),
} satisfies Record<Sector, ReturnType<typeof words>>;

export const evocative = [
  'Altamira', 'Alborán', 'Finisterre', 'Guadarrama', 'Boreal', 'Vértice', 'Ágora', 'Marea', 'Vela', 'Bruma',
  'Prisma', 'Balsa', 'Cobalto', 'Solana', 'Lumen', 'Horizonte', 'Cauce', 'Alba', 'Cima', 'Meridiano', 'Estela',
];
export const geographical = ['del Valle', 'de la Sierra', 'de Occidente', 'del Sur', 'del Norte', 'de Levante',
  'del Atlántico', 'del Cantábrico', 'del Mediterráneo', 'de Castilla', 'de Alborán'];
export const corporate = ['Grupo', 'Consorcio', 'Corporación', 'Alianza', 'Compañía'];
