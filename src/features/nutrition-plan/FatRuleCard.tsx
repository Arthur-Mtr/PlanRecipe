import { Button, Card } from '@/components/ui';
import type { NutritionPlan } from '@/domain/models';
import { fatRuleSlots } from '@/domain/nutrition-plan/editing';
import { formatDecimal } from '@/utils/number';
import { fatSourceIngredients } from './fat-sources';
import type { NutritionPlanReferences } from './useNutritionPlan';
import styles from './NutritionPlan.module.scss';

interface FatRuleCardProps {
  plan: NutritionPlan;
  references: NutritionPlanReferences;
  onEdit: () => void;
}

/** Résumé de la règle des matières grasses. */
export function FatRuleCard({ plan, references, onEdit }: FatRuleCardProps) {
  const rule = plan.fatPortionsRule;
  const slots = fatRuleSlots(plan);
  const source = fatSourceIngredients(references).find(
    (s) => s.ingredient.id === rule.defaultSourceIngredientId,
  );

  return (
    <Card className={styles.stack}>
      {rule.enabled && slots.length > 0 ? (
        <>
          <p>
            <strong>{formatDecimal(rule.portionsPerMeal)} portions</strong> par repas :{' '}
            {slots.map((s) => s.name).join(', ')}.
          </p>
          <p className={styles.muted}>
            Les matières grasses de la recette comptent. S'il en manque, le complément est ajouté
            avec{' '}
            {source
              ? `${source.ingredient.name} (${source.perPortion} par portion)`
              : 'la source par défaut'}{' '}
            aux quantités du repas et à la liste de courses.
          </p>
        </>
      ) : (
        <p className={styles.muted}>Aucune matière grasse n'est ajoutée automatiquement.</p>
      )}
      <div>
        <Button variant="secondary" size="sm" onClick={onEdit}>
          Modifier
        </Button>
      </div>
    </Card>
  );
}
