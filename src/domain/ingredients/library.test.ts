import { describe, expect, it } from 'vitest';
import { INGREDIENT_IDS, PDM6_PLAN, SEED_INGREDIENTS } from '@/data/seeds';
import type { Ingredient, Recipe } from '../models';
import {
  filterIngredients,
  findIngredientUsages,
  normalizeText,
  shoppingCategoryOf,
  sortByName,
  validateIngredient,
} from './library';

const make = (name: string, overrides: Partial<Ingredient> = {}): Ingredient => ({
  id: name,
  name,
  category: 'other',
  allowedUnits: ['g'],
  defaultUnit: 'g',
  equivalenceRefs: [],
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

describe('normalizeText', () => {
  it('ignore la casse, les accents et les ligatures', () => {
    expect(normalizeText('  Œufs  Frais ')).toBe('oeufs frais');
    expect(normalizeText('Crème fraîche')).toBe('creme fraiche');
  });
});

describe('filterIngredients', () => {
  const list = [
    make('Riz basmati', { category: 'starches' }),
    make('Crème fraîche', { category: 'fats' }),
    make('Œufs', { category: 'eggs' }),
    make('Amandes', { category: 'nuts-seeds', notes: 'Oléagineux' }),
  ];

  it('trouve sans tenir compte des accents, et dans les remarques', () => {
    expect(filterIngredients(list, 'creme', null).map((i) => i.name)).toEqual(['Crème fraîche']);
    expect(filterIngredients(list, 'oeuf', null).map((i) => i.name)).toEqual(['Œufs']);
    expect(filterIngredients(list, 'oleagineux', null).map((i) => i.name)).toEqual(['Amandes']);
  });

  it('combine recherche et catégorie, et trie par nom', () => {
    expect(filterIngredients(list, '', null).map((i) => i.name)).toEqual([
      'Amandes',
      'Crème fraîche',
      'Œufs',
      'Riz basmati',
    ]);
    expect(filterIngredients(list, '', 'starches').map((i) => i.name)).toEqual(['Riz basmati']);
    expect(filterIngredients(list, 'riz', 'fats')).toEqual([]);
  });

  it('trie à la française', () => {
    expect(
      sortByName([make('Épinards'), make('Abricot'), make('Fraise')]).map((i) => i.name),
    ).toEqual(['Abricot', 'Épinards', 'Fraise']);
  });
});

describe('shoppingCategoryOf', () => {
  it('utilise le rayon saisi, sinon la catégorie', () => {
    expect(shoppingCategoryOf(make('Riz', { category: 'starches' }))).toBe('Féculents et céréales');
    expect(shoppingCategoryOf(make('Riz', { shoppingCategory: 'Épicerie' }))).toBe('Épicerie');
  });
});

describe('validateIngredient', () => {
  const others = [make('Riz basmati')];

  it('exige un nom unique (sans tenir compte des accents) et une unité', () => {
    expect(
      validateIngredient({ name: ' ', allowedUnits: ['g'], defaultUnit: 'g' }, others),
    ).toEqual({
      name: 'Indiquez un nom.',
    });
    expect(
      validateIngredient({ name: 'riz BASMATI', allowedUnits: [], defaultUnit: 'g' }, others),
    ).toEqual({
      name: 'Un ingrédient porte déjà ce nom.',
      allowedUnits: 'Choisissez au moins une unité.',
    });
    expect(
      validateIngredient({ name: 'Quinoa', allowedUnits: ['g'], defaultUnit: 'g' }, others),
    ).toEqual({});
  });
});

describe('findIngredientUsages', () => {
  const empty = { plans: [], recipes: [], inventory: [], plannedMeals: [], shoppingLists: [] };

  it('détecte un ingrédient servi en accompagnement de recette', () => {
    const recipe = {
      name: 'Curry',
      ingredients: [],
      accompaniments: [{ target: { type: 'ingredient', ingredientId: 'yogurt' } }],
    } as unknown as Recipe;
    expect(findIngredientUsages('yogurt', { ...empty, recipes: [recipe] })).toEqual([
      'Recette : Curry',
    ]);
  });

  it("détecte l'usage par le programme et la règle des matières grasses", () => {
    expect(findIngredientUsages(INGREDIENT_IDS.gainer, { ...empty, plans: [PDM6_PLAN] })).toEqual([
      'Programme PDM6 — Petit-déjeuner : Shaker de gainer',
      'Programme PDM6 — Collation supplémentaire : Shaker de gainer',
    ]);
    expect(findIngredientUsages(INGREDIENT_IDS.oliveOil, { ...empty, plans: [PDM6_PLAN] })).toEqual(
      ['Programme PDM6 — source par défaut des matières grasses'],
    );
  });

  it('détecte les recettes, le stock, le planning et les courses', () => {
    const id = 'rice';
    const recipe = { name: 'Riz cantonais', ingredients: [{ ingredientId: id }] } as Recipe;
    const usages = findIngredientUsages(id, {
      plans: [],
      recipes: [recipe],
      inventory: [
        {
          id: 'i',
          ingredientId: id,
          quantity: { amount: 1, unit: 'g' },
          createdAt: '',
          updatedAt: '',
        },
      ],
      plannedMeals: [{ items: [{ ingredientId: id }] }, { items: [{ ingredientId: id }] }] as never,
      shoppingLists: [{ generated: { [`${id}|g|notApplicable`]: { checked: true } } }] as never,
    });
    expect(usages).toEqual([
      'Recette : Riz cantonais',
      'Inventaire (à la maison)',
      'Planning : 2 repas planifiés',
      'Liste de courses (cases cochées ou quantités modifiées)',
    ]);
  });

  it("autorise la suppression d'un ingrédient inutilisé", () => {
    const unused = SEED_INGREDIENTS.find((i) => i.id === INGREDIENT_IDS.plantMilk);
    expect(findIngredientUsages(unused?.id ?? '', { ...empty, plans: [PDM6_PLAN] })).toEqual([]);
  });
});
