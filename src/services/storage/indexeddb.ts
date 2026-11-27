import { openDB, type IDBPDatabase } from 'idb';
import type { BaseEntity } from '@/domain/models';
import type { KeyValueStore, Repository } from './repository';
import {
  DB_NAME,
  DB_VERSION,
  runMigrations,
  type EntityStoreName,
  type PlanRecipeDB,
} from './schema';

export type Database = IDBPDatabase<PlanRecipeDB>;

export function openDatabase(name: string = DB_NAME): Promise<Database> {
  return openDB<PlanRecipeDB>(name, DB_VERSION, {
    upgrade(db, oldVersion, newVersion, tx) {
      runMigrations(db, tx, oldVersion, newVersion ?? DB_VERSION);
    },
  });
}

/** Repository générique adossé à un object store IndexedDB. */
export function createIndexedDbRepository<T extends BaseEntity>(
  db: Database,
  store: EntityStoreName,
): Repository<T> {
  // Le typage d'idb associe chaque store à son type ; le repository générique passe par `unknown`.
  const raw = db as unknown as IDBPDatabase;
  return {
    async getAll() {
      return (await raw.getAll(store)) as T[];
    },
    async getById(id) {
      return (await raw.get(store, id)) as T | undefined;
    },
    async put(entity) {
      await raw.put(store, entity);
    },
    async putMany(entities) {
      const tx = raw.transaction(store, 'readwrite');
      await Promise.all([...entities.map((e) => tx.store.put(e)), tx.done]);
    },
    async delete(id) {
      await raw.delete(store, id);
    },
  };
}

export function createIndexedDbMetaStore(db: Database): KeyValueStore {
  return {
    async get<V>(key: string) {
      return (await db.get('meta', key)) as V | undefined;
    },
    async set(key, value) {
      await db.put('meta', value, key);
    },
  };
}
