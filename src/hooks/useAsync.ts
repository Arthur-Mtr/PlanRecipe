import { useCallback, useEffect, useState } from 'react';

export type AsyncOutcome<T> =
  { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; error: Error };

export type AsyncResult<T> = AsyncOutcome<T> & {
  /** Relance le chargement (ex. bouton « Réessayer »). */
  reload: () => void;
};

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

/**
 * Exécute une fonction asynchrone et expose son état (chargement, succès, erreur).
 * `load` doit être stable (déclarée hors du composant ou mémorisée avec `useCallback`) :
 * un nouveau `load` relance le chargement.
 */
export function useAsync<T>(load: () => Promise<T>): AsyncResult<T> {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<{
    load: () => Promise<T>;
    attempt: number;
    outcome: AsyncOutcome<T>;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    load().then(
      (data) => {
        if (!cancelled) setSettled({ load, attempt, outcome: { status: 'success', data } });
      },
      (error: unknown) => {
        if (!cancelled) {
          setSettled({ load, attempt, outcome: { status: 'error', error: toError(error) } });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [load, attempt]);

  const reload = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  // Un résultat obtenu pour une autre requête (ou une tentative précédente) est ignoré.
  const isCurrent = settled?.load === load && settled.attempt === attempt;
  const outcome: AsyncOutcome<T> = isCurrent ? settled.outcome : { status: 'loading' };
  return { ...outcome, reload };
}
