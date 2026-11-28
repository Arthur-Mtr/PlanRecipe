import type { IDBPDatabase } from 'idb';
import type { Database } from './indexeddb';
import { DB_VERSION, type EntityStoreName } from './schema';

/** Identifiant du format, pour reconnaître un fichier de sauvegarde PlanRecipe. */
export const BACKUP_FORMAT = 'planrecipe-backup';
/** Version du format du fichier (enveloppe), indépendante de la version du schéma IndexedDB. */
export const BACKUP_FORMAT_VERSION = 1;

/** Stores d'entités sauvegardés. `meta` est traité à part (clés hors ligne). */
export const BACKUP_STORES = [
  'nutritionPlans',
  'ingredients',
  'equivalenceTables',
  'recipes',
  'plannedMeals',
  'inventory',
  'shoppingLists',
] as const satisfies readonly EntityStoreName[];

type BackupStoreName = (typeof BACKUP_STORES)[number];

/** Contenu complet de la base, sérialisable en JSON. */
export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  /** Version du schéma IndexedDB au moment de l'export. */
  dbVersion: number;
  exportedAt: string;
  stores: Record<BackupStoreName, unknown[]>;
  /** Métadonnées techniques (seeds appliqués, période des courses…), en paires clé/valeur. */
  meta: [string, unknown][];
}

export interface BackupSummary {
  exportedAt: string;
  counts: Record<BackupStoreName, number>;
}

export class BackupError extends Error {
  override name = 'BackupError';
}

/** Lit toute la base dans une seule transaction (instantané cohérent). */
export async function exportBackup(db: Database, now = new Date()): Promise<BackupFile> {
  const raw = db as unknown as IDBPDatabase;
  const tx = raw.transaction([...BACKUP_STORES, 'meta'], 'readonly');
  const entries = await Promise.all(
    BACKUP_STORES.map(async (name) => [name, await tx.objectStore(name).getAll()] as const),
  );
  const metaStore = tx.objectStore('meta');
  const [metaKeys, metaValues] = await Promise.all([metaStore.getAllKeys(), metaStore.getAll()]);
  await tx.done;

  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    dbVersion: DB_VERSION,
    exportedAt: now.toISOString(),
    stores: Object.fromEntries(entries) as Record<BackupStoreName, unknown[]>,
    // Les clés du store meta sont toujours des chaînes (KeyValueStore).
    meta: metaKeys.map((key, index) => [key as string, metaValues[index]]),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Valide un fichier lu par l'utilisateur. Refuse tout ce qui n'est pas une sauvegarde
 * PlanRecipe complète, ainsi qu'une sauvegarde produite par une version plus récente.
 */
export function parseBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError("Ce fichier n'est pas un fichier JSON valide.");
  }
  if (!isRecord(data) || data.format !== BACKUP_FORMAT) {
    throw new BackupError("Ce fichier n'est pas une sauvegarde PlanRecipe.");
  }
  if (typeof data.formatVersion !== 'number' || data.formatVersion > BACKUP_FORMAT_VERSION) {
    throw new BackupError(
      "Cette sauvegarde provient d'une version plus récente de PlanRecipe. Mettez l'application à jour.",
    );
  }
  if (typeof data.dbVersion !== 'number' || data.dbVersion > DB_VERSION) {
    throw new BackupError(
      "Cette sauvegarde provient d'une version plus récente de PlanRecipe. Mettez l'application à jour.",
    );
  }
  if (typeof data.exportedAt !== 'string' || !isRecord(data.stores) || !Array.isArray(data.meta)) {
    throw new BackupError('Cette sauvegarde est incomplète ou endommagée.');
  }
  const stores = data.stores;
  for (const name of BACKUP_STORES) {
    const entities = stores[name];
    if (
      !Array.isArray(entities) ||
      !entities.every((entity) => isRecord(entity) && typeof entity.id === 'string')
    ) {
      throw new BackupError('Cette sauvegarde est incomplète ou endommagée.');
    }
  }
  if (!data.meta.every((entry) => Array.isArray(entry) && typeof entry[0] === 'string')) {
    throw new BackupError('Cette sauvegarde est incomplète ou endommagée.');
  }
  // Point d'extension : quand DB_VERSION augmentera, convertir ici les données d'une
  // sauvegarde plus ancienne (data.dbVersion < DB_VERSION) vers le schéma courant.
  return data as unknown as BackupFile;
}

export function summarizeBackup(backup: BackupFile): BackupSummary {
  return {
    exportedAt: backup.exportedAt,
    counts: Object.fromEntries(
      BACKUP_STORES.map((name) => [name, backup.stores[name].length]),
    ) as Record<BackupStoreName, number>,
  };
}

/**
 * Remplace **toutes** les données locales par celles de la sauvegarde, dans une transaction
 * unique : en cas d'erreur, rien n'est modifié.
 */
export async function importBackup(db: Database, backup: BackupFile): Promise<void> {
  const raw = db as unknown as IDBPDatabase;
  const tx = raw.transaction([...BACKUP_STORES, 'meta'], 'readwrite');
  const writes: Promise<unknown>[] = [];
  for (const name of BACKUP_STORES) {
    const store = tx.objectStore(name);
    writes.push(store.clear());
    for (const entity of backup.stores[name]) writes.push(store.put(entity));
  }
  const meta = tx.objectStore('meta');
  writes.push(meta.clear());
  for (const [key, value] of backup.meta) writes.push(meta.put(value, key));
  try {
    await Promise.all([...writes, tx.done]);
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // Transaction déjà annulée par l'erreur.
    }
    throw new BackupError(
      `L'import a échoué ; vos données n'ont pas été modifiées. (${String(error)})`,
    );
  }
}

/** Nom de fichier proposé : planrecipe-sauvegarde-AAAA-MM-JJ.json (date locale). */
export function backupFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `planrecipe-sauvegarde-${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}
