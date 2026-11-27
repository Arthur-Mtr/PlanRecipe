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
  INGREDIENT_CATEGORY_LABELS,
  PREPARATION_STATE_LABELS,
  QUANTITY_KIND_LABELS,
  UNIT_LABELS,
} from '@/domain/formatting/quantity';
import {
  INGREDIENT_CATEGORIES,
  PREPARATION_STATES,
  QUANTITY_KINDS,
  UNITS,
  type MealComponent,
  type IngredientCategory,
  type MealComponentTarget,
  type PreparationState,
  type Quantity,
  type QuantityKind,
  type Unit,
} from '@/domain/models';
import { EQUIVALENCE_FAMILY_LABELS } from '@/domain/equivalences/references';
import { sortByName } from '@/domain/ingredients/library';
import { createId } from '@/utils/id';
import { formatDecimal, parseDecimal } from '@/utils/number';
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

type TargetType = MealComponentTarget['type'];

const TARGET_TYPE_OPTIONS: { value: TargetType; label: string }[] = [
  { value: 'free', label: 'Saisie libre' },
  { value: 'ingredient', label: 'Un ingrédient de la bibliothèque' },
  { value: 'equivalence', label: 'Une famille d’équivalences' },
  { value: 'category', label: 'Une catégorie d’ingrédients (ex. légumes)' },
];

const categoryOptions = INGREDIENT_CATEGORIES.map((value) => ({
  value,
  label: INGREDIENT_CATEGORY_LABELS[value],
}));

const unitOptions = UNITS.map((value) => ({ value, label: UNIT_LABELS[value] }));
const kindOptions = QUANTITY_KINDS.map((value) => ({ value, label: QUANTITY_KIND_LABELS[value] }));
const stateOptions = PREPARATION_STATES.map((value) => ({
  value,
  label: PREPARATION_STATE_LABELS[value],
}));

/**
 * Ajout ou modification d'un aliment attendu dans un repas : libellé, quantité de référence,
 * nature (fixe, environ, minimum, maximum), état de pesée, caractère facultatif.
 * Rattachement au choix : saisie libre, ingrédient de la bibliothèque ou famille d'équivalences
 * (éventuellement avec un aliment de référence).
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

  const initialTarget = component?.target;
  const [targetType, setTargetType] = useState<TargetType>(initialTarget?.type ?? 'free');
  const [ingredientId, setIngredientId] = useState(
    initialTarget?.type === 'ingredient' ? initialTarget.ingredientId : '',
  );
  const [tableId, setTableId] = useState(
    initialTarget?.type === 'equivalence' ? initialTarget.tableId : '',
  );
  const [rowId, setRowId] = useState(
    initialTarget?.type === 'equivalence' ? (initialTarget.rowId ?? '') : '',
  );
  const [category, setCategory] = useState<IngredientCategory>(
    initialTarget?.type === 'category' ? initialTarget.category : 'vegetables',
  );

  const ingredientOptions = sortByName(references.ingredients).map((i) => ({
    value: i.id,
    label: i.name,
  }));
  const table = references.tables.find((t) => t.id === tableId);

  const parsedAmount = parseDecimal(amount);
  const labelError = label.trim() === '' ? 'Indiquez un libellé.' : undefined;
  const amountError =
    hasQuantity && (parsedAmount === null || parsedAmount <= 0)
      ? 'Saisissez une quantité positive (ex. 150 ou 1,5).'
      : undefined;
  const targetError =
    (targetType === 'ingredient' && !ingredientId) || (targetType === 'equivalence' && !table)
      ? 'Faites un choix.'
      : undefined;

  const buildTarget = (description: string): MealComponentTarget => {
    if (targetType === 'ingredient') return { type: 'ingredient', ingredientId };
    if (targetType === 'category') return { type: 'category', category };
    if (targetType === 'equivalence') {
      return rowId ? { type: 'equivalence', tableId, rowId } : { type: 'equivalence', tableId };
    }
    return { type: 'free', description };
  };

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (labelError || amountError || targetError) return;

    const trimmedLabel = label.trim();
    const target = buildTarget(trimmedLabel);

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
        <TextField
          label="Libellé"
          value={label}
          onChange={setLabel}
          error={submitted ? labelError : undefined}
          autoComplete="off"
        />
        <SelectField
          label="Rattacher à"
          value={targetType}
          onChange={setTargetType}
          options={TARGET_TYPE_OPTIONS}
          hint={
            targetType === 'free'
              ? 'Aliment décrit librement (ex. eau, légumes au choix).'
              : targetType === 'ingredient'
                ? 'Un ingrédient précis de la bibliothèque (utile pour les repas fixes).'
                : targetType === 'category'
                  ? 'Tout ingrédient de cette catégorie compte (ex. légumes des recettes).'
                  : 'Une famille du carnet : l’aliment est choisi parmi ses équivalents.'
          }
        />
        {targetType === 'category' && (
          <SelectField
            label="Catégorie"
            value={category}
            onChange={setCategory}
            options={categoryOptions}
          />
        )}
        {targetType === 'ingredient' && (
          <SelectField
            label="Ingrédient"
            value={ingredientId}
            onChange={setIngredientId}
            options={[{ value: '', label: 'Choisir un ingrédient…' }, ...ingredientOptions]}
            error={submitted ? targetError : undefined}
          />
        )}
        {targetType === 'equivalence' && (
          <>
            <SelectField
              label="Famille d'équivalences"
              value={tableId}
              onChange={(value) => {
                setTableId(value);
                setRowId('');
              }}
              options={[
                { value: '', label: 'Choisir une famille…' },
                ...references.tables.map((t) => ({
                  value: t.id,
                  label: EQUIVALENCE_FAMILY_LABELS[t.family],
                })),
              ]}
              error={submitted ? targetError : undefined}
            />
            {table && (
              <SelectField
                label="Aliment de référence"
                value={rowId}
                onChange={setRowId}
                options={[
                  { value: '', label: 'Toute la famille' },
                  ...table.rows.map((r) => ({ value: r.id, label: r.label })),
                ]}
              />
            )}
          </>
        )}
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
