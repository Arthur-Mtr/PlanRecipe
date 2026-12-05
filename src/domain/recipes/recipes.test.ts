import { describe, expect, it } from 'vitest';
import {
  EQUIVALENCE_TABLES,
  INGREDIENT_IDS,
  NOTEBOOK_RECIPES,
  PDM6_PLAN,
  RECIPE_IDS,
  SEED_INGREDIENTS,
  STARTER_INGREDIENTS,
} from '@/data/seeds';
import { seedId } from '@/utils/id';
import type { Ingredient, Recipe } from '../models';
import { proposeAdaptation } from './adaptation';
import {
  duplicateRecipe,
  equivalentIngredients,
  filterRecipes,
  recipeDuration,
  substituteQuantity,
  validateRecipe,
} from './library';
import { analyzeRecipe, type CheckKey } from './program-check';

const ingredients: Ingredient[] = [...SEED_INGREDIENTS, ...STARTER_INGREDIENTS];
const context = { ingredients, tables: EQUIVALENCE_TABLES, plan: PDM6_PLAN };
const ingredient = (key: string) => {
  const found = ingredients.find((i) => i.id === seedId('ingredient', key));
  if (!found) throw new Error(key);
  return found;
};
const recipe = (id: string): Recipe => {
  const found = NOTEBOOK_RECIPES.find((r) => r.id === id);
  if (!found) throw new Error(id);
  return found;
};

function summary(r: Recipe) {
  const analysis = analyzeRecipe(r, context);
  const get = (key: CheckKey) => analysis.checks.find((c) => c.key === key);
  return {
    analysis,
    status: (key: CheckKey) => get(key)?.status,
    total: (key: CheckKey) => get(key)?.total?.amount,
  };
}

describe('Analyse des recettes du carnet (par portion)', () => {
  it.each(NOTEBOOK_RECIPES.map((r) => [r.name, r] as const))(
    '%s : viande/poisson ≈ 150 g de référence et 3 portions de matières grasses',
    (_name, r) => {
      const s = summary(r);
      expect(s.status('protein')).toBe('ok');
      expect(s.total('protein')).toBe(150);
      expect(s.status('fat')).toBe('ok');
      expect(s.total('fat')).toBe(3);
      expect(s.analysis.slot?.name).toBe('Déjeuner');
    },
  );

  it('compte 150 g de féculents crus (riz, pâtes) par portion', () => {
    for (const id of [RECIPE_IDS.chickenMushrooms, RECIPE_IDS.bolognese]) {
      const s = summary(recipe(id));
      expect(s.total('carbohydrate'), id).toBe(150);
      expect(s.status('carbohydrate'), id).toBe('ok');
    }
  });

  it('compte 185 g de tortillas par portion (3 galettes) : au-dessus de la référence de 150 g', () => {
    // 370 g pour 2 portions (6 galettes de 61,7 g) : l'écart est signalé, jamais corrigé en silence.
    const s = summary(recipe(RECIPE_IDS.fajitas));
    expect(s.total('carbohydrate')).toBe(185);
    expect(s.status('carbohydrate')).not.toBe('ok');
  });

  it('compte les pommes de terre pesées cuites (tubercules) : 450 g cuits = 150 g de référence', () => {
    const s = summary(recipe(RECIPE_IDS.cod));
    expect(s.status('carbohydrate')).toBe('ok');
    expect(s.total('carbohydrate')).toBe(150);
  });

  it('compte le laitage et le fruit servis en accompagnement, et le fromage des recettes', () => {
    for (const r of NOTEBOOK_RECIPES) {
      expect(summary(r).status('dairy'), r.name).toBe('ok');
      expect(summary(r).status('fruit'), r.name).toBe('ok');
    }
    // Sans accompagnement : laitage et fruit à compléter.
    const bare = { ...recipe(RECIPE_IDS.chickenMushrooms), accompaniments: [] };
    expect(summary(bare).status('dairy')).toBe('below');
    expect(summary(bare).status('fruit')).toBe('below');
  });

  it('rend les recettes conformes au programme, sauf les féculents des fajitas (3 galettes)', () => {
    for (const r of NOTEBOOK_RECIPES) {
      const nonCompliant = summary(r)
        .analysis.checks.filter((c) => c.status !== 'ok')
        .map((c) => c.key);
      expect(nonCompliant, r.name).toEqual(r.id === RECIPE_IDS.fajitas ? ['carbohydrate'] : []);
    }
  });

  it('compte tous les légumes en grammes, oignon compris (≥ 100 g par repas)', () => {
    // Bolognaise : 150 g de carottes + 400 g de pulpe + 100 g d'oignon, pour 2 repas.
    expect(summary(recipe(RECIPE_IDS.bolognese)).total('vegetables')).toBe(325);
    // Fajitas : 2 poivrons (2 × 150 g) + 1 oignon (100 g), pour 2 repas.
    expect(summary(recipe(RECIPE_IDS.fajitas)).total('vegetables')).toBe(200);
    expect(summary(recipe(RECIPE_IDS.fajitas)).status('vegetables')).toBe('ok');
  });

  it('signale encore un légume compté à la pièce (poids inconnu)', () => {
    const base = recipe(RECIPE_IDS.fajitas);
    const byUnit: Recipe = {
      ...base,
      ingredients: base.ingredients.map((line) =>
        line.ingredientId === seedId('ingredient', 'red-bell-pepper')
          ? { ...line, quantity: { amount: 1, unit: 'unit' } }
          : line,
      ),
    };
    const vegetables = summary(byUnit).analysis.checks.find((c) => c.key === 'vegetables');
    expect(vegetables?.contributions.some((c) => c.issue?.includes('pièce'))).toBe(true);
  });
});

