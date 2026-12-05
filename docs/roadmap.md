# Roadmap

Légende : ✅ terminé et vérifié · 🚧 en cours · ⏳ à faire · ❓ en attente de validation

## Avancement des phases

| Phase | Contenu                                      | Statut                            |
| ----- | -------------------------------------------- | --------------------------------- |
| 1     | Initialisation du projet et architecture     | ✅ (2026-11-27)                   |
| 2     | Structure de navigation et système de design | ✅ (2026-11-27)                   |
| 3     | Programme alimentaire                        | ✅ (2026-11-27)                   |
| 4     | Bibliothèque d'ingrédients et équivalences   | ✅ (2026-11-27)                   |
| 5     | Bibliothèque de recettes                     | ✅ (2026-11-27)                   |
| 6     | Planning hebdomadaire                        | 🚧 vue Semaine minimale (phase 8) |
| 7     | Inventaire                                   | ⏳                                |
| 8     | Liste de courses                             | ✅ (2026-11-28)                   |
| 9     | Vue Aujourd'hui complète (ex-dashboard)      | ⏳                                |
| 10    | PWA et hors connexion                        | 🚧 prêt, publication à valider    |
| 11    | Tests ordinateur et smartphone               | ⏳                                |
| 12    | Corrections issues de l'usage réel           | ⏳                                |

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

## Phase 3 — détail (2026-11-27)

- ✅ Seeds : 5 tables d'équivalences du carnet, 7 ingrédients de base, programme PDM6
  (chargés au premier lancement, jamais écrasés ensuite)
- ✅ Modèles adaptés : quantité « maximum », aliment « selon préparation », source par défaut
  des matières grasses
- ✅ Logique pure du programme (créneaux, aliments, règle des matières grasses) + affichage
  français des quantités et heures
- ✅ Écran « Mon programme » : repas chronologiques, aliments et quantités, règle des
  matières grasses, recommandations du diététicien
- ✅ Modification : ajout/modification/suppression de repas, d'aliments, règle des matières
  grasses ; enregistrement local et message de confirmation ; suppressions confirmées
- ✅ Composants ajoutés au design system : `Badge`, `ConfirmButton`
- ✅ Vérifications : typecheck, lint, 118 tests (dont intégrité des seeds et parcours complet
  de modification), build ; contrôle visuel mobile et desktop sans erreur
- ✅ Choix d'un ingrédient de la bibliothèque pour un aliment du programme (fait en phase 4)

## Phase 4 — détail (2026-11-27)

- ✅ Moteur d'équivalences pur et testé (valeurs du carnet, proportionnel à rapport constant,
  aucune extrapolation sinon, unités et pesées vérifiées)
- ✅ Bibliothèque de départ : liste de courses type du Product Owner (45 ingrédients) + 7 du
  programme ; rayons dans l'ordre du magasin ; unité « cuillère à café »
- ✅ Liste des ingrédients : recherche sans accents, filtre par catégorie, ajout
- ✅ Fiche ingrédient : caractéristiques, équivalences du carnet, convertisseur
- ✅ Modification (unités, pesée, rayon, rattachements aux équivalences avec contrôle de
  cohérence) ; suppression bloquée si l'ingrédient est utilisé, avec la liste des usages
- ✅ Programme : aliment rattachable à un ingrédient ou à une famille d'équivalences
- ✅ Vérifications : typecheck, lint, 202 tests, build ; contrôle visuel mobile et desktop

## Phase 5 — détail (2026-11-27)

- ✅ Carnet de recettes du Product Owner chargé : 6 recettes × 2 portions
  (`docs/reference/carnet-de-recettes.md`)
- ✅ Modèles : quantité « selon les goûts », unité « pincée », durée totale, « à servir à chaque
  repas », composant de programme rattaché à une catégorie (légumes)
- ✅ Corrections non destructives des données de départ (persil en c. à soupe, piment en
  pincée, tortillas et graines de sésame rattachées au carnet, légumes du programme)
- ✅ Analyse de conformité au programme, par portion : viande/poisson, féculents, légumes,
  laitage, fruit, matières grasses — elle retrouve les valeurs du récapitulatif du carnet
- ✅ « Adapter au programme » : ajuste les ingrédients principaux (viande, féculents) et
  complète les matières grasses avec la source par défaut ; le reste est signalé
