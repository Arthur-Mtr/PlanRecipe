# Spécifications techniques

## 1. Principes

- Séparation stricte : **UI** (React) / **domaine** (modèles + calculs purs) / **données** (repositories).
- Le domaine ne dépend ni de React ni d'IndexedDB : il pourra être réutilisé tel quel par un
  futur moteur d'optimisation (V2) ou un back-end.
- Pas de complexité prématurée : pas de gestionnaire d'état global tant que les besoins ne le
  justifient pas (hooks + contexte de stockage suffiront a priori).

## 2. Arborescence

```text
src/
  app/                  routes.tsx (RouteObject[]), navigation.ts (ROUTES, onglets, redirections)
  components/           ModulePlaceholder ; ui/ (Icon, PageHeader, EmptyState, SegmentedNav…)
  layouts/              AppLayout, AppHeader, MainNav, SpaceLayout (composition, sans métier)
  features/<module>/    vues propres à chaque module métier : nutrition-plan, ingredients,
                        recipes, meal-planner, inventory, shopping-list (+ not-found)
  domain/models/        types métier
  domain/calculations/  calculs purs testés (quantités)
  domain/formatting/    affichage en français (quantités, unités, heures, libellés)
  domain/nutrition-plan/ opérations pures sur le programme (ajout, modification, suppression)
  domain/equivalences/  moteur de conversion et rattachements aux tables du carnet
  domain/ingredients/   recherche, validation, rayons, usages d'un ingrédient
  domain/recipes/       conformité au programme, adaptation, recherche, remplacement
  domain/meal-planner/  dates, repas planifiés (instantanés), repas fixes, rotation
  domain/shopping/      calcul de la liste de courses (agrégation, achat, stock, rayons)
  services/storage/     Repository, IndexedDB, schéma/migrations, seeds
  data/seeds/           données de démarrage : tables d'équivalences, ingrédients de base, PDM6
  hooks/                hooks partagés (useAsync)
  styles/               _tokens.scss, _mixins.scss, global.scss
  utils/                id.ts, number.ts
  tests/                setup Vitest, test-utils (base simulée + rendu avec fournisseurs)
```

Écart volontaire par rapport à la structure indicative : pas de dossier `pages/` global — chaque
vue vit dans son module (`features/x/XView.tsx`) pour garder un module autonome. Les dossiers
`hooks/`, `types/` seront créés lorsqu'un premier élément partagé le justifiera.

### Regroupement UI ≠ fusion métier

Les espaces de l'interface composent des vues issues de modules distincts :

| Espace           | Vue         | Module (`features/`)               | Route                       |
| ---------------- | ----------- | ---------------------------------- | --------------------------- |
| Planning         | Aujourd'hui | `meal-planner/TodayView`           | `/planning/aujourdhui`      |
| Planning         | Semaine     | `meal-planner/WeekView`            | `/planning/semaine`         |
| Bibliothèque     | Recettes    | `recipes/RecipesView`              | `/bibliotheque/recettes`    |
| Bibliothèque     | Ingrédients | `ingredients/IngredientsView`      | `/bibliotheque/ingredients` |
| Courses          | À acheter   | `shopping-list/ShoppingListView`   | `/courses/achats`           |
| Courses          | À la maison | `inventory/InventoryView`          | `/courses/inventaire`       |
| Espace personnel | Programme   | `nutrition-plan/NutritionPlanPage` | `/programme`                |

`SpaceLayout` (titre + `SegmentedNav` + `Outlet`) est générique et ne porte aucune logique
métier. Les vues Aujourd'hui et Semaine partageront les mêmes repositories/hooks de planning.
L'ancien module « Dashboard » est absorbé par la vue Aujourd'hui ; il n'existe plus en tant que module.

## 3. Modèles de données (`src/domain/models`)