describe('Adaptation au programme', () => {
  it('ne change rien à une recette déjà conforme', () => {
    const r = recipe(RECIPE_IDS.cod);
    const proposal = proposeAdaptation(r, analyzeRecipe(r, context), () => 'new');
    expect(proposal.changes).toEqual([]);
    expect(proposal.recipe.ingredients).toEqual(r.ingredients);
    expect(proposal.notes).toEqual([]);
  });

  it('ajuste les ingrédients principaux et complète les matières grasses', () => {
    const base = recipe(RECIPE_IDS.chickenMushrooms);
    // Variante : 400 g de poulet et sans crème (il manque 2 portions de matières grasses).
    const variant: Recipe = {
      ...base,
      ingredients: base.ingredients
        .filter((line) => line.ingredientId !== seedId('ingredient', 'heavy-cream'))
        .map((line) =>
          line.ingredientId === seedId('ingredient', 'chicken-breast')
            ? { ...line, quantity: { amount: 400, unit: 'g', state: 'raw' } }
            : line,
        ),
    };
    const proposal = proposeAdaptation(variant, analyzeRecipe(variant, context), () => 'new');
    const quantityOf = (id: string) =>
      proposal.recipe.ingredients.find((l) => l.ingredientId === id)?.quantity?.amount;

    expect(quantityOf(seedId('ingredient', 'chicken-breast'))).toBe(300);
    expect(quantityOf(INGREDIENT_IDS.oliveOil)).toBe(60); // 20 g + 2 portions × 10 g × 2
    expect(quantityOf(seedId('ingredient', 'basmati-rice'))).toBe(300);
    expect(quantityOf(seedId('ingredient', 'garlic'))).toBe(2); // secondaire : inchangé
    expect(proposal.changes).toHaveLength(2);
    expect(
      analyzeRecipe(proposal.recipe, context).checks.every(
        (c) =>
          ['ok', 'below', 'info', 'unknown'].includes(c.status) &&
          (c.key === 'protein' || c.key === 'fat' ? c.status === 'ok' : true),
      ),
    ).toBe(true);
  });

  it('signale un excès de matières grasses sans rien retirer', () => {
    const base = recipe(RECIPE_IDS.cod);
    const variant: Recipe = {
      ...base,
      ingredients: base.ingredients.map((line) =>
        line.ingredientId === INGREDIENT_IDS.oliveOil
          ? { ...line, quantity: { amount: 40, unit: 'g' } }
          : line,
      ),
    };
    const analysis = analyzeRecipe(variant, context);
    expect(analysis.fatExcess).toBe(1);
    const proposal = proposeAdaptation(variant, analysis, () => 'new');
    expect(proposal.changes).toEqual([]);
    expect(proposal.notes.some((note) => /au-delà du programme/.test(note))).toBe(true);
  });
});

