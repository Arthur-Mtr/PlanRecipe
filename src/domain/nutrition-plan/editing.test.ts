import { describe, expect, it } from 'vitest';
import { PDM6_PLAN, PDM6_SLOT_IDS } from '@/data/seeds';
import type { MealSlot } from '../models';
import {
  fatRuleSlots,
  isValidTime,
  nextSlotOrder,
  pickActivePlan,
  removeComponent,
  removeSlot,
  sortSlots,
  updateFatRule,
  upsertComponent,
  upsertSlot,
} from './editing';

const lunch = () => {
  const slot = PDM6_PLAN.slots.find((s) => s.id === PDM6_SLOT_IDS.lunch);
  if (!slot) throw new Error('Déjeuner absent du seed');
  return slot;
};

describe('isValidTime', () => {
  it.each(['00:00', '08:00', '12:30', '23:59'])('accepte %s', (t) => {
    expect(isValidTime(t)).toBe(true);
  });
  it.each(['', '8:00', '24:00', '12:60', '12h30'])('refuse « %s »', (t) => {
    expect(isValidTime(t)).toBe(false);
  });
});

describe('pickActivePlan', () => {
  it('retourne le programme actif, sinon le premier, sinon rien', () => {
    const inactive = { ...PDM6_PLAN, id: 'other', isActive: false };
    expect(pickActivePlan([inactive, PDM6_PLAN])?.id).toBe(PDM6_PLAN.id);
    expect(pickActivePlan([inactive])?.id).toBe('other');
    expect(pickActivePlan([])).toBeUndefined();
  });
});

describe('sortSlots', () => {
  it('trie par heure, puis par ordre, et place les créneaux sans heure à la fin', () => {
    const slot = (id: string, order: number, indicativeTime?: string): MealSlot => ({
      id,
      name: id,
      order,
      mode: 'fixed',
      autoAddToPlanner: true,
      components: [],
      ...(indicativeTime ? { indicativeTime } : {}),
    });
    const sorted = sortSlots([
      slot('sans-heure', 0),
      slot('soir', 1, '20:00'),
      slot('matin', 9, '08:00'),
      slot('matin-bis', 2, '08:00'),
    ]);
    expect(sorted.map((s) => s.id)).toEqual(['matin-bis', 'matin', 'soir', 'sans-heure']);
  });
});

describe('Créneaux', () => {
  it('ajoute un créneau avec un ordre suivant', () => {
    const plan = upsertSlot(PDM6_PLAN, {
      id: 'new',
      name: 'Collation du matin',
      order: nextSlotOrder(PDM6_PLAN),
      mode: 'fixed',
      autoAddToPlanner: true,
      components: [],
    });
    expect(plan.slots).toHaveLength(6);
    expect(plan.slots.at(-1)?.order).toBe(6);
    expect(PDM6_PLAN.slots).toHaveLength(5); // l'original n'est pas modifié
  });

  it('modifie un créneau existant', () => {
    const plan = upsertSlot(PDM6_PLAN, { ...lunch(), indicativeTime: '13:00' });
    expect(plan.slots.find((s) => s.id === PDM6_SLOT_IDS.lunch)?.indicativeTime).toBe('13:00');
    expect(plan.slots).toHaveLength(5);
  });

  it('supprime un créneau et le retire de la règle des matières grasses', () => {
    const plan = removeSlot(PDM6_PLAN, PDM6_SLOT_IDS.lunch);
    expect(plan.slots.some((s) => s.id === PDM6_SLOT_IDS.lunch)).toBe(false);
    expect(plan.fatPortionsRule.appliesToSlotIds).toEqual([PDM6_SLOT_IDS.dinner]);
  });
});

describe('Composants', () => {
  it('modifie la quantité de référence d’un composant', () => {
    const protein = lunch().components[0];
    if (!protein) throw new Error('Composant absent');
    const plan = upsertComponent(PDM6_PLAN, PDM6_SLOT_IDS.lunch, {
      ...protein,
      spec: {
        quantity: { amount: 180, unit: 'g', state: 'raw' },
        kind: 'approximate',
        optional: false,
      },
    });
    const updated = plan.slots.find((s) => s.id === PDM6_SLOT_IDS.lunch)?.components[0];
    expect(updated?.spec?.quantity.amount).toBe(180);
    // Le dîner, de même structure, n'est pas affecté.
    const dinner = plan.slots.find((s) => s.id === PDM6_SLOT_IDS.dinner);
    expect(dinner?.components[0]?.spec?.quantity.amount).toBe(150);
  });

  it('ajoute un composant', () => {
    const plan = upsertComponent(PDM6_PLAN, PDM6_SLOT_IDS.lunch, {
      id: 'soup',
      label: 'Soupe',
      target: { type: 'free', description: 'Soupe' },
    });
    expect(plan.slots.find((s) => s.id === PDM6_SLOT_IDS.lunch)?.components.at(-1)?.id).toBe(
      'soup',
    );
  });

  it('supprime un composant et détache ses substituts', () => {
    const starches = lunch().components.find((c) => c.label === 'Féculents');
    if (!starches) throw new Error('Féculents absents');
    const plan = removeComponent(PDM6_PLAN, PDM6_SLOT_IDS.lunch, starches.id);
    const components = plan.slots.find((s) => s.id === PDM6_SLOT_IDS.lunch)?.components ?? [];
    expect(components.some((c) => c.id === starches.id)).toBe(false);
    const bread = components.find((c) => c.label === 'Pain non blanc');
    expect(bread).toBeDefined();
    expect(bread?.substitutesComponentId).toBeUndefined();
  });

  it('refuse un créneau inconnu', () => {
    expect(() => removeComponent(PDM6_PLAN, 'inconnu', 'x')).toThrow(/introuvable/);
  });
});

describe('Règle des matières grasses', () => {
  it('liste les créneaux concernés, ou aucun si la règle est désactivée', () => {
    expect(fatRuleSlots(PDM6_PLAN).map((s) => s.name)).toEqual(['Déjeuner', 'Dîner']);
    const disabled = updateFatRule(PDM6_PLAN, { ...PDM6_PLAN.fatPortionsRule, enabled: false });
    expect(fatRuleSlots(disabled)).toEqual([]);
  });
});
