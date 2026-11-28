import type {
  Quantity,
  Recipe,
  RecipeAccompaniment,
  RecipeIngredient,
  RecipeIngredientRole,
} from '@/domain/models';
import { seedId } from '@/utils/id';
import { EQUIVALENCE_TABLE_IDS } from './equivalence-tables';
import { grams, millilitres, portions, seedTimestamps, units } from './helpers';
import { INGREDIENT_IDS } from './ingredients';

/**
 * Carnet de recettes « Prise de masse PDM6 » fourni par le Product Owner (2026-11-27),
 * transcrit tel quel (docs/reference/carnet-de-recettes.md). Chaque recette fait 2 portions :
 * le dîner et le déjeuner du lendemain.
 *
 * Rôles : `main` = ajustable selon le programme (viande, féculents, légumes, matières grasses,
 * fromage) ; `secondary` = quantité fixe (aromates, épices, sauces, agrumes).
 */

const ingredientId = (key: string) => seedId('ingredient', key);
const tsp = (amount: number): Quantity => ({ amount, unit: 'tsp' });
const tbsp = (amount: number): Quantity => ({ amount, unit: 'tbsp' });
const pinch = (amount: number): Quantity => ({ amount, unit: 'pinch' });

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
/** Desserts du carnet : 1 yaourt nature (125 g) et/ou 1 portion de fruit au choix, par portion. */
const yogurt = (recipeKey: string): RecipeAccompaniment => ({
  id: seedId('recipe-side', `${recipeKey}-yogurt`),
  label: 'Yaourt nature',
  target: { type: 'ingredient', ingredientId: ingredientId('plain-yogurt') },
  quantityPerPortion: grams(125),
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
  salmonTeriyaki: seedId('recipe', 'salmon-teriyaki'),
  fajitas: seedId('recipe', 'chicken-fajitas'),
  curry: seedId('recipe', 'chicken-coconut-curry'),
  cod: seedId('recipe', 'cod-roasted-potatoes'),
} as const;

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
      [ingredientId('light-cream'), grams(120), 'main'],
      [OLIVE_OIL, grams(20), 'main'],
      [ingredientId('onions'), grams(100), 'secondary', ONION],
      [ingredientId('garlic'), units(2), 'secondary', GARLIC_CLOVES],
      [ingredientId('parsley'), tbsp(1), 'secondary'],
      ...SALT_PEPPER,
    ]),
    steps: [
      'Faire cuire le riz selon les indications du paquet.',
      "Émincer l'oignon, l'ail et les champignons.",
      'Couper le poulet en morceaux.',
      "Faire revenir l'oignon et le poulet dans l'huile d'olive pendant 5 minutes.",
      "Ajouter les champignons et l'ail, puis poursuivre la cuisson pendant 5 à 8 minutes.",
      'Ajouter la crème fraîche, le persil, le sel et le poivre.',
      "Laisser mijoter 5 minutes, jusqu'à cuisson complète du poulet.",
      'Répartir le riz et le poulet en deux portions égales.',
    ],
    accompaniments: [yogurt('chicken-cream-mushrooms'), fruit('chicken-cream-mushrooms')],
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
      [ingredientId('pasta'), grams(300, 'raw'), 'main'],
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
      'Faire cuire les pâtes selon les indications du paquet.',
      "Émincer l'oignon, l'ail et les carottes en petits morceaux.",
      "Faire revenir l'oignon et les carottes dans 20 g d'huile d'olive pendant 5 minutes.",
      "Ajouter le bœuf haché et l'ail, puis faire revenir pendant 5 minutes.",
      "Ajouter la pulpe de tomates, le basilic, l'origan, le sel et le poivre.",
      'Laisser mijoter 10 à 15 minutes.',
      "Égoutter les pâtes et incorporer le beurre ainsi que les 20 g d'huile d'olive restants.",
      'Répartir en deux portions et ajouter 15 g de parmesan par portion.',
    ],
    accompaniments: [fruit('pasta-bolognese')],
    servingNotes: 'Le parmesan remplace le laitage.',
    storageNotes: FRIDGE,
  },
  {
    ...base,
    id: RECIPE_IDS.salmonTeriyaki,
    imageId: recipeImageId('salmon-teriyaki'),
    name: 'Saumon teriyaki, riz et brocolis',
    totalTimeMinutes: 25,
    tags: ['poisson', 'poisson gras', 'riz'],
    ingredients: lines('salmon-teriyaki', [
      [ingredientId('salmon'), grams(360, 'raw'), 'main', { notes: 'Pavés' }],
      [ingredientId('basmati-rice'), grams(300, 'raw'), 'main'],
      [ingredientId('broccoli'), grams(250), 'main'],
      [OLIVE_OIL, grams(20), 'main'],
      [ingredientId('sesame-oil'), grams(20), 'main'],
      [ingredientId('sesame-seeds'), grams(30), 'main', { notes: '15 g par portion' }],
      [ingredientId('low-salt-soy-sauce'), millilitres(30), 'secondary'],
      [ingredientId('honey'), grams(20), 'secondary'],
      [ingredientId('garlic'), units(2), 'secondary', GARLIC_CLOVES],
      [ingredientId('fresh-ginger'), grams(10), 'secondary'],
      [ingredientId('pepper'), undefined, 'secondary', TO_TASTE],
    ]),
    steps: [
      'Faire cuire le riz selon les indications du paquet.',
      'Découper les brocolis et les faire cuire à la vapeur pendant 8 à 10 minutes.',
      "Mélanger la sauce soja, le miel, l'ail haché et le gingembre râpé.",
      "Faire chauffer l'huile d'olive dans une poêle.",
      'Faire cuire les pavés de saumon environ 4 à 5 minutes de chaque côté, selon leur épaisseur.',
      'Verser la sauce teriyaki en fin de cuisson et laisser légèrement caraméliser.',
      "Ajouter l'huile de sésame au riz et aux brocolis.",
      'Répartir en deux portions et ajouter 15 g de graines de sésame par portion.',
    ],
    accompaniments: [yogurt('salmon-teriyaki'), fruit('salmon-teriyaki')],
    storageNotes: FRIDGE_RICE,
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
      [ingredientId('wholewheat-tortillas'), grams(300), 'main'],
      [ingredientId('red-bell-pepper'), grams(150), 'main', PEPPER],
      [ingredientId('yellow-bell-pepper'), grams(150), 'main', PEPPER],
      [ingredientId('avocado'), grams(140), 'main', { notes: 'Poids de chair' }],
      [OLIVE_OIL, grams(20), 'main'],
      [ingredientId('light-cream'), grams(60), 'main'],
      [ingredientId('grated-emmental'), grams(60), 'main'],
      [ingredientId('onions'), grams(100), 'secondary', ONION],
      [ingredientId('garlic'), units(2), 'secondary', GARLIC_CLOVES],
      [ingredientId('lime'), units(1), 'secondary'],
      [ingredientId('paprika'), tsp(2), 'secondary'],
      [ingredientId('cumin'), tsp(1), 'secondary'],
      [ingredientId('chili'), pinch(1), 'secondary'],
      ...SALT_PEPPER,
    ]),
    steps: [
      "Couper le poulet, les poivrons et l'oignon en lamelles.",
      "Faire chauffer l'huile d'olive dans une poêle.",
      'Ajouter le poulet, le paprika, le cumin et le piment.',
      'Faire revenir pendant 5 minutes.',
      "Ajouter les poivrons, l'oignon et l'ail, puis poursuivre la cuisson pendant environ 10 minutes.",
      "Écraser l'avocat avec le jus du citron vert, le sel et le poivre pour préparer le guacamole.",
      'Réchauffer les tortillas.',
      "Répartir la garniture, le guacamole, la crème fraîche et l'emmental en deux portions égales.",
    ],
    accompaniments: [fruit('chicken-fajitas')],
    servingNotes: "L'emmental remplace le laitage.",
    storageNotes: `Conserver séparément la garniture, les tortillas, la crème et le guacamole pour assembler les fajitas le lendemain midi. ${FRIDGE}`,
  },
  {
    ...base,
    id: RECIPE_IDS.curry,
    imageId: recipeImageId('chicken-coconut-curry'),
    name: 'Poulet curry coco, semoule et légumes',
    totalTimeMinutes: 25,
    tags: ['poulet', 'semoule'],
    ingredients: lines('chicken-coconut-curry', [
      [ingredientId('chicken-breast'), grams(300, 'raw'), 'main'],
      [ingredientId('wheat-semolina'), grams(300, 'raw'), 'main'],
      [ingredientId('zucchini'), grams(200), 'main'],
      [ingredientId('carrots'), grams(150), 'main'],
      [ingredientId('coconut-milk-15'), grams(120), 'main'],
      [OLIVE_OIL, grams(20), 'main'],
      [ingredientId('onions'), grams(100), 'secondary', ONION],
      [ingredientId('garlic'), units(2), 'secondary', GARLIC_CLOVES],
      [ingredientId('fresh-ginger'), grams(10), 'secondary'],
      [ingredientId('curry'), tsp(2), 'secondary'],
      [ingredientId('turmeric'), tsp(1), 'secondary'],
      ...SALT_PEPPER,
    ]),
    steps: [
      'Préparer la semoule selon les indications du paquet.',
      'Couper le poulet, les courgettes et les carottes en petits morceaux.',
      "Émincer l'oignon, l'ail et le gingembre.",
      "Faire revenir l'oignon et le poulet dans l'huile d'olive pendant 5 minutes.",
      "Ajouter les légumes, l'ail, le gingembre, le curry et le curcuma.",
      'Poursuivre la cuisson pendant 8 à 10 minutes.',
      "Ajouter le lait de coco et un peu d'eau si nécessaire.",
      "Laisser mijoter 5 minutes, jusqu'à cuisson complète du poulet.",
      'Répartir la semoule et le poulet curry coco en deux portions égales.',
    ],
    accompaniments: [yogurt('chicken-coconut-curry'), fruit('chicken-coconut-curry')],
    storageNotes: FRIDGE,
  },
  {
    ...base,
    id: RECIPE_IDS.cod,
    imageId: recipeImageId('cod-roasted-potatoes'),
    name: 'Cabillaud, pommes de terre rôties et sauce crémeuse au citron',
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
      [ingredientId('light-cream'), grams(120), 'main'],
      [OLIVE_OIL, grams(20), 'main'],
      [ingredientId('lemon'), units(1), 'secondary'],
      [ingredientId('garlic'), units(2), 'secondary', GARLIC_CLOVES],
      [ingredientId('parsley'), tbsp(1), 'secondary'],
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
      "Dans une petite casserole, faire chauffer la crème fraîche avec l'ail et le persil à feu doux.",
      'Ajouter progressivement le jus de citron hors du feu.',
      'Répartir le cabillaud, les pommes de terre, les tomates et la sauce en deux portions égales.',
    ],
    accompaniments: [yogurt('cod-roasted-potatoes'), fruit('cod-roasted-potatoes')],
    storageNotes: FRIDGE,
  },
];
