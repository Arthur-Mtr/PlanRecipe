# Liste de courses type (Product Owner, 2026-11-27)

Liste fournie par le Product Owner : ingrédients habituels et quantités pour **une semaine**.
Elle a servi à constituer les ingrédients de départ (`src/data/seeds/starter-ingredients.ts`)
et l'ordre des rayons (`SHOPPING_CATEGORIES`). Les quantités serviront de référence pour
vérifier les recettes (phase 5) et la liste de courses générée (phase 8).

| Rayon                          | Ingrédient                                                          | Quantité / semaine        |
| ------------------------------ | ------------------------------------------------------------------- | ------------------------- |
| Viandes et poissons            | Blanc de poulet                                                     | 900 g                     |
| Viandes et poissons            | Bœuf haché 5 % MG                                                   | 300 g                     |
| Viandes et poissons            | Saumon                                                              | 360 g                     |
| Viandes et poissons            | Cabillaud                                                           | 360 g                     |
| Féculents et céréales          | Riz basmati                                                         | 600 g                     |
| Féculents et céréales          | Pâtes                                                               | 300 g                     |
| Féculents et céréales          | Tortillas de blé complet                                            | 300 g                     |
| Féculents et céréales          | Semoule de blé                                                      | 300 g                     |
| Féculents et céréales          | Pommes de terre crues                                               | ≈ 1,1 kg                  |
| Féculents et céréales          | Flocons d'avoine                                                    | 630 g                     |
| Féculents et céréales          | Crème de riz                                                        | 350 g                     |
| Légumes                        | Champignons de Paris                                                | 250 g                     |
| Légumes                        | Carottes                                                            | 300 g                     |
| Légumes                        | Brocolis                                                            | 250 g                     |
| Légumes                        | Courgettes                                                          | 200 g                     |
| Légumes                        | Tomates cerises                                                     | 250 g                     |
| Légumes                        | Pulpe de tomates                                                    | 400 g                     |
| Légumes                        | Poivron rouge                                                       | 1                         |
| Légumes                        | Poivron jaune                                                       | 1                         |
| Légumes                        | Oignons                                                             | 4                         |
| Légumes                        | Ail                                                                 | 12 gousses                |
| Légumes                        | Gingembre frais                                                     | 20 g                      |
| Fruits                         | Fruits au choix                                                     | 26 portions               |
| Fruits                         | Avocat                                                              | 140 g de chair (≈ 1 gros) |
| Fruits                         | Citron jaune                                                        | 1                         |
| Fruits                         | Citron vert                                                         | 1                         |
| Produits laitiers              | Fromage blanc 0 %                                                   | 1,4 kg                    |
| Produits laitiers              | Crème fraîche à 15 % MG                                             | 300 g                     |
| Produits laitiers              | Parmesan                                                            | 30 g                      |
| Produits laitiers              | Emmental râpé                                                       | 60 g                      |
| Produits laitiers              | Yaourts nature                                                      | 8 × 125 g                 |
| Produits laitiers              | Beurre                                                              | 20 g                      |
| Matières grasses et oléagineux | Huile d'olive                                                       | 140 g (≈ 154 ml)          |
| Matières grasses et oléagineux | Huile de sésame                                                     | 20 g (≈ 22 ml)            |
| Matières grasses et oléagineux | Graines de sésame                                                   | 30 g                      |
| Matières grasses et oléagineux | Amandes, noix ou noisettes                                          | 280 g                     |
| Matières grasses et oléagineux | Lait de coco à 15 % MG                                              | 120 g                     |
| Sauces et condiments           | Sauce soja réduite en sel                                           | 30 ml                     |
| Sauces et condiments           | Miel                                                                | 20 g                      |
| Sauces et condiments           | Persil                                                              | 1 bouquet ou pot          |
| Sauces et condiments           | Basilic, origan, paprika, cumin, piment, thym, romarin, sel, poivre | Selon les goûts           |
| Sauces et condiments           | Curry                                                               | 2 c. à café               |
| Sauces et condiments           | Curcuma                                                             | 1 c. à café               |
| Compléments alimentaires       | Gainer                                                              | 700 g                     |

## Remarques pour la suite

- « Fruits au choix — 26 portions » correspond aux portions de fruit du programme, pas à un
  ingrédient : la liste générée devra proposer des portions de fruits au choix.
- « Amandes, noix ou noisettes » correspond à l'ingrédient « Oléagineux » du programme.
- Pommes de terre achetées **crues** alors que le carnet donne leur poids **cuit** : une règle
  de conversion cuit → cru sera nécessaire pour les courses (non fournie par le carnet, à valider).
- Huiles indiquées en grammes et en millilitres : l'application ne convertit pas g ↔ ml sans
  règle explicite validée.
