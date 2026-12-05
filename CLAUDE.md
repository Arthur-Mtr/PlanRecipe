# CLAUDE.md — PlanRecipe

Instructions pour reprendre le développement lors d'une nouvelle session.

## Contexte

Application web **mobile-first** de planification alimentaire personnelle (future PWA, puis
Capacitor pour iOS/Android). Elle relie : programme alimentaire → recettes → quantités →
planning hebdomadaire → inventaire → liste de courses.

- **V1 (en cours)** : usage personnel du Product Owner, 100 % local, sans back-end.
- **V2** (ne pas développer) : comptes, Supabase, synchronisation, données nutritionnelles, optimisation.
- **V3** (ne pas développer) : apps mobiles via Capacitor, freemium (Stripe).

Rôles : Claude est développeur principal (autonomie technique). Le Product Owner valide toute
décision **fonctionnelle**. Ne jamais inventer de règle métier ou de donnée nutritionnelle.

Documents de référence :

- `docs/functional-specifications.md` — règles métier, programme PDM6, tables d'équivalences.
- `docs/technical-specifications.md` — architecture, modèles, stockage, décisions techniques.
- `docs/roadmap.md` — avancement, décisions en attente. **À mettre à jour à chaque phase.**

## Stack

React 19 · Vite 8 · TypeScript 6 (strict) · SCSS (sass-embedded, CSS Modules) ·
React Router 8 (`react-router`, mode data router) · IndexedDB via `idb` · PWA (`vite-plugin-pwa`) ·
Vitest 5 + Testing Library + jsdom + fake-indexeddb · ESLint 10 (typescript-eslint strict
type-checked) · Prettier. Déploiement prévu sur Vercel (`vercel.json`, `middleware.ts`) :
voir `docs/deploiement.md`.

## Commandes

```bash
npm install          # installer les dépendances
npm run dev          # serveur de développement (http://localhost:5173)
npm run build        # typecheck + build de production (dist/)
npm run preview      # servir le build
npm run check        # typecheck + lint + tests (à lancer avant de conclure une tâche)
npm test             # tests unitaires (vitest run)
npm run test:watch   # tests en mode watch
npm run lint         # ESLint ; lint:fix pour corriger
npm run format       # Prettier ; format:check pour vérifier
```

## Architecture de l'interface (validée — révision phase 1)

Regroupement par besoin utilisateur ; **les modules métier restent séparés dans le code**.

| Espace                                    | Vues internes (contrôle segmenté) | Routes                                      |
| ----------------------------------------- | --------------------------------- | ------------------------------------------- |
| Planning (accueil)                        | Aujourd'hui (défaut) · Semaine    | `/planning/aujourdhui`, `/planning/semaine` |
| Recettes                                  | (vue unique : liste des recettes) | `/recettes`                                 |
| Courses                                   | À acheter (défaut) · À la maison  | `/courses/achats`, `/courses/inventaire`    |
| Espace personnel (icône profil du header) | Programme alimentaire             | `/programme`                                |

- Recettes : l'utilisateur choisit ses recettes (« Ajouter aux courses », clé `meta` `shoppingSelection`) ; le Planning ne sert qu'à placer des recettes ; **les courses sont calculées depuis la sélection** (portions réglables dans Courses), plus depuis le planning.
- `/` → `/planning/aujourdhui`. Anciennes URL redirigées (`LEGACY_REDIRECTS`).
- Barre inférieure mobile : **exactement 3 onglets**. ≥ 768 px : onglets dans le header.
- Interdits : rubrique « Plus », menu hamburger, onglet supplémentaire dans la barre inférieure.
- Plus d'espace ni de fiche Ingrédients (supprimés à la demande du PO) : les ingrédients de base restent en base et se choisissent dans les lignes de recette. Conversions uniquement via `domain/equivalences/conversion.ts`.
- Référence des ingrédients et quantités habituels : `docs/reference/liste-de-courses-type.md`.
- Les vues Aujourd'hui et Semaine partagent les mêmes données (un seul système de repas).
- Ajouter une vue = une route enfant dans `app/routes.tsx` + une entrée dans `navigation.ts`.

## Arborescence du code (résumé)

```text
src/
  app/            routes.tsx, navigation.ts (ROUTES, onglets, redirections)
  app/storage/    StorageProvider + useStorage (ouverture de la base et seeds au démarrage)
  components/ui/  design system (Button, Card, List, SearchBar, FilterChips, champs, Sheet,
                  toasts, états…) — catalogue visible sur /design en développement
  hooks/          hooks partagés (useAsync)
  layouts/        AppLayout, AppHeader, MainNav (bar/inline), SpaceLayout — composition, sans métier
  features/<module>/   vues d'un module métier : meal-planner, recipes, ingredients,
                       shopping-list, inventory, nutrition-plan
  domain/models/       types métier (aucune dépendance React)
  domain/calculations/ fonctions pures + tests (quantités…)
  domain/formatting/   affichage français des quantités, unités et heures
  domain/nutrition-plan/ opérations pures sur le programme
  domain/equivalences/ moteur de conversion du carnet
  domain/ingredients/  recherche, validation, rayons, usages
  domain/recipes/      conformité au programme, adaptation, remplacement
  domain/meal-planner/ dates, repas planifiés, repas fixes, rotation du carnet
  domain/shopping/     calcul de la liste de courses
  services/storage/    couche d'accès aux données (Repository, IndexedDB, migrations, seeds)
  data/seeds/          données de démarrage : tables d'équivalences, ingrédients de base, PDM6
  styles/              _tokens.scss (jetons), _mixins.scss, global.scss
  utils/               utilitaires génériques (id, parseDecimal/formatDecimal…)
  tests/setup.ts       configuration Vitest
```

