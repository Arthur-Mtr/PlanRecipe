import { describe, expect, it } from 'vitest';
import {
  EQUIVALENCE_TABLES,
  GENERIC_FRUIT_INGREDIENT_ID,
  NOTEBOOK_RECIPES,
  NOTEBOOK_ROTATION,
  PDM6_PLAN,
  SEED_INGREDIENTS,
  STARTER_INGREDIENTS,
} from '@/data/seeds';
import { seedId } from '@/utils/id';
import {
  addDays,
  datesBetween,
  defaultShoppingPeriod,
  formatPeriod,
  startOfWeek,
  weekday,
} from '../meal-planner/dates';
import {
  createRecipeMeal,
  emptyRecipeSlots,
  fixedMealItems,
  mealsForPeriod,
  recipeMealItems,
  rotationAssignments,
  type PlanningContext,
} from '../meal-planner/meals';
import type { PlannedMeal } from '../models';
import {
  aggregateNeeds,
  buildShoppingLines,
  formatShoppingQuantity,
  groupByCategory,
  shoppingProgress,
} from './shopping-list';

const ingredients = [...SEED_INGREDIENTS, ...STARTER_INGREDIENTS];
const context: PlanningContext = {
  ingredients,
  tables: EQUIVALENCE_TABLES,
  plan: PDM6_PLAN,
  genericFruitId: GENERIC_FRUIT_INGREDIENT_ID,
};
let counter = 0;
const createId = () => `id-${String(++counter)}`;
const START = '2026-11-29'; // dimanche
const END = '2026-12-05'; // samedi

/** Semaine de rotation du carnet : dîner du dimanche → déjeuner du samedi. */
function rotationWeek(): PlannedMeal[] {
  return rotationAssignments(
    emptyRecipeSlots(START, END, [], PDM6_PLAN),
    PDM6_PLAN,
    NOTEBOOK_ROTATION,
    NOTEBOOK_RECIPES,
  ).map(({ date, slot, recipe }) =>
    createRecipeMeal({ date, slot, recipe, plan: PDM6_PLAN, context, createId, now: 'now' }),
  );
}

function shoppingFor(planned: PlannedMeal[]) {
  const needs = aggregateNeeds(mealsForPeriod(START, END, planned, context));
  return buildShoppingLines(needs, ingredients, [], undefined);
}

describe('Dates', () => {
  it('calcule les semaines (lundi) et la période de courses (dimanche → samedi)', () => {
    expect(startOfWeek('2026-11-28')).toBe('2026-11-23');
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30');
    expect(weekday(START)).toBe(0);
    expect(defaultShoppingPeriod('2026-11-28')).toEqual({ start: START, end: END });
    expect(defaultShoppingPeriod('2026-11-29')).toEqual({ start: START, end: END });
    expect(datesBetween(START, END)).toHaveLength(7);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(formatPeriod(START, END)).toBe('du dim. 29 nov. au sam. 5 déc.');
  });
});

