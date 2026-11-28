import { RECIPE_IDS } from './recipes';

/**
 * Rotation hebdomadaire du carnet de recettes (docs/reference/carnet-de-recettes.md) :
 * chaque recette fait 2 portions, le dîner d'un jour et le déjeuner du lendemain.
 * Jours au format JavaScript : 0 = dimanche, 1 = lundi… 6 = samedi.
 */
export interface RotationEntry {
  recipeId: string;
  dinnerWeekday: number;
  lunchWeekday: number;
}

export const NOTEBOOK_ROTATION: readonly RotationEntry[] = [
  { recipeId: RECIPE_IDS.chickenMushrooms, dinnerWeekday: 0, lunchWeekday: 1 },
  { recipeId: RECIPE_IDS.bolognese, dinnerWeekday: 1, lunchWeekday: 2 },
  { recipeId: RECIPE_IDS.salmonTeriyaki, dinnerWeekday: 2, lunchWeekday: 3 },
  { recipeId: RECIPE_IDS.fajitas, dinnerWeekday: 3, lunchWeekday: 4 },
  { recipeId: RECIPE_IDS.curry, dinnerWeekday: 4, lunchWeekday: 5 },
  { recipeId: RECIPE_IDS.cod, dinnerWeekday: 5, lunchWeekday: 6 },
];
