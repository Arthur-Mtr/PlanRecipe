import type { EntityId, FatPortionsRule, MealComponent, MealSlot, NutritionPlan } from '../models';

/**
 * Opérations pures sur le programme alimentaire. Elles retournent un nouveau programme
 * sans modifier l'original : l'interface les compose puis enregistre le résultat.
 */

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTime(value: string): boolean {
  return TIME_PATTERN.test(value);
}

/** Programme actif ; à défaut, le premier disponible. */
export function pickActivePlan(plans: readonly NutritionPlan[]): NutritionPlan | undefined {
  return plans.find((plan) => plan.isActive) ?? plans[0];
}

/** Tri chronologique (heure indicative), puis par ordre ; les créneaux sans heure en dernier. */
export function sortSlots(slots: readonly MealSlot[]): MealSlot[] {
  return [...slots].sort((a, b) => {
    if (a.indicativeTime && b.indicativeTime && a.indicativeTime !== b.indicativeTime) {
      return a.indicativeTime.localeCompare(b.indicativeTime);
    }
    if (a.indicativeTime && !b.indicativeTime) return -1;
    if (!a.indicativeTime && b.indicativeTime) return 1;
    return a.order - b.order;
  });
}

export function nextSlotOrder(plan: NutritionPlan): number {
  return plan.slots.reduce((max, slot) => Math.max(max, slot.order), 0) + 1;
}

/** Ajoute le créneau, ou le remplace s'il existe déjà (même identifiant). */
export function upsertSlot(plan: NutritionPlan, slot: MealSlot): NutritionPlan {
  const exists = plan.slots.some((s) => s.id === slot.id);
  return {
    ...plan,
    slots: exists ? plan.slots.map((s) => (s.id === slot.id ? slot : s)) : [...plan.slots, slot],
  };
}

/** Supprime le créneau et le retire de la règle des matières grasses. */
export function removeSlot(plan: NutritionPlan, slotId: EntityId): NutritionPlan {
  return {
    ...plan,
    slots: plan.slots.filter((s) => s.id !== slotId),
    fatPortionsRule: {
      ...plan.fatPortionsRule,
      appliesToSlotIds: plan.fatPortionsRule.appliesToSlotIds.filter((id) => id !== slotId),
    },
  };
}

function mapSlot(
  plan: NutritionPlan,
  slotId: EntityId,
  update: (slot: MealSlot) => MealSlot,
): NutritionPlan {
  if (!plan.slots.some((s) => s.id === slotId)) {
    throw new Error(`Créneau introuvable : ${slotId}`);
  }
  return { ...plan, slots: plan.slots.map((s) => (s.id === slotId ? update(s) : s)) };
}

export function upsertComponent(
  plan: NutritionPlan,
  slotId: EntityId,
  component: MealComponent,
): NutritionPlan {
  return mapSlot(plan, slotId, (slot) => {
    const exists = slot.components.some((c) => c.id === component.id);
    return {
      ...slot,
      components: exists
        ? slot.components.map((c) => (c.id === component.id ? component : c))
        : [...slot.components, component],
    };
  });
}

/** Supprime le composant ; les composants qui le substituaient deviennent autonomes. */
export function removeComponent(
  plan: NutritionPlan,
  slotId: EntityId,
  componentId: EntityId,
): NutritionPlan {
  return mapSlot(plan, slotId, (slot) => ({
    ...slot,
    components: slot.components
      .filter((c) => c.id !== componentId)
      .map((c) => {
        if (c.substitutesComponentId !== componentId) return c;
        const { substitutesComponentId: _removed, ...rest } = c;
        return rest;
      }),
  }));
}

export function updateFatRule(plan: NutritionPlan, rule: FatPortionsRule): NutritionPlan {
  return { ...plan, fatPortionsRule: rule };
}

/** Créneaux auxquels la règle des matières grasses s'applique effectivement. */
export function fatRuleSlots(plan: NutritionPlan): MealSlot[] {
  if (!plan.fatPortionsRule.enabled) return [];
  return sortSlots(plan.slots.filter((s) => plan.fatPortionsRule.appliesToSlotIds.includes(s.id)));
}
