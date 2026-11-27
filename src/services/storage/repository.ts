import type { BaseEntity, EntityId } from '@/domain/models';

/**
 * Contrat d'accès aux données, indépendant de la technologie de stockage.
 * Implémenté aujourd'hui par IndexedDB ; une implémentation Supabase pourra le respecter demain.
 */
export interface Repository<T extends BaseEntity> {
  getAll(): Promise<T[]>;
  getById(id: EntityId): Promise<T | undefined>;
  put(entity: T): Promise<void>;
  putMany(entities: readonly T[]): Promise<void>;
  delete(id: EntityId): Promise<void>;
}

/** Petit magasin clé/valeur pour les métadonnées techniques (seeds appliqués, préférences…). */
export interface KeyValueStore {
  get<V>(key: string): Promise<V | undefined>;
  set(key: string, value: unknown): Promise<void>;
}
