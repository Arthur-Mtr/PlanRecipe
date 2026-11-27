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
  formatQuantity,
  PREPARATION_STATE_LABELS,
  UNIT_LABELS,
} from '@/domain/formatting/quantity';
import { sortByName } from '@/domain/ingredients/library';
import {
  PREPARATION_STATES,
  type EquivalenceTable,
  type Ingredient,
  type PreparationState,
  type Quantity,
  type RecipeIngredient,
  type RecipeIngredientRole,
  type Unit,
} from '@/domain/models';
import { equivalentIngredients, substituteQuantity } from '@/domain/recipes/library';
import { createId } from '@/utils/id';
import { formatDecimal, parseDecimal } from '@/utils/number';
import styles from './Recipes.module.scss';

interface IngredientLineSheetProps {
  line?: RecipeIngredient | undefined;
  servings: number;
  ingredients: readonly Ingredient[];
  tables: readonly EquivalenceTable[];
  onSave: (line: RecipeIngredient) => void;
  onDelete?: (lineId: string) => void;
  onClose: () => void;
}

const ROLE_OPTIONS: { value: RecipeIngredientRole; label: string }[] = [
  { value: 'main', label: 'Principal — ajusté au programme' },
  { value: 'secondary', label: 'Secondaire — quantité fixe' },
];
const stateOptions = PREPARATION_STATES.map((value) => ({
  value,
  label: PREPARATION_STATE_LABELS[value],
}));

/** Ajout, modification ou remplacement (par un équivalent) d'un ingrédient de recette. */
export function IngredientLineSheet({
  line,
  servings,
  ingredients,
  tables,
  onSave,
  onDelete,
  onClose,
}: IngredientLineSheetProps) {
  const formId = useId();
  const [ingredientId, setIngredientId] = useState(line?.ingredientId ?? '');
  const [toTaste, setToTaste] = useState(line ? !line.quantity : false);
  const [amount, setAmount] = useState(line?.quantity ? formatDecimal(line.quantity.amount) : '');
  const [unit, setUnit] = useState<Unit>(line?.quantity?.unit ?? 'g');
  const [state, setState] = useState<PreparationState>(line?.quantity?.state ?? 'notApplicable');
  const [role, setRole] = useState<RecipeIngredientRole>(line?.role ?? 'main');
  const [optional, setOptional] = useState(line?.optional ?? false);
  const [notes, setNotes] = useState(line?.notes ?? '');
  const [replacementId, setReplacementId] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const ingredient = ingredients.find((i) => i.id === ingredientId);
  const units = ingredient?.allowedUnits ?? ['g'];
  const effectiveUnit: Unit = units.includes(unit) ? unit : (units[0] ?? 'g');
  const parsed = parseDecimal(amount);
  const ingredientError = ingredient ? undefined : 'Choisissez un ingrédient.';
  const amountError =
    !toTaste && (parsed === null || parsed <= 0)
      ? 'Saisissez une quantité positive (ex. 150 ou 1,5).'
      : undefined;

  const selectIngredient = (id: string) => {
    setIngredientId(id);
    const next = ingredients.find((i) => i.id === id);
    if (!next) return;
    if (!next.allowedUnits.includes(unit)) setUnit(next.defaultUnit);
    setState(next.referenceState ?? 'notApplicable');
    if (!line) setRole(next.category === 'spices-condiments' ? 'secondary' : 'main');
  };

  // Quantité actuelle de la ligne (pour la conversion vers un équivalent).
  const currentLine: RecipeIngredient | undefined =
    ingredient && parsed !== null && !toTaste
      ? {
          id: 'preview',
          ingredientId,
          role,
          optional,
          quantity: {
            amount: parsed,
            unit: effectiveUnit,
            ...(state !== 'notApplicable' ? { state } : {}),
          },
        }
      : undefined;
  const replacement = ingredients.find((i) => i.id === replacementId);
  const substitution =
    ingredient && replacement && currentLine
      ? substituteQuantity(currentLine, servings, ingredient, replacement, tables)
      : undefined;

  const applyReplacement = () => {
    if (!replacement || substitution?.status !== 'converted') return;
    setIngredientId(replacement.id);
    const quantity = substitution.quantity;
    if (quantity) {
      setAmount(formatDecimal(quantity.amount));
      setUnit(quantity.unit);
      setState(quantity.state ?? 'notApplicable');
    }
    setReplacementId('');
  };

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (ingredientError || amountError) return;

    const next: RecipeIngredient = { id: line?.id ?? createId(), ingredientId, role, optional };
    if (!toTaste && parsed !== null) {
      const quantity: Quantity = { amount: parsed, unit: effectiveUnit };
      if (state !== 'notApplicable') quantity.state = state;
      next.quantity = quantity;
    }
    if (notes.trim()) next.notes = notes.trim();
    onSave(next);
  };

  const equivalents = ingredient ? equivalentIngredients(ingredient, ingredients) : [];

  return (
    <Sheet
      open
      onClose={onClose}
      title={line && ingredient ? `Modifier « ${ingredient.name} »` : 'Ajouter un ingrédient'}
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
        <SelectField
          label="Ingrédient"
          value={ingredientId}
          onChange={selectIngredient}
          options={[
            { value: '', label: 'Choisir un ingrédient…' },
            ...sortByName(ingredients).map((i) => ({ value: i.id, label: i.name })),
          ]}
          error={submitted ? ingredientError : undefined}
        />
        <Checkbox label="Selon les goûts (sans quantité)" checked={toTaste} onChange={setToTaste} />
        {!toTaste && (
          <>
            <div className={styles.fieldRow}>
              <NumberField
                label="Quantité (recette entière)"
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
            <SelectField label="Pesée" value={state} onChange={setState} options={stateOptions} />
          </>
        )}
        <SelectField label="Rôle" value={role} onChange={setRole} options={ROLE_OPTIONS} />
        <Checkbox label="Facultatif" checked={optional} onChange={setOptional} />
        <TextField label="Remarque" value={notes} onChange={setNotes} autoComplete="off" />

        {equivalents.length > 0 && (
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>Remplacer par un équivalent</legend>
            <SelectField
              label="Équivalent"
              value={replacementId}
              onChange={setReplacementId}
              options={[
                { value: '', label: 'Choisir un équivalent…' },
                ...equivalents.map((i) => ({ value: i.id, label: i.name })),
              ]}
              hint="La quantité est recalculée avec les équivalences du carnet."
            />
            {substitution?.status === 'converted' && replacement && (
              <div className={styles.substitution}>
                <p>
                  {replacement.name} :{' '}
                  <strong>
                    {substitution.quantity
                      ? `≈ ${formatQuantity(substitution.quantity)}`
                      : 'selon les goûts'}
                  </strong>
                  {substitution.method === 'proportional' && (
                    <span className={styles.muted}> (calcul proportionnel)</span>
                  )}
                </p>
                <Button size="sm" variant="secondary" onClick={applyReplacement}>
                  Remplacer
                </Button>
              </div>
            )}
            {substitution?.status === 'unavailable' && (
              <p className={styles.notice}>{substitution.reason}</p>
            )}
          </fieldset>
        )}
      </form>

      {line && onDelete && (
        <div className={styles.danger}>
          <ConfirmButton
            label="Retirer cet ingrédient"
            confirmLabel="Confirmer le retrait"
            onConfirm={() => {
              onDelete(line.id);
            }}
          />
        </div>
      )}
    </Sheet>
  );
}
