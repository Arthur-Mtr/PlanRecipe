# Roadmap

Légende : ✅ terminé et vérifié · 🚧 en cours · ⏳ à faire · ❓ en attente de validation

## Avancement des phases

| Phase | Contenu                                      | Statut          |
| ----- | -------------------------------------------- | --------------- |
| 1     | Initialisation du projet et architecture     | ✅ (2026-11-27) |
| 2     | Structure de navigation et système de design | ✅ (2026-11-27) |
| 3     | Programme alimentaire                        | ⏳              |
| 4     | Bibliothèque d'ingrédients et équivalences   | ⏳              |
| 5     | Bibliothèque de recettes                     | ⏳              |
| 6     | Planning hebdomadaire                        | ⏳              |
| 7     | Inventaire                                   | ⏳              |
| 8     | Liste de courses                             | ⏳              |
| 9     | Vue Aujourd'hui complète (ex-dashboard)      | ⏳              |
| 10    | PWA et hors connexion                        | ⏳              |
| 11    | Tests ordinateur et smartphone               | ⏳              |
| 12    | Corrections issues de l'usage réel           | ⏳              |

## Phase 1 — détail

- ✅ Projet React 19 + Vite 8 + TypeScript 6 strict
- ✅ SCSS (sass-embedded) + CSS Modules + jetons de design
- ✅ React Router 8 (routes et page 404)
- ✅ ESLint (strict type-checked) + Prettier
- ✅ Vitest + Testing Library + fake-indexeddb
- ✅ Modèles métier (programme, ingrédients, équivalences, recettes, planning, inventaire, courses)
- ✅ Calculs de quantités purs et testés (compatibilité, addition, déduction du stock)
- ✅ Couche de stockage : Repository, IndexedDB, migrations versionnées, seeds non destructifs
- ✅ Documentation : CLAUDE.md, README, spécifications, roadmap

### Révision de la phase 1 — architecture UX (2026-11-27)

- ✅ Trois espaces (Planning, Bibliothèque, Courses) + espace personnel via le header
- ✅ Header commun : PlanRecipe + icône de profil → programme alimentaire
- ✅ Barre inférieure mobile à 3 onglets ; navigation dans le header sur ordinateur (≥ 768 px)
- ✅ Contrôle segmenté réutilisable (`SegmentedNav`) piloté par les routes ; 6 vues internes
- ✅ Planning = page d'accueil (vue Aujourd'hui) ; Dashboard absorbé par cette vue
- ✅ Suppression du menu « Plus », de la sidebar et des anciennes pages ; redirection des anciennes URL
- ✅ Vérifications : typecheck, lint, 37 tests, build ; contrôle visuel mobile (375 px) et
  desktop, retour arrière du navigateur, absence de chevauchement et de défilement horizontal
- ✅ Structure de navigation validée visuellement par le Product Owner (2026-11-27)

## Phase 2 — détail (2026-11-27)

- ✅ Composants mutualisés : `Button`, `IconButton`, `Card`, `List`/`ListItem`, `SearchBar`,
  `FilterChips`, `TextField`, `NumberField` (virgule acceptée, unité affichée), `SelectField`,
  `Checkbox`, `Sheet` (feuille modale), toasts (`ToastProvider` / `useToast`)
- ✅ États génériques : `LoadingState`, `ErrorState` (avec « Réessayer »), `EmptyState` (avec action)
- ✅ Stockage ouvert au démarrage (`StorageProvider` / `useStorage`) + seeds, écran d'erreur si
  IndexedDB est indisponible ; hook `useAsync` pour les chargements
- ✅ Utilitaires `parseDecimal` / `formatDecimal` (format français)
- ✅ Jetons complétés (animations, superpositions) ; défilement bloqué sous une feuille ouverte
- ✅ Catalogue des composants sur `/design` (développement uniquement, exclu du build)
- ✅ Vérifications : typecheck, lint, 67 tests, build ; contrôle visuel mobile/desktop de chaque
  composant, feuille (Échap, fond, boutons), toasts, création de la base IndexedDB réelle
- ⏳ Direction artistique définitive (en attente — palette verte provisoire conservée)

## Décisions en attente de validation (Product Owner)

1. ✅ ~~Structure de navigation~~ — validée le 2026-11-27.
2. ❓ **Règle des matières grasses** : créneaux concernés, et forme (portions à ajouter
   automatiquement aux recettes ou simple rappel ?). Désactivée par défaut.
3. ❓ **Féculents 150 g crus** : la conversion proportionnelle (150 g crus ≈ 450 g cuits,
   ratio ×3 du tableau) est-elle admise pour toutes les lignes du tableau glucidique ?
4. ❓ **Repas fixes** : ajout automatique au planning activé par défaut ?
5. ❓ **Heures indicatives** des créneaux (pour « prochain repas » de la vue Aujourd'hui).
6. ❓ **Pain non blanc en substitution** : quelle part des féculents peut-il remplacer ?
7. ❓ **Semaine** : commence le lundi ?
8. ❓ **Direction artistique** : palette verte provisoire, thème sombre automatique.

## Idées pour plus tard (hors V1)

- Export/import JSON des données personnelles (recommandé avant usage réel prolongé).
- Indicateurs de suivi des recommandations (poisson, légumes crus, eau).
- Dates de péremption, déduction automatique du stock après consommation.
