import type {
  EquivalenceRowRef,
  Ingredient,
  IngredientCategory,
  NutritionFactsPer100g,
  PreparationState,
  PurchaseConversion,
  Unit,
} from '@/domain/models';
import { seedId } from '@/utils/id';
import { EQUIVALENCE_TABLE_IDS, rowId } from './equivalence-tables';
import { seedTimestamps } from './helpers';

/**
 * Ingrédients habituels du Product Owner (sa liste de courses type, 2026-11-27 ;
 * docs/reference/liste-de-courses-type.md). Les ingrédients déjà chargés avec le programme
 * (gainer, crème de riz, flocons d'avoine, fromage blanc 0 %, huile d'olive, oléagineux)
 * ne sont pas dupliqués.
 *
 * Uniquement noms, catégories, unités, rayons et rattachements évidents aux lignes du carnet :
 * aucune valeur nutritionnelle. Tout reste modifiable ou supprimable.
 */

type Family = keyof typeof EQUIVALENCE_TABLE_IDS;

interface StarterOptions {
  units?: Unit[];
  state?: PreparationState;
  /** Ligne d'équivalence : [famille, clé de ligne]. */
  equivalence?: [Family, string];
  /** Rayon, si différent du rayon par défaut de la catégorie. */
  aisle?: string;
  /** Règle d'achat (ex. pommes de terre : poids cuit → poids cru). */
  purchase?: PurchaseConversion;
  notes?: string;
  nutrition?: NutritionFactsPer100g;
}

function starter(
  key: string,
  name: string,
  category: IngredientCategory,
  { units = ['g'], state, equivalence, aisle, purchase, notes, nutrition }: StarterOptions = {},
): Ingredient {
  const [defaultUnit = 'g'] = units;
  const equivalenceRefs: EquivalenceRowRef[] = equivalence
    ? [
        {
          tableId: EQUIVALENCE_TABLE_IDS[equivalence[0]],
          rowId: rowId(equivalence[0], equivalence[1]),
        },
      ]
    : [];
  const ingredient: Ingredient = {
    id: seedId('ingredient', key),
    name,
    category,
    allowedUnits: units,
    defaultUnit,
    equivalenceRefs,
    ...seedTimestamps,
  };
  if (state) ingredient.referenceState = state;
  if (aisle) ingredient.shoppingCategory = aisle;
  if (purchase) ingredient.purchaseConversion = purchase;
  if (notes) ingredient.notes = notes;
  if (nutrition) ingredient.nutritionPer100g = nutrition;
  return ingredient;
}

const SPICE_UNITS: Unit[] = ['tsp', 'g'];

