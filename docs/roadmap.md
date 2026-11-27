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

## Décisions validées (Product Owner, 2026-11-27)

Détail dans `docs/functional-specifications.md` § 2 et § 3.2.

1. ✅ **Navigation** : 3 espaces + espace personnel.
2. ✅ **Matières grasses** : déjeuner et dîner, 3 portions ; matières grasses de la recette
   comptées, complément par une source par défaut modifiable (huile d'olive) ajouté aux
   quantités et à la liste de courses.
3. ✅ **Féculents** : 150 g crus ≈ 450 g cuits (rapport ×3) pour les lignes à rapport constant.
4. ✅ **Repas fixes** : ajoutés automatiquement au planning.
5. ✅ **Horaires** : 8 h · 12 h 30 · 16 h 30 · 20 h · 22 h, modifiables.
6. ✅ **Pain non blanc** : gramme pour gramme avec les féculents crus, dans la limite prévue.
7. ✅ **Semaine** : commence le lundi.

## Décisions en attente

1. ❓ **Direction artistique** : palette verte provisoire, thème sombre automatique.
2. ❓ **Recette dépassant 3 portions de matières grasses** : proposition = signaler sans
   rien retirer (à confirmer en phase 5).
3. ❓ **Lignes glucidiques sans rapport constant** (légumineuses, marrons, biscottes) pour
   150 g crus : à valider au cas par cas.

## Idées pour plus tard (hors V1)

- Export/import JSON des données personnelles (recommandé avant usage réel prolongé).
- Indicateurs de suivi des recommandations (poisson, légumes crus, eau).
- Dates de péremption, déduction automatique du stock après consommation.
