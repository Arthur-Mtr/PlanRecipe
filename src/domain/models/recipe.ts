import type { BaseEntity, EntityId } from './common';
import type { Quantity } from './quantity';

/**
 * - `main` : ingrédient principal, ajustable selon les portions du programme.
 * - `secondary` : épices, condiments, aromates… quantité conservée telle quelle.
 */
export type RecipeIngredientRole = 'main' | 'secondary';

export interface RecipeIngredient {
  id: EntityId;
  ingredientId: EntityId;
  /** Quantité pour toute la recette (`servings` portions). Absente = « selon les goûts ». */
  quantity?: Quantity;
  role: RecipeIngredientRole;
  optional: boolean;
  notes?: string;
}

export interface Recipe extends BaseEntity {
  name: string;
  description?: string;
  /** Référence vers une image stockée localement, facultative (non utilisée en V1). */
  imageId?: EntityId;
  category: string;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  /** Durée totale, quand le détail préparation / cuisson n'est pas connu. */
  totalTimeMinutes?: number;
  servings: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  /** À servir avec chaque repas (ex. « 1 yaourt nature et 1 portion de fruit »). */
  servingNotes?: string;
  storageNotes?: string;
  tags: string[];
}
