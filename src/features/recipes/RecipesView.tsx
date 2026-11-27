import { useState } from 'react';
import { useNavigate } from 'react-router';
import { recipePath, ROUTES } from '@/app/navigation';
import {
  Button,
  EmptyState,
  ErrorState,
  FilterChips,
  List,
  ListItem,
  LoadingState,
  SearchBar,
} from '@/components/ui';
import type { Ingredient, Recipe } from '@/domain/models';
import { filterRecipes, recipeCategories, recipeDuration } from '@/domain/recipes/library';
import { useRecipeLibrary } from './useRecipeLibrary';
import styles from './Recipes.module.scss';

function subtitle(recipe: Recipe, ingredients: readonly Ingredient[]): string {
  const parts: string[] = [];
  const duration = recipeDuration(recipe);
  if (duration) parts.push(`${String(duration)} min`);
  parts.push(`${String(recipe.servings)} portion${recipe.servings > 1 ? 's' : ''}`);
  const mains = recipe.ingredients
    .filter((line) => line.role === 'main')
    .slice(0, 2)
    .map((line) => ingredients.find((i) => i.id === line.ingredientId)?.name)
    .filter(Boolean);
  if (mains.length > 0) parts.push(mains.join(', '));
  return parts.join(' · ');
}

/** Bibliothèque › Recettes : recherche, filtre par catégorie, création. */
export function RecipesView() {
  const navigate = useNavigate();
  const { result, recipes, context } = useRecipeLibrary();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);

  if (result.status === 'loading') return <LoadingState label="Chargement des recettes…" />;
  if (result.status === 'error') {
    return (
      <ErrorState message="Les recettes n'ont pas pu être chargées." onRetry={result.reload} />
    );
  }

  const categories = recipeCategories(recipes);
  const visible = filterRecipes(recipes, query, category, context.ingredients);
  const create = () => {
    void navigate(ROUTES.recipeNew);
  };

  return (
    <div className={styles.view}>
      <div className={styles.toolbar}>
        <div className={styles.search}>
          <SearchBar
            value={query}
            onChange={setQuery}
            label="Rechercher une recette"
            placeholder="Recette, ingrédient…"
          />
        </div>
        <Button icon="plus" onClick={create}>
          Ajouter
        </Button>
      </div>

      {categories.length > 1 && (
        <FilterChips
          label="Filtrer par catégorie"
          options={categories.map((value) => ({ value, label: value }))}
          value={category}
          onChange={setCategory}
        />
      )}

      {recipes.length === 0 ? (
        <EmptyState
          icon="book"
          title="Aucune recette"
          action={
            <Button icon="plus" onClick={create}>
              Ajouter une recette
            </Button>
          }
        >
          <p>Créez votre première recette pour la planifier ensuite.</p>
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState
          icon="search"
          title="Aucune recette trouvée"
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery('');
                setCategory(null);
              }}
            >
              Effacer les filtres
            </Button>
          }
        />
      ) : (
        <List label="Recettes">
          {visible.map((recipe) => (
            <ListItem
              key={recipe.id}
              title={recipe.name}
              subtitle={subtitle(recipe, context.ingredients)}
              to={recipePath(recipe.id)}
            />
          ))}
        </List>
      )}
    </div>
  );
}
