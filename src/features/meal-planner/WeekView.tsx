import { NOTEBOOK_ROTATION } from '@/data/seeds';
import { useState } from 'react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  Sheet,
} from '@/components/ui';
import { formatTime } from '@/domain/formatting/quantity';
import {
  addDays,
  datesBetween,
  formatLongDay,
  formatShortDay,
  startOfWeek,
  toIsoDate,
} from '@/domain/meal-planner/dates';
import { autoFixedSlots, variableSlots } from '@/domain/meal-planner/meals';
import type { IsoDate, MealSlot, PlannedMeal, Recipe } from '@/domain/models';
import { RecipeImage } from '@/features/recipes/RecipeImage';
import { usePlanning } from './usePlanning';
import styles from './Planning.module.scss';

interface Picking {
  date: IsoDate;
  slot: MealSlot;
  meal?: PlannedMeal | undefined;
}

/**
 * Vue « Semaine » : choix d'une recette pour chaque repas « recette au choix » ; les repas
 * fixes du programme sont ajoutés automatiquement (ils comptent dans les courses).
 */
export function WeekView() {
  const today = toIsoDate(new Date());
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const [picking, setPicking] = useState<Picking | null>(null);
  const {
    result,
    plannedMeals,
    recipes,
    context,
    assignRecipe,
    clearSlot,
    applyRotation,
    rotationCount,
  } = usePlanning();

  if (result.status === 'loading') return <LoadingState label="Chargement du planning…" />;
  if (result.status === 'error') {
    return <ErrorState message="Le planning n'a pas pu être chargé." onRetry={result.reload} />;
  }
  const plan = context?.plan;
  if (!plan) {
    return (
      <EmptyState icon="clipboard" title="Aucun programme alimentaire">
        <p>Le planning s'appuie sur les repas de votre programme.</p>
      </EmptyState>
    );
  }

  const weekEnd = addDays(weekStart, 6);
  const days = datesBetween(weekStart, weekEnd);
  const slots = variableSlots(plan);
  const fixed = autoFixedSlots(plan);
  const toFill = rotationCount(weekStart, weekEnd);
  const mealAt = (date: IsoDate, slotId: string) =>
    plannedMeals.find((m) => m.date === date && m.slotId === slotId);
  const recipeOf = (meal: PlannedMeal) => recipes.find((r) => r.id === meal.recipeId);

  return (
    <div className={styles.view}>
      <div className={styles.weekNav}>
        <IconButton
          icon="back"
          label="Semaine précédente"
          onClick={() => {
            setWeekStart(addDays(weekStart, -7));
          }}
        />
        <p className={styles.weekLabel} aria-live="polite">
          {formatShortDay(weekStart)} – {formatShortDay(weekEnd)}
        </p>
        <IconButton
          icon="next"
          label="Semaine suivante"
          onClick={() => {
            setWeekStart(addDays(weekStart, 7));
          }}
        />
      </div>

      <div className={styles.actions}>
        {weekStart !== startOfWeek(today) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setWeekStart(startOfWeek(today));
            }}
          >
            Cette semaine
          </Button>
        )}
        {/* Aucune fréquence hebdomadaire fixe : le bouton n'apparaît que si une rotation est définie. */}
        {NOTEBOOK_ROTATION.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            disabled={toFill === 0}
            onClick={() => {
              void applyRotation(weekStart, weekEnd);
            }}
          >
            {toFill > 0
              ? `Compléter avec la rotation du carnet (${String(toFill)})`
              : 'Rotation du carnet appliquée'}
          </Button>
        )}
      </div>

      {fixed.length > 0 && (
        <p className={styles.fixedNote}>
          Chaque jour, automatiquement : {fixed.map((slot) => slot.name.toLowerCase()).join(', ')}.
        </p>
      )}

      <ol className={styles.days}>
        {days.map((date) => (
          <li key={date} className={styles.day} aria-label={formatLongDay(date)}>
            <h3 className={styles.dayTitle}>
              <span className={styles.capitalize}>{formatLongDay(date)}</span>
              {date === today && <Badge tone="primary">Aujourd'hui</Badge>}
            </h3>
            <ul className={styles.slots}>
              {slots.map((slot) => {
                const meal = mealAt(date, slot.id);
                const recipe = meal && recipeOf(meal);
                return (
                  <li key={slot.id}>
                    <button
                      type="button"
                      className={meal ? styles.slot : `${styles.slot} ${styles.slotEmpty}`}
                      onClick={() => {
                        setPicking({ date, slot, meal });
                      }}
                      aria-label={`${slot.name} du ${formatLongDay(date)} : ${meal?.recipeNameSnapshot ?? 'aucune recette'}`}
                    >
                      {recipe ? (
                        <RecipeImage recipe={recipe} variant="thumb" />
                      ) : (
                        <span className={styles.slotIcon} aria-hidden="true">
                          +
                        </span>
                      )}
                      <span className={styles.slotText}>
                        <span className={styles.slotName}>
                          {slot.name}
                          {slot.indicativeTime ? ` · ${formatTime(slot.indicativeTime)}` : ''}
                        </span>
                        <span className={styles.slotRecipe}>
                          {meal?.recipeNameSnapshot ?? 'Choisir une recette'}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>

      {picking && (
        <RecipePicker
          picking={picking}
          recipes={recipes}
          onClose={() => {
            setPicking(null);
          }}
          onPick={(recipe) => {
            void assignRecipe(picking.date, picking.slot, recipe).then((ok) => {
              if (ok) setPicking(null);
            });
          }}
          onClear={() => {
            void clearSlot(picking.date, picking.slot.id).then((ok) => {
              if (ok) setPicking(null);
            });
          }}
        />
      )}
    </div>
  );
}

function RecipePicker({
  picking,
  recipes,
  onClose,
  onPick,
  onClear,
}: {
  picking: Picking;
  recipes: readonly Recipe[];
  onClose: () => void;
  onPick: (recipe: Recipe) => void;
  onClear: () => void;
}) {
  const sorted = [...recipes].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return (
    <Sheet
      open
      onClose={onClose}
      title={`${picking.slot.name} — ${formatShortDay(picking.date)}`}
      footer={
        picking.meal ? (
          <Button variant="secondary" onClick={onClear}>
            Laisser ce repas libre
          </Button>
        ) : undefined
      }
    >
      {sorted.length === 0 ? (
        <p>Aucune recette : créez-en une dans Recettes.</p>
      ) : (
        <ul className={styles.pickerList} aria-label="Recettes">
          {sorted.map((recipe) => {
            const selected = picking.meal?.recipeId === recipe.id;
            return (
              <li key={recipe.id}>
                <button
                  type="button"
                  className={
                    selected ? `${styles.pickerItem} ${styles.selected}` : styles.pickerItem
                  }
                  aria-pressed={selected}
                  onClick={() => {
                    onPick(recipe);
                  }}
                >
                  <RecipeImage recipe={recipe} variant="thumb" />
                  <span>{recipe.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
