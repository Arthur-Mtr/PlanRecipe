import { useCallback, useId, useState, type SyntheticEvent } from 'react';
import {
  Button,
  Checkbox,
  ConfirmButton,
  IconButton,
  List,
  ListItem,
  SelectField,
  Sheet,
  TextField,
} from '@/components/ui';
import {
  equivalenceRowOptions,
  parseRefKey,
  refIssue,
  refKey,
  resolveRef,
  EQUIVALENCE_FAMILY_LABELS,
} from '@/domain/equivalences/references';
import {
  DEFAULT_SHOPPING_CATEGORY,
  INGREDIENT_CATEGORY_LABELS,
  PREPARATION_STATE_LABELS,
  UNIT_LABELS,
} from '@/domain/formatting/quantity';
import { validateIngredient } from '@/domain/ingredients/library';
import {
  INGREDIENT_CATEGORIES,
  PREPARATION_STATES,
  UNITS,
  type EquivalenceRowRef,
  type EquivalenceTable,
  type Ingredient,
  type IngredientCategory,
  type PreparationState,
  type Unit,
} from '@/domain/models';
import { useAsync } from '@/hooks/useAsync';
import { createId } from '@/utils/id';
import styles from './Ingredients.module.scss';

interface IngredientSheetProps {
  /** Ingrédient à modifier ; absent pour une création. */
  ingredient?: Ingredient | undefined;
  /** Tous les ingrédients (contrôle des doublons). */
  ingredients: readonly Ingredient[];
  tables: readonly EquivalenceTable[];
  onSave: (ingredient: Ingredient) => void;
  onClose: () => void;
  onDelete?: (ingredientId: string) => void;
  findUsages?: (ingredientId: string) => Promise<string[]>;
}

const categoryOptions = INGREDIENT_CATEGORIES.map((value) => ({
  value,
  label: INGREDIENT_CATEGORY_LABELS[value],
}));
const stateOptions = PREPARATION_STATES.map((value) => ({
  value,
  label: PREPARATION_STATE_LABELS[value],
}));

