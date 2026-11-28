import { useCallback, useRef, useState, type ChangeEvent } from 'react';
import { useStorage } from '@/app/storage/useStorage';
import { Button, Card, ConfirmButton, useToast } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import {
  BackupError,
  backupFileName,
  parseBackup,
  summarizeBackup,
  type BackupFile,
} from '@/services/storage';
import styles from './DataBackup.module.scss';

/** Date du dernier export réussi, pour rappeler de sauvegarder régulièrement. */
export const LAST_EXPORT_KEY = 'lastBackupExportAt';

const COUNT_LABELS = [
  ['recipes', 'recette', 'recettes'],
  ['ingredients', 'ingrédient', 'ingrédients'],
  ['plannedMeals', 'repas planifié', 'repas planifiés'],
  ['inventory', 'article à la maison', 'articles à la maison'],
  ['nutritionPlans', 'programme', 'programmes'],
] as const;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Partage (mobile) ou téléchargement (ordinateur) du fichier de sauvegarde. */
async function deliverFile(file: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (
    isTouch &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Partage indisponible : repli sur le téléchargement.
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
  return 'downloaded';
}

interface DataBackupSectionProps {
  /** Rechargement après import (remplaçable dans les tests). */
  onImported?: () => void;
}

/**
 * Sauvegarde des données locales : export en fichier JSON et restauration depuis un fichier.
 * Les données restent sur l'appareil ; le fichier est remis à l'utilisateur, jamais envoyé.
 */
export function DataBackupSection({
  onImported = () => {
    window.location.reload();
  },
}: DataBackupSectionProps) {
  const storage = useStorage();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ backup: BackupFile; fileName: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadLastExport = useCallback(() => storage.meta.get<string>(LAST_EXPORT_KEY), [storage]);
  const lastExport = useAsync(loadLastExport);

  const exportData = async () => {
    setBusy(true);
    try {
      const backup = await storage.backup.export();
      const file = new File([JSON.stringify(backup, null, 2)], backupFileName(), {
        type: 'application/json',
      });
      const outcome = await deliverFile(file);
      if (outcome === 'cancelled') return;
      await storage.meta.set(LAST_EXPORT_KEY, backup.exportedAt);
      lastExport.reload();
      toast.show('Sauvegarde exportée', 'success');
    } catch {
      toast.show("L'export a échoué.", 'error');
    } finally {
      setBusy(false);
    }
  };

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setPending({ backup: parseBackup(await file.text()), fileName: file.name });
    } catch (error) {
      setPending(null);
      toast.show(
        error instanceof BackupError ? error.message : 'Ce fichier ne peut pas être lu.',
        'error',
      );
    }
  };

  const importData = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await storage.backup.import(pending.backup);
      toast.show('Données restaurées', 'success');
      setPending(null);
      onImported();
    } catch (error) {
      toast.show(error instanceof BackupError ? error.message : "L'import a échoué.", 'error');
    } finally {
      setBusy(false);
    }
  };

  const summary = pending ? summarizeBackup(pending.backup) : null;
  const lastExportAt = lastExport.status === 'success' ? lastExport.data : undefined;

  return (
    <section className={styles.section} aria-labelledby="backup-title">
      <h2 id="backup-title" className={styles.title}>
        Mes données
      </h2>
      <Card className={styles.card}>
        <p className={styles.muted}>
          Vos données sont enregistrées uniquement sur cet appareil. Exportez-les régulièrement dans
          un fichier pour les conserver ou les transférer sur un autre appareil.
        </p>
        <p className={styles.muted}>
          {lastExportAt
            ? `Dernière sauvegarde : le ${formatDate(lastExportAt)}.`
            : 'Aucune sauvegarde exportée depuis cet appareil.'}
        </p>
        <div className={styles.actions}>
          <Button icon="download" disabled={busy} onClick={() => void exportData()}>
            Exporter mes données
          </Button>
          <Button
            variant="secondary"
            icon="upload"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            Importer une sauvegarde
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className={styles.hiddenInput}
            aria-label="Fichier de sauvegarde"
            onChange={(event) => void readFile(event)}
          />
        </div>

        {pending && summary && (
          <div className={styles.confirm} role="alert">
            <p>
              <strong>{pending.fileName}</strong> — sauvegarde du {formatDate(summary.exportedAt)} :{' '}
              {COUNT_LABELS.map(([key, one, many]) => {
                const count = summary.counts[key];
                return `${String(count)} ${count > 1 ? many : one}`;
              }).join(', ')}
              .
            </p>
            <p>
              L'import <strong>remplace toutes les données</strong> de cet appareil. Exportez
              d'abord vos données actuelles si vous souhaitez les garder.
            </p>
            <div className={styles.actions}>
              <ConfirmButton
                label="Remplacer mes données"
                confirmLabel="Confirmer le remplacement"
                onConfirm={() => void importData()}
              />
              <Button
                variant="ghost"
                onClick={() => {
                  setPending(null);
                }}
              >
                Ne pas importer
              </Button>
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}
