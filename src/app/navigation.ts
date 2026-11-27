import type { IconName } from '@/components/ui';

/**
 * Chemins de l'application. Les segments sont en français car visibles par l'utilisateur.
 * Chaque espace a une route parente (`/planning`) qui redirige vers sa vue par défaut,
 * ce qui permet aussi d'identifier l'onglet actif quelle que soit la vue interne.
 */
export const ROUTES = {
  planning: '/planning',
  planningToday: '/planning/aujourdhui',
  planningWeek: '/planning/semaine',
  library: '/bibliotheque',
  libraryRecipes: '/bibliotheque/recettes',
  libraryIngredients: '/bibliotheque/ingredients',
  shopping: '/courses',
  shoppingToBuy: '/courses/achats',
  shoppingAtHome: '/courses/inventaire',
  nutritionPlan: '/programme',
  ingredientDetail: '/bibliotheque/ingredients/:ingredientId',
  recipeNew: '/bibliotheque/recettes/nouvelle',
  recipeDetail: '/bibliotheque/recettes/:recipeId',
  recipeEdit: '/bibliotheque/recettes/:recipeId/modifier',
} as const;

export function recipePath(recipeId: string): string {
  return `${ROUTES.libraryRecipes}/${encodeURIComponent(recipeId)}`;
}

export function recipeEditPath(recipeId: string): string {
  return `${recipePath(recipeId)}/modifier`;
}

export const DEFAULT_ROUTE = ROUTES.planningToday;

/** Chemin de la fiche d'un ingrédient (identifiant encodé : les ids de seed contiennent « : »). */
export function ingredientPath(ingredientId: string): string {
  return `${ROUTES.libraryIngredients}/${encodeURIComponent(ingredientId)}`;
}

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
}

export interface TabItem {
  to: string;
  label: string;
}

/** Navigation principale : exactement trois espaces (barre inférieure mobile, header desktop). */
export const MAIN_NAV: NavItem[] = [
  { to: ROUTES.planning, label: 'Planning', icon: 'calendar' },
  { to: ROUTES.library, label: 'Bibliothèque', icon: 'book' },
  { to: ROUTES.shopping, label: 'Courses', icon: 'cart' },
];

export const PLANNING_TABS: TabItem[] = [
  { to: ROUTES.planningToday, label: "Aujourd'hui" },
  { to: ROUTES.planningWeek, label: 'Semaine' },
];

export const LIBRARY_TABS: TabItem[] = [
  { to: ROUTES.libraryRecipes, label: 'Recettes' },
  { to: ROUTES.libraryIngredients, label: 'Ingrédients' },
];

export const SHOPPING_TABS: TabItem[] = [
  { to: ROUTES.shoppingToBuy, label: 'À acheter' },
  { to: ROUTES.shoppingAtHome, label: 'À la maison' },
];

/** Anciennes URL (structure initiale de la phase 1) redirigées vers la nouvelle architecture. */
export const LEGACY_REDIRECTS: Record<string, string> = {
  '/recettes': ROUTES.libraryRecipes,
  '/ingredients': ROUTES.libraryIngredients,
  '/inventaire': ROUTES.shoppingAtHome,
  '/plus': DEFAULT_ROUTE,
};
