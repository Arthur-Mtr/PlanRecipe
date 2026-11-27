import { Badge, Button, IconButton, List, ListItem } from '@/components/ui';
import { formatQuantitySpec, formatTime } from '@/domain/formatting/quantity';
import type { MealComponent, MealSlot } from '@/domain/models';
import styles from './NutritionPlan.module.scss';

interface SlotCardProps {
  slot: MealSlot;
  /** Vrai si la règle des matières grasses s'applique à ce repas. */
  hasFatRule: boolean;
  fatPortions: number;
  onEditSlot: () => void;
  onEditComponent: (component: MealComponent) => void;
  onAddComponent: () => void;
}

function componentSubtitle(component: MealComponent, slot: MealSlot): string | undefined {
  const parts: string[] = [];
  if (component.spec?.optional) parts.push('Facultatif');
  if (component.substitutesComponentId) {
    const replaced = slot.components.find((c) => c.id === component.substitutesComponentId);
    if (replaced) parts.push(`Peut remplacer : ${replaced.label}`);
  }
  if (component.notes) parts.push(component.notes);
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

/** Un repas du programme : en-tête (nom, heure, type) et aliments attendus. */
export function SlotCard({
  slot,
  hasFatRule,
  fatPortions,
  onEditSlot,
  onEditComponent,
  onAddComponent,
}: SlotCardProps) {
  const headingId = `slot-${slot.id}`;

  return (
    <section className={styles.slot} aria-labelledby={headingId}>
      <header className={styles.slotHeader}>
        <div className={styles.slotTitle}>
          <h3 id={headingId}>{slot.name}</h3>
          <div className={styles.slotMeta}>
            {slot.indicativeTime && <span>{formatTime(slot.indicativeTime)}</span>}
            <Badge tone={slot.mode === 'variable' ? 'primary' : 'neutral'}>
              {slot.mode === 'variable' ? 'Recette au choix' : 'Fixe'}
            </Badge>
            {slot.mode === 'fixed' && slot.autoAddToPlanner && <span>Ajouté au planning</span>}
          </div>
        </div>
        <IconButton icon="edit" label={`Modifier le repas ${slot.name}`} onClick={onEditSlot} />
      </header>

      {slot.components.length > 0 ? (
        <List label={`Aliments du repas ${slot.name}`}>
          {slot.components.map((component) => (
            <ListItem
              key={component.id}
              title={component.label}
              subtitle={componentSubtitle(component, slot)}
              trailing={component.spec ? formatQuantitySpec(component.spec) : 'selon préparation'}
              onClick={() => {
                onEditComponent(component);
              }}
            />
          ))}
          {hasFatRule && (
            <ListItem
              title="Matières grasses"
              subtitle="Règle du programme"
              trailing={`${String(fatPortions)} portions`}
            />
          )}
        </List>
      ) : (
        <p className={styles.emptySlot}>Aucun aliment pour ce repas.</p>
      )}

      <div>
        <Button variant="ghost" size="sm" icon="plus" onClick={onAddComponent}>
          Ajouter un aliment
        </Button>
      </div>
    </section>
  );
}
