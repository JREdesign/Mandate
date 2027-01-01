import { Building2, CircleDollarSign, Cpu, Factory, Hammer, Handshake, Lightbulb, MonitorUp, Store, UsersRound, Wheat, Zap } from 'lucide-react';
import type { EconomyInventoryId } from '../game/economy/portfolioCatalog';
import type { EconomicSector } from '../game/economy/types';

export const economySectorMarks = {
  agricultura: { Icon: Wheat, color: '#48754f' }, industria: { Icon: Factory, color: '#4d617a' },
  tecnologia: { Icon: Cpu, color: '#65529a' }, servicios: { Icon: Store, color: '#146e77' },
  energia: { Icon: Zap, color: '#a66b23' }, construccion: { Icon: Hammer, color: '#985844' },
} satisfies Record<EconomicSector, { Icon: typeof Wheat; color: string }>;

export const economicWorkIcons = {
  'parques-tecnologicos': Cpu, 'parques-empresariales': Factory, 'centros-emprendimiento': Lightbulb,
  'centros-promocion-comercial': Store, 'oficinas-desarrollo-empresarial': Building2, 'oficinas-atraccion-inversiones': Handshake,
  'centros-digitalizacion': MonitorUp, 'viveros-empresas': CircleDollarSign, 'centros-apoyo-autonomos': UsersRound,
} satisfies Record<EconomyInventoryId, typeof Wheat>;
