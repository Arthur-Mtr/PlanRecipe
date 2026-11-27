import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { openAppStorage, type AppStorage } from '@/services/storage';
import { StorageProvider } from './StorageProvider';
import { useStorage } from './useStorage';

function StorageConsumer() {
  const storage = useStorage();
  return <p>Stockage prêt : {Object.keys(storage).length} accès</p>;
}

describe('StorageProvider', () => {
  it('affiche le chargement puis rend les données disponibles', async () => {
    const open = () => openAppStorage('test-provider-success');
    render(
      <StorageProvider open={open}>
        <StorageConsumer />
      </StorageProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Ouverture de vos données');
    expect(await screen.findByText(/Stockage prêt/)).toBeInTheDocument();
  });

  it('affiche une erreur explicite puis réessaie', async () => {
    let attempts = 0;
    const open = vi.fn(async (): Promise<AppStorage> => {
      attempts++;
      if (attempts === 1) throw new Error('IndexedDB indisponible');
      return openAppStorage('test-provider-retry');
    });

    render(
      <StorageProvider open={open}>
        <StorageConsumer />
      </StorageProvider>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent("Impossible d'ouvrir vos données");

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(/Stockage prêt/)).toBeInTheDocument();
    expect(open).toHaveBeenCalledTimes(2);
  });

  it('refuse un usage de useStorage hors du fournisseur', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<StorageConsumer />)).toThrow(/StorageProvider/);
    vi.restoreAllMocks();
  });
});
