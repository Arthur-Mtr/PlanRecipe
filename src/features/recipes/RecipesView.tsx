import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { recipePath, ROUTES } from '@/app/navigation';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  FilterChips,
  LoadingState,
  SearchBar,
} from '@/components/ui';
import type { Recipe } from '@/domain/models';
import { filterRecipes, recipeCategories, recipeDuration } from '@/domain/recipes/library';
import { analyzeRecipe } from '@/domain/recipes/program-check';
import { useRecipeSelection } from '@/features/shopping-list/useRecipeSelection';
import { RecipeImage } from './RecipeImage';
import { useRecipeLibrary } from './useRecipeLibrary';
import styles from './Recipes.module.scss';

function meta(recipe: Recipe): string {
  const duration = recipeDuration(recipe);
  const servings = `${String(recipe.servings)} portion${recipe.servings > 1 ? 's' : ''}`;
  return duration ? `${String(duration)} min · ${servings}` : servings;
}

/** Recettes : recherche, filtre par catégorie, création. */
export function RecipesView() {
  const navigate = useNavigate();
  const { result, recipes, context } = useRecipeLibrary();
  const selection = useRecipeSelection();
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
        <ul className={styles.grid} aria-label="Recettes">
          {visible.map((recipe, index) => {
            const compliant = analyzeRecipe(recipe, context).checks.every(
              (check) => check.status === 'ok' || check.status === 'info',
            );
            return (
              <li key={recipe.id}>
                <Link to={recipePath(recipe.id)} className={styles.card}>
                  <RecipeImage recipe={recipe} variant="card" eager={index < 4} />
                  <span className={styles.cardBody}>
                    <span className={styles.cardTitle}>{recipe.name}</span>
                    <span className={styles.cardMeta}>{meta(recipe)}</span>
                    {context.plan && (
                      <Badge tone={compliant ? 'primary' : 'neutral'}>
                        {compliant ? 'Conforme' : 'À ajuster'}
                      </Badge>
                    )}
                  </span>
                </Link>
                <Button
                  fullWidth
                  className={`${styles.cartButton} ${selection.isSelected(recipe.id) ? styles.cartButtonOn : ''}`}
                  variant={selection.isSelected(recipe.id) ? 'primary' : 'secondary'}
                  icon={selection.isSelected(recipe.id) ? 'check' : 'cart'}
                  aria-pressed={selection.isSelected(recipe.id)}
                  onClick={() => {
                    void selection.toggle(recipe);
                  }}
                >
                  {selection.isSelected(recipe.id) ? 'Dans mes courses' : 'Ajouter aux courses'}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
