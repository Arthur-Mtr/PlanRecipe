import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { isValidQuantity } from '@/domain/calculations/quantity';
import { openAppStorage, runSeeds } from '@/services/storage';
import { EQUIVALENCE_TABLES } from './equivalence-tables';
import { SEEDS } from './index';
import { SEED_INGREDIENTS } from './ingredients';
import { PDM6_PLAN, PDM6_SLOT_IDS } from './pdm6-plan';
import { NOTEBOOK_RECIPES, REMOVED_RECIPE_IDS } from './recipes';
import { NOTEBOOK_ROTATION } from './rotation';
import { STARTER_INGREDIENTS } from './starter-ingredients';

describe('Carnet de recettes', () => {
  const ingredientsById = new Map(
    [...SEED_INGREDIENTS, ...STARTER_INGREDIENTS].map((i) => [i.id, i]),
  );

  it('contient les quatre recettes, en 2 portions', () => {
    expect(NOTEBOOK_RECIPES.map((r) => r.name)).toHaveLength(4);
    expect(NOTEBOOK_RECIPES.every((r) => r.servings === 2)).toBe(true);
  });

  it.each(NOTEBOOK_RECIPES.map((r) => [r.name, r] as const))(
    '%s : ingrédients existants, unités autorisées, identifiants uniques',
    (_name, recipe) => {
      expect(new Set(recipe.ingredients.map((l) => l.id)).size).toBe(recipe.ingredients.length);
      for (const line of recipe.ingredients) {
        const ingredient = ingredientsById.get(line.ingredientId);
        expect(ingredient, line.ingredientId).toBeDefined();
        if (line.quantity) {
          expect(isValidQuantity(line.quantity)).toBe(true);
          expect(ingredient?.allowedUnits, ingredient?.name).toContain(line.quantity.unit);
        }
      }
      for (const side of recipe.accompaniments ?? []) {
        const target = side.target;
        if (target.type === 'ingredient') {
          const ingredient = ingredientsById.get(target.ingredientId);
          expect(ingredient, side.label).toBeDefined();
          expect(ingredient?.allowedUnits).toContain(side.quantityPerPortion.unit);
        } else {
          expect(EQUIVALENCE_TABLES.some((t) => t.id === target.tableId)).toBe(true);
        }
      }
    },
  );
});

const tablesById = new Map(EQUIVALENCE_TABLES.map((t) => [t.id, t]));
const ingredientIds = new Set(SEED_INGREDIENTS.map((i) => i.id));
const ALL_INGREDIENTS = [...SEED_INGREDIENTS, ...STARTER_INGREDIENTS];

describe('Ingrédients de départ', () => {
  it('ont des identifiants et des noms uniques', () => {
    expect(new Set(ALL_INGREDIENTS.map((i) => i.id)).size).toBe(ALL_INGREDIENTS.length);
    expect(new Set(ALL_INGREDIENTS.map((i) => i.name.toLowerCase())).size).toBe(
      ALL_INGREDIENTS.length,
    );
  });

  it.each(ALL_INGREDIENTS.map((i) => [i.name, i] as const))(
    '%s : unité par défaut autorisée et équivalence cohérente (unité, pesée)',
    (_name, ingredient) => {
      expect(ingredient.allowedUnits).toContain(ingredient.defaultUnit);
      for (const ref of ingredient.equivalenceRefs) {
        const value = tablesById.get(ref.tableId)?.rows.find((r) => r.id === ref.rowId)?.values[0];
        expect(value, 'ligne introuvable').toBeDefined();
        expect(ingredient.allowedUnits).toContain(value?.unit);
        expect(value?.state ?? 'notApplicable').toBe(ingredient.referenceState ?? 'notApplicable');
      }
    },
  );
});

