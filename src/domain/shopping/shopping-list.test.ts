import { describe, expect, it } from 'vitest';
import {
  EQUIVALENCE_TABLES,
  GENERIC_FRUIT_INGREDIENT_ID,
  NOTEBOOK_RECIPES,
  NOTEBOOK_ROTATION,
  RECIPE_IDS,
  PDM6_PLAN,
  SEED_INGREDIENTS,
  STARTER_INGREDIENTS,
} from '@/data/seeds';
import { seedId } from '@/utils/id';
import type { RotationEntry } from '@/data/seeds';
import { selectionToNeeds, toggleSelection, type SelectedRecipe } from './selection';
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

/** Rotation de test (le carnet n'en définit plus) : le mécanisme reste couvert. */
const TEST_ROTATION: readonly RotationEntry[] = [
  { recipeId: RECIPE_IDS.chickenMushrooms, dinnerWeekday: 0, lunchWeekday: 1 },
  { recipeId: RECIPE_IDS.bolognese, dinnerWeekday: 1, lunchWeekday: 2 },
  { recipeId: RECIPE_IDS.fajitas, dinnerWeekday: 3, lunchWeekday: 4 },
  { recipeId: RECIPE_IDS.cod, dinnerWeekday: 5, lunchWeekday: 6 },
];

function rotationWeek(): PlannedMeal[] {
  return rotationAssignments(
    emptyRecipeSlots(START, END, [], PDM6_PLAN),
    PDM6_PLAN,
    TEST_ROTATION,
    NOTEBOOK_RECIPES,
  ).map(({ date, slot, recipe }) =>
    createRecipeMeal({ date, slot, recipe, plan: PDM6_PLAN, context, createId, now: 'now' }),
  );
}

/** Les quatre recettes du carnet choisies, en 2 portions (recette entière). */
function allRecipesSelected(): SelectedRecipe[] {
  return NOTEBOOK_RECIPES.reduce<SelectedRecipe[]>(
    (all, recipe) => toggleSelection(all, recipe),
    [],
  );
}

/** Lignes de courses des recettes choisies (comme l'écran Courses). */
function shoppingForSelection(selection: readonly SelectedRecipe[] = allRecipesSelected()) {
  const needs = aggregateNeeds(selectionToNeeds(selection, NOTEBOOK_RECIPES, context, createId));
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
    // Yaourt : 62,5 g dans la sauce (facultatif) + 62,5 g en dessert = 125 g par portion.
    expect(
      items
        .filter((i) => i.ingredientNameSnapshot === 'Yaourts nature')
        .map((i) => i.quantity?.amount),
    ).toEqual([62.5, 62.5]);
    expect(byName('Crème fraîche à 30 % MG')?.quantity).toEqual({ amount: 30, unit: 'g' });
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

  it('ne définit aucune rotation par défaut (pas de fréquence hebdomadaire fixe)', () => {
    expect(
      rotationAssignments(
        emptyRecipeSlots(START, END, [], PDM6_PLAN),
        PDM6_PLAN,
        NOTEBOOK_ROTATION,
        NOTEBOOK_RECIPES,
      ),
    ).toEqual([]);
  });

  it('applique une rotation fournie : 8 repas, déjeuner et dîner du lendemain', () => {
    const planned = rotationWeek();
    expect(planned).toHaveLength(8);
    expect(planned.find((m) => m.date === START)?.recipeNameSnapshot).toBe(
      'Poulet à la crème et aux champignons',
    );
    expect(planned.filter((m) => m.date === '2026-11-30').map((m) => m.recipeNameSnapshot)).toEqual(
      ['Poulet à la crème et aux champignons', 'Pâtes à la bolognaise'],
    );
  });

  it('ne remplace jamais un repas déjà planifié', () => {
    const planned = rotationWeek();
    expect(
      rotationAssignments(
        emptyRecipeSlots(START, END, planned, PDM6_PLAN),
        PDM6_PLAN,
        TEST_ROTATION,
        NOTEBOOK_RECIPES,
      ),
    ).toEqual([]);
  });
});