describe('Planning', () => {
  it('fige les ingrédients d’une portion de recette, dessert compris', () => {
    const recipe = NOTEBOOK_RECIPES[0];
    if (!recipe) throw new Error('recette absente');
    const items = recipeMealItems(recipe, context, createId);
    const byName = (name: string) => items.find((i) => i.ingredientNameSnapshot === name);
    expect(byName('Blanc de poulet')?.quantity).toEqual({ amount: 150, unit: 'g', state: 'raw' });
    expect(byName('Oignons')?.quantity).toEqual({ amount: 50, unit: 'g' });
    expect(byName('Sel')?.quantity).toBeUndefined();
    expect(byName('Yaourts nature')?.quantity).toEqual({ amount: 125, unit: 'g' });
    expect(byName('Fruits')?.quantity).toEqual({ amount: 1, unit: 'portion' });
  });

  it('déduit les repas fixes du programme (l’eau ne s’achète pas)', () => {
    const breakfast = PDM6_PLAN.slots[0];
    if (!breakfast) throw new Error('créneau absent');
    expect(fixedMealItems(breakfast, context).map((i) => i.ingredientNameSnapshot)).toEqual([
      'Fruits',
      'Gainer (poudre)',
      'Oléagineux',
    ]);
  });

  it('applique la rotation : 12 repas du dîner du dimanche au déjeuner du samedi', () => {
    const planned = rotationWeek();
    expect(planned).toHaveLength(12);
    expect(planned.find((m) => m.date === START)?.recipeNameSnapshot).toBe(
      'Poulet à la crème et aux champignons',
    );
    expect(planned.filter((m) => m.date === '2026-11-30').map((m) => m.recipeNameSnapshot)).toEqual(
      ['Poulet à la crème et aux champignons', 'Pâtes à la bolognaise'],
    );
    // Repas libres : déjeuner du dimanche et dîner du samedi.
    const empty = emptyRecipeSlots(START, END, planned, PDM6_PLAN);
    expect(empty.map((e) => `${e.date} ${e.slot.name}`)).toEqual([
      '2026-11-29 Déjeuner',
      '2026-12-05 Dîner',
    ]);
  });

  it('ne remplace jamais un repas déjà planifié', () => {
    const planned = rotationWeek();
    expect(
      rotationAssignments(
        emptyRecipeSlots(START, END, planned, PDM6_PLAN),
        PDM6_PLAN,
        NOTEBOOK_ROTATION,
        NOTEBOOK_RECIPES,
      ),
    ).toEqual([]);
  });
});

describe('Liste de courses d’une semaine de rotation', () => {
  it('retrouve la liste de courses type du Product Owner, calculée depuis recettes et programme', () => {
    const lines = shoppingFor(rotationWeek());
    const shown = Object.fromEntries(
      lines.map((l) => [
        l.label,
        l.quantity ? formatShoppingQuantity(l.quantity) : 'selon les goûts',
      ]),
    );
    expect(shown).toMatchObject({
      'Blanc de poulet': '900 g',
      'Bœuf haché 5 % MG': '300 g',
      Saumon: '360 g',
      Cabillaud: '360 g',
      'Riz basmati': '600 g',
      Pâtes: '300 g',
      'Tortillas de blé complet': '300 g',
      'Semoule de blé': '300 g',
      'Pommes de terre': '1,1 kg',
      "Flocons d'avoine": '630 g',
      'Crème de riz': '350 g',
      'Champignons de Paris': '250 g',
      Carottes: '300 g',
      Brocolis: '250 g',
      Courgettes: '200 g',
      'Tomates cerises': '250 g',
      'Pulpe de tomates': '400 g',
      Oignons: '400 g',
      Ail: '12 unités',
      'Gingembre frais': '20 g',
      Fruits: '26 portions',
      Avocat: '140 g',
      'Citron jaune': '1 unité',
      'Citron vert': '1 unité',
      'Fromage blanc 0 %': '1,4 kg',
      'Crème fraîche à 15 % MG': '300 g',
      Parmesan: '30 g',
      'Emmental râpé': '60 g',
      'Yaourts nature': '1 kg',
      Beurre: '20 g',
      "Huile d'olive": '140 g',
      'Huile de sésame': '20 g',
      'Graines de sésame': '30 g',
      Oléagineux: '280 g',
      'Lait de coco à 15 % MG': '120 g',
      'Sauce soja réduite en sel': '30 ml',
      Miel: '20 g',
      Curry: '2 cuillères à café',
      Curcuma: '1 cuillère à café',
      Piment: '1 pincée',
      Sel: 'selon les goûts',
      Poivre: 'selon les goûts',
      'Gainer (poudre)': '700 g',
    });
  });

  it('indique la conversion des pommes de terre (poids cuit → poids cru)', () => {
    const potatoes = shoppingFor(rotationWeek()).find((l) => l.label === 'Pommes de terre');
    expect(potatoes?.quantity).toEqual({ amount: 1098, unit: 'g', state: 'raw' });
    expect(potatoes?.note).toBe('Poids cru estimé, pour 900 g cuit');
  });

  it('regroupe par rayon dans l’ordre du magasin', () => {
    const groups = groupByCategory(shoppingFor(rotationWeek()));
    expect(groups.map((g) => g.category)).toEqual([
      'Viandes et poissons',
      'Féculents et céréales',
      'Légumes',
      'Fruits',
      'Produits laitiers',
      'Matières grasses et oléagineux',
      'Sauces et condiments',
      'Compléments alimentaires',
    ]);
    expect(groups[0]?.lines.map((l) => l.label)).toEqual([
      'Blanc de poulet',
      'Bœuf haché 5 % MG',
      'Cabillaud',
      'Saumon',
    ]);
  });

  it('se recalcule quand le planning change', () => {
    const planned = rotationWeek().filter(
      (m) => m.recipeNameSnapshot !== 'Saumon teriyaki, riz et brocolis',
    );
    const lines = shoppingFor(planned);
    expect(lines.some((l) => l.label === 'Saumon')).toBe(false);
    expect(lines.find((l) => l.label === 'Riz basmati')?.quantity?.amount).toBe(300);
    expect(lines.find((l) => l.label === 'Fruits')?.quantity?.amount).toBe(24);
  });
});

