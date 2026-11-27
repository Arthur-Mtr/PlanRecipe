import { Button } from './Button';
import { Icon } from './Icon';
import styles from './StatusStates.module.scss';

interface LoadingStateProps {
  label?: string;
}

/** Indicateur de chargement accessible. */
export function LoadingState({ label = 'Chargement…' }: LoadingStateProps) {
  return (
    <div className={styles.state} role="status">
      <span className={styles.spinner} aria-hidden="true" />
      <p className={styles.message}>{label}</p>
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  /** Affiche un bouton « Réessayer » si fourni. */
  onRetry?: () => void;
}

/** Message d'erreur bloquant, avec possibilité de réessayer. */
export function ErrorState({
  title = 'Une erreur est survenue',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className={styles.state} role="alert">
      <span className={styles.errorIcon}>
        <Icon name="alert" size={28} />
      </span>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.message}>{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Réessayer
        </Button>
      )}
    </div>
  );
}
