import type { BaseEntity, EntityId } from './common';
import type { Quantity } from './quantity';

/**
 * Famille d'équivalences du carnet diététique.
 * Ces familles sont des repères alimentaires approximatifs, pas une composition réelle
 * en macronutriments.
 */
export const EQUIVALENCE_FAMILIES = ['protein', 'carbohydrate', 'fat', 'dairy', 'fruit'] as const;
export type EquivalenceFamily = (typeof EQUIVALENCE_FAMILIES)[number];

/**
 * Table d'équivalences. Chaque colonne de référence (`references`) correspond à une quantité
 * de l'aliment de référence (ex. 50 / 100 / 150 g de viande). Chaque ligne donne, pour chaque
 * colonne, la quantité équivalente d'un autre aliment.
 *
 * Les tables à une seule portion (lipides, laitiers, fruits) ont une unique référence
 * `{ amount: 1, unit: 'portion' }`.
 */
export interface EquivalenceTable extends BaseEntity {
  family: EquivalenceFamily;
  name: string;
  references: Quantity[];
  rows: EquivalenceRow[];
  notes?: string;
}

export interface EquivalenceRow {
  id: EntityId;
  label: string;
  /** Valeurs alignées sur `EquivalenceTable.references` (même longueur, même ordre). */
  values: Quantity[];
  notes?: string;
}
