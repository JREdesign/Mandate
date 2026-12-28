import { createContext } from 'react';
import type { CommitmentDestination } from '../game/commitmentActions';

export const CommitmentNavigation = createContext<((target: CommitmentDestination) => void) | null>(null);
export const CommitmentPayment = createContext<((id: string) => void) | null>(null);
