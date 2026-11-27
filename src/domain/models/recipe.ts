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

/** Ce qu'est un accompagnement : un ingrédient précis, ou « au choix » dans une famille du carnet. */
export type AccompanimentTarget =
  { type: 'ingredient'; ingredientId: EntityId } | { type: 'equivalence'; tableId: EntityId };

/**
 * Élément servi avec chaque portion, hors préparation (ex. 1 yaourt nature, 1 portion de fruit
 * au choix). Il compte dans la conformité au programme et alimentera planning et courses.
 */
export interface RecipeAccompaniment {
  id: EntityId;
  label: string;
  target: AccompanimentTarget;
  /** Quantité pour une portion (ex. 125 g, 1 portion). */
  quantityPerPortion: Quantity;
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
  /** À servir avec chaque portion (laitage, fruit…), comptés dans la conformité. */
  accompaniments?: RecipeAccompaniment[];
  /** Remarque libre sur le service (ex. « le parmesan remplace le laitage »). */
  servingNotes?: string;
  storageNotes?: string;
  tags: string[];
}
