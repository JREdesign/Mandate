import type { MeetingSlot } from '../types';

export type MedicalActivity = 'reconocimiento' | 'consulta-estres' | 'tratamiento';
export type PersonalActivitySubject = { kind: 'propiedad'; propertyId: string } | { kind: MedicalActivity; doctorId: string };
export type PersonalActivity = PersonalActivitySubject & {
  personId: string;
  slot: MeetingSlot;
  duration: number;
  result?: { minutes: number; health: number; stress: number };
};