Alias d'import : `@/` → `src/`.

## Conventions

- **UI ≠ logique métier** : calculs dans `domain/calculations` (fonctions pures, testées).
  Les composants n'accèdent jamais directement à IndexedDB : passer par `AppStorage` / `Repository`.
- **Identifiants stables** : `createId()` (UUID) pour l'utilisateur, `seedId(kind, key)` pour les seeds.
- **Stockage** : toute modification de schéma → incrémenter `DB_VERSION` et ajouter une
  migration dans `services/storage/schema.ts`. Ne jamais modifier une migration existante.
- **Seeds** : via `runSeeds` + `insertMissing` ; ne jamais écraser les données utilisateur.
  Pour ajouter des données à un seed existant, incrémenter sa `version`.
- **Historique** : les repas planifiés stockent un instantané (noms, quantités). Ne pas les
  recalculer quand une recette ou le programme change.
- **Quantités** : jamais d'addition/conversion entre unités ou états (cru/cuit) incompatibles
  sans règle explicite validée. Jamais de quantité négative à acheter.
- **Styles** : CSS Modules (`*.module.scss`) + variables CSS (`var(--color-primary)`,
  `var(--space-4)`…) générées depuis `_tokens.scss`. Mobile-first via `@include m.from('md')`.
  Zones tactiles ≥ 44 px ; respecter les `safe-area-inset` et la hauteur de la barre inférieure.
- **Composants** : réutiliser `@/components/ui` avant d'en créer un ; tout nouveau composant
  partagé est ajouté au catalogue `/design`. Données : `useStorage()` + `useAsync(load)` avec
  `load` mémorisé ; feedback utilisateur via `useToast()` ; nombres saisis via `NumberField` +
  `parseDecimal` (virgule française).
- **Serveur de test de Claude** : port 5174 (`.claude/launch.json`) ; le port 5173 est réservé
  à l'utilisateur. Si un serveur tourne déjà, l'ouvrir dans le navigateur plutôt qu'en lancer un autre.
- **Commits** : un commit local à la fin de chaque phase vérifiée ; jamais de push sans accord.
- **Langue** : interface et documentation en français ; code (identifiants) en anglais.
- **Tests** : fichiers `*.test.ts(x)` à côté du code testé. Pour un écran qui lit les données :
  `createTestStorage()` (base simulée isolée + seeds) et `renderRoutes()` de `@/tests/test-utils`.
- **Seeds et `updatedAt`** : toute modification par l'utilisateur doit mettre à jour
  `updatedAt` (les hooks `save` le font) ; c'est ce qui protège ses données des correctifs
  `updateIfUnmodified`. Ne jamais réécrire une entité de démarrage autrement.
- **Courses** : la liste n'est jamais stockée ligne à ligne ; elle est recalculée depuis les recettes
  choisies (`selectionToNeeds`) puis `aggregateNeeds` / `buildShoppingLines`. Seul l'état
  utilisateur (coches, quantités modifiées, ajouts) est enregistré, par période et par clé de ligne.
- **Planning** : repas avec recette = instantané enregistré ; repas fixes calculés depuis le
  programme ; la rotation du carnet ne remplit que les créneaux vides.
- **Recettes** : conformité via `analyzeRecipe` (`domain/recipes/program-check.ts`), à
  réutiliser pour le planning ; quantités saisies pour la recette entière.
- Références du Product Owner : `docs/reference/` (liste de courses type, carnet de recettes et
  sa rotation hebdomadaire). Le carnet diététique (PDF personnel) a été vérifié mais **n'est pas
  stocké** : ne jamais copier dans le dépôt de données identifiantes (noms, téléphone).
- Recettes : les desserts (laitage, fruit) sont des **accompagnements** structurés, affichés dans le groupe « Dessert » des ingrédients
  (`Recipe.accompaniments`), pas du texte ; tubercules pesés cuits.
- **Programme** : opérations pures dans `domain/nutrition-plan/editing.ts` ; affichage des
  quantités via `domain/formatting/quantity.ts` (ne jamais formater une quantité à la main).
- **Dépendances** : n'en ajouter qu'avec justification (noter la décision dans la spec technique).
- **Référence** : quatre recettes (révision du 2026-12-05), sans rotation hebdomadaire fixe ; le test
  `shopping-list.test.ts` vérifie les courses des quatre recettes (mutualisation des ingrédients).
- **PWA** : le service worker n'est actif qu'avec `npm run build` + `preview` (config `preview` du
  `launch.json`, port 5174) ; après un test, le désinscrire pour ne pas polluer le serveur de dev.
  Sauvegarde JSON : `services/storage/backup.ts` — toute évolution de `DB_VERSION` doit aussi
  convertir les anciennes sauvegardes dans `parseBackup`.
- Une fonctionnalité n'est « terminée » dans la roadmap qu'après implémentation **et** vérification
  (`npm run check` + `npm run build` + contrôle visuel mobile/desktop).

## Contraintes V1

- Aucune donnée envoyée à un service externe. Pas de Supabase, Stripe, Capacitor, IA.
- Ne pas publier l'application, ne pas créer de dépôt distant ni pousser sans autorisation.
- Les équivalences sont des repères approximatifs, jamais présentées comme des calculs
  nutritionnels exacts ni comme des recommandations médicales.
- La règle des 3 portions de matières grasses par repas reste désactivée tant que son
  application par créneau n'est pas validée.
