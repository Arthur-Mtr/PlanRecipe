import { useState } from 'react';
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/ui';
import type { MealComponent, MealSlot } from '@/domain/models';
import {
  nextSlotOrder,
  removeComponent,
  removeSlot,
  sortSlots,
  updateFatRule,
  upsertComponent,
  upsertSlot,
} from '@/domain/nutrition-plan/editing';
import { DataBackupSection } from '@/features/data-backup/DataBackupSection';
import { ComponentSheet } from './ComponentSheet';
import { FatRuleCard } from './FatRuleCard';
import { FatRuleSheet } from './FatRuleSheet';
import { SlotCard } from './SlotCard';
import { SlotSheet } from './SlotSheet';
import { useNutritionPlan } from './useNutritionPlan';
import styles from './NutritionPlan.module.scss';

/** Feuille ouverte : un seul formulaire à la fois. */
type Editing =
  | { kind: 'slot'; slot?: MealSlot }
  | { kind: 'component'; slot: MealSlot; component?: MealComponent }
  | { kind: 'fat' }
  | null;

/** Espace personnel : programme alimentaire de référence (consultation et modification). */
export function NutritionPlanPage() {
  const { result, plan, save } = useNutritionPlan();
  const [editing, setEditing] = useState<Editing>(null);
  const close = () => {
    setEditing(null);
  };

  const header = (
    <PageHeader
      title="Mon programme"
      subtitle="Quelles règles mon alimentation doit-elle respecter ?"
    />
  );

  if (result.status === 'loading') {
    return (
      <>
        {header}
        <LoadingState label="Chargement du programme…" />
      </>
    );
  }
  if (result.status === 'error') {
    return (
      <>
        {header}
        <ErrorState message="Le programme n'a pas pu être chargé." onRetry={result.reload} />
      </>
    );
  }
  if (!plan) {
    return (
      <>
        {header}
        <EmptyState icon="clipboard" title="Aucun programme">
          <p>Aucun programme alimentaire n'est enregistré sur cet appareil.</p>
        </EmptyState>
      </>
    );
  }

  const references = { ingredients: result.data.ingredients, tables: result.data.tables };
  const rule = plan.fatPortionsRule;

  /** Enregistre puis ferme la feuille si l'enregistrement a réussi. */
  const commit = async (next: typeof plan, message: string) => {
    if (await save(next, message)) close();
  };

  return (
    <>
      {header}

      <Card className={styles.intro}>
        <h2 className={styles.planName}>Programme {plan.name}</h2>
        {plan.description && <p className={styles.muted}>{plan.description}</p>}
        <p className={styles.disclaimer}>
          Les équivalences alimentaires sont des repères approximatifs issus du carnet du
          diététicien, pas des calculs nutritionnels exacts.
        </p>
      </Card>

      <section className={styles.section} aria-labelledby="slots-title">
        <div className={styles.sectionHeader}>
          <h2 id="slots-title" className={styles.sectionTitle}>
            Repas de la journée
          </h2>
          <Button
            size="sm"
            variant="secondary"
            icon="plus"
            onClick={() => {
              setEditing({ kind: 'slot' });
            }}
          >
            Ajouter un repas
          </Button>
        </div>
        {sortSlots(plan.slots).map((slot) => (
          <SlotCard
            key={slot.id}
            slot={slot}
            hasFatRule={rule.enabled && rule.appliesToSlotIds.includes(slot.id)}
            fatPortions={rule.portionsPerMeal}
            onEditSlot={() => {
              setEditing({ kind: 'slot', slot });
            }}
            onEditComponent={(component) => {
              setEditing({ kind: 'component', slot, component });
            }}
            onAddComponent={() => {
              setEditing({ kind: 'component', slot });
            }}
          />
        ))}
      </section>

      <section className={styles.section} aria-labelledby="fat-title">
        <h2 id="fat-title" className={styles.sectionTitle}>
          Matières grasses
        </h2>
        <FatRuleCard
          plan={plan}
          references={references}
          onEdit={() => {
            setEditing({ kind: 'fat' });
          }}
        />
      </section>

      {plan.recommendations.length > 0 && (
        <section className={styles.section} aria-labelledby="reco-title">
          <h2 id="reco-title" className={styles.sectionTitle}>
            Recommandations du diététicien
          </h2>
          <Card>
            <ul className={styles.recommendations}>
              {plan.recommendations.map((recommendation) => (
                <li key={recommendation}>{recommendation}</li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      <DataBackupSection />

      {editing?.kind === 'slot' && (
        <SlotSheet
          key={editing.slot?.id ?? 'new'}
          slot={editing.slot}
          nextOrder={nextSlotOrder(plan)}
          onClose={close}
          onSave={(slot) => {
            void commit(upsertSlot(plan, slot), editing.slot ? 'Repas modifié' : 'Repas ajouté');
          }}
          onDelete={(slotId) => {
            void commit(removeSlot(plan, slotId), 'Repas supprimé');
          }}
        />
      )}

      {editing?.kind === 'component' && (
        <ComponentSheet
          key={editing.component?.id ?? `new-${editing.slot.id}`}
          slotName={editing.slot.name}
          component={editing.component}
          references={references}
          onClose={close}
          onSave={(component) => {
            void commit(
              upsertComponent(plan, editing.slot.id, component),
              editing.component ? 'Aliment modifié' : 'Aliment ajouté',
            );
          }}
          onDelete={(componentId) => {
            void commit(removeComponent(plan, editing.slot.id, componentId), 'Aliment retiré');
          }}
        />
      )}

      {editing?.kind === 'fat' && (
        <FatRuleSheet
          plan={plan}
          references={references}
          onClose={close}
          onSave={(fatRule) => {
            void commit(updateFatRule(plan, fatRule), 'Règle des matières grasses enregistrée');
          }}
        />
      )}
    </>
  );
}
