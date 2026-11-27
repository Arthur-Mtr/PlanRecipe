import { useId, useState, type SyntheticEvent } from 'react';
import { Button, Checkbox, NumberField, SelectField, Sheet } from '@/components/ui';
import type { FatPortionsRule, NutritionPlan } from '@/domain/models';
import { sortSlots } from '@/domain/nutrition-plan/editing';
import { formatDecimal, parseDecimal } from '@/utils/number';
import { fatSourceIngredients } from './fat-sources';
import type { NutritionPlanReferences } from './useNutritionPlan';
import styles from './NutritionPlan.module.scss';

interface FatRuleSheetProps {
  plan: NutritionPlan;
  references: NutritionPlanReferences;
  onSave: (rule: FatPortionsRule) => void;
  onClose: () => void;
}

/** Réglage de la règle des matières grasses (portions, repas concernés, source par défaut). */
export function FatRuleSheet({ plan, references, onSave, onClose }: FatRuleSheetProps) {
  const formId = useId();
  const rule = plan.fatPortionsRule;
  const sources = fatSourceIngredients(references);

  const [enabled, setEnabled] = useState(rule.enabled);
  const [portions, setPortions] = useState(formatDecimal(rule.portionsPerMeal));
  const [slotIds, setSlotIds] = useState<string[]>(rule.appliesToSlotIds);
  const [sourceId, setSourceId] = useState(
    rule.defaultSourceIngredientId ?? sources[0]?.ingredient.id ?? '',
  );
  const [submitted, setSubmitted] = useState(false);

  const parsedPortions = parseDecimal(portions);
  const portionsError =
    parsedPortions === null || parsedPortions <= 0
      ? 'Saisissez un nombre de portions positif.'
      : undefined;

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (enabled && portionsError) return;

    const next: FatPortionsRule = {
      enabled,
      portionsPerMeal: parsedPortions ?? rule.portionsPerMeal,
      appliesToSlotIds: plan.slots.map((s) => s.id).filter((id) => slotIds.includes(id)),
    };
    if (sourceId) next.defaultSourceIngredientId = sourceId;
    onSave(next);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title="Matières grasses"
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
        <Checkbox
          label="Ajouter des matières grasses aux repas"
          checked={enabled}
          onChange={setEnabled}
        />
        {enabled && (
          <>
            <NumberField
              label="Portions par repas"
              value={portions}
              onChange={setPortions}
              suffix="portions"
              error={submitted ? portionsError : undefined}
            />
            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Repas concernés</legend>
              {sortSlots(plan.slots).map((slot) => (
                <Checkbox
                  key={slot.id}
                  label={slot.name}
                  checked={slotIds.includes(slot.id)}
                  onChange={(checked) => {
                    setSlotIds((current) =>
                      checked ? [...current, slot.id] : current.filter((id) => id !== slot.id),
                    );
                  }}
                />
              ))}
            </fieldset>
            {sources.length > 0 ? (
              <SelectField
                label="Source par défaut pour compléter"
                value={sourceId}
                onChange={setSourceId}
                options={sources.map(({ ingredient, perPortion }) => ({
                  value: ingredient.id,
                  label: `${ingredient.name} (${perPortion} par portion)`,
                }))}
                hint="Utilisée quand la recette ne contient pas assez de matières grasses."
              />
            ) : (
              <p className={styles.targetInfo}>
                Aucun ingrédient n'est rattaché aux équivalences lipidiques.
              </p>
            )}
          </>
        )}
      </form>
    </Sheet>
  );
}