export const STARTER_INGREDIENTS: readonly Ingredient[] = [
  // Viandes et poissons
  starter('chicken-breast', 'Blanc de poulet', 'meat-poultry', {
    state: 'raw',
    equivalence: ['protein', 'poultry'],
  }),
  starter('lean-ground-beef', 'Bœuf haché 5 % MG', 'meat-poultry', {
    state: 'raw',
    equivalence: ['protein', 'meat'],
  }),
  starter('salmon', 'Saumon', 'fish-seafood', {
    state: 'raw',
    equivalence: ['protein', 'fresh-fish'],
    notes: 'Poisson gras.',
  }),
  starter('cod', 'Cabillaud', 'fish-seafood', {
    state: 'raw',
    equivalence: ['protein', 'fresh-fish'],
  }),

  // Féculents et céréales
  starter('basmati-rice', 'Riz basmati', 'starches', {
    state: 'raw',
    equivalence: ['carbohydrate', 'raw-starches'],
  }),
  starter('pasta', 'Pâtes', 'starches', {
    state: 'raw',
    equivalence: ['carbohydrate', 'raw-starches'],
  }),
  starter('wheat-semolina', 'Semoule de blé', 'starches', {
    state: 'raw',
    equivalence: ['carbohydrate', 'raw-starches'],
  }),
  starter('wholewheat-tortillas', 'Tortillas de blé complet', 'starches', {
    units: ['g', 'unit'],
    equivalence: ['carbohydrate', 'wholegrain-bread'],
    notes:
      'Une galette : 61,7 g, 190 kcal, 33,9 g de glucides, 5,4 g de protéines, 3 g de lipides (données du Product Owner). Comptées gramme pour gramme comme le pain non blanc (équivalence approximative).',
    // Calculé depuis les valeurs par galette (61,7 g) fournies par le Product Owner.
    nutrition: {
      energyKcal: 307.9,
      proteinG: 8.8,
      carbohydrateG: 54.9,
      fatG: 4.9,
      source: 'Valeurs par galette (61,7 g) fournies par le Product Owner, ramenées à 100 g',
    },
  }),
  starter('potatoes', 'Pommes de terre', 'starches', {
    state: 'cooked',
    equivalence: ['carbohydrate', 'potatoes'],
    // Rapport validé par le Product Owner (carnet de recettes : ≈ 1,1 kg crues pour 900 g cuites).
    purchase: { from: 'cooked', to: 'raw', factor: 1.22 },
    notes: 'Tubercule : pesées cuites dans les recettes, achetées crues (≈ × 1,22).',
  }),

  // Légumes
  starter('mushrooms', 'Champignons de Paris', 'vegetables'),
  starter('carrots', 'Carottes', 'vegetables'),
  starter('broccoli', 'Brocolis', 'vegetables'),
  starter('zucchini', 'Courgettes', 'vegetables'),
  starter('cherry-tomatoes', 'Tomates cerises', 'vegetables'),
  starter('tomato-pulp', 'Pulpe de tomates', 'vegetables'),
  starter('red-bell-pepper', 'Poivron rouge', 'vegetables', { units: ['g', 'unit'] }),
  starter('yellow-bell-pepper', 'Poivron jaune', 'vegetables', { units: ['g', 'unit'] }),
  starter('onions', 'Oignons', 'vegetables', { units: ['g', 'unit'] }),
  starter('garlic', 'Ail', 'spices-condiments', {
    units: ['unit', 'g'],
    aisle: 'Légumes',
    notes: 'Compté en gousses : 1 unité = 1 gousse (et non une tête entière).',
  }),
  starter('fresh-ginger', 'Gingembre frais', 'spices-condiments', { aisle: 'Légumes' }),

  // Fruits
  starter('fruits', 'Fruits', 'fruits', {
    units: ['portion'],
    notes:
      'Fruit au choix. 1 portion ≈ 1 pomme, orange ou poire, 2 kiwis, 2 clémentines, 75 g de banane, 250 g de fraises… (équivalences du carnet).',
  }),
  starter('avocado', 'Avocat', 'fats', {
    equivalence: ['fat', 'avocado'],
    aisle: 'Fruits',
    notes: 'Poids de chair.',
  }),
  starter('lemon', 'Citron jaune', 'fruits', { units: ['unit'] }),
  starter('lime', 'Citron vert', 'fruits', { units: ['unit'] }),

  // Produits laitiers
  starter('heavy-cream', 'Crème fraîche à 30 % MG', 'fats', {
    equivalence: ['fat', 'creme-fraiche'],
    aisle: 'Produits laitiers',
  }),
  starter('light-cream', 'Crème fraîche à 15 % MG', 'fats', {
    equivalence: ['fat', 'light-cream'],
    aisle: 'Produits laitiers',
  }),
  starter('parmesan', 'Parmesan', 'dairy', { equivalence: ['dairy', 'hard-cheese'] }),
  starter('grated-emmental', 'Emmental râpé', 'dairy', { equivalence: ['dairy', 'cheese'] }),
  starter('plain-yogurt', 'Yaourts nature', 'dairy', {
    units: ['g', 'unit'],
    equivalence: ['dairy', 'yogurt'],
    notes: 'Pots de 125 g.',
  }),
  starter('butter', 'Beurre', 'fats', {
    equivalence: ['fat', 'butter'],
    aisle: 'Produits laitiers',
  }),

  // Matières grasses et oléagineux
  starter('sesame-oil', 'Huile de sésame', 'fats', {
    units: ['g', 'ml'],
    equivalence: ['fat', 'oil'],
  }),
  starter('sesame-seeds', 'Graines de sésame', 'nuts-seeds', {
    equivalence: ['fat', 'nuts'],
    notes: 'Comptées comme des oléagineux (carnet de recettes, approximatif).',
  }),
  starter('coconut-milk-15', 'Lait de coco à 15 % MG', 'fats', {
    equivalence: ['fat', 'light-cream'],
  }),

  // Sauces et condiments
  starter('low-salt-soy-sauce', 'Sauce soja réduite en sel', 'spices-condiments', {
    units: ['ml', 'tbsp'],
  }),
  starter('honey', 'Miel', 'spices-condiments'),
  starter('parsley', 'Persil', 'spices-condiments', {
    units: ['unit', 'g', 'tbsp'],
    notes: 'Bouquet ou pot.',
  }),
  starter('basil', 'Basilic', 'spices-condiments', { units: SPICE_UNITS }),
  starter('oregano', 'Origan', 'spices-condiments', { units: SPICE_UNITS }),
  starter('paprika', 'Paprika', 'spices-condiments', { units: SPICE_UNITS }),
  starter('cumin', 'Cumin', 'spices-condiments', { units: SPICE_UNITS }),
  starter('chili', 'Piment', 'spices-condiments', { units: ['pinch', 'tsp', 'g'] }),
  starter('curry', 'Curry', 'spices-condiments', { units: SPICE_UNITS }),
  starter('turmeric', 'Curcuma', 'spices-condiments', { units: SPICE_UNITS }),
  starter('thyme', 'Thym', 'spices-condiments', { units: SPICE_UNITS }),
  starter('rosemary', 'Romarin', 'spices-condiments', { units: SPICE_UNITS }),
  starter('salt', 'Sel', 'spices-condiments', { units: SPICE_UNITS }),
  starter('pepper', 'Poivre', 'spices-condiments', { units: SPICE_UNITS }),
];

