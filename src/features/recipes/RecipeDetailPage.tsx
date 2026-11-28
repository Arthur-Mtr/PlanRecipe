import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { recipeEditPath, recipePath, ROUTES } from '@/app/navigation';
import {
  Button,
  Card,
  Checkbox,
  EmptyState,
  ErrorState,
  Icon,
  List,
  ListItem,
  LoadingState,
  PageHeader,
  Sheet,
} from '@/components/ui';
import { formatQuantity } from '@/domain/formatting/quantity';
import { proposeAdaptation } from '@/domain/recipes/adaptation';
import { duplicateRecipe, recipeDuration } from '@/domain/recipes/library';
import { analyzeRecipe } from '@/domain/recipes/program-check';
import { perPortion, scaleQuantity } from '@/domain/recipes/quantities';
import { createId } from '@/utils/id';
import { ProgramCheckCard } from './ProgramCheckCard';
import { RecipeImage } from './RecipeImage';
import { recipeImageKey } from './recipe-images';
import { useRecipeLibrary } from './useRecipeLibrary';
import styles from './Recipes.module.scss';

/** Fiche recette : conformité au programme, ingrédients, préparation. */
export function RecipeDetailPage() {
  const { recipeId = '' } = useParams();
  const navigate = useNavigate();
  const { result, recipes, context, save } = useRecipeLibrary();
  const [onePortion, setOnePortion] = useState(false);
  const [adapting, setAdapting] = useState(false);

  const recipe = recipes.find((r) => r.id === recipeId);
  const analysis = recipe ? analyzeRecipe(recipe, context) : undefined;

  const backLink = (
    <Link to={ROUTES.libraryRecipes} className={styles.back}>
      <Icon name="back" size={18} />
      Recettes
    </Link>
  );

  if (result.status === 'loading') return <LoadingState label="Chargement de la recette…" />;
  if (result.status === 'error') {
    return <ErrorState message="La recette n'a pas pu être chargée." onRetry={result.reload} />;
  }
  if (!recipe || !analysis) {
    return (
      <>
        {backLink}
        <EmptyState icon="book" title="Recette introuvable">
          <p>Elle a peut-être été supprimée.</p>
        </EmptyState>
      </>
    );
  }

  const duration = recipeDuration(recipe);
  const meta = [
    recipe.category,
    duration ? `${String(duration)} min` : undefined,
    `${String(recipe.servings)} portion${recipe.servings > 1 ? 's' : ''}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const ingredientName = (id: string) =>
    context.ingredients.find((i) => i.id === id)?.name ?? 'Ingrédient supprimé';
  const proposal = adapting ? proposeAdaptation(recipe, analysis, createId) : undefined;

  const duplicate = async () => {
    const copy = duplicateRecipe(recipe, createId, new Date().toISOString());
    // La copie garde la photo de l'original (y compris une recette du carnet sans `imageId`).
    const imageKey = recipeImageKey(recipe);
    if (imageKey) copy.imageId = imageKey;
    const saved = await save(copy, 'Recette dupliquée');
    if (saved) void navigate(recipePath(saved.id));
  };

  return (
    <>
      {backLink}
      <RecipeImage recipe={recipe} variant="hero" eager />
      <PageHeader
        title={recipe.name}
        subtitle={meta}
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon="edit"
            onClick={() => {
              void navigate(recipeEditPath(recipe.id));
            }}
          >
            Modifier
          </Button>
        }
      />
      {recipe.description && <p className={styles.description}>{recipe.description}</p>}

      <ProgramCheckCard
        analysis={analysis}
        planName={context.plan?.name}
        onAdapt={() => {
          setAdapting(true);
        }}
      />

      <section className={styles.section} aria-labelledby="ingredients-title">
        <div className={styles.sectionHeader}>
          <h2 id="ingredients-title" className={styles.sectionTitle}>
            Ingrédients
          </h2>
          {recipe.servings > 1 && (
            <Checkbox label="Pour 1 portion" checked={onePortion} onChange={setOnePortion} />
          )}
        </div>
        <List label="Ingrédients de la recette">
          {recipe.ingredients.map((line) => {
            const quantity =
              line.quantity && onePortion
                ? perPortion(line.quantity, recipe.servings)
                : line.quantity;
            // La remarque « Selon les goûts » doublonnerait la quantité affichée à droite.
            const note =
              !line.quantity && line.notes === 'Selon les goûts' ? undefined : line.notes;
            const details = [line.optional ? 'Facultatif' : undefined, note]
              .filter(Boolean)
              .join(' · ');
            return (
              <ListItem
                key={line.id}
                title={ingredientName(line.ingredientId)}
                subtitle={details || undefined}
                trailing={quantity ? formatQuantity(quantity) : 'Selon les goûts'}
              />
            );
          })}
        </List>
        {(recipe.accompaniments?.length ?? 0) > 0 && (
          <>
            <h3 id="dessert-title" className={styles.subsectionTitle}>
              Dessert
            </h3>
            <List label="Dessert">
              {recipe.accompaniments?.map((side) => {
                const whole = !onePortion && recipe.servings > 1;
                const quantity = whole
                  ? scaleQuantity(side.quantityPerPortion, recipe.servings)
                  : side.quantityPerPortion;
                return (
                  <ListItem
                    key={side.id}
                    title={side.label}
                    subtitle={
                      whole ? `${formatQuantity(side.quantityPerPortion)} par repas` : undefined
                    }
                    trailing={formatQuantity(quantity)}
                  />
                );
              })}
            </List>
          </>
        )}
      </section>

      {recipe.steps.length > 0 && (
        <section className={styles.section} aria-labelledby="steps-title">
          <h2 id="steps-title" className={styles.sectionTitle}>
            Préparation
          </h2>
          <ol className={styles.steps}>
            {recipe.steps.map((step, index) => (
              <li key={`${String(index)}-${step}`}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      {(recipe.servingNotes || recipe.storageNotes) && (
        <Card className={styles.notes}>
          {recipe.servingNotes && (
            <p>
              <strong>Service : </strong>
              {recipe.servingNotes}
            </p>
          )}
          {recipe.storageNotes && (
            <p>
              <strong>Conservation : </strong>
              {recipe.storageNotes}
            </p>
          )}
        </Card>
      )}

      <div className={styles.footerActions}>
        <Button
          variant="secondary"
          onClick={() => {
            void duplicate();
          }}
        >
          Dupliquer la recette
        </Button>
      </div>

      {adapting && proposal && (
        <Sheet
          open
          title="Adapter au programme"
          onClose={() => {
            setAdapting(false);
          }}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setAdapting(false);
                }}
              >
                {proposal.changes.length > 0 ? 'Annuler' : 'Fermer'}
              </Button>
              {proposal.changes.length > 0 && (
                <Button
                  onClick={() => {
                    void save(proposal.recipe, 'Recette adaptée au programme').then((saved) => {
                      if (saved) setAdapting(false);
                    });
                  }}
                >
                  Appliquer
                </Button>
              )}
            </>
          }
        >
          {proposal.changes.length > 0 ? (
            <>
              <p>Modifications proposées (pour {recipe.servings} portions) :</p>
              <ul className={styles.changeList}>
                {proposal.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </>
          ) : (
            <p>Les quantités respectent déjà le programme : aucun ajustement nécessaire.</p>
          )}
          {proposal.notes.length > 0 && (
            <>
              <p className={styles.muted}>À noter :</p>
              <ul className={styles.changeList}>
                {proposal.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </>
          )}
          <p className={styles.disclaimer}>
            Seuls les ingrédients principaux sont ajustés ; les épices et aromates ne changent pas.
          </p>
        </Sheet>
      )}
    </>
  );
}