| Modèle             | Rôle                           | Points clés                                                                                                                                                                                   |
| ------------------ | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BaseEntity`       | id, createdAt, updatedAt       | id stable (UUID ou `seed:<kind>:<key>`)                                                                                                                                                       |
| `Quantity`         | montant + unité + état         | unités `g`, `ml`, `unit`, `portion`, `tbsp`, `tsp`, `pinch` ; état `raw`/`cooked`/`notApplicable`                                                                                             |
| `QuantitySpec`     | quantité prescrite             | `kind` exact/minimum/approximate/maximum, `optional`                                                                                                                                          |
| `NutritionPlan`    | programme alimentaire          | `slots: MealSlot[]`, `fatPortionsRule` (portions, créneaux, `defaultSourceIngredientId`), recommandations                                                                                     |
| `MealSlot`         | créneau                        | mode `fixed`/`variable`, `autoAddToPlanner`, heure indicative, composants                                                                                                                     |
| `MealComponent`    | élément attendu                | cible : ingrédient, ligne/table d'équivalence ou texte libre ; `spec?` (absent = selon préparation) ; `substitutesComponentId` (pain ↔ féculents)                                             |
| `Ingredient`       | aliment                        | catégorie, unités autorisées, état de référence, `equivalenceRefs[]`, rayon, `purchaseConversion?` (ex. cuit → cru × 1,22), `nutritionPer100g?` (V2)                                          |
| `EquivalenceTable` | table du carnet                | `family`, `references: Quantity[]`, `rows[].values` alignées sur les références                                                                                                               |
| `Recipe`           | recette                        | ingrédients `main`/`secondary` (quantité facultative = selon les goûts), `accompaniments` (par portion : ingrédient ou famille au choix), étapes, temps, `servingNotes`, conservation         |
| `PlannedMeal`      | repas planifié                 | **instantané** : `items[]` (une portion ; quantité facultative = selon les goûts), `slotNameSnapshot`, `recipeNameSnapshot`, `nutritionPlanId`. Seuls les repas avec recette sont enregistrés |
| `InventoryItem`    | stock                          | ingrédient + quantité                                                                                                                                                                         |
| `ShoppingList`     | liste de courses (par période) | id `<début>~<fin>` ; **pas de lignes stockées** : `generated` (état par clé : coche, quantité modifiée) et `manualItems` ; les besoins sont recalculés                                        |

Les tables d'équivalences sont des données (store dédié + seeds), indépendantes de l'interface.
Les tables « 1 portion » (lipides, laitiers, fruits) utilisent une référence unique `1 portion`.

## 4. Calculs (`src/domain/calculations`)

`quantity.ts` (phase 1) :

- `isValidQuantity` / `assertValidQuantity` : montant fini et ≥ 0.
- `areCompatible` : même unité **et** même état de pesée (absence d'état = `notApplicable`).
- `addQuantities` : addition stricte, erreur `IncompatibleQuantitiesError` sinon ; arrondi au millième.
- `sumQuantities` : regroupement par (unité, état), sans conversion.
- `quantityToBuy` : `max(0, besoin − stock)` ; stock incompatible ignoré.

`domain/nutrition-plan/editing.ts` (phase 3) : `pickActivePlan`, `sortSlots` (par heure puis
ordre), `upsertSlot`, `removeSlot` (retire aussi le créneau de la règle des matières grasses),
`upsertComponent`, `removeComponent` (détache les substituts), `updateFatRule`, `fatRuleSlots`,
`isValidTime`. Toutes immuables : l'interface compose puis enregistre le résultat.

`domain/formatting/quantity.ts` : `formatQuantity` (« 150 g cru », « 1,5 portion »),
`formatQuantitySpec` (« environ 150 g cru », « 100 g minimum »), `formatTime` (« 12 h 30 »),
libellés des unités, natures, états et catégories.

`domain/equivalences/conversion.ts` (phase 4) — moteur d'équivalences :
`referenceQuantity` (ligne → référence, ex. 30 g d'huile → 3 portions), `convertEquivalent`
(ligne → ligne via la référence), `proportionalRatio`. Résultat typé
`converted` (`method` : `exact` si valeurs du tableau, `proportional` sinon) ou
`unavailable` (`invalid-quantity`, `unknown-row`, `incompatible-unit`, `not-in-table`).
`domain/equivalences/references.ts` : résolution des rattachements, libellés des familles,
contrôle de cohérence ingrédient ↔ ligne (`refIssue`).

`domain/ingredients/library.ts` (phase 4) : `normalizeText` (sans accents/ligatures),
`filterIngredients`, `sortByName` (collation française), `validateIngredient`,
`shoppingCategoryOf` (rayon saisi ou rayon par défaut de la catégorie), `findIngredientUsages`.

`domain/recipes/` (phase 5) :

- `program-check.ts` — `analyzeRecipe(recipe, { ingredients, tables, plan })` : contrôles par
  famille (`protein`, `carbohydrate`, `vegetables`, `dairy`, `fruit`, `fat`) avec cible issue du
  premier repas variable (`referenceSlot`), total en référence, statut, contributions et raisons
  de non-comptage ; `fatComplement` (source par défaut) et `fatExcess`. Réutilisable par le
  planning (phase 6).
- `adaptation.ts` — `proposeAdaptation` : mise à l'échelle des ingrédients principaux
  (viande, féculents), complément de matières grasses, notes pour le reste.
- `library.ts` — `filterRecipes`, `recipeCategories`, `recipeDuration`, `validateRecipe`,
  `duplicateRecipe`, `equivalentIngredients`, `substituteQuantity` (conversion par portion).
- `quantities.ts` — `perPortion`, `scaleQuantity`, `roundForUnit` (g/ml entiers, demi-unité).

`domain/meal-planner/` (phase 8) :

- `dates.ts` — dates calendaires `YYYY-MM-DD` sans fuseau (`addDays`, `startOfWeek` lundi,
  `datesBetween`, `defaultShoppingPeriod` dimanche → samedi, formats français).
- `meals.ts` — `recipeMealItems` (instantané d’Ne portion : préparation, dessert, complément
  de matières grasses), `createRecipeMeal`, `fixedMealItems`, `mealsForPeriod` (repas
  enregistrés + repas fixes calculés), `emptyRecipeSlots`, `rotationAssignments` (créneaux
  vides seulement). Les fruits « au choix » ciblent l’ingrédient générique « Fruits ».

`domain/shopping/shopping-list.ts` (phase 8) — `aggregateNeeds` (agrégation, unités
compatibles), `purchaseQuantity` (règle d’chat cuit → cru), `buildShoppingLines` (stock,
état utilisateur), `groupByCategory` (ordre du magasin), `shoppingProgress`,
`formatShoppingQuantity` (kg / L), `shoppingListId`.

Clé d’Ne ligne : `ingrédient|unité|pesée` (ou `ingrédient|to-taste`) : elle relie une ligne
recalculée à son état enregistré (coche, quantité modifiée).

### Données de démarrage (`src/data/seeds`)

| Seed                                  | Contenu                                                                                                                                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `equivalence-tables` v1               | Les 5 tables du carnet (protides, glucides, lipides, laitiers, fruits), transcrites telles quelles                                                                                                            |
| `base-ingredients` v1                 | 7 ingrédients des repas fixes et de la règle des matières grasses (gainer, oléagineux, crème de riz, fromage blanc 0 %, flocons d'avoine, lait végétal sans sucre, huile d'olive), sans valeur nutritionnelle |
| `pdm6-plan` v1                        | Programme PDM6 : 5 créneaux, règle des matières grasses (déjeuner et dîner, 3 portions, huile d'olive), recommandations                                                                                       |
| `cleanup-generic-starter` v1          | Retire une liste générique provisoire (présente quelques minutes en développement), uniquement pour les entrées non modifiées                                                                                 |
| `personal-ingredients` v1             | 45 ingrédients habituels du Product Owner (liste de courses type), avec rayons et rattachements évidents au carnet                                                                                            |
| `recipe-notebook-ingredient-fixes` v1 | Persil (c. à soupe), piment (pincée), tortillas et graines de sésame rattachées au carnet — via `updateIfUnmodified`                                                                                          |
| `pdm6-vegetables-category` v1         | Légumes du déjeuner/dîner rattachés à la catégorie « Légumes » — via `updateIfUnmodified`                                                                                                                     |
| `recipe-notebook` v1                  | Les 6 recettes du carnet du Product Owner                                                                                                                                                                     |
| `recipe-notebook-dietitian-check` v1  | Accompagnements (yaourt, fruit au choix) et pommes de terre pesées cuites — via `updateIfUnmodified`                                                                                                          |
| `pdm6-dietitian-advice` v1            | Conseils complets du carnet du diététicien dans les recommandations — via `updateIfUnmodified`                                                                                                                |

`updateIfUnmodified` (services/storage/seeding.ts) ne remplace une entité de démarrage que si
elle existe encore et que son `updatedAt` vaut toujours la date du seed : toute modification
par l'utilisateur (qui met à jour `updatedAt`) la protège.

Identifiants stables `seed:<type>:<clé>` ; un test vérifie l'intégrité des références
(tables, lignes, ingrédients, substitutions) et l'alignement des valeurs sur les références.

## 5. Persistance (`src/services/storage`)

- **Contrat** `Repository<T>` : `getAll`, `getById`, `put`, `putMany`, `delete` + `KeyValueStore`
  pour les métadonnées. Les composants n'utilisent que `AppStorage` (un repository par entité).
- **Implémentation** IndexedDB via `idb` (wrapper ~1 ko à base de promesses, typé).
  Base `planrecipe`, stores : `nutritionPlans`, `ingredients` (index `byCategory`),
  `equivalenceTables`, `recipes`, `plannedMeals` (index `byDate`), `inventory`
  (index `byIngredient`), `shoppingLists`, `meta`.
- **Migrations** : `DB_VERSION` + `MIGRATIONS[version]`, exécutées séquentiellement dans
  `upgrade`. Une migration existante n'est jamais modifiée.
- **Seeds** : `runSeeds(storage, seeds)` applique chaque seed une fois par `version`
  (suivi dans `meta.appliedSeeds`). `insertMissing` n'insère que les entités absentes : les
  modifications utilisateur ne sont jamais écrasées.
- **Migration future vers Supabase** : nouvelle implémentation de `Repository<T>` ; aucune
  modification des composants ni du domaine.
- **Export/import** (`backup.ts`, exposé par `AppStorage.backup`) : fichier JSON
  `{ format: "planrecipe-backup", formatVersion, dbVersion, exportedAt, stores, meta }`.
  L’import valide le fichier (`parseBackup`), refuse une version plus récente et remplace toutes
  les données dans une seule transaction. Quand `DB_VERSION` augmentera, convertir les
  sauvegardes anciennes dans `parseBackup`.
- **PWA** (`src/app/pwa`) : service worker Workbox généré par `vite-plugin-pwa`
  (`registerType: prompt`, précache complet, repli `index.html`) ; `UpdatePrompt` propose la
  mise à jour ; `requestPersistentStorage` demande le stockage persistant au démarrage.
- **Déploiement** : Vercel (`vercel.json`) + `middleware.ts` → `deploy/access-gate.ts`
  (mot de passe unique). Guide : `docs/deploiement.md`.
- **Ouverture dans React** (`src/app/storage`) : `StorageProvider` ouvre la base et applique
  `SEEDS` (`src/data/seeds`) au démarrage via `openDefaultStorage`, affiche un état de chargement
  puis une erreur explicite (avec « Réessayer ») si IndexedDB est indisponible. Les composants
  obtiennent les repositories avec `useStorage()`. La fonction d'ouverture est injectable (tests).
- **Chargements asynchrones** : `useAsync(load)` (`src/hooks`) expose `loading` / `success` /
  `error` + `reload`. `load` doit être stable (`useCallback`) ; un résultat obsolète est ignoré.

## 6. Interface

- **Routage** : `createBrowserRouter` (React Router 8, mode data), routes déclarées dans
  `app/routes.tsx` et testées avec `createMemoryRouter`.
  - Chaque espace a une route parente (`/planning`, `/bibliotheque`, `/courses`) dont l'index
    redirige vers la vue par défaut. Les onglets principaux pointent vers la route parente :
    `NavLink` les marque actifs pour toutes les vues internes.
  - `/` redirige vers `/planning/aujourdhui`. Toutes les redirections utilisent `replace`
    pour ne pas polluer l'historique (retour arrière naturel).
  - Les anciennes URL (`/recettes`, `/ingredients`, `/inventaire`, `/plus`) sont redirigées
    (`LEGACY_REDIRECTS` dans `navigation.ts`).
  - Les vues internes sont des routes (et non un état local) : URL partageables, retour arrière,
    `aria-current="page"` fourni par `NavLink`.
- **Coque** : `AppHeader` (marque, `MainNav` en ligne ≥ md, lien profil), `MainNav` (variante
  `bar` mobile fixée en bas / `inline` dans le header), `SpaceLayout`.
- **Design system** : jetons SCSS (`_tokens.scss`) exposés en variables CSS sur `:root`
  (couleurs, espacements, typographie, rayons, ombres, hauteurs du header et de la barre) ;
  thème sombre via `prefers-color-scheme`. Composants stylés en CSS Modules. Mobile-first,
  point de rupture `md` = 768 px (barre inférieure → navigation dans le header).
  Zones tactiles ≥ 44 px, `safe-area-inset` haut (header) et bas (barre) ; le contenu
  principal réserve la hauteur de la barre inférieure pour éviter tout chevauchement.
- **Composants mutualisés** (`src/components/ui`, exportés par `index.ts`) :

  | Composant                                                      | Usage                                                                                                                            |
  | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
  | `Button`, `IconButton`                                         | Actions ; variantes `primary`/`secondary`/`ghost`/`danger`, tailles `md`/`sm` ; `IconButton` exige un `label`                    |
  | `Card`                                                         | Conteneur de bloc                                                                                                                |
  | `List`, `ListItem`                                             | Listes groupées ; ligne simple, lien (`to`) ou action (`onClick`) ; zones `leading`/`trailing`                                   |
  | `SearchBar`                                                    | Recherche contrôlée avec effacement                                                                                              |
  | `FilterChips`                                                  | Filtre à sélection unique (pastilles, `aria-pressed`)                                                                            |
  | `Field`, `TextField`, `NumberField`, `SelectField`, `Checkbox` | Formulaires accessibles (libellé, aide, erreur liés au champ) ; `NumberField` renvoie une chaîne à convertir avec `parseDecimal` |
  | `Sheet`                                                        | Feuille modale sur `<dialog>` natif : bas d'écran sur mobile, centrée ≥ md ; contenu monté seulement à l'ouverture               |
  | `ToastProvider`, `useToast`                                    | Messages courts (`success`/`error`/`info`), région `aria-live` au-dessus de la barre inférieure                                  |
  | `LoadingState`, `ErrorState`, `EmptyState`                     | États génériques (`role="status"` / `role="alert"`)                                                                              |
  | `SegmentedNav`, `PageHeader`, `Icon`                           | Navigation interne, en-tête de page, icônes SVG                                                                                  |

- **Catalogue** : `/design` présente tous les composants. Route déclarée uniquement si
  `import.meta.env.DEV` et chargée à la demande (`lazy`) : absente du build de production.
- **Accessibilité** : lien d'évitement, `aria-label` sur les navigations, icônes décoratives
  masquées, focus visible, respect de `prefers-reduced-motion`.
- **Icônes** : SVG en ligne (`components/ui/Icon.tsx`) pour éviter une dépendance.

## 7. Qualité

- TypeScript strict + `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`.
- ESLint : `typescript-eslint` strictTypeChecked, règles React Hooks et React Refresh,
  compatibilité Prettier.
- Vitest (jsdom) ; `fake-indexeddb` pour les tests de persistance.
- `npm run check` = typecheck + lint + tests.

## 8. Journal des décisions techniques

| Date       | Décision                                                                             | Raison                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| 2026-11-27 | Projet créé manuellement (pas de `create-vite`)                                      | Contrôle de la configuration, répertoire initial vide                                                    |
| 2026-11-27 | `idb` pour IndexedDB                                                                 | API à promesses typée, très légère ; l'API brute est verbeuse et sujette aux erreurs                     |
| 2026-11-27 | `sass-embedded` plutôt que `sass`                                                    | Compilateur Dart natif, plus rapide, recommandé par Vite                                                 |
| 2026-11-27 | CSS Modules + variables CSS                                                          | Styles isolés par composant ; thème modifiable à l'exécution                                             |
| 2026-11-27 | `createBrowserRouter`                                                                | Mode recommandé ; compatible PWA et Capacitor (à revalider en phase Capacitor)                           |
| 2026-11-27 | Pas de gestionnaire d'état global                                                    | Pas de besoin identifié à ce stade                                                                       |
| 2026-11-27 | Pages rangées par module (`features/`)                                               | Modules autonomes, pas de dossier `pages/`                                                               |
| 2026-11-27 | Révision UX : 3 espaces + espace personnel                                           | Regroupement par besoin utilisateur ; modules métier inchangés dans le code                              |
| 2026-11-27 | Vues internes = routes imbriquées                                                    | URL directes, retour arrière, état actif fiable sans état local                                          |
| 2026-11-27 | Navigation dans le header dès 768 px (plus de sidebar)                               | Trois entrées seulement : une sidebar serait surdimensionnée                                             |
| 2026-11-27 | Feuille modale sur `<dialog>` natif                                                  | Focus piégé, Échap et fond gérés par le navigateur, sans dépendance                                      |
| 2026-11-27 | Saisie numérique en texte + `parseDecimal`                                           | `type="number"` refuse la virgule selon les navigateurs ; clavier décimal via `inputMode`                |
| 2026-11-27 | Contexte React pour le stockage, sans gestionnaire d'état                            | Besoin limité à l'accès aux repositories ; `useAsync` couvre les chargements                             |
| 2026-11-27 | Catalogue `/design` en développement uniquement                                      | Validation visuelle des composants sans alourdir l'application                                           |
| 2026-11-27 | Tables d'équivalences et ingrédients de base chargés dès la phase 3                  | Le programme y fait référence ; l'interface et le moteur de conversion restent en phase 4                |
| 2026-11-27 | Aliments du programme : saisie libre, ingrédient ou famille d'équivalences (phase 4) | Les repas fixes visent des ingrédients précis ; les repas variables, des familles                        |
| 2026-11-27 | Fiche ingrédient en page dédiée (`/bibliotheque/ingredients/:id`)                    | URL partageable, retour arrière ; l'onglet Bibliothèque reste actif                                      |
| 2026-11-27 | Conversion par la colonne de référence, proportionnelle seulement à rapport constant | Applique les décisions validées sans inventer d'extrapolation                                            |
| 2026-11-27 | Rayons par défaut issus de la liste de courses du Product Owner                      | Ordre du parcours en magasin réel                                                                        |
| 2026-11-27 | Quantités de recette pour la recette entière, analyse par portion                    | Saisie naturelle ; la comparaison au programme se fait par repas                                         |
| 2026-11-27 | Correctifs de seeds via `updateIfUnmodified`                                         | Améliorer les données de départ sans jamais écraser une modification utilisateur                         |
| 2026-11-27 | Éditeur de recette en page dédiée, lignes d'ingrédients en feuille                   | Formulaire long : page plein écran ; ligne : saisie courte et ciblée                                     |
| 2026-11-28 | Photos des recettes du carnet incluses dans l’application (`src/assets/recipes`)     | Disponibles hors connexion, sans stockage de fichiers ; `imageId` → URL via `recipe-images.ts`           |
| 2026-11-28 | Import de photo utilisateur reporté                                                  | Nécessite un stockage de fichiers (Blob) et une migration ; même champ `imageId`                         |
| 2026-11-28 | Liste de courses recalculée, seul l’état utilisateur est stocké                      | Le planning reste la source de vérité ; aucun décalage possible entre planning et liste                  |
| 2026-11-28 | Repas fixes calculés à la volée, repas avec recette enregistrés                      | Les repas fixes suivent le programme ; les recettes gardent leur instantané                              |
| 2026-11-28 | Planning minimal livré avec la phase 8                                               | La liste de courses en dépend ; rotation du carnet pour remplir la semaine en un geste                   |
| 2026-11-28 | Période des courses mémorisée (`meta.shoppingPeriod`)                                | Retrouver sa liste en magasin sans resaisir la période                                                   |
| 2026-11-28 | `vite-plugin-pwa` + `workbox-window` (dev)                                           | Service worker Workbox éprouvé (précache versionné, mise à jour) ; écrire un SW à la main serait fragile |
| 2026-11-28 | Icônes PNG générées par `scripts/generate-icons.js` (sans dépendance)                | Évite `sharp`/générateur d’assets pour 4 icônes                                                          |
| 2026-11-28 | Mise à jour du service worker sur proposition (`prompt`)                             | Ne jamais recharger l’app pendant une saisie (ex. au supermarché)                                        |
| 2026-11-28 | Protection par middleware Vercel + mot de passe unique (cookie)                      | Fonctionne sur l’offre gratuite ; compatible PWA (Basic Auth mal gérée par les PWA iOS)                  |
| 2026-11-28 | Sauvegarde JSON en remplacement total, transaction unique                            | Restauration prévisible, jamais d’état à moitié importé ; pas de fusion ambiguë                          |
| 2026-11-27 | Formulaires montés à l'ouverture de la feuille (clé par élément)                     | État du formulaire toujours réinitialisé, sans effet de synchronisation                                  |
