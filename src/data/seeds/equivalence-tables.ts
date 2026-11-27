import type { EquivalenceRow, EquivalenceTable, Quantity } from '@/domain/models';
import { seedId } from '@/utils/id';
import { grams, millilitres, portions, seedTimestamps, tablespoons, units } from './helpers';

/**
 * Tables d'équivalences du carnet diététique PDM6, transcrites telles quelles
 * (docs/functional-specifications.md § 3). Repères approximatifs, pas des égalités nutritionnelles.
 */

export const EQUIVALENCE_TABLE_IDS = {
  protein: seedId('equivalence', 'protein'),
  carbohydrate: seedId('equivalence', 'carbohydrate'),
  fat: seedId('equivalence', 'fat'),
  dairy: seedId('equivalence', 'dairy'),
  fruit: seedId('equivalence', 'fruit'),
} as const;

/** Identifiant stable d'une ligne : `seed:equivalence-row:<table>-<clé>`. */
export const rowId = (table: keyof typeof EQUIVALENCE_TABLE_IDS, key: string) =>
  seedId('equivalence-row', `${table}-${key}`);

function row(
  table: keyof typeof EQUIVALENCE_TABLE_IDS,
  key: string,
  label: string,
  values: Quantity[],
  notes?: string,
): EquivalenceRow {
  const result: EquivalenceRow = { id: rowId(table, key), label, values };
  if (notes) result.notes = notes;
  return result;
}

const onePortion = [portions(1)];

const protein: EquivalenceTable = {
  id: EQUIVALENCE_TABLE_IDS.protein,
  family: 'protein',
  name: 'Équivalences protidiques',
  references: [grams(50, 'raw'), grams(100, 'raw'), grams(150, 'raw')],
  notes:
    'Référence : viande pesée crue. Substituts végétaux : moins de 4 % de glucides et au moins 15 % de protéines (aucun grammage défini).',
  rows: [
    row('protein', 'meat', 'Viande', [grams(50, 'raw'), grams(100, 'raw'), grams(150, 'raw')]),
    row('protein', 'fresh-fish', 'Poisson frais', [
      grams(60, 'raw'),
      grams(120, 'raw'),
      grams(180, 'raw'),
    ]),
    row('protein', 'cooked-fish', 'Poisson cuit', [
      grams(45, 'cooked'),
      grams(100, 'cooked'),
      grams(150, 'cooked'),
    ]),
    row('protein', 'poultry', 'Volaille', [grams(50, 'raw'), grams(100, 'raw'), grams(150, 'raw')]),
    row('protein', 'offal', 'Abats', [grams(50, 'raw'), grams(100, 'raw'), grams(150, 'raw')]),
    row('protein', 'eggs', 'Œufs', [units(1), units(2), units(3)]),
    row('protein', 'lean-ham', 'Jambon maigre', [grams(40), grams(80), grams(120)]),
    row('protein', 'mussels', 'Moules avec coquilles', [grams(250), grams(500), grams(750)]),
    row('protein', 'oysters', 'Huîtres', [units(6), units(12), units(18)]),
  ],
  ...seedTimestamps,
};

const carbohydrate: EquivalenceTable = {
  id: EQUIVALENCE_TABLE_IDS.carbohydrate,
  family: 'carbohydrate',
  name: 'Équivalences glucidiques',
  references: [grams(30, 'raw'), grams(40, 'raw'), grams(50, 'raw'), grams(60, 'raw')],
  notes:
    'Référence : féculents crus (pâtes, riz, semoule, blé, boulgour, quinoa, maïs…), pesés crus sauf les tubercules.',
  rows: [
    row('carbohydrate', 'raw-starches', 'Féculents crus', [
      grams(30, 'raw'),
      grams(40, 'raw'),
      grams(50, 'raw'),
      grams(60, 'raw'),
    ]),
    row('carbohydrate', 'cooked-starches', 'Féculents cuits', [
      grams(90, 'cooked'),
      grams(120, 'cooked'),
      grams(150, 'cooked'),
      grams(180, 'cooked'),
    ]),
    row('carbohydrate', 'potatoes', 'Pommes de terre cuites', [
      grams(90, 'cooked'),
      grams(120, 'cooked'),
      grams(150, 'cooked'),
      grams(180, 'cooked'),
    ]),
    row('carbohydrate', 'sweet-potatoes', 'Patates douces cuites', [
      grams(90, 'cooked'),
      grams(120, 'cooked'),
      grams(150, 'cooked'),
      grams(180, 'cooked'),
    ]),
    row('carbohydrate', 'legumes', 'Légumineuses cuites', [
      grams(80, 'cooked'),
      grams(110, 'cooked'),
      grams(140, 'cooked'),
      grams(170, 'cooked'),
    ]),
    row('carbohydrate', 'chestnuts', 'Marrons ou châtaignes grillés', [
      grams(20, 'cooked'),
      grams(30, 'cooked'),
      grams(40, 'cooked'),
      grams(50, 'cooked'),
    ]),
    row('carbohydrate', 'mashed-flakes', 'Purée en flocons', [
      grams(30),
      grams(40),
      grams(50),
      grams(60),
    ]),
    row('carbohydrate', 'flour', 'Farine', [grams(30), grams(40), grams(50), grams(60)]),
    row('carbohydrate', 'wholegrain-bread', 'Pain non blanc', [
      grams(30),
      grams(40),
      grams(50),
      grams(60),
    ]),
    row('carbohydrate', 'muesli', 'Muesli', [grams(30), grams(40), grams(50), grams(60)]),
    row('carbohydrate', 'wholegrain-sandwich-bread', 'Pain de mie complet', [
      grams(30),
      grams(40),
      grams(50),
      grams(60),
    ]),
    row('carbohydrate', 'crispbread', 'Biscottes ou Wasas complètes', [
      units(2),
      units(2.5),
      units(3),
      units(4),
    ]),
  ],
  ...seedTimestamps,
};