- ✅ Liste (recherche par nom, mot-clé ou ingrédient), fiche (conformité, ingrédients pour la
  recette ou 1 portion, étapes, service, conservation), duplication
- ✅ Éditeur : création, modification, suppression ; ingrédients principal/secondaire ;
  remplacement par un équivalent avec la quantité recalculée par le carnet
- ✅ Vérifications : typecheck, lint, 238 tests, build ; contrôle visuel mobile et desktop
- ✅ Photos des 6 recettes du carnet (fournies par le Product Owner) : liste en grille de cartes
  (photo, nom, durée, portions, badge de conformité) et photo en tête de fiche
- ⏳ Import d’une photo pour une nouvelle recette (stockage local de fichiers à prévoir)

### Vérification avec le carnet du diététicien (2026-11-27)

- ✅ Programme et tables d'équivalences comparés au PDF : identiques
- ✅ Matières grasses : « environ 3 portions » (tolérance ±10 %, selon le carnet)
- ✅ Pommes de terre pesées cuites dans les recettes (tubercules)
- ✅ Accompagnements de recette (yaourt, fruit au choix) comptés dans la conformité ;
  éditables dans l'éditeur
- ✅ Conseils complets du diététicien ajoutés aux recommandations du programme
- ✅ Les 6 recettes sont entièrement conformes (légumes passés en grammes, oignon compris)
- ✅ Ingrédient générique « Fruits » (en portions, fruit au choix) ajouté à la bibliothèque ;
  fruits précis à ajouter plus tard selon les habitudes du Product Owner
- ✅ Vérifications : typecheck, lint, 241 tests, build ; contrôle visuel

## Phase 8 — Liste de courses (2026-11-28, avancée à la demande du Product Owner)

- ✅ **Planning minimal** (prérequis, vue Semaine) : semaines du lundi au dimanche, une recette
  par déjeuner et dîner (instantané des quantités d’une portion), repas fixes du programme
  ajoutés automatiquement, bouton « Compléter avec la rotation du carnet » (créneaux vides
  uniquement)
- ✅ Calcul des besoins depuis le planning et le programme (aucune liste statique) :
  agrégation des ingrédients identiques, addition des quantités compatibles, lignes séparées
  sinon, « selon les goûts » sans quantité, fruits au choix en portions
- ✅ Pommes de terre converties en poids cru (× 1,22) ; déduction du stock prête (inventaire en
  phase 7), jamais de quantité négative
- ✅ Rayons dans l’ordre du magasin ; grandes lignes à cocher d’un geste ; progression
  épinglée ; « Masquer les produits pris » ; quantité modifiable ; produits ajoutés à la main
- ✅ Recalcul à chaque ouverture : coches, quantités modifiées et ajouts manuels conservés
  (enregistrés par période) ; période par défaut dimanche → samedi, modifiable
- ✅ Vérification de référence : la semaine de rotation du carnet redonne exactement la liste
  de courses type du Product Owner (52 produits, mêmes quantités)
- ✅ Vérifications : typecheck, lint, 260 tests, build ; contrôle visuel mobile et desktop
- ⏳ Vue Aujourd’hui, duplication de journée/semaine, modification d’un repas (phase 6)
- ⏳ Inventaire (phase 7) : la déduction des stocks s’activera automatiquement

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

## Phase 10 — PWA, hors connexion et déploiement (2026-11-28, avancée à la demande du Product Owner)

- ✅ PWA installable (iOS et Android) : manifeste, icônes (dont maskable et apple-touch-icon),
  balises iOS ; `vite-plugin-pwa` (Workbox, `generateSW`)
- ✅ Hors connexion : toute l'application (code, styles, photos) en cache ; navigation de repli
  vers `index.html` ; vérifié serveur arrêté
- ✅ Mise à jour proposée par un bandeau (« Mettre à jour » / « Plus tard »), jamais imposée ;
  vérification horaire quand l'app reste ouverte
- ✅ Données locales préservées : stockage persistant demandé ; IndexedDB jamais touchée par les
  mises à jour ; migrations et seeds non destructifs (inchangés)
- ✅ Export/import JSON (Espace personnel → « Mes données ») : instantané de tous les stores +
  `meta`, validation du fichier, refus d'une version plus récente, import atomique en
  remplacement total avec double confirmation ; partage natif sur mobile