describe('Liste de courses des recettes choisies', () => {
  const label = (lines: ReturnType<typeof shoppingForSelection>, name: string) =>
    lines.find((l) => l.label === name);

  it('additionne les ingrédients identiques des quatre recettes (2 portions chacune)', () => {
    const lines = shoppingForSelection();
    const shown = Object.fromEntries(
      lines.map((l) => [
        l.label,
        l.quantity ? formatShoppingQuantity(l.quantity) : 'selon les goûts',
      ]),
    );
    expect(shown).toMatchObject({
      'Blanc de poulet': '600 g', // poulet crème champignons + fajitas
      'Bœuf haché 5 % MG': '300 g',
      Cabillaud: '360 g',
      'Riz basmati': '300 g',
      Pâtes: '300 g',
      'Tortillas de blé complet': '370 g',
      'Pommes de terre': '1,1 kg',
      'Champignons de Paris': '250 g',
      Carottes: '150 g',
      'Tomates cerises': '250 g',
      'Pulpe de tomates': '400 g',
      'Poivron rouge': '150 g',
      'Poivron jaune': '150 g',
      Oignons: '300 g', // 3 recettes × 100 g (pas dans le cabillaud)
      Ail: '8 unités', // 4 recettes × 2 gousses
      Avocat: '140 g',
      'Citron jaune': '2 unités', // fajitas + cabillaud
      Fruits: '8 portions', // 1 par portion, 4 recettes × 2 portions
      'Crème fraîche à 30 % MG': '150 g', // 60 + 30 + 60
      Parmesan: '30 g',
      'Emmental râpé': '60 g',
      'Yaourts nature': '500 g', // 250 g (poulet) + 250 g (cabillaud)
      Beurre: '20 g',
      "Huile d'olive": '100 g', // 20 + 40 + 20 + 20
      Basilic: '1 cuillère à café',
      Origan: '1 cuillère à café',
      Thym: '2 cuillères à café',
      Romarin: '1 cuillère à café',
      Paprika: '2 cuillères à café',
      Cumin: '1 cuillère à café',
      Sel: 'selon les goûts',
      Poivre: 'selon les goûts',
    });
    // Recettes retirées ou ingrédients supprimés des recettes : plus aucune ligne.
    for (const gone of [
      'Saumon',
      'Persil',
      'Piment',
      'Citron vert',
      'Curry',
      'Lait de coco à 15 % MG',
    ]) {
      expect(label(lines, gone), gone).toBeUndefined();
    }
  });

  it('suit le nombre de portions choisi', () => {
    const [chicken] = NOTEBOOK_RECIPES;
    if (!chicken) throw new Error('recette absente');
    const lines = shoppingForSelection([{ recipeId: chicken.id, portions: 4 }]);
    expect(label(lines, 'Blanc de poulet')?.quantity?.amount).toBe(600);
    expect(label(lines, 'Ail')?.quantity?.amount).toBe(4);
    expect(label(lines, 'Fruits')?.quantity?.amount).toBe(4);
    expect(label(lines, 'Bœuf haché 5 % MG')).toBeUndefined();
  });

  it('indique la conversion des pommes de terre (poids cuit → poids cru)', () => {
    const potatoes = label(shoppingForSelection(), 'Pommes de terre');
    expect(potatoes?.quantity).toEqual({ amount: 1098, unit: 'g', state: 'raw' });
    expect(potatoes?.note).toBe('Poids cru estimé, pour 900 g cuit');
  });

  it('regroupe par rayon dans l’ordre du magasin', () => {
    const groups = groupByCategory(shoppingForSelection());
    expect(groups.map((g) => g.category)).toEqual([
      'Viandes et poissons',
      'Féculents et céréales',
      'Légumes',
      'Fruits',
      'Produits laitiers',
      'Matières grasses et oléagineux',
      'Sauces et condiments',
    ]);
    expect(groups[0]?.lines.map((l) => l.label)).toEqual([
      'Blanc de poulet',
      'Bœuf haché 5 % MG',
      'Cabillaud',
    ]);
  });

  it('se recalcule quand on retire une recette', () => {
    const without = allRecipesSelected().filter((s) => s.recipeId !== RECIPE_IDS.cod);
    const lines = shoppingForSelection(without);
    expect(label(lines, 'Cabillaud')).toBeUndefined();
    expect(label(lines, 'Pommes de terre')).toBeUndefined();
    expect(label(lines, 'Yaourts nature')?.quantity?.amount).toBe(250);
    expect(label(lines, 'Fruits')?.quantity?.amount).toBe(6);
  });
});

describe('État de la liste (coches, quantités modifiées, ajouts manuels)', () => {
  const needs = aggregateNeeds(
    selectionToNeeds(allRecipesSelected(), NOTEBOOK_RECIPES, context, createId),
  );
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
    expect(chicken?.computed?.amount).toBe(600);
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
          ingredientId: seedId('ingredient', 'butter'),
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
    expect(chicken?.quantity?.amount).toBe(400);
    expect(chicken?.note).toBe('200 g déjà à la maison');
    expect(lines.find((l) => l.label === 'Beurre')).toMatchObject({ covered: true });
    expect(lines.find((l) => l.label === 'Citron jaune')?.quantity?.amount).toBe(2);
    expect(
      groupByCategory(lines)
        .flatMap((g) => g.lines)
        .some((l) => l.label === 'Beurre'),
    ).toBe(false);
  });
});