describe('Tables d’équivalences', () => {
  it.each(EQUIVALENCE_TABLES.map((t) => [t.name, t] as const))(
    '%s : chaque ligne a une valeur valide par référence',
    (_name, table) => {
      for (const row of table.rows) {
        expect(row.values, row.label).toHaveLength(table.references.length);
        expect(row.values.every(isValidQuantity), row.label).toBe(true);
      }
    },
  );

  it('a des identifiants de lignes uniques', () => {
    const ids = EQUIVALENCE_TABLES.flatMap((t) => t.rows.map((r) => r.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('transcrit les repères clés du carnet', () => {
    const carbs = tablesById.get('seed:equivalence:carbohydrate');
    const cooked = carbs?.rows.find((r) => r.label === 'Féculents cuits');
    expect(cooked?.values.map((v) => v.amount)).toEqual([90, 120, 150, 180]);
    const fat = tablesById.get('seed:equivalence:fat');
    expect(fat?.rows.find((r) => r.label === 'Huile')?.values).toEqual([{ amount: 10, unit: 'g' }]);
  });
});

describe('Programme PDM6', () => {
  it('contient les cinq créneaux dans l’ordre', () => {
    expect(PDM6_PLAN.slots.map((s) => [s.name, s.mode, s.indicativeTime])).toEqual([
      ['Petit-déjeuner', 'fixed', '08:00'],
      ['Déjeuner', 'variable', '12:30'],
      ['Collation', 'fixed', '16:30'],
      ['Dîner', 'variable', '20:00'],
      ['Collation supplémentaire', 'fixed', '22:00'],
    ]);
  });

  it('applique la règle des matières grasses au déjeuner et au dîner', () => {
    expect(PDM6_PLAN.fatPortionsRule).toMatchObject({
      enabled: true,
      portionsPerMeal: 3,
      appliesToSlotIds: [PDM6_SLOT_IDS.lunch, PDM6_SLOT_IDS.dinner],
    });
    expect(ingredientIds.has(PDM6_PLAN.fatPortionsRule.defaultSourceIngredientId ?? '')).toBe(true);
  });

  it('ne référence que des tables, lignes, ingrédients et composants existants', () => {
    const componentIds = PDM6_PLAN.slots.flatMap((s) => s.components.map((c) => c.id));
    expect(new Set(componentIds).size).toBe(componentIds.length);

    for (const slot of PDM6_PLAN.slots) {
      for (const component of slot.components) {
        const { target } = component;
        if (target.type === 'ingredient') {
          expect(ingredientIds.has(target.ingredientId), component.label).toBe(true);
        }
        if (target.type === 'equivalence') {
          const table = tablesById.get(target.tableId);
          expect(table, component.label).toBeDefined();
          if (target.rowId) {
            expect(
              table?.rows.some((r) => r.id === target.rowId),
              component.label,
            ).toBe(true);
          }
        }
        if (component.substitutesComponentId) {
          expect(slot.components.some((c) => c.id === component.substitutesComponentId)).toBe(true);
        }
        if (component.spec) expect(isValidQuantity(component.spec.quantity)).toBe(true);
      }
    }
  });

  it('rattache les ingrédients à des lignes d’équivalence existantes', () => {
    for (const ingredient of SEED_INGREDIENTS) {
      for (const ref of ingredient.equivalenceRefs) {
        expect(tablesById.get(ref.tableId)?.rows.some((r) => r.id === ref.rowId)).toBe(true);
      }
    }
  });
});

describe('Application des seeds', () => {
  it('charge le programme au premier lancement sans écraser les modifications ensuite', async () => {
    const storage = await openAppStorage('test-seeds-pdm6');
    await runSeeds(storage, SEEDS);
    expect(await storage.nutritionPlans.getAll()).toHaveLength(1);
    expect(await storage.equivalenceTables.getAll()).toHaveLength(5);

    // Toute modification par l'utilisateur met à jour `updatedAt` (cf. useNutritionPlan.save).
    await storage.nutritionPlans.put({
      ...PDM6_PLAN,
      name: 'PDM6 modifié',
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
    await runSeeds(
      storage,
      SEEDS.map((seed) => ({ ...seed, version: seed.version + 1 })),
    );
    expect((await storage.nutritionPlans.getById(PDM6_PLAN.id))?.name).toBe('PDM6 modifié');
  });
});

describe('Révision des recettes (2026-12-05)', () => {
  it('retire les recettes supprimées si intactes, conserve celles modifiées, actualise les autres', async () => {
    const storage = await openAppStorage('test-seeds-revision');
    await runSeeds(storage, SEEDS);
    const [removedIntact, removedEdited] = REMOVED_RECIPE_IDS;
    const [template] = NOTEBOOK_RECIPES;
    if (!removedIntact || !removedEdited || !template) throw new Error('données absentes');
    const old = { ...template, name: 'Ancienne recette' };
    await storage.recipes.putMany([
      { ...old, id: removedIntact },
      { ...old, id: removedEdited, updatedAt: '2026-12-01T10:00:00.000Z' },
      { ...old, id: template.id }, // ancienne version intacte d'une recette conservée
    ]);

    await runSeeds(
      storage,
      SEEDS.map((seed) => ({ ...seed, version: seed.version + 1 })),
    );
    expect(await storage.recipes.getById(removedIntact)).toBeUndefined();
    expect(await storage.recipes.getById(removedEdited)).toBeDefined();
    expect((await storage.recipes.getById(template.id))?.name).toBe(template.name);
  });

  it('ne contient plus de persil, ni de fréquence hebdomadaire fixe', () => {
    const parsley = STARTER_INGREDIENTS.find((i) => i.name === 'Persil')?.id;
    for (const recipe of NOTEBOOK_RECIPES) {
      expect(
        recipe.ingredients.some((l) => l.ingredientId === parsley),
        recipe.name,
      ).toBe(false);
    }
    expect(NOTEBOOK_ROTATION).toEqual([]);
  });
});
