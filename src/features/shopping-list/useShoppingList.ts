import { useCallback, useMemo, useState } from 'react';
import { useStorage } from '@/app/storage/useStorage';
import { useToast } from '@/components/ui';
import { defaultShoppingPeriod, toIsoDate } from '@/domain/meal-planner/dates';
import { mealsForPeriod } from '@/domain/meal-planner/meals';
import type {
  InventoryItem,
  IsoDate,
  ManualShoppingItem,
  Quantity,
  ShoppingList,
} from '@/domain/models';
import {
  aggregateNeeds,
  buildShoppingLines,
  emptyShoppingList,
  shoppingListId,
  type ShoppingLine,
} from '@/domain/shopping/shopping-list';
import { useAsync } from '@/hooks/useAsync';
import { usePlanning } from '@/features/meal-planner/usePlanning';

export interface Period {
  start: IsoDate;
  end: IsoDate;
}

const PERIOD_KEY = 'shoppingPeriod';

interface ShoppingData {
  inventory: InventoryItem[];
  lists: ShoppingList[];
  savedPeriod: Period | undefined;
}

/**
 * Liste de courses de la période : besoins recalculés à chaque rendu depuis le planning
 * (repas avec recette + repas fixes), le programme et l'inventaire ; état utilisateur
 * (coches, quantités modifiées, ajouts) enregistré localement à chaque action.
 */
export function useShoppingList() {
  const storage = useStorage();
  const toast = useToast();
  const planning = usePlanning();
  const [period, setPeriodState] = useState<Period | null>(null);
  const [localLists, setLocalLists] = useState<Record<string, ShoppingList>>({});

  const load = useCallback(async (): Promise<ShoppingData> => {
    const [inventory, lists, savedPeriod] = await Promise.all([
      storage.inventory.getAll(),
      storage.shoppingLists.getAll(),
      storage.meta.get<Period>(PERIOD_KEY),
    ]);
    return { inventory, lists, savedPeriod };
  }, [storage]);
  const result = useAsync(load);
  const data = result.status === 'success' ? result.data : undefined;

  const current: Period =
    period ?? data?.savedPeriod ?? defaultShoppingPeriod(toIsoDate(new Date()));
  const listId = shoppingListId(current.start, current.end);
  const list = localLists[listId] ?? data?.lists.find((l) => l.id === listId) ?? undefined;

  const context = planning.context;
  const meals = useMemo(
    () =>
      context ? mealsForPeriod(current.start, current.end, planning.plannedMeals, context) : [],
    [context, current.start, current.end, planning.plannedMeals],
  );
  const lines = useMemo(
    () =>
      buildShoppingLines(
        aggregateNeeds(meals),
        context?.ingredients ?? [],
        data?.inventory ?? [],
        list,
      ),
    [meals, context, data, list],
  );

  /** Applique une modification à la liste de la période et l'enregistre. */
  const update = useCallback(
    async (change: (list: ShoppingList) => ShoppingList) => {
      const now = new Date().toISOString();
      const base = list ?? emptyShoppingList(current.start, current.end, now);
      const next = { ...change(base), updatedAt: now };
      setLocalLists((all) => ({ ...all, [next.id]: next }));
      try {
        await storage.shoppingLists.put(next);
      } catch {
        toast.show("L'enregistrement a échoué. Réessayez.", 'error');
      }
    },
    [list, current.start, current.end, storage, toast],
  );

  const toggle = useCallback(
    (line: ShoppingLine) =>
      update((l) =>
        line.source === 'manual'
          ? {
              ...l,
              manualItems: l.manualItems.map((item) =>
                `manual|${item.id}` === line.key ? { ...item, checked: !item.checked } : item,
              ),
            }
          : {
              ...l,
              generated: {
                ...l.generated,
                [line.key]: { ...l.generated[line.key], checked: !line.checked },
              },
            },
      ),
    [update],
  );

  /** Quantité saisie à la place du calcul (`undefined` : revenir au calcul). */
  const setOverride = useCallback(
    (key: string, quantity: Quantity | undefined) =>
      update((l) => {
        const previous = l.generated[key] ?? { checked: false };
        const { quantityOverride: _old, ...rest } = previous;
        return {
          ...l,
          generated: {
            ...l.generated,
            [key]: quantity ? { ...rest, quantityOverride: quantity } : rest,
          },
        };
      }),
    [update],
  );

  const saveManual = useCallback(
    (item: ManualShoppingItem) =>
      update((l) => ({
        ...l,
        manualItems: l.manualItems.some((i) => i.id === item.id)
          ? l.manualItems.map((i) => (i.id === item.id ? item : i))
          : [...l.manualItems, item],
      })),
    [update],
  );

  const removeManual = useCallback(
    (id: string) =>
      update((l) => ({ ...l, manualItems: l.manualItems.filter((i) => i.id !== id) })),
    [update],
  );

  const uncheckAll = useCallback(
    () =>
      update((l) => ({
        ...l,
        generated: Object.fromEntries(
          Object.entries(l.generated).map(([key, state]) => [key, { ...state, checked: false }]),
        ),
        manualItems: l.manualItems.map((item) => ({ ...item, checked: false })),
      })),
    [update],
  );

  const changePeriod = useCallback(
    async (next: Period) => {
      setPeriodState(next);
      try {
        await storage.meta.set(PERIOD_KEY, next);
      } catch {
        toast.show("La période n'a pas pu être enregistrée.", 'error');
      }
    },
    [storage, toast],
  );

  const status =
    result.status === 'error' || planning.result.status === 'error'
      ? 'error'
      : result.status === 'loading' || planning.result.status === 'loading'
        ? 'loading'
        : 'success';

  return {
    status,
    reload: () => {
      result.reload();
      planning.result.reload();
    },
    period: current,
    meals,
    lines,
    hasPlan: Boolean(context?.plan),
    rotationCount: planning.rotationCount(current.start, current.end),
    applyRotation: () => planning.applyRotation(current.start, current.end),
    toggle,
    setOverride,
    saveManual,
    removeManual,
    uncheckAll,
    changePeriod,
  };
}
