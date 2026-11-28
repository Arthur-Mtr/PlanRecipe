import { useId, useState, type SyntheticEvent } from 'react';
import { Button, ConfirmButton, NumberField, SelectField, Sheet, TextField } from '@/components/ui';
import { SHOPPING_CATEGORIES, UNIT_LABELS } from '@/domain/formatting/quantity';
import {
  addDays,
  defaultShoppingPeriod,
  isValidIsoDate,
  startOfWeek,
} from '@/domain/meal-planner/dates';
import { UNITS, type ManualShoppingItem, type Quantity, type Unit } from '@/domain/models';
import { formatShoppingQuantity, type ShoppingLine } from '@/domain/shopping/shopping-list';
import { createId } from '@/utils/id';
import { formatDecimal, parseDecimal } from '@/utils/number';
import type { Period } from './useShoppingList';
import styles from './Shopping.module.scss';

const unitOptions = UNITS.map((value) => ({
  value,
  label: UNIT_LABELS[value],
}));
const categoryOptions = SHOPPING_CATEGORIES.map((value) => ({ value, label: value }));

function footer(formId: string, onClose: () => void) {
  return (
    <>
      <Button variant="secondary" onClick={onClose}>
        Annuler
      </Button>
      <Button type="submit" form={formId}>
        Enregistrer
      </Button>
    </>
  );
}

/** Quantité à acheter d'une ligne calculée : saisie libre, ou retour au calcul. */
export function GeneratedItemSheet({
  line,
  onSave,
  onClose,
}: {
  line: ShoppingLine;
  onSave: (quantity: Quantity | undefined) => void;
  onClose: () => void;
}) {
  const formId = useId();
  const reference = line.quantity ?? line.computed;
  const [amount, setAmount] = useState(reference ? formatDecimal(reference.amount) : '');
  const [submitted, setSubmitted] = useState(false);
  const parsed = parseDecimal(amount);
  const error =
    parsed === null || parsed < 0 ? 'Saisissez une quantité (ex. 500 ou 1,5).' : undefined;

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (error || parsed === null || !reference) return;
    onSave({ ...reference, amount: parsed });
  };

  return (
    <Sheet open onClose={onClose} title={line.label} footer={footer(formId, onClose)}>
      <form id={formId} className={styles.form} onSubmit={handleSubmit} noValidate>
        <NumberField
          label="Quantité à acheter"
          value={amount}
          onChange={setAmount}
          suffix={reference ? UNIT_LABELS[reference.unit].toLowerCase() : undefined}
          error={submitted ? error : undefined}
          hint={line.computed ? `Calcul : ${formatShoppingQuantity(line.computed)}` : undefined}
        />
        {line.note && <p className={styles.muted}>{line.note}</p>}
      </form>
      {line.overridden && (
        <Button
          variant="ghost"
          onClick={() => {
            onSave(undefined);
          }}
        >
          Revenir au calcul
        </Button>
      )}
    </Sheet>
  );
}

/** Ajout ou modification d'un produit ajouté à la main (conservé lors des recalculs). */
export function ManualItemSheet({
  item,
  onSave,
  onDelete,
  onClose,
}: {
  item?: ManualShoppingItem | undefined;
  onSave: (item: ManualShoppingItem) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}) {
  const formId = useId();
  const [label, setLabel] = useState(item?.label ?? '');
  const [amount, setAmount] = useState(item?.quantity ? formatDecimal(item.quantity.amount) : '');
  const [unit, setUnit] = useState<Unit>(item?.quantity?.unit ?? 'unit');
  const [category, setCategory] = useState(item?.shoppingCategory ?? 'Autres');
  const [submitted, setSubmitted] = useState(false);

  const parsed = amount.trim() ? parseDecimal(amount) : null;
  const labelError = label.trim() ? undefined : 'Indiquez un produit.';
  const amountError =
    amount.trim() && (parsed === null || parsed <= 0) ? 'Quantité invalide.' : undefined;

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (labelError || amountError) return;
    const next: ManualShoppingItem = {
      id: item?.id ?? createId(),
      label: label.trim(),
      shoppingCategory: category,
      checked: item?.checked ?? false,
    };
    if (parsed !== null) next.quantity = { amount: parsed, unit };
    onSave(next);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={item ? `Modifier « ${item.label} »` : 'Ajouter un produit'}
      footer={footer(formId, onClose)}
    >
      <form id={formId} className={styles.form} onSubmit={handleSubmit} noValidate>
        <TextField
          label="Produit"
          value={label}
          onChange={setLabel}
          error={submitted ? labelError : undefined}
          placeholder="Ex. éponges, café…"
          autoComplete="off"
        />
        <div className={styles.fieldRow}>
          <NumberField
            label="Quantité (facultatif)"
            value={amount}
            onChange={setAmount}
            error={submitted ? amountError : undefined}
          />
          <SelectField label="Unité" value={unit} onChange={setUnit} options={unitOptions} />
        </div>
        <SelectField
          label="Rayon"
          value={category}
          onChange={setCategory}
          options={categoryOptions}
        />
      </form>
      {item && onDelete && (
        <div className={styles.danger}>
          <ConfirmButton
            label="Retirer de la liste"
            confirmLabel="Confirmer le retrait"
            onConfirm={() => {
              onDelete(item.id);
            }}
          />
        </div>
      )}
    </Sheet>
  );
}

/** Choix de la période des courses (raccourcis + dates libres, 31 jours au plus). */
export function PeriodSheet({
  period,
  today,
  onSave,
  onClose,
}: {
  period: Period;
  today: string;
  onSave: (period: Period) => void;
  onClose: () => void;
}) {
  const formId = useId();
  const [start, setStart] = useState(period.start);
  const [end, setEnd] = useState(period.end);
  const [submitted, setSubmitted] = useState(false);

  const error =
    !isValidIsoDate(start) || !isValidIsoDate(end)
      ? 'Dates invalides.'
      : end < start
        ? 'La fin doit suivre le début.'
        : addDays(start, 30) < end
          ? 'Choisissez 31 jours au plus.'
          : undefined;

  const presets: { label: string; period: Period }[] = [
    { label: 'Dimanche → samedi', period: defaultShoppingPeriod(today) },
    {
      label: 'Lundi → dimanche',
      period: { start: startOfWeek(today), end: addDays(startOfWeek(today), 6) },
    },
    { label: "7 jours dès aujourd'hui", period: { start: today, end: addDays(today, 6) } },
  ];

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!error) onSave({ start, end });
  };

  return (
    <Sheet open onClose={onClose} title="Période des courses" footer={footer(formId, onClose)}>
      <div className={styles.presets}>
        {presets.map((preset) => (
          <Button
            key={preset.label}
            variant="secondary"
            size="sm"
            onClick={() => {
              setStart(preset.period.start);
              setEnd(preset.period.end);
            }}
          >
            {preset.label}
          </Button>
        ))}
      </div>
      <form id={formId} className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.fieldRow}>
          <TextField label="Du" type="date" value={start} onChange={setStart} />
          <TextField
            label="Au"
            type="date"
            value={end}
            onChange={setEnd}
            error={submitted ? error : undefined}
          />
        </div>
      </form>
    </Sheet>
  );
}