/** Ingrédients corrigés d'après le carnet de recettes (phase 5), à mettre à jour s'ils sont intacts. */
export const RECIPE_NOTEBOOK_INGREDIENT_FIXES: readonly Ingredient[] = STARTER_INGREDIENTS.filter(
  (ingredient) =>
    ['wholewheat-tortillas', 'sesame-seeds', 'parsley', 'chili']
      .map((key) => seedId('ingredient', key))
      .includes(ingredient.id),
);

/**
 * Identifiants d'une liste générique provisoire, présente quelques minutes en développement
 * (phase 4) avant d'être remplacée par la liste ci-dessus. Le seed de nettoyage les retire
 * seulement s'ils n'ont pas été modifiés.
 */
export const OBSOLETE_STARTER_IDS: readonly string[] = [
  'chicken-breast',
  'turkey-cutlet',
  'lean-ground-beef',
  'beef-steak',
  'lean-ham',
  'salmon',
  'cod',
  'canned-tuna',
  'eggs',
  'basmati-rice',
  'wholegrain-pasta',
  'quinoa',
  'semolina',
  'bulgur',
  'potatoes',
  'sweet-potatoes',
  'wholegrain-bread',
  'lentils',
  'chickpeas',
  'broccoli',
  'zucchini',
  'green-beans',
  'carrot',
  'tomato',
  'spinach',
  'bell-pepper',
  'onion',
  'apple',
  'orange',
  'banana',
  'kiwi',
  'strawberries',
  'clementines',
  'plain-yogurt',
  'skyr',
  'emmental',
  'parmesan',
  'semi-skimmed-milk',
  'butter',
  'light-cream',
  'avocado',
  'salt',
  'pepper',
  'garlic',
  'herbes-de-provence',
  'soy-sauce',
].map((key) => seedId('ingredient', key));
