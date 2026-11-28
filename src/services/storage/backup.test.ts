import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { SEEDS } from '@/data/seeds';
import { openAppStorage } from './app-storage';
import { BackupError, backupFileName, parseBackup, summarizeBackup } from './backup';
import { DB_VERSION } from './schema';
import { runSeeds } from './seeding';

const fresh = () => openAppStorage(`test-backup-${crypto.randomUUID()}`);

describe('Sauvegarde JSON', () => {
  it('exporte puis réimporte toutes les données à l’identique', async () => {
    const source = await fresh();
    await runSeeds(source, SEEDS);
    await source.meta.set('shoppingPeriod', { start: '2026-11-30', end: '2026-12-06' });
    const exported = await source.backup.export();

    const text = JSON.stringify(exported);
    const target = await fresh();
    await target.backup.import(parseBackup(text));

    const reexported = await target.backup.export();
    expect(reexported.stores).toEqual(exported.stores);
    expect(reexported.meta).toEqual(exported.meta);
    expect(exported.dbVersion).toBe(DB_VERSION);
    expect(summarizeBackup(exported).counts.recipes).toBeGreaterThan(0);
  });

  it('remplace les données existantes (pas de fusion)', async () => {
    const empty = await (await fresh()).backup.export();
    const target = await fresh();
    await runSeeds(target, SEEDS);
    await target.backup.import(empty);
    expect(await target.recipes.getAll()).toHaveLength(0);
    expect(await target.meta.get('appliedSeeds')).toBeUndefined();
  });

  it('refuse un fichier qui n’est pas une sauvegarde PlanRecipe', () => {
    expect(() => parseBackup('pas du json')).toThrow(BackupError);
    expect(() => parseBackup('{"format":"autre"}')).toThrow(/pas une sauvegarde PlanRecipe/);
  });

  it('refuse une sauvegarde d’une version plus récente ou endommagée', async () => {
    const backup = await (await fresh()).backup.export();
    expect(() => parseBackup(JSON.stringify({ ...backup, dbVersion: DB_VERSION + 1 }))).toThrow(
      /plus récente/,
    );
    const broken = { ...backup, stores: { ...backup.stores, recipes: [{ name: 'sans id' }] } };
    expect(() => parseBackup(JSON.stringify(broken))).toThrow(/endommagée/);
  });

  it('propose un nom de fichier daté', () => {
    expect(backupFileName(new Date(2026, 10, 28))).toBe('planrecipe-sauvegarde-2026-11-28.json');
  });
});
