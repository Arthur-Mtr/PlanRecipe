import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ROUTES } from '@/app/navigation';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Icon,
  LoadingState,
  PageHeader,
} from '@/components/ui';
import { resolveRef } from '@/domain/equivalences/references';
import {
  INGREDIENT_CATEGORY_LABELS,
  PREPARATION_STATE_LABELS,
  UNIT_LABELS,
} from '@/domain/formatting/quantity';
import { shoppingCategoryOf } from '@/domain/ingredients/library';
import { EquivalenceCard } from './EquivalenceCard';
import { IngredientSheet } from './IngredientSheet';
import { useIngredientLibrary } from './useIngredientLibrary';
import styles from './Ingredients.module.scss';

/** Fiche d'un ingrédient : caractéristiques et équivalences du carnet. */
export function IngredientDetailPage() {
  const { ingredientId = '' } = useParams();
  const navigate = useNavigate();
  const { result, ingredients, tables, save, remove, findUsages } = useIngredientLibrary();
  const [editing, setEditing] = useState(false);

  const backLink = (
    <Link to={ROUTES.libraryIngredients} className={styles.back}>
      <Icon name="back" size={18} />
      Ingrédients
    </Link>
  );

  if (result.status === 'loading') return <LoadingState label="Chargement de l'ingrédient…" />;
  if (result.status === 'error') {
    return <ErrorState message="L'ingrédient n'a pas pu être chargé." onRetry={result.reload} />;
  }

  const ingredient = ingredients.find((i) => i.id === ingredientId);
  if (!ingredient) {
    return (
      <>
        {backLink}
        <EmptyState icon="leaf" title="Ingrédient introuvable">
          <p>Il a peut-être été supprimé.</p>
        </EmptyState>
      </>
    );
  }

  const resolvedRefs = ingredient.equivalenceRefs.flatMap((ref) => {
    const resolved = resolveRef(ref, tables);
    return resolved ? [resolved] : [];
  });

  return (
    <>
      {backLink}
      <PageHeader
        title={ingredient.name}
        subtitle={INGREDIENT_CATEGORY_LABELS[ingredient.category]}
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon="edit"
            onClick={() => {
              setEditing(true);
            }}
          >
            Modifier
          </Button>
        }
      />

      <Card as="section" className={styles.details} aria-label="Caractéristiques">
        <dl className={styles.definitions}>
          <div>
            <dt>Unités</dt>
            <dd>{ingredient.allowedUnits.map((u) => UNIT_LABELS[u]).join(', ')}</dd>
          </div>
          {ingredient.allowedUnits.length > 1 && (
            <div>
              <dt>Unité par défaut</dt>
              <dd>{UNIT_LABELS[ingredient.defaultUnit]}</dd>
            </div>
          )}
          <div>
            <dt>Pesée</dt>
            <dd>{PREPARATION_STATE_LABELS[ingredient.referenceState ?? 'notApplicable']}</dd>
          </div>
          <div>
            <dt>Rayon</dt>
            <dd>{shoppingCategoryOf(ingredient)}</dd>
          </div>
          {ingredient.notes && (
            <div>
              <dt>Remarque</dt>
              <dd>{ingredient.notes}</dd>
            </div>
          )}
        </dl>
      </Card>

      <section className={styles.section} aria-labelledby="equivalences-title">
        <h2 id="equivalences-title" className={styles.sectionTitle}>
          Équivalences
        </h2>
        {resolvedRefs.length > 0 ? (
          resolvedRefs.map((resolved) => (
            <EquivalenceCard
              key={resolved.row.id}
              ingredientName={ingredient.name}
              resolved={resolved}
            />
          ))
        ) : (
          <p className={styles.muted}>
            Cet ingrédient n'est rattaché à aucune ligne du carnet. Utilisez « Modifier » pour
            l'associer à une équivalence.
          </p>
        )}
      </section>

      {editing && (
        <IngredientSheet
          ingredient={ingredient}
          ingredients={ingredients}
          tables={tables}
          findUsages={findUsages}
          onClose={() => {
            setEditing(false);
          }}
          onSave={(next) => {
            void save(next, 'Ingrédient modifié').then((ok) => {
              if (ok) setEditing(false);
            });
          }}
          onDelete={(id) => {
            void remove(id).then((ok) => {
              if (ok) void navigate(ROUTES.libraryIngredients, { replace: true });
            });
          }}
        />
      )}
    </>
  );
}
