import { useCallback, useMemo, useState } from 'react';
import { useStorage } from '@/app/storage/useStorage';
import { useToast } from '@/components/ui';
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
import { selectionToNeeds } from '@/domain/shopping/selection';
import { createId } from '@/utils/id';
import { useRecipeSelection } from './useRecipeSelection';

/** La liste suit les recettes choisies, pas une période : une seule liste, à l'état conservé. */
const LIST_START: IsoDate = '2000-01-01';
const LIST_END: IsoDate = '2099-12-31';

interface ShoppingData {
  inventory: InventoryItem[];
  lists: ShoppingList[];
}

/**
 * Liste de courses : besoins recalculés à chaque rendu depuis les recettes choisies (écran
 * Recettes) et leurs portions, moins l'inventaire ; état utilisateur (coches, quantités
 * modifiées, ajouts) enregistré localement à chaque action.
 */
export function useShoppingList() {
  const storage = useStorage();
  const toast = useToast();
  const planning = usePlanning();
  const chosen = useRecipeSelection();
  const [localLists, setLocalLists] = useState<Record<string, ShoppingList>>({});

  const load = useCallback(async (): Promise<ShoppingData> => {
    const [inventory, lists] = await Promise.all([
      storage.inventory.getAll(),
      storage.shoppingLists.getAll(),
    ]);
    return { inventory, lists };
  }, [storage]);
  const result = useAsync(load);
  const data = result.status === 'success' ? result.data : undefined;

  const current = { start: LIST_START, end: LIST_END };
  const listId = shoppingListId(current.start, current.end);
  const list = localLists[listId] ?? data?.lists.find((l) => l.id === listId) ?? undefined;

  const context = planning.context;
  const lines = useMemo(
    () =>
      buildShoppingLines(
        aggregateNeeds(
          context ? selectionToNeeds(chosen.selection, planning.recipes, context, createId) : [],
        ),
        context?.ingredients ?? [],
        data?.inventory ?? [],
        list,
      ),
    [chosen.selection, planning.recipes, context, data, list],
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

  const states = [result.status, planning.result.status, chosen.status];
  const status = states.includes('error')
    ? 'error'
    : states.includes('loading')
      ? 'loading'
      : 'success';

  const selected = chosen.selection.flatMap((s) => {
    const recipe = planning.recipes.find((r) => r.id === s.recipeId);
    return recipe ? [{ recipe, portions: s.portions }] : [];
  });

  return {
    status,
    reload: () => {
      result.reload();
      planning.result.reload();
      chosen.reload();
    },
    lines,
    selected,
    setPortions: chosen.setPortions,
    removeRecipe: chosen.remove,
    toggle,
    setOverride,
    saveManual,
    removeManual,
    uncheckAll,
  };
}
