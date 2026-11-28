import { useCallback, useState } from 'react';
import { useStorage } from '@/app/storage/useStorage';
import { useToast } from '@/components/ui';
import type { Recipe } from '@/domain/models';
import { setPortions, toggleSelection, type SelectedRecipe } from '@/domain/shopping/selection';
import { useAsync } from '@/hooks/useAsync';

export const SELECTION_KEY = 'shoppingSelection';

/**
 * Recettes choisies pour les courses (enregistrées localement, dans le store `meta`).
 * Partagé par l'écran Recettes (choisir) et Courses (portions, retirer).
 */
export function useRecipeSelection() {
  const storage = useStorage();
  const toast = useToast();
  const load = useCallback(
    async () => (await storage.meta.get<SelectedRecipe[]>(SELECTION_KEY)) ?? [],
    [storage],
  );
  const result = useAsync(load);
  const [local, setLocal] = useState<SelectedRecipe[] | null>(null);
  const selection = local ?? (result.status === 'success' ? result.data : []);

  const persist = useCallback(
    async (next: SelectedRecipe[]) => {
      setLocal(next);
      try {
        await storage.meta.set(SELECTION_KEY, next);
      } catch {
        toast.show("Le choix n'a pas pu être enregistré. Réessayez.", 'error');
      }
    },
    [storage, toast],
  );

  return {
    status: result.status,
    reload: result.reload,
    selection,
    isSelected: (recipeId: string) => selection.some((s) => s.recipeId === recipeId),
    toggle: (recipe: Pick<Recipe, 'id' | 'servings'>) =>
      persist(toggleSelection(selection, recipe)),
    setPortions: (recipeId: string, portions: number) =>
      persist(setPortions(selection, recipeId, portions)),
    remove: (recipeId: string) => persist(selection.filter((s) => s.recipeId !== recipeId)),
    clear: () => persist([]),
  };
}
