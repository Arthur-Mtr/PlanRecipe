import type { PreparationState, Quantity } from '@/domain/models';

/** Date de création des données de démarrage (fixe : les seeds sont déterministes). */
export const SEED_DATE = '2026-11-27T00:00:00.000Z';

export const seedTimestamps = { createdAt: SEED_DATE, updatedAt: SEED_DATE } as const;

export function grams(amount: number, state?: PreparationState): Quantity {
  return state ? { amount, unit: 'g', state } : { amount, unit: 'g' };
}

export function millilitres(amount: number): Quantity {
  return { amount, unit: 'ml' };
}

export function units(amount: number): Quantity {
  return { amount, unit: 'unit' };
}

export function portions(amount: number): Quantity {
  return { amount, unit: 'portion' };
}

export function tablespoons(amount: number): Quantity {
  return { amount, unit: 'tbsp' };
}
