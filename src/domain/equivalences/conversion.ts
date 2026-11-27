import { areCompatible, isValidQuantity } from '../calculations/quantity';
import type { EntityId, EquivalenceRow, EquivalenceTable, Quantity } from '../models';

/**
 * Moteur d'équivalences (docs/functional-specifications.md § 3).
 *
 * Une conversion passe par la colonne de référence de la table :
 *   quantité de la ligne source → quantité de référence → quantité de la ligne cible.
 *
 * Règles validées :
 * - une valeur présente dans le tableau est utilisée telle quelle (`exact`) ;
 * - hors des colonnes du tableau, une conversion proportionnelle n'est faite que si la ligne
 *   a un rapport constant avec la référence sur toutes les colonnes (`proportional`) ;
 * - sinon, aucune extrapolation n'est inventée (`unavailable`).
 * Les unités et états de pesée doivent correspondre exactement : pas de conversion implicite.
 *
 * Ces résultats restent des repères approximatifs, pas des égalités nutritionnelles.
 */

export type ConversionMethod = 'exact' | 'proportional';

export type ConversionResult =
  | { status: 'converted'; quantity: Quantity; method: ConversionMethod; reference: Quantity }
  | { status: 'unavailable'; reason: UnavailableReason };

export type UnavailableReason =
  'invalid-quantity' | 'unknown-row' | 'incompatible-unit' | 'not-in-table';

type Step = { quantity: Quantity; method: ConversionMethod } | { reason: UnavailableReason };

const EPSILON = 1e-9;

function round(amount: number): number {
  return Math.round(amount * 1000) / 1000;
}

function sameAmount(a: number, b: number): boolean {
  return Math.abs(a - b) < EPSILON;
}

function withAmount(template: Quantity, amount: number): Quantity {
  const result: Quantity = { amount: round(amount), unit: template.unit };
  if (template.state !== undefined) result.state = template.state;
  return result;
}

/**
 * Rapport constant valeur / référence sur toutes les colonnes, ou `null` s'il n'existe pas
 * (unités ou états hétérogènes dans la ligne, rapports différents d'une colonne à l'autre).
 */
export function proportionalRatio(table: EquivalenceTable, row: EquivalenceRow): number | null {
  const first = row.values[0];
  const firstRef = table.references[0];
  if (!first || !firstRef || firstRef.amount === 0) return null;

  const ratio = first.amount / firstRef.amount;
  const consistent = row.values.every((value, index) => {
    const reference = table.references[index];
    return (
      reference !== undefined &&
      reference.amount !== 0 &&
      areCompatible(value, first) &&
      sameAmount(value.amount / reference.amount, ratio)
    );
  });
  return consistent ? ratio : null;
}

export function findRow(table: EquivalenceTable, rowId: EntityId): EquivalenceRow | undefined {
  return table.rows.find((row) => row.id === rowId);
}

/** Quantité d'une ligne → quantité de référence de la table. */
function toReference(table: EquivalenceTable, row: EquivalenceRow, quantity: Quantity): Step {
  const template = row.values[0];
  if (!template || !areCompatible(quantity, template)) return { reason: 'incompatible-unit' };

  const column = row.values.findIndex(
    (value) => areCompatible(value, quantity) && sameAmount(value.amount, quantity.amount),
  );
  const reference = table.references[column];
  if (column >= 0 && reference) return { quantity: reference, method: 'exact' };

  const ratio = proportionalRatio(table, row);
  const firstRef = table.references[0];
  if (ratio === null || ratio === 0 || !firstRef) return { reason: 'not-in-table' };
  return { quantity: withAmount(firstRef, quantity.amount / ratio), method: 'proportional' };
}

/** Quantité de référence → quantité d'une ligne. */
function fromReference(table: EquivalenceTable, row: EquivalenceRow, reference: Quantity): Step {
  const column = table.references.findIndex((ref) => sameAmount(ref.amount, reference.amount));
  const value = row.values[column];
  if (column >= 0 && value) return { quantity: value, method: 'exact' };

  const ratio = proportionalRatio(table, row);
  const template = row.values[0];
  if (ratio === null || !template) return { reason: 'not-in-table' };
  return { quantity: withAmount(template, reference.amount * ratio), method: 'proportional' };
}

/** Quantité de référence correspondant à une quantité d'une ligne (ex. 30 g d'huile → 3 portions). */
export function referenceQuantity(
  table: EquivalenceTable,
  rowId: EntityId,
  quantity: Quantity,
): ConversionResult {
  if (!isValidQuantity(quantity)) return { status: 'unavailable', reason: 'invalid-quantity' };
  const row = findRow(table, rowId);
  if (!row) return { status: 'unavailable', reason: 'unknown-row' };

  const step = toReference(table, row, quantity);
  if ('reason' in step) return { status: 'unavailable', reason: step.reason };
  return {
    status: 'converted',
    quantity: step.quantity,
    method: step.method,
    reference: step.quantity,
  };
}

/** Quantité équivalente d'une ligne cible pour une quantité donnée d'une ligne source. */
export function convertEquivalent(
  table: EquivalenceTable,
  fromRowId: EntityId,
  quantity: Quantity,
  toRowId: EntityId,
): ConversionResult {
  const toRow = findRow(table, toRowId);
  if (!toRow) return { status: 'unavailable', reason: 'unknown-row' };

  const reference = referenceQuantity(table, fromRowId, quantity);
  if (reference.status === 'unavailable') return reference;

  const step = fromReference(table, toRow, reference.quantity);
  if ('reason' in step) return { status: 'unavailable', reason: step.reason };

  const method: ConversionMethod =
    reference.method === 'exact' && step.method === 'exact' ? 'exact' : 'proportional';
  return { status: 'converted', quantity: step.quantity, method, reference: reference.quantity };
}

/** Explication lisible d'une conversion impossible. */
export const UNAVAILABLE_REASON_LABELS: Record<UnavailableReason, string> = {
  'invalid-quantity': 'Quantité invalide.',
  'unknown-row': 'Équivalence introuvable.',
  'incompatible-unit': "L'unité ou la pesée (cru/cuit) ne correspond pas à cette équivalence.",
  'not-in-table': 'Hors des valeurs du carnet : pas de conversion automatique (à valider).',
};
