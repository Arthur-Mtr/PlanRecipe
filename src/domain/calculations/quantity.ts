import type { PreparationState, Quantity } from '../models';

export class InvalidQuantityError extends Error {
  constructor(public readonly quantity: Quantity) {
    super(`Quantité invalide : ${String(quantity.amount)} ${quantity.unit}`);
    this.name = 'InvalidQuantityError';
  }
}

export class IncompatibleQuantitiesError extends Error {
  constructor(
    public readonly a: Quantity,
    public readonly b: Quantity,
  ) {
    super(`Quantités incompatibles : ${a.unit}/${stateOf(a)} et ${b.unit}/${stateOf(b)}`);
    this.name = 'IncompatibleQuantitiesError';
  }
}

function stateOf(q: Quantity): PreparationState {
  return q.state ?? 'notApplicable';
}

export function isValidQuantity(q: Quantity): boolean {
  return Number.isFinite(q.amount) && q.amount >= 0;
}

export function assertValidQuantity(q: Quantity): void {
  if (!isValidQuantity(q)) throw new InvalidQuantityError(q);
}

/**
 * Deux quantités sont compatibles si elles ont la même unité et le même état de pesée.
 * Aucune conversion implicite (g/ml, cru/cuit, unité/gramme) n'est effectuée.
 */
export function areCompatible(a: Quantity, b: Quantity): boolean {
  return a.unit === b.unit && stateOf(a) === stateOf(b);
}

function withAmount(template: Quantity, amount: number): Quantity {
  const result: Quantity = { amount, unit: template.unit };
  if (template.state !== undefined) result.state = template.state;
  return result;
}

/** Arrondit pour éviter les artefacts flottants (0,1 + 0,2). */
function round(amount: number): number {
  return Math.round(amount * 1000) / 1000;
}

export function addQuantities(a: Quantity, b: Quantity): Quantity {
  assertValidQuantity(a);
  assertValidQuantity(b);
  if (!areCompatible(a, b)) throw new IncompatibleQuantitiesError(a, b);
  return withAmount(a, round(a.amount + b.amount));
}

/**
 * Additionne une liste de quantités en les regroupant par couple (unité, état).
 * Les quantités incompatibles restent séparées au lieu d'être converties.
 */
export function sumQuantities(quantities: readonly Quantity[]): Quantity[] {
  const totals: Quantity[] = [];
  for (const q of quantities) {
    assertValidQuantity(q);
    const index = totals.findIndex((t) => areCompatible(t, q));
    const existing = index >= 0 ? totals[index] : undefined;
    if (existing) totals[index] = addQuantities(existing, q);
    else totals.push(withAmount(q, q.amount));
  }
  return totals;
}

/**
 * Quantité restant à acheter : besoin − disponible, jamais négative.
 * Si le stock n'est pas exprimé de façon compatible, il est ignoré (pas de déduction hasardeuse).
 */
export function quantityToBuy(needed: Quantity, available?: Quantity): Quantity {
  assertValidQuantity(needed);
  if (!available) return withAmount(needed, needed.amount);
  assertValidQuantity(available);
  if (!areCompatible(needed, available)) return withAmount(needed, needed.amount);
  return withAmount(needed, round(Math.max(0, needed.amount - available.amount)));
}
