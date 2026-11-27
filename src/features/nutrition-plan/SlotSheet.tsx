import { useId, useState, type SyntheticEvent } from 'react';
import { Button, Checkbox, ConfirmButton, SelectField, Sheet, TextField } from '@/components/ui';
import type { MealSlot, MealSlotMode } from '@/domain/models';
import { isValidTime } from '@/domain/nutrition-plan/editing';
import { createId } from '@/utils/id';
import styles from './NutritionPlan.module.scss';

interface SlotSheetProps {
  /** Créneau à modifier ; absent pour une création. */
  slot?: MealSlot | undefined;
  nextOrder: number;
  onSave: (slot: MealSlot) => void;
  onDelete: (slotId: string) => void;
  onClose: () => void;
}

const MODE_OPTIONS = [
  { value: 'fixed', label: 'Fixe — aliments prédéfinis' },
  { value: 'variable', label: 'Variable — recette choisie dans le planning' },
] as const satisfies readonly { value: MealSlotMode; label: string }[];

/** Création ou modification d'un créneau (nom, horaire, mode). Monté uniquement à l'ouverture. */
export function SlotSheet({ slot, nextOrder, onSave, onDelete, onClose }: SlotSheetProps) {
  const formId = useId();
  const [name, setName] = useState(slot?.name ?? '');
  const [time, setTime] = useState(slot?.indicativeTime ?? '');
  const [mode, setMode] = useState<MealSlotMode>(slot?.mode ?? 'fixed');
  const [autoAdd, setAutoAdd] = useState(slot?.autoAddToPlanner ?? true);
  const [submitted, setSubmitted] = useState(false);

  const nameError = name.trim() === '' ? 'Donnez un nom à ce repas.' : undefined;
  const timeError = time !== '' && !isValidTime(time) ? 'Heure invalide (ex. 12:30).' : undefined;

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (nameError || timeError) return;

    const next: MealSlot = {
      id: slot?.id ?? createId(),
      name: name.trim(),
      order: slot?.order ?? nextOrder,
      mode,
      autoAddToPlanner: mode === 'fixed' && autoAdd,
      components: slot?.components ?? [],
    };
    if (time) next.indicativeTime = time;
    onSave(next);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={slot ? `Modifier « ${slot.name} »` : 'Ajouter un repas'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={formId}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={handleSubmit} noValidate>
        <TextField
          label="Nom du repas"
          value={name}
          onChange={setName}
          error={submitted ? nameError : undefined}
          autoComplete="off"
        />
        <TextField
          label="Heure indicative"
          type="time"
          value={time}
          onChange={setTime}
          error={submitted ? timeError : undefined}
          hint="Sert à déterminer le prochain repas de la journée."
        />
        <SelectField label="Type de repas" value={mode} onChange={setMode} options={MODE_OPTIONS} />
        {mode === 'fixed' && (
          <Checkbox
            label="Ajouter automatiquement au planning"
            checked={autoAdd}
            onChange={setAutoAdd}
          />
        )}
      </form>
      {slot && (
        <div className={styles.danger}>
          <ConfirmButton
            label="Supprimer ce repas"
            onConfirm={() => {
              onDelete(slot.id);
            }}
          />
          <p className={styles.dangerHint}>Les repas déjà planifiés conservent leur contenu.</p>
        </div>
      )}
    </Sheet>
  );
}
