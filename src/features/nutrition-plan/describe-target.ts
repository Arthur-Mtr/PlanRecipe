import type { MealComponentTarget } from '@/domain/models';
import type { NutritionPlanReferences } from './useNutritionPlan';

/** Décrit en clair ce à quoi un composant est rattaché (ingrédient, équivalence, saisie libre). */
export function describeTarget(
  target: MealComponentTarget,
  { ingredients, tables }: NutritionPlanReferences,
): string {
  switch (target.type) {
    case 'ingredient':
      return `Ingrédient : ${ingredients.find((i) => i.id === target.ingredientId)?.name ?? 'introuvable'}`;
    case 'equivalence': {
      const table = tables.find((t) => t.id === target.tableId);
      if (!table) return 'Équivalence introuvable';
      const row = target.rowId ? table.rows.find((r) => r.id === target.rowId) : undefined;
      return row ? `${table.name} — référence : ${row.label}` : table.name;
    }
    case 'free':
      return 'Saisie libre';
  }
}
