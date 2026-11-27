import type { BaseEntity, EntityId } from './common';
import type { IngredientCategory } from './ingredient';
import type { QuantitySpec } from './quantity';

/**
 * - `fixed` : ingrédients prédéfinis (petit-déjeuner, collations).
 * - `variable` : une recette compatible est choisie dans le planning (déjeuner, dîner).
 */
export type MealSlotMode = 'fixed' | 'variable';

/** Ce que désigne un composant de créneau alimentaire. */
export type MealComponentTarget =
  | { type: 'ingredient'; ingredientId: EntityId }
  | { type: 'equivalence'; tableId: EntityId; rowId?: EntityId }
  /** Une catégorie d'ingrédients sans table d'équivalences (ex. légumes). */
  | { type: 'category'; category: IngredientCategory }
  | { type: 'free'; description: string };

export interface MealComponent {
  id: EntityId;
  label: string;
  target: MealComponentTarget;
  /** Absent = « selon la préparation » (ex. eau, lait végétal, arômes). */
  spec?: QuantitySpec;
  /** Ce composant peut remplacer une partie d'un autre composant (ex. pain non blanc / féculents). */
  substitutesComponentId?: EntityId;
  notes?: string;
}

export interface MealSlot {
  id: EntityId;
  name: string;
  order: number;
  mode: MealSlotMode;
  /** Pour les repas fixes : ajout automatique au planning. */
  autoAddToPlanner: boolean;
  /** Heure indicative `HH:mm`, utile au dashboard pour déterminer le prochain repas. */
  indicativeTime?: string;
  components: MealComponent[];
}

/**
 * Règle des matières grasses (validée le 2026-11-27) : `portionsPerMeal` portions par repas
 * concerné. Les matières grasses de la recette comptent (via la table lipidique) ; s'il en
 * manque, la source par défaut complète, et ce complément est ajouté aux courses.
 */
export interface FatPortionsRule {
  enabled: boolean;
  portionsPerMeal: number;
  /** Créneaux concernés (par défaut : déjeuner et dîner). */
  appliesToSlotIds: EntityId[];
  /** Ingrédient utilisé pour compléter les portions manquantes (par défaut : huile d'olive). */
  defaultSourceIngredientId?: EntityId;
}

export interface NutritionPlan extends BaseEntity {
  name: string;
  description?: string;
  isActive: boolean;
  slots: MealSlot[];
  fatPortionsRule: FatPortionsRule;
  recommendations: string[];
}
