import { Navigate, type RouteObject } from 'react-router';
import { IngredientDetailPage } from '@/features/ingredients/IngredientDetailPage';
import { IngredientsView } from '@/features/ingredients/IngredientsView';
import { InventoryView } from '@/features/inventory/InventoryView';
import { TodayView } from '@/features/meal-planner/TodayView';
import { WeekView } from '@/features/meal-planner/WeekView';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';
import { NutritionPlanPage } from '@/features/nutrition-plan/NutritionPlanPage';
import { RecipeDetailPage } from '@/features/recipes/RecipeDetailPage';
import { RecipeEditPage } from '@/features/recipes/RecipeEditPage';
import { RecipesView } from '@/features/recipes/RecipesView';
import { ShoppingListView } from '@/features/shopping-list/ShoppingListView';
import { AppLayout } from '@/layouts/AppLayout';
import { SpaceLayout } from '@/layouts/SpaceLayout';
import {
  DEFAULT_ROUTE,
  LEGACY_REDIRECTS,
  LIBRARY_TABS,
  PLANNING_TABS,
  ROUTES,
  SHOPPING_TABS,
} from './navigation';

/** Redirection sans entrée d'historique, pour que le retour arrière reste naturel. */
const redirectTo = (to: string) => <Navigate to={to} replace />;

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: redirectTo(DEFAULT_ROUTE) },
      {
        path: ROUTES.planning,
        element: (
          <SpaceLayout
            title="Planning"
            subtitle="Qu'est-ce que je mange ?"
            tabs={PLANNING_TABS}
            tabsLabel="Vue du planning"
          />
        ),
        children: [
          { index: true, element: redirectTo(ROUTES.planningToday) },
          { path: ROUTES.planningToday, element: <TodayView /> },
          { path: ROUTES.planningWeek, element: <WeekView /> },
        ],
      },
      {
        path: ROUTES.library,
        element: (
          <SpaceLayout
            title="Bibliothèque"
            subtitle="Qu'est-ce que je peux cuisiner ?"
            tabs={LIBRARY_TABS}
            tabsLabel="Rubrique de la bibliothèque"
          />
        ),
        children: [
          { index: true, element: redirectTo(ROUTES.libraryRecipes) },
          { path: ROUTES.libraryRecipes, element: <RecipesView /> },
          { path: ROUTES.libraryIngredients, element: <IngredientsView /> },
        ],
      },
      {
        path: ROUTES.shopping,
        element: (
          <SpaceLayout
            title="Courses"
            subtitle="Qu'est-ce que je dois acheter ?"
            tabs={SHOPPING_TABS}
            tabsLabel="Rubrique des courses"
          />
        ),
        children: [
          { index: true, element: redirectTo(ROUTES.shoppingToBuy) },
          { path: ROUTES.shoppingToBuy, element: <ShoppingListView /> },
          { path: ROUTES.shoppingAtHome, element: <InventoryView /> },
        ],
      },
      { path: ROUTES.nutritionPlan, element: <NutritionPlanPage /> },
      // Fiche ingrédient : hors du contrôle segmenté, l'onglet Bibliothèque reste actif.
      { path: ROUTES.ingredientDetail, element: <IngredientDetailPage /> },
      { path: ROUTES.recipeNew, element: <RecipeEditPage /> },
      { path: ROUTES.recipeDetail, element: <RecipeDetailPage /> },
      { path: ROUTES.recipeEdit, element: <RecipeEditPage /> },
      // Catalogue des composants : développement uniquement (exclu du build de production).
      ...(import.meta.env.DEV ? [{ path: '/design', lazy: () => import('./design-route') }] : []),
      ...Object.entries(LEGACY_REDIRECTS).map(([path, to]) => ({ path, element: redirectTo(to) })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
