import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui';
import styles from './UpdatePrompt.module.scss';

/** Vérifie une nouvelle version toutes les heures quand l'application reste ouverte. */
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Enregistre le service worker et propose la mise à jour quand une nouvelle version est
 * téléchargée. Rien n'est rechargé sans action de l'utilisateur (saisie en cours protégée).
 * Les données locales (IndexedDB) ne sont jamais touchées par une mise à jour.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      setInterval(() => {
        if (navigator.onLine) void registration.update();
      }, UPDATE_CHECK_INTERVAL_MS);
    },
  });

  if (!needRefresh) return null;

  return (
    <div className={styles.banner} role="status">
      <p className={styles.text}>Une nouvelle version de PlanRecipe est disponible.</p>
      <div className={styles.actions}>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setNeedRefresh(false);
          }}
        >
          Plus tard
        </Button>
        <Button size="sm" onClick={() => void updateServiceWorker(true)}>
          Mettre à jour
        </Button>
      </div>
    </div>
  );
}
