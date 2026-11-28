import { scaleQuantity } from '../recipes/quantities';
import type { EntityId, PlannedMealItem, Recipe } from '../models';
import { recipeMealItems, type PlanningContext } from '../meal-planner/meals';

/** Recette choisie par l'utilisateur pour ses courses, avec le nombre de portions voulu. */
export interface SelectedRecipe {
  recipeId: EntityId;
  portions: number;
}

export const MAX_PORTIONS = 99;

export function clampPortions(value: number): number {
  return Math.min(MAX_PORTIONS, Math.max(1, Math.round(value)));
}

/** Ajoute la recette (portions de la recette par défaut) ou la retire si elle est déjà choisie. */
export function toggleSelection(
  selection: readonly SelectedRecipe[],
  recipe: Pick<Recipe, 'id' | 'servings'>,
): SelectedRecipe[] {
  return selection.some((s) => s.recipeId === recipe.id)
    ? selection.filter((s) => s.recipeId !== recipe.id)
    : [...selection, { recipeId: recipe.id, portions: clampPortions(recipe.servings) }];
}

export function setPortions(
  selection: readonly SelectedRecipe[],
  recipeId: EntityId,
  portions: number,
): SelectedRecipe[] {
  return selection.map((s) =>
    s.recipeId === recipeId ? { ...s, portions: clampPortions(portions) } : s,
  );
}

/**
 * Ingrédients des recettes choisies, pour le nombre de portions voulu : même base que le
 * planning (une portion = recette entière ÷ portions, plus desserts et compléments du programme).
 * Les recettes supprimées sont ignorées.
 */
export function selectionToNeeds(
  selection: readonly SelectedRecipe[],
  recipes: readonly Recipe[],
  context: PlanningContext,
  createId: () => EntityId,
): { items: PlannedMealItem[] }[] {
  return selection.flatMap((chosen) => {
    const recipe = recipes.find((r) => r.id === chosen.recipeId);
    if (!recipe) return [];
    const items = recipeMealItems(recipe, context, createId).map((item) =>
      item.quantity ? { ...item, quantity: scaleQuantity(item.quantity, chosen.portions) } : item,
    );
    return [{ items }];
  });
}
