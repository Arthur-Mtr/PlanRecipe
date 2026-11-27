import 'fake-indexeddb/auto';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { StorageContext } from '@/app/storage/storage-context';
import { ToastProvider } from '@/components/ui';
import { SEEDS } from '@/data/seeds';
import { openAppStorage, runSeeds, type AppStorage } from '@/services/storage';

/** Ouvre une base IndexedDB simulée et isolée, avec les données de démarrage par défaut. */
export async function createTestStorage({ seed = true } = {}): Promise<AppStorage> {
  const storage = await openAppStorage(`test-${crypto.randomUUID()}`);
  if (seed) await runSeeds(storage, SEEDS);
  return storage;
}

/** Rend des routes avec les fournisseurs de l'application (stockage déjà ouvert, toasts). */
export function renderRoutes(routes: RouteObject[], path: string, storage: AppStorage) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <StorageContext value={storage}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </StorageContext>,
  );
  return router;
}
