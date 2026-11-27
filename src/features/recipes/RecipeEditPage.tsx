import { useState, type SyntheticEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { recipePath, ROUTES } from '@/app/navigation';
import {
  Button,
  Card,
  ConfirmButton,
  EmptyState,
  ErrorState,
  Icon,
  List,
  ListItem,
  LoadingState,
  NumberField,
  PageHeader,
  TextAreaField,
  TextField,
} from '@/components/ui';
import { formatQuantity } from '@/domain/formatting/quantity';
import type { Recipe, RecipeAccompaniment, RecipeIngredient } from '@/domain/models';
import { validateRecipe } from '@/domain/recipes/library';
import { scaleQuantity } from '@/domain/recipes/quantities';
import type { AnalysisContext } from '@/domain/recipes/program-check';
import { createId } from '@/utils/id';
import { parseDecimal } from '@/utils/number';
import { AccompanimentSheet } from './AccompanimentSheet';
import { IngredientLineSheet } from './IngredientLineSheet';
import { useRecipeLibrary } from './useRecipeLibrary';
import styles from './Recipes.module.scss';

/** Création (`/bibliotheque/recettes/nouvelle`) ou modification d'une recette. */
export function RecipeEditPage() {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const { result, recipes, context, save, remove } = useRecipeLibrary();

  if (result.status === 'loading') return <LoadingState label="Chargement…" />;
  if (result.status === 'error') {
    return <ErrorState message="La recette n'a pas pu être chargée." onRetry={result.reload} />;
  }

  const recipe = recipeId ? recipes.find((r) => r.id === recipeId) : undefined;
  if (recipeId && !recipe) {
    return (
      <EmptyState icon="book" title="Recette introuvable">
        <p>
          <Link to={ROUTES.libraryRecipes}>Retour aux recettes</Link>
        </p>
      </EmptyState>
    );
  }

  return (
    <RecipeForm
      key={recipe?.id ?? 'new'}
      recipe={recipe}
      context={context}
      onSave={async (next) => {
        const saved = await save(next, recipe ? 'Recette modifiée' : 'Recette créée');
        if (saved) void navigate(recipePath(saved.id), { replace: true });
      }}
      onDelete={
        recipe
          ? async () => {
              if (await remove(recipe.id)) {
                void navigate(ROUTES.libraryRecipes, { replace: true });
              }
            }
          : undefined
      }
    />
  );
}

interface RecipeFormProps {
  recipe: Recipe | undefined;
  context: AnalysisContext;
  onSave: (recipe: Recipe) => Promise<void>;
  onDelete: (() => Promise<void>) | undefined;
}

const toText = (value: number | undefined) => (value === undefined ? '' : String(value));

/** Durée facultative : vide, ou entier positif ou nul. */
function parseMinutes(text: string): { value?: number; error?: string } {
  if (!text.trim()) return {};
  const value = parseDecimal(text);
  if (value === null || !Number.isInteger(value) || value < 0) {
    return { error: 'Nombre de minutes entier.' };
  }
  return { value };
}

function RecipeForm({ recipe, context, onSave, onDelete }: RecipeFormProps) {
  const [name, setName] = useState(recipe?.name ?? '');
  const [category, setCategory] = useState(recipe?.category ?? 'Plat principal');
  const [description, setDescription] = useState(recipe?.description ?? '');
  const [servings, setServings] = useState(toText(recipe?.servings ?? 2));
  const [prep, setPrep] = useState(toText(recipe?.prepTimeMinutes));
  const [cook, setCook] = useState(toText(recipe?.cookTimeMinutes));
  const [total, setTotal] = useState(toText(recipe?.totalTimeMinutes));
  const [lines, setLines] = useState<RecipeIngredient[]>(recipe?.ingredients ?? []);
  const [steps, setSteps] = useState(recipe?.steps.join('\n') ?? '');
  const [servingNotes, setServingNotes] = useState(recipe?.servingNotes ?? '');
  const [storageNotes, setStorageNotes] = useState(recipe?.storageNotes ?? '');
  const [tags, setTags] = useState(recipe?.tags.join(', ') ?? '');
  const [editingLine, setEditingLine] = useState<RecipeIngredient | 'new' | null>(null);
  const [sides, setSides] = useState<RecipeAccompaniment[]>(recipe?.accompaniments ?? []);
  const [editingSide, setEditingSide] = useState<RecipeAccompaniment | 'new' | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const servingsValue = parseDecimal(servings) ?? 0;
  const errors = validateRecipe({ name, servings: servingsValue, ingredients: lines });
  const prepTime = parseMinutes(prep);
  const cookTime = parseMinutes(cook);
  const totalTime = parseMinutes(total);
  const hasErrors =
    Object.keys(errors).length > 0 || !!prepTime.error || !!cookTime.error || !!totalTime.error;
  const ingredientName = (id: string) =>
    context.ingredients.find((i) => i.id === id)?.name ?? 'Ingrédient supprimé';

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors) return;

    const now = new Date().toISOString();
    const next: Recipe = {
      id: recipe?.id ?? createId(),
      name: name.trim(),
      category: category.trim() || 'Plat principal',
      servings: servingsValue,
      ingredients: lines,
      steps: steps
        .split('\n')
        .map((step) => step.trim())
        .filter(Boolean),
      tags: tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      createdAt: recipe?.createdAt ?? now,
      updatedAt: now,
    };
    if (description.trim()) next.description = description.trim();
    if (prepTime.value !== undefined) next.prepTimeMinutes = prepTime.value;
    if (cookTime.value !== undefined) next.cookTimeMinutes = cookTime.value;
    if (totalTime.value !== undefined) next.totalTimeMinutes = totalTime.value;
    if (sides.length > 0) next.accompaniments = sides;
    if (servingNotes.trim()) next.servingNotes = servingNotes.trim();
    if (storageNotes.trim()) next.storageNotes = storageNotes.trim();
    if (recipe?.imageId) next.imageId = recipe.imageId;

    setSaving(true);
    void onSave(next).finally(() => {
      setSaving(false);
    });
  };

  const back = recipe ? recipePath(recipe.id) : ROUTES.libraryRecipes;

  return (
    <>
      <Link to={back} className={styles.back}>
        <Icon name="back" size={18} />
        {recipe ? 'Recette' : 'Recettes'}
      </Link>
      <PageHeader title={recipe ? 'Modifier la recette' : 'Nouvelle recette'} />

      <form className={styles.editForm} onSubmit={handleSubmit} noValidate>
        <Card className={styles.form}>
          <TextField
            label="Nom"
            value={name}
            onChange={setName}
            error={submitted ? errors.name : undefined}
            autoComplete="off"
          />
          <TextField label="Catégorie" value={category} onChange={setCategory} autoComplete="off" />
          <TextAreaField
            label="Description"
            value={description}
            onChange={setDescription}
            rows={2}
          />
          <div className={styles.fieldGrid}>
            <NumberField
              label="Portions"
              value={servings}
              onChange={setServings}
              inputMode="numeric"
              error={submitted ? errors.servings : undefined}
            />
            <NumberField
              label="Préparation"
              value={prep}
              onChange={setPrep}
              suffix="min"
              inputMode="numeric"
              error={submitted ? prepTime.error : undefined}
            />
            <NumberField
              label="Cuisson"
              value={cook}
              onChange={setCook}
              suffix="min"
              inputMode="numeric"
              error={submitted ? cookTime.error : undefined}
            />
            <NumberField
              label="Durée totale"
              value={total}
              onChange={setTotal}
              suffix="min"
              inputMode="numeric"
              error={submitted ? totalTime.error : undefined}
            />
          </div>
        </Card>

        <section className={styles.section} aria-labelledby="edit-ingredients-title">
          <div className={styles.sectionHeader}>
            <h2 id="edit-ingredients-title" className={styles.sectionTitle}>
              Ingrédients
            </h2>
            <Button
              size="sm"
              variant="secondary"
              icon="plus"
              onClick={() => {
                setEditingLine('new');
              }}
            >
              Ajouter un ingrédient
            </Button>
          </div>
          {lines.length > 0 ? (
            <List label="Ingrédients de la recette">
              {lines.map((line) => (
                <ListItem
                  key={line.id}
                  title={ingredientName(line.ingredientId)}
                  subtitle={[line.role === 'secondary' ? 'Secondaire' : 'Principal', line.notes]
                    .filter(Boolean)
                    .join(' · ')}
                  trailing={line.quantity ? formatQuantity(line.quantity) : 'Selon les goûts'}
                  onClick={() => {
                    setEditingLine(line);
                  }}
                />
              ))}
            </List>
          ) : (
            <p className={styles.muted}>Aucun ingrédient pour l'instant.</p>
          )}
          {submitted && errors.ingredients && (
            <p className={styles.error} role="alert">
              {errors.ingredients}
            </p>
          )}
        </section>

        <section className={styles.section} aria-labelledby="edit-sides-title">
          <div className={styles.sectionHeader}>
            <h2 id="edit-sides-title" className={styles.sectionTitle}>
              Dessert
            </h2>
            <Button
              size="sm"
              variant="secondary"
              icon="plus"
              onClick={() => {
                setEditingSide('new');
              }}
            >
              Ajouter au dessert
            </Button>
          </div>
          {sides.length > 0 ? (
            <List label="Dessert">
              {sides.map((side) => (
                <ListItem
                  key={side.id}
                  title={side.label}
                  subtitle={`${formatQuantity(side.quantityPerPortion)} par repas`}
                  trailing={formatQuantity(
                    scaleQuantity(side.quantityPerPortion, Math.max(1, servingsValue)),
                  )}
                  onClick={() => {
                    setEditingSide(side);
                  }}
                />
              ))}
            </List>
          ) : (
            <p className={styles.muted}>
              Laitage, fruit… servis avec le plat : ils comptent dans la conformité au programme.
            </p>
          )}
        </section>

        <Card className={styles.form}>
          <TextAreaField
            label="Préparation"
            value={steps}
            onChange={setSteps}
            rows={8}
            hint="Une étape par ligne."
          />
          <TextAreaField
            label="Remarque de service"
            value={servingNotes}
            onChange={setServingNotes}
            rows={2}
            placeholder="Ex. le parmesan remplace le laitage."
          />
          <TextAreaField
            label="Conservation"
            value={storageNotes}
            onChange={setStorageNotes}
            rows={2}
          />
          <TextField
            label="Mots-clés"
            value={tags}
            onChange={setTags}
            hint="Séparés par des virgules (ex. poulet, riz)."
            autoComplete="off"
          />
        </Card>

        <div className={styles.footerActions}>
          <Link to={back} className={styles.cancelLink}>
            Annuler
          </Link>
          <Button type="submit" disabled={saving}>
            Enregistrer la recette
          </Button>
        </div>
      </form>

      {onDelete && (
        <div className={styles.danger}>
          <ConfirmButton
            label="Supprimer la recette"
            onConfirm={() => {
              void onDelete();
            }}
          />
          <p className={styles.muted}>Les repas déjà planifiés conservent leur contenu.</p>
        </div>
      )}

      {editingLine && (
        <IngredientLineSheet
          key={editingLine === 'new' ? 'new' : editingLine.id}
          line={editingLine === 'new' ? undefined : editingLine}
          servings={servingsValue || 1}
          ingredients={context.ingredients}
          tables={context.tables}
          onClose={() => {
            setEditingLine(null);
          }}
          onSave={(saved) => {
            setLines((current) =>
              current.some((l) => l.id === saved.id)
                ? current.map((l) => (l.id === saved.id ? saved : l))
                : [...current, saved],
            );
            setEditingLine(null);
          }}
          onDelete={(lineId) => {
            setLines((current) => current.filter((l) => l.id !== lineId));
            setEditingLine(null);
          }}
        />
      )}

      {editingSide && (
        <AccompanimentSheet
          key={editingSide === 'new' ? 'new-side' : editingSide.id}
          accompaniment={editingSide === 'new' ? undefined : editingSide}
          ingredients={context.ingredients}
          tables={context.tables}
          onClose={() => {
            setEditingSide(null);
          }}
          onSave={(saved) => {
            setSides((current) =>
              current.some((s) => s.id === saved.id)
                ? current.map((s) => (s.id === saved.id ? saved : s))
                : [...current, saved],
            );
            setEditingSide(null);
          }}
          onDelete={(id) => {
            setSides((current) => current.filter((s) => s.id !== id));
            setEditingSide(null);
          }}
        />
      )}
    </>
  );
}
