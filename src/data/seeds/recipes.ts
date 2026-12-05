import type {
  Quantity,
  Recipe,
  RecipeAccompaniment,
  RecipeIngredient,
  RecipeIngredientRole,
} from '@/domain/models';
import { seedId } from '@/utils/id';
import { EQUIVALENCE_TABLE_IDS } from './equivalence-tables';
import { grams, portions, seedTimestamps, units } from './helpers';
import { INGREDIENT_IDS } from './ingredients';

/**
 * Recettes « Prise de masse PDM6 » du Product Owner, révisées le 2026-12-05 (quatre recettes :
 * docs/reference/carnet-de-recettes.md). Chaque recette fait 2 portions ; aucune fréquence
 * hebdomadaire n'est définie.
 *
 * Rôles : `main` = ajustable selon le programme (viande, féculents, légumes, matières grasses,
 * fromage) ; `secondary` = quantité fixe (aromates, épices, sauces, agrumes).
 */

const ingredientId = (key: string) => seedId('ingredient', key);
const tsp = (amount: number): Quantity => ({ amount, unit: 'tsp' });

interface LineOptions {
  notes?: string;
  optional?: boolean;
}

function lines(
  recipeKey: string,
  entries: [string, Quantity | undefined, RecipeIngredientRole, LineOptions?][],
): RecipeIngredient[] {
  return entries.map(([id, quantity, role, options = {}], index) => {
    const line: RecipeIngredient = {
      id: seedId('recipe-line', `${recipeKey}-${String(index + 1)}`),
      ingredientId: id,
      role,
      optional: options.optional ?? false,
    };
    if (quantity) line.quantity = quantity;
    if (options.notes) line.notes = options.notes;
    return line;
  });
}

const OLIVE_OIL = INGREDIENT_IDS.oliveOil;
const TO_TASTE = { notes: 'Selon les goûts' };
const GARLIC_CLOVES = { notes: 'Gousses' };
/** Légumes pesés (choix du Product Owner) : poids moyens provisoires, à ajuster après pesée. */
const ONION = { notes: '1 oignon moyen (poids à ajuster)' };
const PEPPER = { notes: '1 poivron moyen (poids à ajuster)' };
const SALT_PEPPER: [string, undefined, RecipeIngredientRole, LineOptions][] = [
  [ingredientId('salt'), undefined, 'secondary', TO_TASTE],
  [ingredientId('pepper'), undefined, 'secondary', TO_TASTE],
];

const FRIDGE =
  'Conserver la deuxième portion au réfrigérateur (4 °C maximum) après un refroidissement rapide.';
const FRIDGE_RICE = `${FRIDGE} Particulièrement important pour les plats contenant du riz.`;
/** Desserts du carnet : yaourt nature (125 g par portion par défaut) et/ou 1 portion de fruit au choix. */
const yogurt = (
  recipeKey: string,
  perPortion = 125,
  label = 'Yaourt nature',
): RecipeAccompaniment => ({
  id: seedId('recipe-side', `${recipeKey}-yogurt`),
  label,
  target: { type: 'ingredient', ingredientId: ingredientId('plain-yogurt') },
  quantityPerPortion: grams(perPortion),
});
const fruit = (recipeKey: string): RecipeAccompaniment => ({
  id: seedId('recipe-side', `${recipeKey}-fruit`),
  label: 'Fruit au choix',
  target: { type: 'equivalence', tableId: EQUIVALENCE_TABLE_IDS.fruit },
  quantityPerPortion: portions(1),
});

const base = {
  category: 'Plat principal',
  servings: 2,
  ...seedTimestamps,
} as const;

/** Identifiant de la photo d'une recette du carnet (photos fournies par le Product Owner). */
export const recipeImageId = (key: string) => seedId('recipe-image', key);

export const RECIPE_IDS = {
  chickenMushrooms: seedId('recipe', 'chicken-cream-mushrooms'),
  bolognese: seedId('recipe', 'pasta-bolognese'),
  fajitas: seedId('recipe', 'chicken-fajitas'),
  cod: seedId('recipe', 'cod-roasted-potatoes'),
} as const;

/** Recettes retirées du carnet (2026-12-05) : supprimées des données existantes si intactes. */
export const REMOVED_RECIPE_IDS = [
  seedId('recipe', 'salmon-teriyaki'),
  seedId('recipe', 'chicken-coconut-curry'),
] as const;

const CREAM_30 = ingredientId('heavy-cream');

