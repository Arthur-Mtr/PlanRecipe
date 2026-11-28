import type { BaseEntity, EntityId, IsoDate } from './common';
import type { Quantity } from './quantity';

/**
 * Ligne d'un repas planifié. Les noms et quantités sont copiés (instantané) au moment
 * de la planification : modifier une recette ou le programme n'altère pas l'historique.
 */
export interface PlannedMealItem {
  id: EntityId;
  ingredientId: EntityId;
  ingredientNameSnapshot: string;
  /** Quantité pour ce repas (une portion). Absente = « selon les goûts ». */
  quantity?: Quantity;
  optional: boolean;
}

export type PlannedMealSource = 'fixed-slot' | 'recipe' | 'manual';

export interface PlannedMeal extends BaseEntity {
  date: IsoDate;
  slotId: EntityId;
  slotNameSnapshot: string;
  source: PlannedMealSource;
  recipeId?: EntityId;
  recipeNameSnapshot?: string;
  /** Programme alimentaire en vigueur lors de la planification. */
  nutritionPlanId: EntityId;
  items: PlannedMealItem[];
  /** Vrai si les quantités ont été modifiées manuellement pour ce repas. */
  manuallyAdjusted: boolean;
}
