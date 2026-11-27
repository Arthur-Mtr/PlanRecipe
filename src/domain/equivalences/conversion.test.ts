import { describe, expect, it } from 'vitest';
import { EQUIVALENCE_TABLES, rowId } from '@/data/seeds/equivalence-tables';
import type { EquivalenceTable, Quantity } from '../models';
import { convertEquivalent, proportionalRatio, referenceQuantity } from './conversion';

function table(family: EquivalenceTable['family']): EquivalenceTable {
  const found = EQUIVALENCE_TABLES.find((t) => t.family === family);
  if (!found) throw new Error(`Table ${family} absente`);
  return found;
}

const protein = table('protein');
const carbs = table('carbohydrate');
const fat = table('fat');
const fruit = table('fruit');

const g = (amount: number, state?: Quantity['state']): Quantity =>
  state ? { amount, unit: 'g', state } : { amount, unit: 'g' };

describe('Valeurs du tableau (exactes)', () => {
  it('150 g de viande crue ≈ 180 g de poisson frais', () => {
    expect(
      convertEquivalent(
        protein,
        rowId('protein', 'meat'),
        g(150, 'raw'),
        rowId('protein', 'fresh-fish'),
      ),
    ).toMatchObject({ status: 'converted', quantity: g(180, 'raw'), method: 'exact' });
  });

  it('100 g de viande ≈ 2 œufs', () => {
    expect(
      convertEquivalent(protein, rowId('protein', 'meat'), g(100, 'raw'), rowId('protein', 'eggs')),
    ).toMatchObject({
      status: 'converted',
      quantity: { amount: 2, unit: 'unit' },
      method: 'exact',
    });
  });

  it('utilise les colonnes même pour une ligne sans rapport constant (40 g crus ≈ 110 g de légumineuses)', () => {
    expect(
      convertEquivalent(
        carbs,
        rowId('carbohydrate', 'raw-starches'),
        g(40, 'raw'),
        rowId('carbohydrate', 'legumes'),
      ),
    ).toMatchObject({ status: 'converted', quantity: g(110, 'cooked'), method: 'exact' });
  });
});

describe('Conversion proportionnelle (rapport constant uniquement)', () => {
  it('150 g de féculents crus ≈ 450 g cuits (décision validée)', () => {
    expect(
      convertEquivalent(
        carbs,
        rowId('carbohydrate', 'raw-starches'),
        g(150, 'raw'),
        rowId('carbohydrate', 'cooked-starches'),
      ),
    ).toMatchObject({
      status: 'converted',
      quantity: g(450, 'cooked'),
      method: 'proportional',
      reference: g(150, 'raw'),
    });
  });

  it('150 g de féculents crus ≈ 150 g de pain non blanc (gramme pour gramme)', () => {
    expect(
      convertEquivalent(
        carbs,
        rowId('carbohydrate', 'raw-starches'),
        g(150, 'raw'),
        rowId('carbohydrate', 'wholegrain-bread'),
      ),
    ).toMatchObject({ status: 'converted', quantity: g(150) });
  });

  it("n'extrapole pas les lignes sans rapport constant (150 g crus → légumineuses)", () => {
    const legumes = carbs.rows.find((r) => r.label === 'Légumineuses cuites');
    expect(legumes).toBeDefined();
    if (legumes) expect(proportionalRatio(carbs, legumes)).toBeNull();
    expect(
      convertEquivalent(
        carbs,
        rowId('carbohydrate', 'raw-starches'),
        g(150, 'raw'),
        rowId('carbohydrate', 'legumes'),
      ),
    ).toEqual({ status: 'unavailable', reason: 'not-in-table' });
  });

  it("n'extrapole pas les biscottes", () => {
    expect(
      convertEquivalent(
        carbs,
        rowId('carbohydrate', 'raw-starches'),
        g(150, 'raw'),
        rowId('carbohydrate', 'crispbread'),
      ),
    ).toMatchObject({ status: 'unavailable' });
  });
});

describe('Tables à une portion', () => {
  it('30 g d’huile = 3 portions de matières grasses', () => {
    expect(referenceQuantity(fat, rowId('fat', 'oil'), g(30))).toMatchObject({
      status: 'converted',
      quantity: { amount: 3, unit: 'portion' },
    });
  });

  it('2 portions ≈ 60 g de crème fraîche à 15 % (exemple du carnet)', () => {
    expect(
      convertEquivalent(fat, rowId('fat', 'oil'), g(20), rowId('fat', 'light-cream')),
    ).toMatchObject({ status: 'converted', quantity: g(60), method: 'proportional' });
  });

  it('1 pomme ≈ 75 g de banane', () => {
    expect(
      convertEquivalent(
        fruit,
        rowId('fruit', 'apple-orange-pear'),
        { amount: 1, unit: 'unit' },
        rowId('fruit', 'banana'),
      ),
    ).toMatchObject({ status: 'converted', quantity: g(75), method: 'exact' });
  });
});

describe('Garde-fous', () => {
  it('refuse une unité ou une pesée incompatible', () => {
    expect(
      convertEquivalent(protein, rowId('protein', 'meat'), g(150), rowId('protein', 'poultry')),
    ).toEqual({ status: 'unavailable', reason: 'incompatible-unit' });
    expect(
      convertEquivalent(
        protein,
        rowId('protein', 'meat'),
        { amount: 2, unit: 'unit' },
        rowId('protein', 'eggs'),
      ),
    ).toEqual({ status: 'unavailable', reason: 'incompatible-unit' });
  });

  it('refuse une quantité invalide ou une ligne inconnue', () => {
    expect(referenceQuantity(fat, rowId('fat', 'oil'), g(-10))).toEqual({
      status: 'unavailable',
      reason: 'invalid-quantity',
    });
    expect(convertEquivalent(fat, 'inconnue', g(10), rowId('fat', 'oil'))).toEqual({
      status: 'unavailable',
      reason: 'unknown-row',
    });
  });

  it('accepte zéro', () => {
    expect(convertEquivalent(fat, rowId('fat', 'oil'), g(0), rowId('fat', 'butter'))).toMatchObject(
      { status: 'converted', quantity: g(0) },
    );
  });
});
