import type { Quantity } from '../models';

/** Arrondi adapté à l'unité : gramme ou millilitre entier, demi-unité, dixième sinon. */
export function roundForUnit(amount: number, unit: Quantity['unit']): number {
  switch (unit) {
    case 'g':
    case 'ml':
      return Math.round(amount);
    case 'unit':
      return Math.round(amount * 2) / 2;
    default:
      return Math.round(amount * 10) / 10;
  }
}

export function scaleQuantity(quantity: Quantity, factor: number, round = false): Quantity {
  const raw = quantity.amount * factor;
  const amount = round ? roundForUnit(raw, quantity.unit) : Math.round(raw * 1000) / 1000;
  return { ...quantity, amount };
}

/** Quantité pour une portion (la recette entière divisée par le nombre de portions). */
export function perPortion(quantity: Quantity, servings: number): Quantity {
  return scaleQuantity(quantity, 1 / Math.max(1, servings));
}