- ✅ Préparation Vercel : `vercel.json` (SPA, en-têtes de cache et de sécurité, non-indexation)
- ✅ Protection d'accès par mot de passe (`ACCESS_PASSWORD`, middleware Vercel, cookie
  HttpOnly 400 jours), fermée par défaut
- ✅ Audit des données de démarrage : aucune donnée identifiante ni médicale confidentielle
  (détail dans `docs/deploiement.md` § 6)
- ✅ Vérifications : typecheck, lint, 275 tests, build ; contrôle visuel mobile et desktop ;
  service worker actif et app fonctionnelle serveur arrêté (build de production)
- ⏳ Publication : création du dépôt GitHub privé, du projet Vercel et du mot de passe par le
  Product Owner (`docs/deploiement.md`), puis test sur iPhone/Android réels
- ⏳ Middleware Vercel à vérifier sur le premier déploiement (non exécutable en local)

## Révision — Recettes et courses (2026-11-28, demande du Product Owner)

- ✅ « Bibliothèque » devient **Recettes** (`/recettes`) ; onglet et fiches **Ingrédients supprimés**
  (anciennes URL redirigées).
- ✅ L'utilisateur choisit ses recettes dans Recettes (« Ajouter aux courses ») ; les **courses sont
  calculées depuis cette sélection** (portions réglables), plus depuis le planning ni la période.
- ⚠️ Conséquence : plus d'écran pour créer un ingrédient ; seuls les ingrédients de base sont
  disponibles dans les lignes de recette. À revoir si besoin.

## Révision des recettes (2026-12-05, demande du Product Owner)

- ✅ Recettes supprimées : saumon teriyaki, poulet curry coco (et leurs photos). Quatre recettes
  actualisées (quantités, étapes, persil retiré, crème fraîche à 30 %, yaourt de R1 déduit du dessert).
- ✅ Aucune fréquence hebdomadaire : rotation vide, bouton « rotation du carnet » masqué.
- ✅ Courses : ingrédients identiques mutualisés ; 1 unité d'ail = 1 gousse.
- ❓ Fajitas : 3 galettes = 185 g de tortillas > 150 g de féculents du programme (« À ajuster »).
- ⚠️ Les données déjà enregistrées sont mises à jour seulement si la recette n'a pas été modifiée.

## Décisions en attente

1. ❓ **Direction artistique** : palette verte provisoire, thème sombre automatique.
2. ❓ **Recette dépassant 3 portions de matières grasses** : implémenté comme proposé
   (signalé, rien n'est retiré) — à confirmer.
3. ❓ **Lignes glucidiques sans rapport constant** (légumineuses, marrons, biscottes) pour
   150 g crus : à valider au cas par cas.
4. ✅ ~~Tortillas~~ : comptées gramme pour gramme comme le pain non blanc (carnet de recettes).
5. ✅ ~~Pommes de terre — achat~~ : poids cru = poids cuit × 1,22 (validé le 2026-11-28),
   règle enregistrée sur l’ingrédient.
6. ✅ ~~Huiles~~ : en grammes (carnet de recettes) ; aucune conversion g ↔ ml.
7. ❓ **Tolérances de conformité** (proposées) : ±2 % pour une quantité fixe, ±10 % pour
   « environ ».
8. ✅ **Légumes en grammes** (décision du Product Owner) : tous les légumes des recettes sont
   pesés, oignon compris, et comptent dans les 100 g minimum par repas. Poids provisoires
   (poivron 150 g, oignon 100 g) à ajuster après pesée dans l’éditeur.
9. ❓ **Contenu santé publié** : le programme PDM6, les recommandations et les photos du carnet
   font partie de l’application déployée (protégée par mot de passe). À conserver ou à
   neutraliser avant publication (docs/deploiement.md § 6).
10. ❓ **Graines de sésame** comptées comme oléagineux (15 g = 1 portion), d'après le carnet de
    recettes — à confirmer.

## Idées pour plus tard (hors V1)

- Bouton « Restaurer le programme PDM6 » en cas de modification malencontreuse.
- Indicateurs de suivi des recommandations (poisson, légumes crus, eau).
- Dates de péremption, déduction automatique du stock après consommation.
