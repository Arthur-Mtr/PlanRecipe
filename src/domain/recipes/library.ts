import { convertEquivalent, UNAVAILABLE_REASON_LABELS } from '../equivalences/conversion';
import { normalizeText, sortByName } from '../ingredients/library';
import type {
  EntityId,
  EquivalenceTable,
  Ingredient,
  Quantity,
  Recipe,
  RecipeIngredient,
} from '../models';
import { perPortion, scaleQuantity } from './quantities';

/** Recherche dans le nom, les mots-clés et les ingrédients ; filtre par catégorie ; tri par nom. */
export function filterRecipes(
  recipes: readonly Recipe[],
  query: string,
  category: string | null,
  ingredients: readonly Ingredient[],
): Recipe[] {
  const names = new Map(ingredients.map((i) => [i.id, i.name]));
  const terms = normalizeText(query).split(' ').filter(Boolean);
  return sortByName(
    recipes.filter((recipe) => {
      if (category && recipe.category !== category) return false;
      const haystack = normalizeText(
        [
          recipe.name,
          recipe.description ?? '',
          ...recipe.tags,
          ...recipe.ingredients.map((line) => names.get(line.ingredientId) ?? ''),
        ].join(' '),
      );
      return terms.every((term) => haystack.includes(term));
    }),
  );
}

export function recipeCategories(recipes: readonly Recipe[]): string[] {
  return [...new Set(recipes.map((r) => r.category))].sort((a, b) => a.localeCompare(b, 'fr'));
}

/** Durée affichable en minutes : totale si connue, sinon préparation + cuisson. */
export function recipeDuration(recipe: Recipe): number | undefined {
  if (recipe.totalTimeMinutes) return recipe.totalTimeMinutes;
  const total = (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0);
  return total > 0 ? total : undefined;
}

export interface RecipeErrors {
  name?: string;
  servings?: string;
  ingredients?: string;
}

export function validateRecipe(
  draft: Pick<Recipe, 'name' | 'servings' | 'ingredients'>,
): RecipeErrors {
  const errors: RecipeErrors = {};
  if (!draft.name.trim()) errors.name = 'Indiquez un nom.';
  if (!Number.isInteger(draft.servings) || draft.servings < 1) {
    errors.servings = 'Le nombre de portions doit être un entier positif.';
  }
  if (draft.ingredients.length === 0) errors.ingredients = 'Ajoutez au moins un ingrédient.';
  return errors;
}

/** Copie indépendante : nouveaux identifiants pour la recette et chaque ligne. */
export function duplicateRecipe(recipe: Recipe, createId: () => EntityId, now: string): Recipe {
  return {
    ...recipe,
    id: createId(),
    name: `${recipe.name} (copie)`,
    ingredients: recipe.ingredients.map((line) => ({ ...line, id: createId() })),
    ...(recipe.accompaniments
      ? { accompaniments: recipe.accompaniments.map((side) => ({ ...side, id: createId() })) }
      : {}),
    steps: [...recipe.steps],
    tags: [...recipe.tags],
    createdAt: now,
    updatedAt: now,
  };
}

/** Ingrédients remplaçables : rattachés à au moins une même table d'équivalences. */
export function equivalentIngredients(
  ingredient: Ingredient,
  ingredients: readonly Ingredient[],
): Ingredient[] {
  const tableIds = new Set(ingredient.equivalenceRefs.map((r) => r.tableId));
  return sortByName(
    ingredients.filter(
      (other) =>
        other.id !== ingredient.id && other.equivalenceRefs.some((r) => tableIds.has(r.tableId)),
    ),
  );
}

export type SubstitutionResult =
  | { status: 'converted'; quantity: Quantity | undefined; method: 'exact' | 'proportional' }
  | { status: 'unavailable'; reason: string };

/**
 * Quantité du remplaçant pour une ligne de recette, calculée **par portion** via le moteur
 * d'équivalences (plus de chances de tomber sur une valeur du carnet), puis remultipliée.
 */
export function substituteQuantity(
  line: RecipeIngredient,
  servings: number,
  from: Ingredient,
  to: Ingredient,
  tables: readonly EquivalenceTable[],
): SubstitutionResult {
  if (!line.quantity) return { status: 'converted', quantity: undefined, method: 'exact' };

  for (const fromRef of from.equivalenceRefs) {
    const toRef = to.equivalenceRefs.find((r) => r.tableId === fromRef.tableId);
    const table = tables.find((t) => t.id === fromRef.tableId);
    if (!toRef || !table) continue;

    const result = convertEquivalent(
      table,
      fromRef.rowId,
      perPortion(line.quantity, servings),
      toRef.rowId,
    );
    if (result.status === 'converted') {
      return {
        status: 'converted',
        quantity: scaleQuantity(result.quantity, servings, true),
        method: result.method,
      };
    }
    return { status: 'unavailable', reason: UNAVAILABLE_REASON_LABELS[result.reason] };
  }
  return { status: 'unavailable', reason: 'Aucune équivalence commune entre ces ingrédients.' };
}
