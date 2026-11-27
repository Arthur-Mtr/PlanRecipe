import { formatQuantity } from '@/domain/formatting/quantity';
import type { Ingredient } from '@/domain/models';
import type { NutritionPlanReferences } from './useNutritionPlan';

export interface FatSource {
  ingredient: Ingredient;
  /** Quantité d'une portion selon la table lipidique, ex. « 10 g ». */
  perPortion: string;
}

/** Ingrédients rattachés à la table des équivalences lipidiques, avec la quantité d'une portion. */
export function fatSourceIngredients({
  ingredients,
  tables,
}: NutritionPlanReferences): FatSource[] {
  const fatTable = tables.find((t) => t.family === 'fat');
  if (!fatTable) return [];

  return ingredients.flatMap((ingredient) => {
    const ref = ingredient.equivalenceRefs.find((r) => r.tableId === fatTable.id);
    const value = ref && fatTable.rows.find((r) => r.id === ref.rowId)?.values[0];
    return value ? [{ ingredient, perPortion: formatQuantity(value) }] : [];
  });
}
