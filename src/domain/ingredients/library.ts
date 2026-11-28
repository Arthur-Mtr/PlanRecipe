import { DEFAULT_SHOPPING_CATEGORY } from '../formatting/quantity';
import type {
  EntityId,
  Ingredient,
  IngredientCategory,
  InventoryItem,
  NutritionPlan,
  PlannedMeal,
  Recipe,
  ShoppingList,
  Unit,
} from '../models';

/** Texte comparable : minuscules, sans accents ni espaces superflus (« Œufs » ≈ « oeufs »). */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .replace(/æ/g, 'ae')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

const collator = new Intl.Collator('fr', { sensitivity: 'base' });

export function sortByName<T extends { name: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => collator.compare(a.name, b.name));
}

/** Filtre par recherche (nom et remarques) et catégorie, résultat trié par nom. */
export function filterIngredients(
  ingredients: readonly Ingredient[],
  query: string,
  category: IngredientCategory | null,
): Ingredient[] {
  const terms = normalizeText(query).split(' ').filter(Boolean);
  return sortByName(
    ingredients.filter((ingredient) => {
      if (category && ingredient.category !== category) return false;
      const haystack = normalizeText(`${ingredient.name} ${ingredient.notes ?? ''}`);
      return terms.every((term) => haystack.includes(term));
    }),
  );
}

/** Rayon de courses : celui de l'ingrédient, sinon le rayon par défaut de sa catégorie. */
export function shoppingCategoryOf(ingredient: Ingredient): string {
  return ingredient.shoppingCategory?.trim() || DEFAULT_SHOPPING_CATEGORY[ingredient.category];
}

export interface IngredientDraft {
  name: string;
  allowedUnits: Unit[];
  defaultUnit: Unit;
}

export interface IngredientErrors {
  name?: string;
  allowedUnits?: string;
}

/** Vérifie un ingrédient avant enregistrement (nom requis et unique, au moins une unité). */
export function validateIngredient(
  draft: IngredientDraft,
  others: readonly Ingredient[],
): IngredientErrors {
  const errors: IngredientErrors = {};
  const name = normalizeText(draft.name);
  if (!name) errors.name = 'Indiquez un nom.';
  else if (others.some((other) => normalizeText(other.name) === name)) {
    errors.name = 'Un ingrédient porte déjà ce nom.';
  }
  if (draft.allowedUnits.length === 0) errors.allowedUnits = 'Choisissez au moins une unité.';
  return errors;
}

export interface UsageData {
  plans: readonly NutritionPlan[];
  recipes: readonly Recipe[];
  inventory: readonly InventoryItem[];
  plannedMeals: readonly PlannedMeal[];
  shoppingLists: readonly ShoppingList[];
}

/**
 * Liste les données qui utilisent un ingrédient. Une suppression n'est autorisée que si la
 * liste est vide, pour ne compromettre ni le programme, ni les recettes, ni l'historique.
 */
export function findIngredientUsages(ingredientId: EntityId, data: UsageData): string[] {
  const usages: string[] = [];

  for (const plan of data.plans) {
    for (const slot of plan.slots) {
      for (const component of slot.components) {
        if (
          component.target.type === 'ingredient' &&
          component.target.ingredientId === ingredientId
        ) {
          usages.push(`Programme ${plan.name} — ${slot.name} : ${component.label}`);
        }
      }
    }
    if (plan.fatPortionsRule.defaultSourceIngredientId === ingredientId) {
      usages.push(`Programme ${plan.name} — source par défaut des matières grasses`);
    }
  }

  for (const recipe of data.recipes) {
    const inPreparation = recipe.ingredients.some((item) => item.ingredientId === ingredientId);
    const asSide = (recipe.accompaniments ?? []).some(
      (side) => side.target.type === 'ingredient' && side.target.ingredientId === ingredientId,
    );
    if (inPreparation || asSide) {
      usages.push(`Recette : ${recipe.name}`);
    }
  }

  if (data.inventory.some((item) => item.ingredientId === ingredientId)) {
    usages.push('Inventaire (à la maison)');
  }

  const plannedCount = data.plannedMeals.filter((meal) =>
    meal.items.some((item) => item.ingredientId === ingredientId),
  ).length;
  if (plannedCount > 0) {
    usages.push(`Planning : ${String(plannedCount)} repas planifié${plannedCount > 1 ? 's' : ''}`);
  }

  // Les lignes calculées sont retrouvées par leur clé « ingrédient|unité|pesée ».
  if (
    data.shoppingLists.some((list) =>
      Object.keys(list.generated).some((key) => key.startsWith(`${ingredientId}|`)),
    )
  ) {
    usages.push('Liste de courses (cases cochées ou quantités modifiées)');
  }

  return usages;
}
