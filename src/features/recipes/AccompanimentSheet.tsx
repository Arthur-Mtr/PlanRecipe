import { useId, useState, type SyntheticEvent } from 'react';
import { Button, ConfirmButton, NumberField, SelectField, Sheet, TextField } from '@/components/ui';
import { EQUIVALENCE_FAMILY_LABELS } from '@/domain/equivalences/references';
import { UNIT_LABELS } from '@/domain/formatting/quantity';
import { sortByName } from '@/domain/ingredients/library';
import type {
  AccompanimentTarget,
  EquivalenceTable,
  Ingredient,
  RecipeAccompaniment,
  Unit,
} from '@/domain/models';
import { createId } from '@/utils/id';
import { formatDecimal, parseDecimal } from '@/utils/number';
import styles from './Recipes.module.scss';

interface AccompanimentSheetProps {
  accompaniment?: RecipeAccompaniment | undefined;
  ingredients: readonly Ingredient[];
  tables: readonly EquivalenceTable[];
  onSave: (accompaniment: RecipeAccompaniment) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

type Kind = AccompanimentTarget['type'];

const KIND_OPTIONS: { value: Kind; label: string }[] = [
  { value: 'ingredient', label: 'Un ingrédient précis (ex. yaourt nature)' },
  { value: 'equivalence', label: 'Au choix dans une famille (ex. fruit)' },
];

/** Ajout ou modification d'un accompagnement servi avec chaque portion (laitage, fruit…). */
export function AccompanimentSheet({
  accompaniment,
  ingredients,
  tables,
  onSave,
  onDelete,
  onClose,
}: AccompanimentSheetProps) {
  const formId = useId();
  const target = accompaniment?.target;
  const portionTables = tables.filter(
    (t) => t.references.length === 1 && t.references[0]?.unit === 'portion',
  );
  const [kind, setKind] = useState<Kind>(target?.type ?? 'ingredient');
  const [ingredientId, setIngredientId] = useState(
    target?.type === 'ingredient' ? target.ingredientId : '',
  );
  const [tableId, setTableId] = useState(
    target?.type === 'equivalence' ? target.tableId : (portionTables[0]?.id ?? ''),
  );
  const [label, setLabel] = useState(accompaniment?.label ?? '');
  const [amount, setAmount] = useState(
    accompaniment ? formatDecimal(accompaniment.quantityPerPortion.amount) : '1',
  );
  const [unit, setUnit] = useState<Unit>(accompaniment?.quantityPerPortion.unit ?? 'unit');
  const [submitted, setSubmitted] = useState(false);

  const ingredient = ingredients.find((i) => i.id === ingredientId);
  const table = portionTables.find((t) => t.id === tableId);
  const units: Unit[] = kind === 'equivalence' ? ['portion'] : (ingredient?.allowedUnits ?? ['g']);
  const effectiveUnit: Unit = units.includes(unit) ? unit : (units[0] ?? 'g');
  const parsed = parseDecimal(amount);
  const defaultLabel =
    kind === 'ingredient'
      ? (ingredient?.name ?? '')
      : table
        ? `${EQUIVALENCE_FAMILY_LABELS[table.family]} au choix`
        : '';

  const targetError =
    kind === 'ingredient' && !ingredient
      ? 'Choisissez un ingrédient.'
      : kind === 'equivalence' && !table
        ? 'Choisissez une famille.'
        : undefined;
  const amountError =
    parsed === null || parsed <= 0 ? 'Saisissez une quantité positive.' : undefined;

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (targetError || amountError || parsed === null) return;
    onSave({
      id: accompaniment?.id ?? createId(),
      label: label.trim() || defaultLabel,
      target:
        kind === 'ingredient'
          ? { type: 'ingredient', ingredientId }
          : { type: 'equivalence', tableId },
      quantityPerPortion: { amount: parsed, unit: effectiveUnit },
    });
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={accompaniment ? `Modifier « ${accompaniment.label} »` : 'Ajouter un accompagnement'}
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
        <SelectField label="Type" value={kind} onChange={setKind} options={KIND_OPTIONS} />
        {kind === 'ingredient' ? (
          <SelectField
            label="Ingrédient"
            value={ingredientId}
            onChange={setIngredientId}
            options={[
              { value: '', label: 'Choisir un ingrédient…' },
              ...sortByName(ingredients).map((i) => ({ value: i.id, label: i.name })),
            ]}
            error={submitted ? targetError : undefined}
          />
        ) : (
          <SelectField
            label="Famille"
            value={tableId}
            onChange={setTableId}
            options={portionTables.map((t) => ({
              value: t.id,
              label: EQUIVALENCE_FAMILY_LABELS[t.family],
            }))}
            error={submitted ? targetError : undefined}
          />
        )}
        <div className={styles.fieldRow}>
          <NumberField
            label="Quantité par portion"
            value={amount}
            onChange={setAmount}
            error={submitted ? amountError : undefined}
          />
          <SelectField
            label="Unité"
            value={effectiveUnit}
            onChange={setUnit}
            options={units.map((value) => ({ value, label: UNIT_LABELS[value] }))}
          />
        </div>
        <TextField
          label="Libellé"
          value={label}
          onChange={setLabel}
          placeholder={defaultLabel}
          hint="Facultatif : par défaut, le nom de l'ingrédient ou de la famille."
          autoComplete="off"
        />
      </form>
      {accompaniment && onDelete && (
        <div className={styles.danger}>
          <ConfirmButton
            label="Retirer cet accompagnement"
            confirmLabel="Confirmer le retrait"
            onConfirm={() => {
              onDelete(accompaniment.id);
            }}
          />
        </div>
      )}
    </Sheet>
  );
}
