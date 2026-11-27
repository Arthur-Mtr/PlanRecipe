import type { MealComponent, MealSlot, NutritionPlan } from '@/domain/models';
import { seedId } from '@/utils/id';
import { EQUIVALENCE_TABLE_IDS, rowId } from './equivalence-tables';
import { grams, portions, seedTimestamps, units } from './helpers';
import { INGREDIENT_IDS } from './ingredients';

/**
 * Programme PDM6 (carnet diététique, prise de masse) — docs/functional-specifications.md § 2.
 * Chargé au premier lancement ; l'utilisateur peut ensuite tout modifier.
 */

export const PDM6_PLAN_ID = seedId('nutrition-plan', 'pdm6');

export const PDM6_SLOT_IDS = {
  breakfast: seedId('meal-slot', 'breakfast'),
  lunch: seedId('meal-slot', 'lunch'),
  snack: seedId('meal-slot', 'snack'),
  dinner: seedId('meal-slot', 'dinner'),
  lateSnack: seedId('meal-slot', 'late-snack'),
} as const;

const componentId = (slot: string, key: string) => seedId('meal-component', `${slot}-${key}`);

const fruitPortion = (slot: string): MealComponent => ({
  id: componentId(slot, 'fruit'),
  label: 'Fruit',
  target: { type: 'equivalence', tableId: EQUIVALENCE_TABLE_IDS.fruit },
  spec: { quantity: portions(1), kind: 'exact', optional: false },
});

const gainer = (slot: string): MealComponent => ({
  id: componentId(slot, 'gainer'),
  label: 'Shaker de gainer',
  target: { type: 'ingredient', ingredientId: INGREDIENT_IDS.gainer },
  spec: { quantity: grams(50), kind: 'exact', optional: false },
  notes: "Avec de l'eau ou du lait végétal sans sucre.",
});

const nuts = (slot: string): MealComponent => ({
  id: componentId(slot, 'nuts'),
  label: 'Oléagineux',
  target: { type: 'ingredient', ingredientId: INGREDIENT_IDS.nuts },
  spec: { quantity: grams(20), kind: 'exact', optional: false },
});

/** Déjeuner et dîner partagent la même structure. */
function mainMealComponents(slot: string): MealComponent[] {
  const starchesId = componentId(slot, 'starches');
  return [
    {
      id: componentId(slot, 'protein'),
      label: 'Viande, poisson ou œufs',
      target: {
        type: 'equivalence',
        tableId: EQUIVALENCE_TABLE_IDS.protein,
        rowId: rowId('protein', 'meat'),
      },
      spec: { quantity: grams(150, 'raw'), kind: 'approximate', optional: false },
      notes: 'Référence viande pesée crue ; adapter selon les équivalences protidiques.',
    },
    {
      id: starchesId,
      label: 'Féculents',
      target: {
        type: 'equivalence',
        tableId: EQUIVALENCE_TABLE_IDS.carbohydrate,
        rowId: rowId('carbohydrate', 'raw-starches'),
      },
      spec: { quantity: grams(150, 'raw'), kind: 'exact', optional: false },
      notes: 'Soit environ 450 g cuits.',
    },
    {
      id: componentId(slot, 'vegetables'),
      label: 'Légumes crus ou cuits',
      target: { type: 'free', description: 'Légumes crus ou cuits' },
      spec: { quantity: grams(100), kind: 'minimum', optional: false },
    },
    {
      id: componentId(slot, 'dairy'),
      label: 'Produit laitier',
      target: { type: 'equivalence', tableId: EQUIVALENCE_TABLE_IDS.dairy },
      spec: { quantity: portions(1), kind: 'exact', optional: false },
    },
    fruitPortion(slot),
    {
      id: componentId(slot, 'bread'),
      label: 'Pain non blanc',
      target: {
        type: 'equivalence',
        tableId: EQUIVALENCE_TABLE_IDS.carbohydrate,
        rowId: rowId('carbohydrate', 'wholegrain-bread'),
      },
      spec: { quantity: grams(150), kind: 'maximum', optional: true },
      substitutesComponentId: starchesId,
      notes: 'Remplace les féculents gramme pour gramme (crus), dans la limite de 150 g.',
    },
  ];
}

