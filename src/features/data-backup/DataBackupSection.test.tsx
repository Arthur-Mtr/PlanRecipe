import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppStorage } from '@/services/storage';
import { createTestStorage, renderRoutes } from '@/tests/test-utils';
import { DataBackupSection, LAST_EXPORT_KEY } from './DataBackupSection';

let storage: AppStorage;
beforeEach(async () => {
  storage = await createTestStorage();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const renderSection = (onImported = vi.fn()) => {
  renderRoutes(
    [{ path: '/', element: <DataBackupSection onImported={onImported} /> }],
    '/',
    storage,
  );
  return onImported;
};

const jsonFile = (content: unknown, name = 'sauvegarde.json') =>
  new File([JSON.stringify(content)], name, { type: 'application/json' });

describe('Sauvegarde des données', () => {
  it('exporte un fichier et mémorise la date de sauvegarde', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    URL.createObjectURL = vi.fn(() => 'blob:test');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderSection();

    expect(await screen.findByText(/Aucune sauvegarde exportée/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Exporter mes données' }));

    // L'export lit toute la base de façon asynchrone avant de déclencher le téléchargement.
    await vi.waitFor(() => {
      expect(click).toHaveBeenCalledOnce();
    });
    expect(
      await screen.findByText(/Dernière sauvegarde : le/, {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(await storage.meta.get(LAST_EXPORT_KEY)).toEqual(expect.any(String));
  });

  it('restaure une sauvegarde après double confirmation', async () => {
    const backup = await storage.backup.export();
    const onlyOneRecipe = {
      ...backup,
      stores: { ...backup.stores, recipes: backup.stores.recipes.slice(0, 1) },
    };
    const onImported = renderSection();

    await userEvent.upload(screen.getByLabelText('Fichier de sauvegarde'), jsonFile(onlyOneRecipe));
    expect(await screen.findByText(/1 recette,/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Remplacer mes données' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer le remplacement' }));

    await vi.waitFor(() => {
      expect(onImported).toHaveBeenCalledOnce();
    });
    expect(await storage.recipes.getAll()).toHaveLength(1);
  });

  it('refuse un fichier qui n’est pas une sauvegarde, sans rien modifier', async () => {
    const before = (await storage.recipes.getAll()).length;
    renderSection();
    await userEvent.upload(
      screen.getByLabelText('Fichier de sauvegarde'),
      jsonFile({ hello: 'world' }),
    );
    expect(await screen.findByText(/pas une sauvegarde PlanRecipe/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remplacer mes données' })).not.toBeInTheDocument();
    expect(await storage.recipes.getAll()).toHaveLength(before);
  });
});
