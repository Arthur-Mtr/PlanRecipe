import type { BaseEntity, EntityId } from './common';
import type { NutritionFactsPer100g } from './nutrition';
import type { PreparationState, Unit } from './quantity';

export const INGREDIENT_CATEGORIES = [
  'meat-poultry',
  'fish-seafood',
  'eggs',
  'starches',
  'legumes',
  'vegetables',
  'fruits',
  'dairy',
  'fats',
  'nuts-seeds',
  'spices-condiments',
  'supplements',
  'other',
] as const;
export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number];

export interface EquivalenceRowRef {
  tableId: EntityId;
  rowId: EntityId;
}

/**
 * Règle d'achat validée par le Product Owner : la quantité calculée dans un état (ex. poids cuit
 * des pommes de terre) est convertie dans l'état d'achat (poids cru) par un facteur approximatif.
 */
export interface PurchaseConversion {
  from: PreparationState;
  to: PreparationState;
  factor: number;
}

export interface Ingredient extends BaseEntity {
  name: string;
  category: IngredientCategory;
  /** Unités dans lesquelles l'ingrédient peut être exprimé. */
  allowedUnits: Unit[];
  defaultUnit: Unit;
  /** État de pesée de référence, quand pertinent (féculents pesés crus, etc.). */
  referenceState?: PreparationState;
  /**
   * Lignes de tables d'équivalences auxquelles l'ingrédient est rattaché.
   * Un aliment peut appartenir à plusieurs familles d'équivalences.
   */
  equivalenceRefs: EquivalenceRowRef[];
  /** Rayon de la liste de courses. Par défaut, dérivé de la catégorie. */
  shoppingCategory?: string;
  /** Conversion appliquée dans la liste de courses (ex. cuit → cru). */
  purchaseConversion?: PurchaseConversion;
  nutritionPer100g?: NutritionFactsPer100g;
  notes?: string;
}
