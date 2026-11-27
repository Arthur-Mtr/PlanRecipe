import type { BaseEntity } from '@/domain/models';
import type { AppStorage } from './app-storage';
import type { Repository } from './repository';

type SeedableStore = Exclude<keyof AppStorage, 'meta'>;
type StoreEntity<K extends SeedableStore> =
  AppStorage[K] extends Repository<infer E extends BaseEntity> ? E : never;

/**
 * Lot de données de démarrage. Un seed est appliqué une seule fois (suivi par `id` + `version`).
 * Les entités déjà présentes ne sont jamais écrasées : les modifications de l'utilisateur
 * sont préservées. Une nouvelle `version` permet d'ajouter de nouvelles entités ultérieurement.
 */
export interface Seed {
  id: string;
  version: number;
  apply: (storage: AppStorage) => Promise<void>;
}

const APPLIED_SEEDS_KEY = 'appliedSeeds';

/** Insère uniquement les entités absentes du store. */
export async function insertMissing<K extends SeedableStore>(
  storage: AppStorage,
  store: K,
  entities: readonly StoreEntity<K>[],
): Promise<void> {
  // TypeScript ne sait pas corréler `storage[store]` à `K` ; la signature publique reste typée.
  const repository = storage[store] as unknown as Repository<StoreEntity<K>>;
  const missing: StoreEntity<K>[] = [];
  for (const entity of entities) {
    if (!(await repository.getById(entity.id))) missing.push(entity);
  }
  if (missing.length > 0) await repository.putMany(missing);
}

export async function runSeeds(storage: AppStorage, seeds: readonly Seed[]): Promise<string[]> {
  const applied = (await storage.meta.get<Record<string, number>>(APPLIED_SEEDS_KEY)) ?? {};
  const ran: string[] = [];
  for (const seed of seeds) {
    if ((applied[seed.id] ?? 0) >= seed.version) continue;
    await seed.apply(storage);
    applied[seed.id] = seed.version;
    await storage.meta.set(APPLIED_SEEDS_KEY, applied);
    ran.push(seed.id);
  }
  return ran;
}