const slots: MealSlot[] = [
  {
    id: PDM6_SLOT_IDS.breakfast,
    name: 'Petit-déjeuner',
    order: 1,
    mode: 'fixed',
    autoAddToPlanner: true,
    indicativeTime: '08:00',
    components: [
      {
        id: componentId('breakfast', 'water'),
        label: "Grand verre d'eau",
        target: { type: 'free', description: "Grand verre d'eau" },
        spec: { quantity: units(1), kind: 'exact', optional: false },
        notes: 'Éventuellement avec du citron.',
      },
      fruitPortion('breakfast'),
      gainer('breakfast'),
      nuts('breakfast'),
    ],
  },
  {
    id: PDM6_SLOT_IDS.lunch,
    name: 'Déjeuner',
    order: 2,
    mode: 'variable',
    autoAddToPlanner: false,
    indicativeTime: '12:30',
    components: mainMealComponents('lunch'),
  },
  {
    id: PDM6_SLOT_IDS.snack,
    name: 'Collation',
    order: 3,
    mode: 'fixed',
    autoAddToPlanner: true,
    indicativeTime: '16:30',
    components: [
      {
        id: componentId('snack', 'rice-cream'),
        label: 'Crème de riz',
        target: { type: 'ingredient', ingredientId: INGREDIENT_IDS.riceCream },
        spec: { quantity: grams(50), kind: 'exact', optional: false },
      },
      {
        id: componentId('snack', 'fromage-blanc'),
        label: 'Fromage blanc 0 %',
        target: { type: 'ingredient', ingredientId: INGREDIENT_IDS.fromageBlanc0 },
        spec: { quantity: grams(200), kind: 'exact', optional: false },
      },
      {
        id: componentId('snack', 'oat-flakes'),
        label: "Flocons d'avoine",
        target: { type: 'ingredient', ingredientId: INGREDIENT_IDS.oatFlakes },
        spec: { quantity: grams(90), kind: 'exact', optional: false },
      },
      nuts('snack'),
      fruitPortion('snack'),
      {
        id: componentId('snack', 'liquids'),
        label: 'Eau, lait végétal, arômes',
        target: { type: 'free', description: 'Eau, lait végétal et arômes' },
        notes: 'Selon la préparation.',
      },
    ],
  },
  {
    id: PDM6_SLOT_IDS.dinner,
    name: 'Dîner',
    order: 4,
    mode: 'variable',
    autoAddToPlanner: false,
    indicativeTime: '20:00',
    components: mainMealComponents('dinner'),
  },
  {
    id: PDM6_SLOT_IDS.lateSnack,
    name: 'Collation supplémentaire',
    order: 5,
    mode: 'fixed',
    autoAddToPlanner: true,
    indicativeTime: '22:00',
    components: [gainer('late-snack')],
  },
];

export const PDM6_PLAN: NutritionPlan = {
  id: PDM6_PLAN_ID,
  name: 'PDM6',
  description: 'Programme de prise de masse établi par le diététicien.',
  isActive: true,
  slots,
  fatPortionsRule: {
    enabled: true,
    portionsPerMeal: 3,
    appliesToSlotIds: [PDM6_SLOT_IDS.lunch, PDM6_SLOT_IDS.dinner],
    defaultSourceIngredientId: INGREDIENT_IDS.oliveOil,
  },
  recommendations: [
    "Boire au moins 2 litres d'eau par jour.",
    'Varier les recettes.',
    'Privilégier les produits de saison.',
    'Poisson idéalement 3 fois par semaine, dont 1 fois du poisson gras.',
    'Légumes crus au moins 3 fois par semaine.',
    'Prévoir les menus et les courses à l’avance.',
    'Un repas plaisir possible par semaine.',
  ],
  ...seedTimestamps,
};
