import type {
  EquivalenceFamily,
  EquivalenceRow,
  EquivalenceRowRef,
  EquivalenceTable,
  Ingredient,
} from '../models';

export const EQUIVALENCE_FAMILY_LABELS: Record<EquivalenceFamily, string> = {
  protein: 'Protides',
  carbohydrate: 'Glucides',
  fat: 'Matières grasses',
  dairy: 'Produits laitiers',
  fruit: 'Fruits',
};

export interface ResolvedRef {
  table: EquivalenceTable;
  row: EquivalenceRow;
}

/** Retrouve la table et la ligne d'un rattachement (ou `undefined` s'il est cassé). */
export function resolveRef(
  ref: EquivalenceRowRef,
  tables: readonly EquivalenceTable[],
): ResolvedRef | undefined {
  const table = tables.find((t) => t.id === ref.tableId);
  const row = table?.rows.find((r) => r.id === ref.rowId);
  return table && row ? { table, row } : undefined;
}

/** Clé unique d'un rattachement, utilisable comme valeur de liste de choix. */
export const refKey = (ref: EquivalenceRowRef) => `${ref.tableId}|${ref.rowId}`;

export function parseRefKey(key: string): EquivalenceRowRef | undefined {
  const [tableId, rowId] = key.split('|');
  return tableId && rowId ? { tableId, rowId } : undefined;
}

/** Toutes les lignes des tables, libellées « Famille — Ligne ». */
export function equivalenceRowOptions(tables: readonly EquivalenceTable[]) {
  return tables.flatMap((table) =>
    table.rows.map((row) => ({
      value: refKey({ tableId: table.id, rowId: row.id }),
      label: `${EQUIVALENCE_FAMILY_LABELS[table.family]} — ${row.label}`,
    })),
  );
}

/**
 * Signale un rattachement inutilisable pour les conversions : l'unité de la ligne n'est pas
 * autorisée pour l'ingrédient, ou la pesée (cru/cuit) diffère de celle de l'ingrédient.
 */
export function refIssue(
  ingredient: Pick<Ingredient, 'allowedUnits' | 'referenceState'>,
  row: EquivalenceRow,
): string | undefined {
  const value = row.values[0];
  if (!value) return undefined;
  if (!ingredient.allowedUnits.includes(value.unit)) {
    return `« ${row.label} » s'exprime dans une unité non autorisée pour cet ingrédient.`;
  }
  const rowState = value.state ?? 'notApplicable';
  const ingredientState = ingredient.referenceState ?? 'notApplicable';
  if (rowState !== ingredientState) {
    return `« ${row.label} » est pesé ${rowState === 'raw' ? 'cru' : rowState === 'cooked' ? 'cuit' : 'sans distinction'} : la pesée de l'ingrédient diffère.`;
  }
  return undefined;
}