describe('État de la liste (coches, quantités modifiées, ajouts manuels)', () => {
  const needs = aggregateNeeds(mealsForPeriod(START, END, rotationWeek(), context));
  const chickenKey = `${seedId('ingredient', 'chicken-breast')}|g|raw`;

  it('conserve les coches, les quantités modifiées et les ajouts lors du recalcul', () => {
    const lines = buildShoppingLines(needs, ingredients, [], {
      generated: {
        [chickenKey]: {
          checked: true,
          quantityOverride: { amount: 1000, unit: 'g', state: 'raw' },
        },
        'ingrédient-disparu|g|notApplicable': { checked: true },
      },
      manualItems: [{ id: 'm1', label: 'Éponges', shoppingCategory: 'Autres', checked: false }],
    });
    const chicken = lines.find((l) => l.key === chickenKey);
    expect(chicken).toMatchObject({ checked: true, overridden: true });
    expect(chicken?.quantity?.amount).toBe(1000);
    expect(chicken?.computed?.amount).toBe(900);
    expect(lines.find((l) => l.label === 'Éponges')).toMatchObject({ source: 'manual' });
    expect(shoppingProgress(lines)).toEqual({ done: 1, total: lines.length });
  });

  it('déduit le stock compatible, sans quantité négative', () => {
    const now = '';
    const lines = buildShoppingLines(
      needs,
      ingredients,
      [
        {
          id: 'i1',
          ingredientId: seedId('ingredient', 'chicken-breast'),
          quantity: { amount: 200, unit: 'g', state: 'raw' },
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'i2',
          ingredientId: seedId('ingredient', 'honey'),
          quantity: { amount: 500, unit: 'g' },
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'i3',
          ingredientId: seedId('ingredient', 'lemon'),
          quantity: { amount: 300, unit: 'g' }, // incompatible (citron compté à l'unité) : ignoré
          createdAt: now,
          updatedAt: now,
        },
      ],
      undefined,
    );
    const chicken = lines.find((l) => l.label === 'Blanc de poulet');
    expect(chicken?.quantity?.amount).toBe(700);
    expect(chicken?.note).toBe('200 g déjà à la maison');
    expect(lines.find((l) => l.label === 'Miel')).toMatchObject({ covered: true });
    expect(lines.find((l) => l.label === 'Citron jaune')?.quantity?.amount).toBe(1);
    expect(
      groupByCategory(lines)
        .flatMap((g) => g.lines)
        .some((l) => l.label === 'Miel'),
    ).toBe(false);
  });
});
