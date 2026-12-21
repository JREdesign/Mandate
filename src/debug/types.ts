import type { TransportGeography } from '../game/transportGeography';
import type { GameState } from '../game/types';

export const debugCategories = [
  'Justicia', 'Patrimonio', 'Bienestar', 'Hacienda', 'Economía y recursos', 'Política',
  'Sociedad', 'Interior', 'Transporte y obras', 'Territorio', 'Empresas', 'Calendario',
] as const;

export type DebugParams = Readonly<Record<string, string>>;
export type DebugContext = { state: GameState; geography?: TransportGeography };
export interface DebugBridge {
  stateRef: { current: GameState };
  update: (state: GameState) => void;
  stopClock: () => void;
  openCase: (id: string) => void;
  geography?: TransportGeography;
}
export type DebugOption = { value: string; label: string };
export type DebugField = { id: string; label: string; initial?: string; hint?: string } & (
  | { kind: 'select'; options: readonly DebugOption[] }
  | { kind: 'number'; min: number; max: number; integer?: boolean }
);

export interface DebugProgress {
  date: string;
  elapsed: number;
  total: number;
}

export interface DebugControls {
  signal?: AbortSignal;
  progress?: (progress: DebugProgress) => void;
}

export type DebugResult = { message: string } & (
  | { status: 'done'; state: GameState; caseId?: string }
  | { status: 'unavailable' | 'failed' }
);

export interface DebugAction {
  id: string;
  category: typeof debugCategories[number];
  title: string;
  description: string;
  mode: 'Acontecimiento' | 'Escenario' | 'Preparación';
  fields?: (context: DebugContext, values: DebugParams) => readonly DebugField[];
  unavailable?: (context: DebugContext) => string | undefined;
  run: (context: DebugContext, values: DebugParams, controls: DebugControls) => DebugResult | Promise<DebugResult>;
}

export const unavailable = (message: string): DebugResult => ({ status: 'unavailable', message });
export const done = (state: GameState, message: string, caseId?: string): DebugResult => ({ status: 'done', state, message, caseId });
export const option = (value: string, label: string = value): DebugOption => ({ value, label });
export const select = (id: string, label: string, options: readonly DebugOption[], initial?: string, hint?: string): DebugField =>
  ({ id, label, kind: 'select', options, initial, hint });
export const number = (id: string, label: string, min: number, max: number, initial: number, integer = false, hint?: string): DebugField =>
  ({ id, label, kind: 'number', min, max, initial: String(initial), integer, hint });