const fat: EquivalenceTable = {
  id: EQUIVALENCE_TABLE_IDS.fat,
  family: 'fat',
  name: 'Équivalences lipidiques',
  references: onePortion,
  notes: 'Une portion de matières grasses.',
  rows: [
    row('fat', 'butter', 'Beurre ou margarine', [grams(10)]),
    row('fat', 'oil', 'Huile', [grams(10)]),
    row('fat', 'creme-fraiche', 'Crème fraîche', [grams(15)]),
    row('fat', 'light-cream', 'Crème fraîche ou lait de coco à 15 % MG', [grams(30)]),
    row('fat', 'mayonnaise', 'Mayonnaise', [grams(10)]),
    row('fat', 'light-mayonnaise', 'Mayonnaise allégée', [grams(20)]),
    row('fat', 'avocado', 'Avocat', [grams(70)]),
    row('fat', 'nuts', 'Oléagineux', [grams(15)]),
    row('fat', 'sauce', 'Sauce', [tablespoons(1)]),
  ],
  ...seedTimestamps,
};

const dairy: EquivalenceTable = {
  id: EQUIVALENCE_TABLE_IDS.dairy,
  family: 'dairy',
  name: 'Équivalences des produits laitiers',
  references: onePortion,
  notes: 'Une portion. Équivalents végétaux : au moins 3 % de protéines.',
  rows: [
    row('dairy', 'cheese', 'Fromage', [grams(30)]),
    row('dairy', 'hard-cheese', 'Fromage sec (parmesan)', [grams(15)]),
    row('dairy', 'petit-suisse', 'Petits suisses', [grams(60)]),
    row('dairy', 'yogurt', 'Yaourt', [grams(125)]),
    row('dairy', 'fromage-blanc', 'Fromage blanc ou skyr', [grams(100)]),
    row('dairy', 'semi-skimmed-milk', 'Lait demi-écrémé', [millilitres(150)]),
  ],
  ...seedTimestamps,
};

const fruit: EquivalenceTable = {
  id: EQUIVALENCE_TABLE_IDS.fruit,
  family: 'fruit',
  name: 'Équivalences fruitières',
  references: onePortion,
  notes: 'Une portion de fruit.',
  rows: [
    row('fruit', 'apple-orange-pear', 'Pomme, orange ou poire', [units(1)]),
    row('fruit', 'grapefruit-kaki', 'Pamplemousse ou kaki', [units(0.5)], 'Un demi-fruit.'),
    row('fruit', 'clementines', 'Clémentines ou mandarines', [units(2)]),
    row('fruit', 'peach', 'Pêche ou brugnon', [units(1)]),
    row('fruit', 'apricots', 'Abricots', [units(3)]),
    row('fruit', 'plums', 'Prunes', [units(4)]),
    row('fruit', 'cherries', 'Cerises', [units(12)]),
    row('fruit', 'lychees', 'Litchis', [units(10)]),
    row('fruit', 'red-berries', 'Groseilles, fraises ou framboises', [grams(250)]),
    row('fruit', 'dark-berries', 'Cassis, mûres ou myrtilles', [grams(150)]),
    row('fruit', 'watermelon', 'Pastèque', [grams(300)]),
    row('fruit', 'melon', 'Melon', [grams(150)]),
    row('fruit', 'pineapple', 'Ananas', [units(1 / 6)], "Un sixième d'ananas."),
    row('fruit', 'mango', 'Petite mangue, papaye ou goyave', [units(1)]),
    row('fruit', 'kiwis', 'Kiwis', [units(2)]),
    row('fruit', 'grapes', 'Raisin', [grams(100)]),
    row('fruit', 'figs', 'Figues fraîches', [grams(70)]),
    row('fruit', 'banana', 'Banane', [grams(75)]),
    row(
      'fruit',
      'compote',
      'Compote sans sucres ajoutés',
      [grams(100)],
      'Une compote de 100 à 150 g.',
    ),
  ],
  ...seedTimestamps,
};

export const EQUIVALENCE_TABLES: readonly EquivalenceTable[] = [
  protein,
  carbohydrate,
  fat,
  dairy,
  fruit,
];
