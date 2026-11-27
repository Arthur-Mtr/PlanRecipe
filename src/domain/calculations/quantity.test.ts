import { describe, expect, it } from 'vitest';
import type { Quantity } from '../models';
import {
  addQuantities,
  areCompatible,
  IncompatibleQuantitiesError,
  InvalidQuantityError,
  isValidQuantity,
  quantityToBuy,
  sumQuantities,
} from './quantity';

const g = (amount: number, state?: Quantity['state']): Quantity =>
  state ? { amount, unit: 'g', state } : { amount, unit: 'g' };

describe('isValidQuantity', () => {
  it('accepte zéro et les montants positifs', () => {
    expect(isValidQuantity(g(0))).toBe(true);
    expect(isValidQuantity(g(150))).toBe(true);
  });

  it('refuse les montants négatifs, NaN et infinis', () => {
    expect(isValidQuantity(g(-1))).toBe(false);
    expect(isValidQuantity(g(Number.NaN))).toBe(false);
    expect(isValidQuantity(g(Number.POSITIVE_INFINITY))).toBe(false);
  });
});

describe('areCompatible', () => {
  it('exige la même unité', () => {
    expect(areCompatible(g(10), { amount: 10, unit: 'ml' })).toBe(false);
    expect(areCompatible({ amount: 2, unit: 'unit' }, g(100))).toBe(false);
  });

  it('distingue cru et cuit', () => {
    expect(areCompatible(g(150, 'raw'), g(450, 'cooked'))).toBe(false);
    expect(areCompatible(g(150, 'raw'), g(150, 'raw'))).toBe(true);
  });

  it("traite l'absence d'état comme « non applicable »", () => {
    expect(areCompatible(g(10), g(10, 'notApplicable'))).toBe(true);
  });
});

describe('addQuantities', () => {
  it('additionne des quantités compatibles', () => {
    expect(addQuantities(g(150, 'raw'), g(150, 'raw'))).toEqual(g(300, 'raw'));
  });

  it('évite les artefacts flottants', () => {
    expect(addQuantities(g(0.1), g(0.2)).amount).toBe(0.3);
  });

  it('refuse les unités incompatibles', () => {
    expect(() => addQuantities(g(10), { amount: 10, unit: 'ml' })).toThrow(
      IncompatibleQuantitiesError,
    );
  });

  it('refuse les quantités invalides', () => {
    expect(() => addQuantities(g(-5), g(10))).toThrow(InvalidQuantityError);
  });
});

describe('sumQuantities', () => {
  it('regroupe par unité et état sans conversion implicite', () => {
    const result = sumQuantities([
      g(150, 'raw'),
      g(150, 'raw'),
      g(450, 'cooked'),
      { amount: 2, unit: 'unit' },
      g(150, 'raw'),
    ]);
    expect(result).toEqual([g(450, 'raw'), g(450, 'cooked'), { amount: 2, unit: 'unit' }]);
  });

  it('retourne une liste vide pour une entrée vide', () => {
    expect(sumQuantities([])).toEqual([]);
  });
});

describe('quantityToBuy', () => {
  it('déduit le stock disponible (exemple du cahier des charges)', () => {
    const needed = sumQuantities([g(150), g(150), g(150)])[0];
    expect(needed).toBeDefined();
    if (!needed) return;
    expect(quantityToBuy(needed, g(200))).toEqual(g(250));
  });

  it('ne produit jamais de quantité négative', () => {
    expect(quantityToBuy(g(100), g(500))).toEqual(g(0));
  });

  it('ignore un stock exprimé dans une unité incompatible', () => {
    expect(quantityToBuy(g(100), { amount: 3, unit: 'unit' })).toEqual(g(100));
  });

  it('retourne le besoin complet sans stock', () => {
    expect(quantityToBuy(g(100))).toEqual(g(100));
  });
});