export const NOTEBOOK_RECIPES: readonly Recipe[] = [
  {
    ...base,
    id: RECIPE_IDS.chickenMushrooms,
    imageId: recipeImageId('chicken-cream-mushrooms'),
    name: 'Poulet à la crème et aux champignons',
    totalTimeMinutes: 25,
    tags: ['poulet', 'riz'],
    ingredients: lines('chicken-cream-mushrooms', [
      [ingredientId('chicken-breast'), grams(300, 'raw'), 'main'],
      [ingredientId('basmati-rice'), grams(300, 'raw'), 'main'],
      [ingredientId('mushrooms'), grams(250), 'main'],
      [CREAM_30, grams(60), 'main'],
      [OLIVE_OIL, grams(20), 'main'],
      [
        ingredientId('plain-yogurt'),
        grams(125),
        'secondary',
        { optional: true, notes: "Facultatif : pour l'onctuosité, incorporé hors du feu" },
      ],
      [ingredientId('onions'), grams(100), 'secondary', ONION],
      [ingredientId('garlic'), units(2), 'secondary', GARLIC_CLOVES],
      [ingredientId('thyme'), tsp(1), 'secondary'],
      ...SALT_PEPPER,
    ]),
    steps: [
      'Faire cuire le riz selon les indications du paquet.',
      "Émincer l'oignon, l'ail et les champignons.",
      'Couper le poulet en morceaux.',
      "Faire revenir l'oignon et le poulet dans l'huile d'olive pendant 5 minutes.",
      "Ajouter les champignons, l'ail et le thym, puis poursuivre la cuisson pendant 5 à 8 minutes.",
      'Ajouter la crème fraîche, le sel et le poivre.',
      "Laisser mijoter 5 minutes, jusqu'à cuisson complète du poulet.",
      'Hors du feu, incorporer le yaourt nature (facultatif) pour rendre la sauce plus onctueuse.',
      'Répartir le riz et le poulet en deux portions égales.',
    ],
    accompaniments: [
      yogurt('chicken-cream-mushrooms', 62.5, 'Yaourt nature (reste de la portion)'),
      fruit('chicken-cream-mushrooms'),
    ],
    servingNotes:
      'Yaourt : 125 g par portion en tout. Les 125 g de la sauce (62,5 g par portion) sont déduits du dessert ; sans yaourt dans la sauce, servir 125 g par portion en dessert.',
    storageNotes: FRIDGE_RICE,
  },
  {
    ...base,
    id: RECIPE_IDS.bolognese,
    imageId: recipeImageId('pasta-bolognese'),
    name: 'Pâtes à la bolognaise',
    totalTimeMinutes: 30,
    description: 'Préparation : 25 à 30 minutes.',
    tags: ['bœuf', 'pâtes'],
    ingredients: lines('pasta-bolognese', [
      [ingredientId('lean-ground-beef'), grams(300, 'raw'), 'main'],
      [ingredientId('pasta'), grams(300, 'raw'), 'main', { notes: 'Spaghetti' }],
      [ingredientId('tomato-pulp'), grams(400), 'main'],
      [ingredientId('carrots'), grams(150), 'main'],
      [OLIVE_OIL, grams(40), 'main', { notes: '20 g pour la sauce, 20 g pour les pâtes' }],
      [ingredientId('butter'), grams(20), 'main'],
      [ingredientId('parmesan'), grams(30), 'main', { notes: '15 g par portion' }],
      [ingredientId('onions'), grams(100), 'secondary', ONION],
      [ingredientId('garlic'), units(2), 'secondary', GARLIC_CLOVES],
      [ingredientId('basil'), tsp(1), 'secondary'],
      [ingredientId('oregano'), tsp(1), 'secondary'],
      ...SALT_PEPPER,
    ]),
    steps: [
      'Faire cuire les spaghetti selon les indications du paquet.',
      "Émincer l'oignon, l'ail et les carottes en petits morceaux.",
      "Faire revenir l'oignon et les carottes dans 20 g d'huile d'olive pendant 5 minutes.",
      "Ajouter le bœuf haché et l'ail, puis faire revenir pendant 5 minutes.",
      "Ajouter la pulpe de tomates, le basilic, l'origan, le sel et le poivre.",
      'Laisser mijoter 10 à 15 minutes.',
      "Égoutter les spaghetti et incorporer le beurre ainsi que les 20 g d'huile d'olive restants.",
      'Répartir en deux portions et ajouter 15 g de parmesan par portion.',
    ],
    accompaniments: [fruit('pasta-bolognese')],
    servingNotes: 'Le parmesan est déjà intégré à la recette.',
    storageNotes: FRIDGE,
  },
  {
    ...base,
    id: RECIPE_IDS.fajitas,
    imageId: recipeImageId('chicken-fajitas'),
    name: 'Fajitas mexicaines au poulet',
    totalTimeMinutes: 25,
    tags: ['poulet', 'tortillas'],
    ingredients: lines('chicken-fajitas', [
      [ingredientId('chicken-breast'), grams(300, 'raw'), 'main'],
      [
        ingredientId('wholewheat-tortillas'),
        grams(370),
        'main',
        { notes: '6 galettes de 61,7 g (3 par portion)' },
      ],
      [ingredientId('red-bell-pepper'), grams(150), 'main', PEPPER],
      [ingredientId('yellow-bell-pepper'), grams(150), 'main', PEPPER],
      [ingredientId('avocado'), grams(140), 'main', { notes: 'Poids de chair' }],
      [OLIVE_OIL, grams(20), 'main'],
      [CREAM_30, grams(30), 'main'],
      [ingredientId('grated-emmental'), grams(60), 'main'],
      [ingredientId('onions'), grams(100), 'secondary', ONION],
      [ingredientId('garlic'), units(2), 'secondary', GARLIC_CLOVES],
      [ingredientId('lemon'), units(1), 'secondary'],
      [ingredientId('paprika'), tsp(2), 'secondary', { notes: 'Paprika doux' }],
      [ingredientId('cumin'), tsp(1), 'secondary'],
      ...SALT_PEPPER,
    ]),
    steps: [
      "Couper le poulet, les poivrons et l'oignon en lamelles.",
      "Faire chauffer l'huile d'olive dans une poêle.",
      'Ajouter le poulet, le paprika doux et le cumin.',
      'Faire revenir pendant 5 minutes.',
      "Ajouter les poivrons, l'oignon et l'ail, puis poursuivre la cuisson pendant environ 10 minutes.",
      "Écraser l'avocat avec le jus du citron jaune, le sel et le poivre pour préparer le guacamole.",
      'Réchauffer les 6 galettes de tortilla (3 par portion).',
      "Répartir la garniture, le guacamole, la crème fraîche et l'emmental en deux portions égales.",
    ],
    accompaniments: [fruit('chicken-fajitas')],
    servingNotes: "L'emmental est déjà intégré à la recette ; 3 galettes par portion.",
    storageNotes: `Conserver séparément la garniture, les tortillas, la crème et le guacamole pour assembler les fajitas le lendemain midi. ${FRIDGE}`,
  },
  {
    ...base,
    id: RECIPE_IDS.cod,
    imageId: recipeImageId('cod-roasted-potatoes'),
    name: 'Cabillaud, pommes de terre rôties et sauce citron',
    prepTimeMinutes: 10,
    totalTimeMinutes: 50,
    description: 'Durée totale : 45 à 50 minutes, dont 10 minutes de préparation.',
    tags: ['poisson', 'pommes de terre'],
    ingredients: lines('cod-roasted-potatoes', [
      [ingredientId('cod'), grams(360, 'raw'), 'main', { notes: 'Filets' }],
      [
        ingredientId('potatoes'),
        grams(900, 'cooked'),
        'main',
        { notes: 'Pesées cuites (tubercule) : ≈ 1,1 kg crues à l’achat, selon les pertes' },
      ],
      [ingredientId('cherry-tomatoes'), grams(250), 'main'],
      [CREAM_30, grams(60), 'main'],
      [OLIVE_OIL, grams(20), 'main'],
      [ingredientId('lemon'), units(1), 'secondary'],
      [ingredientId('garlic'), units(2), 'secondary', GARLIC_CLOVES],
      [ingredientId('thyme'), tsp(1), 'secondary'],
      [ingredientId('rosemary'), tsp(1), 'secondary'],
      ...SALT_PEPPER,
    ]),
    steps: [
      'Préchauffer le four à 200 °C.',
      'Laver et couper les pommes de terre en petits cubes.',
      "Mélanger les pommes de terre avec l'huile d'olive, le thym, le romarin, le sel et le poivre.",
      'Enfourner pendant 25 minutes.',
      'Ajouter les filets de cabillaud et les tomates cerises dans le plat.',
      'Poursuivre la cuisson pendant 12 à 15 minutes, en vérifiant la cuisson du poisson.',
      "Dans une petite casserole, faire chauffer la crème fraîche avec l'ail à feu doux.",
      'Ajouter progressivement le jus de citron hors du feu.',
      'Répartir le cabillaud, les pommes de terre, les tomates et la sauce en deux portions égales.',
    ],
    accompaniments: [yogurt('cod-roasted-potatoes'), fruit('cod-roasted-potatoes')],
    storageNotes: FRIDGE,
  },
];
