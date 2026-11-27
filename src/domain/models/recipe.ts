import type { BaseEntity, EntityId } from './common';
import type { Quantity } from './quantity';

/**
 * - `main` : ingrédient principal, ajustable selon les portions du programme.
 * - `secondary` : épices, condiments… quantité conservée telle quelle.
 */
export type RecipeIngredientRole = 'main' | 'secondary';

export interface RecipeIngredient {
  id: EntityId;
  ingredientId: EntityId;
  quantity: Quantity;
  role: RecipeIngredientRole;
  optional: boolean;
  notes?: string;
}

export interface Recipe extends BaseEntity {
  name: string;
  description?: string;
  /** Référence vers une image stockée localement, facultative. */
  imageId?: EntityId;
  category: string;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  servings: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  storageNotes?: string;
  tags: string[];
}
