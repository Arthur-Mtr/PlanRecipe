import { useId, useState, type SyntheticEvent } from 'react';
import {
  Button,
  Checkbox,
  ConfirmButton,
  NumberField,
  SelectField,
  Sheet,
  TextField,
} from '@/components/ui';
import {
  PREPARATION_STATE_LABELS,
  QUANTITY_KIND_LABELS,
  UNIT_LABELS,
} from '@/domain/formatting/quantity';
import {
  PREPARATION_STATES,
  QUANTITY_KINDS,
  UNITS,
  type MealComponent,
  type PreparationState,
  type Quantity,
  type QuantityKind,
  type Unit,
} from '@/domain/models';
import { createId } from '@/utils/id';
import { formatDecimal, parseDecimal } from '@/utils/number';
import { describeTarget } from './describe-target';
import type { NutritionPlanReferences } from './useNutritionPlan';
import styles from './NutritionPlan.module.scss';

interface ComponentSheetProps {
  slotName: string;
  /** Composant à modifier ; absent pour un ajout. */
  component?: MealComponent | undefined;
  references: NutritionPlanReferences;
  onSave: (component: MealComponent) => void;
  onDelete: (componentId: string) => void;
  onClose: () => void;
}

const unitOptions = UNITS.map((value) => ({ value, label: UNIT_LABELS[value] }));
const kindOptions = QUANTITY_KINDS.map((value) => ({ value, label: QUANTITY_KIND_LABELS[value] }));
const stateOptions = PREPARATION_STATES.map((value) => ({
  value,
  label: PREPARATION_STATE_LABELS[value],
}));

/**
 * Ajout ou modification d'un aliment attendu dans un repas : libellé, quantité de référence,
 * nature (fixe, environ, minimum, maximum), état de pesée, caractère facultatif.
 * Le rattachement (ingrédient, équivalence) est conservé ; les nouveaux aliments sont en saisie
 * libre (le choix d'un ingrédient de la bibliothèque arrivera en phase 4).
 */
export function ComponentSheet({
  slotName,
  component,
  references,
  onSave,
  onDelete,
  onClose,
}: ComponentSheetProps) {
  const formId = useId();
  const spec = component?.spec;
  const [label, setLabel] = useState(component?.label ?? '');
  const [hasQuantity, setHasQuantity] = useState(component ? spec !== undefined : true);
  const [amount, setAmount] = useState(spec ? formatDecimal(spec.quantity.amount) : '');
  const [unit, setUnit] = useState<Unit>(spec?.quantity.unit ?? 'g');
  const [kind, setKind] = useState<QuantityKind>(spec?.kind ?? 'exact');
  const [state, setState] = useState<PreparationState>(spec?.quantity.state ?? 'notApplicable');
  const [optional, setOptional] = useState(spec?.optional ?? false);
  const [notes, setNotes] = useState(component?.notes ?? '');
  const [submitted, setSubmitted] = useState(false);

  const parsedAmount = parseDecimal(amount);
  const labelError = label.trim() === '' ? 'Indiquez un libellé.' : undefined;
  const amountError =
    hasQuantity && (parsedAmount === null || parsedAmount <= 0)
      ? 'Saisissez une quantité positive (ex. 150 ou 1,5).'
      : undefined;

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (labelError || amountError) return;

    const trimmedLabel = label.trim();
    const target =
      !component || component.target.type === 'free'
        ? { type: 'free' as const, description: trimmedLabel }
        : component.target;

    const next: MealComponent = { id: component?.id ?? createId(), label: trimmedLabel, target };
    if (hasQuantity && parsedAmount !== null) {
      const quantity: Quantity = { amount: parsedAmount, unit };
      if (state !== 'notApplicable') quantity.state = state;
      next.spec = { quantity, kind, optional };
    }
    if (component?.substitutesComponentId) {
      next.substitutesComponentId = component.substitutesComponentId;
    }
    if (notes.trim()) next.notes = notes.trim();
    onSave(next);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={component ? `Modifier « ${component.label} »` : `Ajouter un aliment — ${slotName}`}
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
        {component && (
          <p className={styles.targetInfo}>{describeTarget(component.target, references)}</p>
        )}
        <TextField
          label="Libellé"
          value={label}
          onChange={setLabel}
          error={submitted ? labelError : undefined}
          autoComplete="off"
        />
        <Checkbox label="Quantité précise" checked={hasQuantity} onChange={setHasQuantity} />
        {hasQuantity ? (
          <>
            <div className={styles.fieldRow}>
              <NumberField
                label="Quantité"
                value={amount}
                onChange={setAmount}
                error={submitted ? amountError : undefined}
              />
              <SelectField label="Unité" value={unit} onChange={setUnit} options={unitOptions} />
            </div>
            <div className={styles.fieldRow}>
              <SelectField label="Nature" value={kind} onChange={setKind} options={kindOptions} />
              <SelectField label="Pesée" value={state} onChange={setState} options={stateOptions} />
            </div>
            <Checkbox label="Facultatif" checked={optional} onChange={setOptional} />
          </>
        ) : (
          <p className={styles.targetInfo}>Quantité selon la préparation.</p>
        )}
        <TextField label="Remarque" value={notes} onChange={setNotes} autoComplete="off" />
      </form>
      {component && (
        <div className={styles.danger}>
          <ConfirmButton
            label="Retirer cet aliment"
            confirmLabel="Confirmer le retrait"
            onConfirm={() => {
              onDelete(component.id);
            }}
          />
        </div>
      )}
    </Sheet>
  );
}
