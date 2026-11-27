# PlanRecipe

Assistant personnel de planification alimentaire : programme diététique, recettes, planning
hebdomadaire, inventaire et liste de courses, reliés entre eux.

> Version 1 en développement — usage personnel, données stockées uniquement sur l'appareil.

## Stack technique

| Outil                               | Rôle                                           |
| ----------------------------------- | ---------------------------------------------- |
| React 19                            | Interface utilisateur                          |
| Vite 8                              | Serveur de développement et compilation        |
| TypeScript 6 (strict)               | Typage                                         |
| SCSS (sass-embedded) + CSS Modules  | Styles et système de design                    |
| React Router 8                      | Navigation                                     |
| IndexedDB (via `idb`)               | Persistance locale                             |
| Vitest, Testing Library, jsdom      | Tests unitaires et de composants               |
| fake-indexeddb                      | IndexedDB simulé pour les tests de persistance |
| ESLint, typescript-eslint, Prettier | Qualité et formatage du code                   |

Prévu ultérieurement : `vite-plugin-pwa` (hors connexion), puis Supabase, Capacitor.

## Prérequis

- Node.js 22 ou supérieur (développé avec Node 24)
- npm 10 ou supérieur

## Installation

```bash
npm install
```

## Lancement

```bash
npm run dev
```

Puis ouvrir http://localhost:5173. Pour tester sur smartphone sur le même réseau Wi-Fi :
`npm run dev -- --host`, puis ouvrir l'adresse « Network » affichée.

## Tests, vérifications et compilation

```bash
npm run check         # typecheck + lint + tests
npm test              # tests unitaires
npm run lint          # ESLint
npm run format:check  # Prettier
npm run build         # build de production dans dist/
npm run preview       # prévisualiser le build
```

## Organisation du projet

```text
src/
  app/                 routes et navigation
  components/          composants partagés (ui/ : design system)
  layouts/             header commun, navigation principale, mise en page des espaces
  features/            un dossier par module métier (meal-planner, recipes, ingredients…)
  domain/models/       modèles métier
  domain/calculations/ calculs purs (quantités, équivalences…)
  services/storage/    accès aux données (IndexedDB, migrations, seeds)
  styles/              jetons de design et styles globaux
  utils/               utilitaires
docs/                  spécifications fonctionnelles, techniques et roadmap
```

## Navigation

L'application s'organise en trois espaces, accessibles par la barre inférieure (mobile) ou le
header (ordinateur), chacun avec deux vues :

- **Planning** (accueil) : Aujourd'hui · Semaine
- **Bibliothèque** : Recettes · Ingrédients
- **Courses** : À acheter · À la maison

Le programme alimentaire est accessible via l'icône de profil du header.

Voir `docs/technical-specifications.md` pour le détail de l'architecture.
