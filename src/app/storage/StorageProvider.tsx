import type { ReactNode } from 'react';
import { ErrorState, LoadingState } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import type { AppStorage } from '@/services/storage';
import { openDefaultStorage } from './open-default-storage';
import { StorageContext } from './storage-context';
import styles from './StorageProvider.module.scss';

interface StorageProviderProps {
  children: ReactNode;
  /** Fonction d'ouverture, remplaçable dans les tests. Doit être stable. */
  open?: () => Promise<AppStorage>;
}

/**
 * Ouvre le stockage local au démarrage et le met à disposition de l'application.
 * Affiche un état de chargement, puis une erreur explicite si IndexedDB est indisponible
 * (navigation privée stricte, stockage bloqué…).
 */
export function StorageProvider({ children, open = openDefaultStorage }: StorageProviderProps) {
  const result = useAsync(open);

  if (result.status === 'loading') {
    return (
      <div className={styles.fullscreen}>
        <LoadingState label="Ouverture de vos données…" />
      </div>
    );
  }

  if (result.status === 'error') {
    return (
      <div className={styles.fullscreen}>
        <ErrorState
          title="Impossible d'ouvrir vos données"
          message="Le stockage local du navigateur est inaccessible. Vérifiez que vous n'êtes pas en navigation privée et que le stockage des sites est autorisé."
          onRetry={result.reload}
        />
      </div>
    );
  }

  return <StorageContext value={result.data}>{children}</StorageContext>;
}
