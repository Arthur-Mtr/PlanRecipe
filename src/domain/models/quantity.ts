/**
 * Unités de mesure supportées.
 * - `g` / `ml` : grandeurs physiques.
 * - `unit` : pièce (1 œuf, 1 pomme, 6 huîtres).
 * - `portion` : portion d'équivalence définie par le programme (ex. « une portion de fruit »).
 * - `tbsp` : cuillère à soupe (ex. sauce dans les équivalences lipidiques).
 * - `tsp` : cuillère à café (épices).
 * - `pinch` : pincée (épices).
 *
 * Aucune conversion entre ces unités n'est faite sans règle explicite.
 */
export const UNITS = ['g', 'ml', 'unit', 'portion', 'tbsp', 'tsp', 'pinch'] as const;
export type Unit = (typeof UNITS)[number];

/** État de pesée d'un aliment. `notApplicable` pour les aliments sans distinction cru/cuit. */
export const PREPARATION_STATES = ['raw', 'cooked', 'notApplicable'] as const;
export type PreparationState = (typeof PREPARATION_STATES)[number];

/** Quantité mesurée. Le montant doit être un nombre fini, positif ou nul. */
export interface Quantity {
  amount: number;
  unit: Unit;
  /** État de pesée. Deux quantités d'états différents ne sont jamais additionnées. */
  state?: PreparationState;
}

/**
 * Nature d'une quantité prescrite :
 * - `exact` : quantité fixe (50 g de gainer).
 * - `minimum` : quantité minimale (100 g de légumes minimum).
 * - `approximate` : repère approximatif (environ 150 g de viande).
 * - `maximum` : plafond (pain non blanc : au plus la quantité de féculents prévue).
 */
export const QUANTITY_KINDS = ['exact', 'minimum', 'approximate', 'maximum'] as const;
export type QuantityKind = (typeof QUANTITY_KINDS)[number];

/** Quantité prescrite par le programme alimentaire ou une recette. */
export interface QuantitySpec {
  quantity: Quantity;
  kind: QuantityKind;
  optional: boolean;
}
