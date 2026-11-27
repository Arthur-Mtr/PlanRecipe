import { SEEDS } from '@/data/seeds';
import { openAppStorage, runSeeds, type AppStorage } from '@/services/storage';

/** Ouverture par défaut : base IndexedDB locale + données de démarrage non destructives. */
export async function openDefaultStorage(): Promise<AppStorage> {
  const storage = await openAppStorage();
  await runSeeds(storage, SEEDS);
  return storage;
}