describe('Remplacement par un équivalent', () => {
  const chickenLine = recipe(RECIPE_IDS.chickenMushrooms).ingredients[0];

  it('propose les ingrédients de la même famille', () => {
    const names = equivalentIngredients(ingredient('chicken-breast'), ingredients).map(
      (i) => i.name,
    );
    expect(names).toEqual(['Bœuf haché 5 % MG', 'Cabillaud', 'Saumon']);
  });

  it('300 g de poulet (2 portions) ≈ 360 g de saumon', () => {
    if (!chickenLine) throw new Error('ligne absente');
    expect(
      substituteQuantity(
        chickenLine,
        2,
        ingredient('chicken-breast'),
        ingredient('salmon'),
        EQUIVALENCE_TABLES,
      ),
    ).toEqual({
      status: 'converted',
      quantity: { amount: 360, unit: 'g', state: 'raw' },
      method: 'exact',
    });
  });

  it('300 g de riz cru ≈ 900 g de pommes de terre cuites (rapport ×3)', () => {
    const riceLine = recipe(RECIPE_IDS.chickenMushrooms).ingredients[1];
    if (!riceLine) throw new Error('ligne absente');
    expect(
      substituteQuantity(
        riceLine,
        2,
        ingredient('basmati-rice'),
        ingredient('potatoes'),
        EQUIVALENCE_TABLES,
      ),
    ).toMatchObject({ status: 'converted', quantity: { amount: 900, state: 'cooked' } });
  });

  it('refuse un remplacement sans équivalence commune', () => {
    if (!chickenLine) throw new Error('ligne absente');
    expect(
      substituteQuantity(
        chickenLine,
        2,
        ingredient('chicken-breast'),
        ingredient('basmati-rice'),
        EQUIVALENCE_TABLES,
      ),
    ).toMatchObject({ status: 'unavailable' });
  });
});

describe('Bibliothèque de recettes', () => {
  it('recherche par nom, mot-clé ou ingrédient, sans accents', () => {
    const names = (q: string) =>
      filterRecipes(NOTEBOOK_RECIPES, q, null, ingredients).map((r) => r.name);
    expect(names('cabillaud')).toEqual(['Cabillaud, pommes de terre rôties et sauce citron']);
    expect(names('crème')).toEqual([
      'Cabillaud, pommes de terre rôties et sauce citron',
      'Fajitas mexicaines au poulet',
      'Poulet à la crème et aux champignons',
    ]);
    expect(names('poisson')).toEqual(['Cabillaud, pommes de terre rôties et sauce citron']);
  });

  it('duplique avec de nouveaux identifiants', () => {
    let n = 0;
    const original = recipe(RECIPE_IDS.bolognese);
    const copy = duplicateRecipe(original, () => `id-${String(++n)}`, 'now');
    expect(copy.name).toBe('Pâtes à la bolognaise (copie)');
    expect(copy.id).not.toBe(original.id);
    expect(new Set(copy.ingredients.map((l) => l.id)).size).toBe(original.ingredients.length);
    expect(copy.ingredients.some((l) => original.ingredients.some((o) => o.id === l.id))).toBe(
      false,
    );
  });

  it('valide nom, portions et ingrédients, et calcule la durée', () => {
    expect(validateRecipe({ name: ' ', servings: 0, ingredients: [] })).toEqual({
      name: 'Indiquez un nom.',
      servings: 'Le nombre de portions doit être un entier positif.',
      ingredients: 'Ajoutez au moins un ingrédient.',
    });
    expect(recipeDuration(recipe(RECIPE_IDS.cod))).toBe(50);
  });
});
