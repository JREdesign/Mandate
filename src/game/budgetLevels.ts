export const MIN_LEVEL = 1;
export const MAX_LEVEL = 50;
export const OPENING_LEVEL = 25;
export const levelLabels = ['Muy baja', 'Baja', 'Ordinaria', 'Reforzada', 'Muy reforzada'];
export const budgetLevelLabel = (level: number) => levelLabels[Math.floor((level - MIN_LEVEL) / 10)];
export const levelFactor = (level: number) => 1 + .02 * (level - OPENING_LEVEL);
