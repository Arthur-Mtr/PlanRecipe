import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { Ingredient } from '@/domain/models';
import { seedId } from '@/utils/id';
import { openAppStorage } from './app-storage';
import { insertMissing, runSeeds, updateIfUnmodified, type Seed } from './seeding';

let dbCounter = 0;
const freshStorage = () => openAppStorage(`test-db-${String(++dbCounter)}`);

const now = '2026-11-27T00:00:00.000Z';
const chicken: Ingredient = {
  id: seedId('ingredient', 'chicken'),
  name: 'Blanc de poulet',
  category: 'meat-poultry',
  allowedUnits: ['g'],
  defaultUnit: 'g',
  referenceState: 'raw',
  equivalenceRefs: [],
  createdAt: now,
  updatedAt: now,
};

describe('Repository IndexedDB', () => {
  it('enregistre, relit et supprime une entité', async () => {
    const storage = await freshStorage();
    await storage.ingredients.put(chicken);
    expect(await storage.ingredients.getById(chicken.id)).toEqual(chicken);
    expect(await storage.ingredients.getAll()).toHaveLength(1);

    await storage.ingredients.delete(chicken.id);
    expect(await storage.ingredients.getById(chicken.id)).toBeUndefined();
  });

  it('persiste les données entre deux ouvertures de la base', async () => {
    const name = 'test-db-persistence';
    const first = await openAppStorage(name);
    await first.ingredients.put(chicken);

    const second = await openAppStorage(name);
    expect(await second.ingredients.getById(chicken.id)).toEqual(chicken);
  });
});

describe('Seeds', () => {
  const ingredientSeed: Seed = {
    id: 'test-ingredients',
    version: 1,
    apply: (storage) => insertMissing(storage, 'ingredients', [chicken]),
  };

  it('applique un seed une seule fois', async () => {
    const storage = await freshStorage();
    expect(await runSeeds(storage, [ingredientSeed])).toEqual(['test-ingredients']);
    expect(await runSeeds(storage, [ingredientSeed])).toEqual([]);
  });

  it("n'écrase pas les modifications de l'utilisateur lors d'une nouvelle version du seed", async () => {
    const storage = await freshStorage();
    await runSeeds(storage, [ingredientSeed]);
    await storage.ingredients.put({ ...chicken, name: 'Poulet fermier' });

    await runSeeds(storage, [{ ...ingredientSeed, version: 2 }]);
    expect((await storage.ingredients.getById(chicken.id))?.name).toBe('Poulet fermier');
  });

  it('corrige une donnée de démarrage seulement si elle n’a pas été modifiée ni supprimée', async () => {
    const storage = await freshStorage();
    const duck = { ...chicken, id: seedId('ingredient', 'duck'), name: 'Canard' };
    const goose = { ...chicken, id: seedId('ingredient', 'goose'), name: 'Oie' };
    await storage.ingredients.putMany([chicken, duck]);
    await storage.ingredients.put({ ...duck, name: 'Canard perso', updatedAt: '2026-12-01' });

    await updateIfUnmodified(
      storage,
      'ingredients',
      [
        { ...chicken, name: 'Blanc de poulet corrigé' },
        { ...duck, name: 'Canard corrigé' },
        { ...goose, name: 'Oie corrigée' },
      ],
      now,
    );

    expect((await storage.ingredients.getById(chicken.id))?.name).toBe('Blanc de poulet corrigé');
    expect((await storage.ingredients.getById(duck.id))?.name).toBe('Canard perso');
    expect(await storage.ingredients.getById(goose.id)).toBeUndefined();
  });
});
