import { Building2, CircleDollarSign, Cpu, Factory, Hammer, Handshake, Lightbulb, MonitorUp, Store, UsersRound, Wheat, Zap } from 'lucide-react';
import type { EconomyInventoryId } from '../game/economy/portfolioCatalog';
import type { EconomicSector } from '../game/economy/types';

export const economySectorMarks = {
  agricultura: { Icon: Wheat, color: '#a5c69d' }, industria: { Icon: Factory, color: '#a3b9d1' },
  tecnologia: { Icon: Cpu, color: '#c4b3e4' }, servicios: { Icon: Store, color: '#8dc5cb' },
  energia: { Icon: Zap, color: '#e0bf79' }, construccion: { Icon: Hammer, color: '#d8a994' },
} satisfies Record<EconomicSector, { Icon: typeof Wheat; color: string }>;

export const economicWorkIcons = {
  'parques-tecnologicos': Cpu, 'parques-empresariales': Factory, 'centros-emprendimiento': Lightbulb,
  'centros-promocion-comercial': Store, 'oficinas-desarrollo-empresarial': Building2, 'oficinas-atraccion-inversiones': Handshake,
  'centros-digitalizacion': MonitorUp, 'viveros-empresas': CircleDollarSign, 'centros-apoyo-autonomos': UsersRound,
} satisfies Record<EconomyInventoryId, typeof Wheat>;
