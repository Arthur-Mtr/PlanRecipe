import { useCallback, useState } from 'react';
import { useStorage } from '@/app/storage/useStorage';
import { useToast } from '@/components/ui';
import { findIngredientUsages } from '@/domain/ingredients/library';
import type { EquivalenceTable, Ingredient } from '@/domain/models';
import { useAsync } from '@/hooks/useAsync';

interface LibraryData {
  ingredients: Ingredient[];
  tables: EquivalenceTable[];
}

/**
 * Bibliothèque d'ingrédients : chargement, enregistrement, suppression et recherche d'usages.
 * Les modifications sont appliquées localement après enregistrement (pas de rechargement visible).
 */
export function useIngredientLibrary() {
  const storage = useStorage();
  const toast = useToast();
  const [local, setLocal] = useState<Ingredient[] | null>(null);

  const load = useCallback(async (): Promise<LibraryData> => {
    const [ingredients, tables] = await Promise.all([
      storage.ingredients.getAll(),
      storage.equivalenceTables.getAll(),
    ]);
    return { ingredients, tables };
  }, [storage]);

  const result = useAsync(load);
  const loaded = result.status === 'success' ? result.data : undefined;
  const ingredients = local ?? loaded?.ingredients ?? [];
  const tables = loaded?.tables ?? [];

  const save = useCallback(
    async (ingredient: Ingredient, message: string): Promise<boolean> => {
      const stamped: Ingredient = { ...ingredient, updatedAt: new Date().toISOString() };
      try {
        await storage.ingredients.put(stamped);
        setLocal((current) => {
          const base = current ?? loaded?.ingredients ?? [];
          const exists = base.some((i) => i.id === stamped.id);
          return exists ? base.map((i) => (i.id === stamped.id ? stamped : i)) : [...base, stamped];
        });
        toast.show(message);
        return true;
      } catch {
        toast.show("L'enregistrement a échoué. Réessayez.", 'error');
        return false;
      }
    },
    [storage, toast, loaded],
  );

  const remove = useCallback(
    async (ingredientId: string): Promise<boolean> => {
      try {
        await storage.ingredients.delete(ingredientId);
        setLocal((current) =>
          (current ?? loaded?.ingredients ?? []).filter((i) => i.id !== ingredientId),
        );
        toast.show('Ingrédient supprimé');
        return true;
      } catch {
        toast.show('La suppression a échoué. Réessayez.', 'error');
        return false;
      }
    },
    [storage, toast, loaded],
  );

  /** Usages de l'ingrédient dans les autres modules (vide = suppression possible). */
  const findUsages = useCallback(
    async (ingredientId: string): Promise<string[]> => {
      const [plans, recipes, inventory, plannedMeals, shoppingLists] = await Promise.all([
        storage.nutritionPlans.getAll(),
        storage.recipes.getAll(),
        storage.inventory.getAll(),
        storage.plannedMeals.getAll(),
        storage.shoppingLists.getAll(),
      ]);
      return findIngredientUsages(ingredientId, {
        plans,
        recipes,
        inventory,
        plannedMeals,
        shoppingLists,
      });
    },
    [storage],
  );

  return { result, ingredients, tables, save, remove, findUsages };
}
