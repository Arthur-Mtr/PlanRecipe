import { useMemo, useState } from 'react';
import { ingredientPath } from '@/app/navigation';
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
import { INGREDIENT_CATEGORY_LABELS } from '@/domain/formatting/quantity';
import { filterIngredients } from '@/domain/ingredients/library';
import { INGREDIENT_CATEGORIES, type Ingredient, type IngredientCategory } from '@/domain/models';
import { IngredientSheet } from './IngredientSheet';
import { useIngredientLibrary } from './useIngredientLibrary';
import styles from './Ingredients.module.scss';

function subtitle(ingredient: Ingredient): string {
  const parts = [INGREDIENT_CATEGORY_LABELS[ingredient.category]];
  if (ingredient.referenceState === 'raw') parts.push('pesé cru');
  if (ingredient.referenceState === 'cooked') parts.push('pesé cuit');
  if (ingredient.equivalenceRefs.length > 0) parts.push('équivalences');
  return parts.join(' · ');
}

/** Bibliothèque › Ingrédients : recherche, filtre par catégorie, ajout. */
export function IngredientsView() {
  const { result, ingredients, tables, save } = useIngredientLibrary();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<IngredientCategory | null>(null);
  const [creating, setCreating] = useState(false);

  const categoryOptions = useMemo(() => {
    const present = new Set(ingredients.map((i) => i.category));
    return INGREDIENT_CATEGORIES.filter((c) => present.has(c)).map((value) => ({
      value,
      label: INGREDIENT_CATEGORY_LABELS[value],
    }));
  }, [ingredients]);

  if (result.status === 'loading') return <LoadingState label="Chargement des ingrédients…" />;
  if (result.status === 'error') {
    return (
      <ErrorState message="Les ingrédients n'ont pas pu être chargés." onRetry={result.reload} />
    );
  }

  const visible = filterIngredients(ingredients, query, category);
  const filtering = query.trim() !== '' || category !== null;

  return (
    <div className={styles.view}>
      <div className={styles.toolbar}>
        <div className={styles.search}>
          <SearchBar
            value={query}
            onChange={setQuery}
            label="Rechercher un ingrédient"
            placeholder="Rechercher un ingrédient…"
          />
        </div>
        <Button
          icon="plus"
          onClick={() => {
            setCreating(true);
          }}
        >
          Ajouter
        </Button>
      </div>

      {categoryOptions.length > 1 && (
        <FilterChips
          label="Filtrer par catégorie"
          options={categoryOptions}
          value={category}
          onChange={setCategory}
        />
      )}

      {ingredients.length === 0 ? (
        <EmptyState
          icon="leaf"
          title="Aucun ingrédient"
          action={
            <Button
              icon="plus"
              onClick={() => {
                setCreating(true);
              }}
            >
              Ajouter un ingrédient
            </Button>
          }
        >
          <p>Ajoutez les aliments que vous utilisez dans vos repas et vos recettes.</p>
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState
          icon="search"
          title="Aucun ingrédient trouvé"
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
        <>
          <p className={styles.count} aria-live="polite">
            {visible.length} ingrédient{visible.length > 1 ? 's' : ''}
            {filtering ? ` sur ${String(ingredients.length)}` : ''}
          </p>
          <List label="Ingrédients">
            {visible.map((ingredient) => (
              <ListItem
                key={ingredient.id}
                title={ingredient.name}
                subtitle={subtitle(ingredient)}
                to={ingredientPath(ingredient.id)}
              />
            ))}
          </List>
        </>
      )}

      {creating && (
        <IngredientSheet
          ingredients={ingredients}
          tables={tables}
          onClose={() => {
            setCreating(false);
          }}
          onSave={(ingredient) => {
            void save(ingredient, 'Ingrédient ajouté').then((ok) => {
              if (ok) setCreating(false);
            });
          }}
        />
      )}
    </div>
  );
}
