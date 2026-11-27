import type { BaseEntity, EntityId } from './common';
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
  | { type: 'free'; description: string };

export interface MealComponent {
  id: EntityId;
  label: string;
  target: MealComponentTarget;
  spec: QuantitySpec;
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
 * Règle des matières grasses ajoutées. Désactivée tant que son application précise
 * à chaque créneau n'a pas été validée par le Product Owner.
 */
export interface FatPortionsRule {
  enabled: boolean;
  portionsPerMeal: number;
  /** Créneaux concernés. Vide tant que non validé. */
  appliesToSlotIds: EntityId[];
}

export interface NutritionPlan extends BaseEntity {
  name: string;
  description?: string;
  isActive: boolean;
  slots: MealSlot[];
  fatPortionsRule: FatPortionsRule;
  recommendations: string[];
}
