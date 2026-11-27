import { formatQuantity } from '../formatting/quantity';
import type { Recipe, RecipeIngredient } from '../models';
import type { RecipeAnalysis } from './program-check';
import { scaleQuantity } from './quantities';

export interface AdaptationProposal {
  recipe: Recipe;
  /** Modifications appliquées (lisibles). */
  changes: string[];
  /** Écarts signalés mais non corrigés automatiquement. */
  notes: string[];
}

/**
 * Propose une version de la recette conforme au programme, sans modifier sa cohérence :
 * - viande/poisson et féculents : les ingrédients **principaux** de la famille sont ajustés
 *   proportionnellement pour atteindre la quantité du programme ;
 * - matières grasses manquantes : complément avec la source par défaut (règle validée) ;
 * - matières grasses en excès, légumes, laitage, fruit : signalés, jamais modifiés ;
 * - ingrédients secondaires (épices, aromates…) : jamais modifiés.
 */
export function proposeAdaptation(
  recipe: Recipe,
  analysis: RecipeAnalysis,
  createLineId: () => string,
): AdaptationProposal {
  let ingredients: RecipeIngredient[] = recipe.ingredients.map((line) => ({ ...line }));
  const changes: string[] = [];
  const notes: string[] = [];

  for (const check of analysis.checks) {
    const { target, total } = check;
    if (!target) continue;

    if (check.key === 'protein' || check.key === 'carbohydrate') {
      if (check.status !== 'below' && check.status !== 'above') continue;
      const canScale =
        total &&
        total.amount > 0 &&
        check.contributions.every((c) => c.reference && c.line?.role === 'main');
      if (!canScale) {
        notes.push(
          `${check.label} : ajustement automatique impossible (ligne non convertible ou secondaire).`,
        );
        continue;
      }
      const factor = target.quantity.amount / total.amount;
      const lineIds = new Set(check.contributions.flatMap((c) => (c.line ? [c.line.id] : [])));
      ingredients = ingredients.map((line) => {
        if (!lineIds.has(line.id) || !line.quantity) return line;
        const quantity = scaleQuantity(line.quantity, factor, true);
        const name = check.contributions.find((c) => c.line?.id === line.id)?.ingredientName ?? '';
        changes.push(`${name} : ${formatQuantity(line.quantity)} → ${formatQuantity(quantity)}`);
        return { ...line, quantity };
      });
    }

    if (check.key === 'fat' && check.status === 'above' && analysis.fatExcess) {
      notes.push(
        `Matières grasses : ${String(analysis.fatExcess)} portion(s) au-delà du programme. Rien n'est retiré automatiquement.`,
      );
    }

    if ((check.key === 'dairy' || check.key === 'fruit') && check.status === 'below') {
      notes.push(`${check.label} : à compléter au repas (ex. en dessert).`);
    }

    if (check.key === 'vegetables' && check.status === 'below') {
      notes.push(`Légumes : en dessous du minimum du programme, à compléter (ex. crudités).`);
    }
  }

  const complement = analysis.fatComplement;
  if (complement) {
    const add = scaleQuantity(complement.perPortion, recipe.servings, true);
    const existing = ingredients.find(
      (line) =>
        line.ingredientId === complement.ingredient.id &&
        line.quantity?.unit === add.unit &&
        line.quantity.state === add.state,
    );
    if (existing?.quantity) {
      const quantity = { ...existing.quantity, amount: existing.quantity.amount + add.amount };
      changes.push(
        `${complement.ingredient.name} : ${formatQuantity(existing.quantity)} → ${formatQuantity(quantity)} (complément matières grasses)`,
      );
      ingredients = ingredients.map((line) =>
        line.id === existing.id ? { ...line, quantity } : line,
      );
    } else {
      changes.push(
        `${complement.ingredient.name} : ajout de ${formatQuantity(add)} (complément matières grasses)`,
      );
      ingredients.push({
        id: createLineId(),
        ingredientId: complement.ingredient.id,
        quantity: add,
        role: 'main',
        optional: false,
        notes: 'Complément de matières grasses du programme',
      });
    }
  }

  return { recipe: { ...recipe, ingredients }, changes, notes };
}