/** Création ou modification d'un ingrédient, y compris ses rattachements aux équivalences. */
export function IngredientSheet({
  ingredient,
  ingredients,
  tables,
  onSave,
  onClose,
  onDelete,
  findUsages,
}: IngredientSheetProps) {
  const formId = useId();
  const [name, setName] = useState(ingredient?.name ?? '');
  const [category, setCategory] = useState<IngredientCategory>(ingredient?.category ?? 'other');
  const [allowedUnits, setAllowedUnits] = useState<Unit[]>(ingredient?.allowedUnits ?? ['g']);
  const [defaultUnit, setDefaultUnit] = useState<Unit>(ingredient?.defaultUnit ?? 'g');
  const [state, setState] = useState<PreparationState>(
    ingredient?.referenceState ?? 'notApplicable',
  );
  const [shoppingCategory, setShoppingCategory] = useState(ingredient?.shoppingCategory ?? '');
  const [notes, setNotes] = useState(ingredient?.notes ?? '');
  const [refs, setRefs] = useState<EquivalenceRowRef[]>(ingredient?.equivalenceRefs ?? []);
  const [submitted, setSubmitted] = useState(false);

  const others = ingredients.filter((i) => i.id !== ingredient?.id);
  const errors = validateIngredient({ name, allowedUnits, defaultUnit }, others);
  const effectiveDefault = allowedUnits.includes(defaultUnit) ? defaultUnit : allowedUnits[0];
  const linkedKeys = new Set(refs.map(refKey));
  const availableRows = equivalenceRowOptions(tables).filter((o) => !linkedKeys.has(o.value));

  const toggleUnit = (unit: Unit, checked: boolean) => {
    setAllowedUnits((current) =>
      checked
        ? UNITS.filter((u) => u === unit || current.includes(u))
        : current.filter((u) => u !== unit),
    );
  };

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (errors.name || errors.allowedUnits || !effectiveDefault) return;

    const now = new Date().toISOString();
    const next: Ingredient = {
      id: ingredient?.id ?? createId(),
      name: name.trim(),
      category,
      allowedUnits,
      defaultUnit: effectiveDefault,
      equivalenceRefs: refs,
      createdAt: ingredient?.createdAt ?? now,
      updatedAt: now,
    };
    if (state !== 'notApplicable') next.referenceState = state;
    if (shoppingCategory.trim()) next.shoppingCategory = shoppingCategory.trim();
    if (notes.trim()) next.notes = notes.trim();
    if (ingredient?.nutritionPer100g) next.nutritionPer100g = ingredient.nutritionPer100g;
    onSave(next);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={ingredient ? `Modifier « ${ingredient.name} »` : 'Ajouter un ingrédient'}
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
          label="Nom"
          value={name}
          onChange={setName}
          error={submitted ? errors.name : undefined}
          autoComplete="off"
        />
        <SelectField
          label="Catégorie"
          value={category}
          onChange={setCategory}
          options={categoryOptions}
        />

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Unités utilisables</legend>
          <div className={styles.unitGrid}>
            {UNITS.map((unit) => (
              <Checkbox
                key={unit}
                label={UNIT_LABELS[unit]}
                checked={allowedUnits.includes(unit)}
                onChange={(checked) => {
                  toggleUnit(unit, checked);
                }}
              />
            ))}
          </div>
          {submitted && errors.allowedUnits && (
            <p className={styles.error} role="alert">
              {errors.allowedUnits}
            </p>
          )}
        </fieldset>

        {allowedUnits.length > 1 && effectiveDefault && (
          <SelectField
            label="Unité par défaut"
            value={effectiveDefault}
            onChange={setDefaultUnit}
            options={allowedUnits.map((value) => ({ value, label: UNIT_LABELS[value] }))}
          />
        )}

        <SelectField
          label="Pesée de référence"
          value={state}
          onChange={setState}
          options={stateOptions}
          hint="Les féculents se pèsent crus, sauf les tubercules (pommes de terre, patates douces)."
        />
        <TextField
          label="Rayon de courses"
          value={shoppingCategory}
          onChange={setShoppingCategory}
          placeholder={DEFAULT_SHOPPING_CATEGORY[category]}
          hint={`Par défaut : ${DEFAULT_SHOPPING_CATEGORY[category]}.`}
          autoComplete="off"
        />
        <TextField label="Remarque" value={notes} onChange={setNotes} autoComplete="off" />

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Équivalences du carnet</legend>
          {refs.length > 0 && (
            <List label="Équivalences rattachées">
              {refs.map((ref) => {
                const resolved = resolveRef(ref, tables);
                const issue = resolved
                  ? refIssue(
                      {
                        allowedUnits,
                        ...(state !== 'notApplicable' ? { referenceState: state } : {}),
                      },
                      resolved.row,
                    )
                  : 'Équivalence introuvable.';
                const label = resolved
                  ? `${EQUIVALENCE_FAMILY_LABELS[resolved.table.family]} — ${resolved.row.label}`
                  : 'Équivalence introuvable';
                return (
                  <ListItem
                    key={refKey(ref)}
                    title={label}
                    subtitle={issue}
                    trailing={
                      <IconButton
                        icon="close"
                        label={`Retirer ${label}`}
                        onClick={() => {
                          setRefs((current) => current.filter((r) => refKey(r) !== refKey(ref)));
                        }}
                      />
                    }
                  />
                );
              })}
            </List>
          )}
          {availableRows.length > 0 && (
            <SelectField
              label="Ajouter une équivalence"
              value=""
              onChange={(key) => {
                const ref = parseRefKey(key);
                if (ref) setRefs((current) => [...current, ref]);
              }}
              options={[{ value: '', label: 'Choisir une ligne du carnet…' }, ...availableRows]}
              hint="Permet de remplacer cet aliment par un équivalent dans les recettes."
            />
          )}
        </fieldset>
      </form>

      {ingredient && onDelete && findUsages && (
        <DeleteSection ingredient={ingredient} onDelete={onDelete} findUsages={findUsages} />
      )}
    </Sheet>
  );
}

function DeleteSection({
  ingredient,
  onDelete,
  findUsages,
}: {
  ingredient: Ingredient;
  onDelete: (ingredientId: string) => void;
  findUsages: (ingredientId: string) => Promise<string[]>;
}) {
  const load = useCallback(() => findUsages(ingredient.id), [findUsages, ingredient.id]);
  const usages = useAsync(load);

  if (usages.status !== 'success') return null;

  return (
    <div className={styles.danger}>
      {usages.data.length === 0 ? (
        <ConfirmButton
          label="Supprimer cet ingrédient"
          onConfirm={() => {
            onDelete(ingredient.id);
          }}
        />
      ) : (
        <>
          <p className={styles.dangerTitle}>Suppression impossible : ingrédient utilisé par</p>
          <ul className={styles.usages}>
            {usages.data.map((usage) => (
              <li key={usage}>{usage}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
