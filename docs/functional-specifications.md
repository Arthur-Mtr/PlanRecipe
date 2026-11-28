# Spécifications fonctionnelles

Référence des besoins et règles métier. Toute règle marquée **[À valider]** ne doit pas être
automatisée avant validation du Product Owner.

## 1. Objectif

Répondre au quotidien à : que manger aujourd'hui, quelles recettes cette semaine, quelles
quantités utiliser pour respecter le programme, que reste-t-il à la maison, que faut-il acheter,
comment préparer les repas. Ce n'est pas une application de comptage de calories.

Parcours principal : configurer le programme → constituer les recettes → choisir les recettes →
adaptation des quantités → planning hebdomadaire → calcul des besoins → déduction de
l'inventaire → liste de courses → courses (cases à cocher) → préparation des repas.

## 2. Programme alimentaire de référence (PDM6)

Programme modifiable, chargé par défaut au premier lancement (seed), jamais codé en dur dans l'UI.

| Créneau                  | Mode initial | Composants                                                                                                                                                                                             |
| ------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Petit-déjeuner           | fixe         | grand verre d'eau (citron facultatif) ; 1 portion de fruit ; gainer 50 g (eau ou lait végétal sans sucre) ; 20 g d'oléagineux                                                                          |
| Déjeuner                 | variable     | viande/poisson/œufs ≈ 150 g réf. viande, pesés crus ; féculents 150 g crus (≈ 450 g cuits) ; légumes ≥ 100 g ; 1 produit laitier ; 1 fruit ; pain non blanc en substitution d'une partie des féculents |
| Collation                | fixe         | crème de riz 50 g ; fromage blanc 0 % 200 g ; flocons d'avoine 90 g ; oléagineux 20 g ; 1 fruit ; eau, lait végétal, arômes selon préparation                                                          |
| Dîner                    | variable     | identique au déjeuner                                                                                                                                                                                  |
| Collation supplémentaire | fixe         | gainer 50 g (eau ou lait végétal sans sucre)                                                                                                                                                           |

- Mode fixe : ingrédients prédéfinis, **ajoutés automatiquement au planning** (validé ;
  option désactivable par créneau).
- Mode variable : choix d'une recette compatible dans le planning.
- L'organisation (créneaux, modes, quantités) reste entièrement modifiable.

### Horaires indicatifs (validé, modifiables)

Petit-déjeuner 8 h 00 · Déjeuner 12 h 30 · Collation 16 h 30 · Dîner 20 h 00 ·
Collation supplémentaire 22 h 00. Utilisés pour déterminer le « prochain repas » ;
modifiables pour chaque créneau dans le programme.

### Semaine (validé)

La semaine du planning commence le **lundi**.

### Matières grasses (validé le 2026-11-27)

- **Créneaux** : déjeuner et dîner (configurable). Le petit-déjeuner et les collations restent
  tels que définis par le diététicien (ils contiennent déjà des oléagineux).
- **Quantité** : **environ** 3 portions par repas concerné (configurable ; « environ » d'après le
  carnet du diététicien, donc tolérance ±10 %). Une portion est définie par la table
  d'équivalences lipidiques (§ 3.3), ex. 10 g d'huile, 15 g de crème fraîche, 70 g d'avocat.
- **Recette + complément** :
  1. les matières grasses déjà présentes dans la recette sont converties en portions grâce à
     la table lipidique et comptent dans le total ;
  2. s'il manque des portions, l'application **complète avec une source par défaut**
     (huile d'olive par défaut, modifiable dans le programme) ;
  3. ce complément est **ajouté aux quantités du repas et à la liste de courses**.
- **[À valider]** Si une recette dépasse 3 portions : rien n'est retiré automatiquement ;
  l'écart est simplement signalé (comportement proposé, à confirmer en phase 5).

### Pain non blanc (validé)

Substitution **gramme pour gramme** avec les féculents crus (1 g de féculents crus = 1 g de
pain), dans la limite de la quantité de féculents prévue (150 g au total par repas).

### Recommandations (indicateurs futurs, non prioritaires)

≥ 2 L d'eau/jour · varier les recettes · produits de saison · poisson 3×/semaine dont 1 gras ·
légumes crus ≥ 3×/semaine · prévoir menus et courses · 1 repas plaisir possible par semaine.

## 3. Équivalences alimentaires

**Vérifié le 2026-11-27** contre le carnet de bord diététique PDM6 (PDF du Product Owner) :
programme, tables protidiques, glucidiques, lipidiques, laitières et fruitières identiques aux
données de l'application. Le PDF n'est pas stocké dans le projet (données personnelles).

Repères **approximatifs** : pas d'égalité exacte en calories ou macronutriments, pas de
recommandation médicale universelle. Un aliment peut appartenir à plusieurs familles ; les
familles d'équivalence ne reflètent pas la composition réelle en macronutriments.

### 3.1 Protéines (référence : viande crue)

| Aliment               |  50 g | 100 g | 150 g |
| --------------------- | ----: | ----: | ----: |
| Viande                |  50 g | 100 g | 150 g |
| Poisson frais         |  60 g | 120 g | 180 g |
| Poisson cuit          |  45 g | 100 g | 150 g |
| Volaille              |  50 g | 100 g | 150 g |
| Abats                 |  50 g | 100 g | 150 g |
| Œufs                  |     1 |     2 |     3 |
| Jambon maigre         |  40 g |  80 g | 120 g |
| Moules avec coquilles | 250 g | 500 g | 750 g |
| Huîtres               |     6 |    12 |    18 |

Substituts végétaux : < 4 % de glucides et ≥ 15 % de protéines. **Aucun grammage défini — ne pas en inventer.**

### 3.2 Glucides (référence : féculents crus)

| Aliment                    | 30 g |  40 g |  50 g |  60 g |
| -------------------------- | ---: | ----: | ----: | ----: |
| Féculents crus             | 30 g |  40 g |  50 g |  60 g |
| Féculents cuits            | 90 g | 120 g | 150 g | 180 g |
| Pommes de terre cuites     | 90 g | 120 g | 150 g | 180 g |
| Patates douces cuites      | 90 g | 120 g | 150 g | 180 g |
| Légumineuses cuites        | 80 g | 110 g | 140 g | 170 g |
| Marrons/châtaignes grillés | 20 g |  30 g |  40 g |  50 g |
| Purée en flocons           | 30 g |  40 g |  50 g |  60 g |
| Farine                     | 30 g |  40 g |  50 g |  60 g |
| Pain non blanc             | 30 g |  40 g |  50 g |  60 g |
| Muesli                     | 30 g |  40 g |  50 g |  60 g |
| Pain de mie complet        | 30 g |  40 g |  50 g |  60 g |
| Biscottes/Wasas complètes  |    2 |   2,5 |     3 |     4 |

Féculents : pâtes, riz, semoule, blé, boulgour, quinoa, maïs… **pesés crus, sauf tubercules.**
Le tableau ne couvre pas 150 g crus. **Validé** : conversion approximative proportionnelle
**150 g crus ≈ 450 g cuits** (rapport ×3) pour les lignes dont le rapport est constant :
féculents cuits, pommes de terre cuites, patates douces cuites ; et 1 g pour 1 g pour les lignes
identiques aux féculents crus (purée en flocons, farine, pain non blanc, muesli, pain de mie
complet). Les lignes sans rapport constant (légumineuses cuites, marrons/châtaignes,
biscottes) ne sont **pas extrapolées automatiquement** **[À valider au cas par cas]**.

### 3.3 Lipides (1 portion)

Beurre/margarine 10 g · huile 10 g · crème fraîche 15 g · crème fraîche ou lait de coco 15 % MG
30 g · mayonnaise 10 g · mayonnaise allégée 20 g · avocat 70 g · oléagineux 15 g · sauce 1 c. à soupe.

Exemple : 3 portions = 10 g d'huile + 60 g de crème 15 %.

### 3.4 Produits laitiers (1 portion)

Fromage 30 g · fromage sec (parmesan) 15 g · petits suisses 60 g · yaourt 125 g · fromage blanc
ou skyr 100 g · lait demi-écrémé 150 ml. Équivalents végétaux : ≥ 3 % de protéines.

### 3.5 Fruits (1 portion)

1 pomme, orange ou poire · ½ pamplemousse ou ½ kaki · 2 clémentines/mandarines · 1 pêche ou
brugnon · 3 abricots ou 4 prunes · 12 cerises · 10 litchis · 250 g groseilles, fraises ou
framboises · 150 g cassis, mûres ou myrtilles · 300 g pastèque · 150 g melon · ⅙ d'ananas ·
1 petite mangue, papaye ou goyave · 2 kiwis · 100 g raisin · 70 g figues fraîches · 75 g banane ·
1 compote sans sucres ajoutés de 100 à 150 g.

### 3.6 Règles de quantités

- Distinguer : grammes, millilitres, unités, portions, cuillères ; poids cru / cuit ;
  quantités exactes, minimales, approximatives, facultatives.
- Aucune addition ni conversion entre unités ou états incompatibles sans règle explicite.
- Montants invalides (négatifs, non numériques) refusés.

## 4. Architecture fonctionnelle (validée le 2026-11-27)

Les fonctionnalités sont regroupées par **besoin utilisateur** dans trois espaces et un espace
personnel. Toutes les fonctionnalités prévues sont conservées ; seule leur organisation dans
l'interface est factorisée. Les modules métier restent distincts dans le code.

```text
PlanRecipe
├─ Planning            « Qu'est-ce que je mange ? »            (page d'accueil)
│  ├─ Aujourd'hui      (par défaut)
│  └─ Semaine
├─ Bibliothèque        « Qu'est-ce que je peux cuisiner ? »
│  ├─ Recettes         (par défaut)
│  └─ Ingrédients      (équivalences consultables depuis la fiche ingrédient)
├─ Courses             « Qu'est-ce que je dois acheter ? »
│  ├─ À acheter        (par défaut) = liste de courses
│  └─ À la maison      = inventaire
└─ Espace personnel    « Quelles règles mon alimentation doit-elle respecter ? »
   ├─ Programme alimentaire
   └─ Paramètres (futurs)
```

### 4.1 Navigation

- **Header commun** : nom « PlanRecipe » (lien vers le Planning) et icône de profil à droite
  menant à l'espace personnel. Aucun compte ni authentification : l'application reste locale.
- **Mobile** : barre inférieure de **trois** onglets — Planning · Bibliothèque · Courses.
- **Ordinateur (≥ 768 px)** : les trois onglets sont affichés dans le header ; pas de barre inférieure.
- Dans chaque espace, un **contrôle segmenté** donne accès aux deux vues internes.
- Pas de rubrique « Plus », pas de menu hamburger ; tout espace est accessible en deux clics maximum.
- Chaque vue a sa propre URL : liens directs et retour arrière du navigateur fonctionnent.

### 4.2 Planning (fusion des anciens modules Dashboard et Planning)

Les deux vues exploitent les **mêmes données** (repas planifiés) : un seul système de gestion des repas.

- **Aujourd'hui** (écran d'accueil) : date sélectionnée et navigation entre les jours, repas de
  la journée, prochain repas, recettes associées, quantités, accès aux instructions,
  modification des repas planifiés.
- **Semaine** : 7 jours, navigation entre semaines, choix des recettes des repas variables,
  modification, duplication d'une journée ou d'une semaine.
- Règles : repas fixes ajoutés automatiquement (option) ; remplacement/suppression ; ajustement
  des quantités par repas ; **instantané** des ingrédients et quantités à la planification.

### 4.3 Bibliothèque

- **Recettes** : consultation, recherche/filtre, création, modification, suppression,
  duplication, ingrédients/quantités/instructions, adaptation au programme, remplacement par
  un équivalent, ajustement manuel. Ingrédients principaux ajustables ; ingrédients
  secondaires (épices, condiments) à quantité fixe. Pas d'optimisation de macronutriments en V1.
- **Ingrédients** : consultation, recherche, ajout, modification, catégories, unités, état
  cru/cuit, rayon de courses, rattachement aux équivalences (consultables et gérables depuis la
  fiche de l'ingrédient, sans espace dédié) ; valeurs nutritionnelles /100 g prévues mais
  facultatives. Suppression interdite si l'ingrédient est utilisé par des données existantes.
  Catégories : viandes et volailles, poissons et fruits de mer, œufs, féculents, légumineuses,
  légumes, fruits, produits laitiers, matières grasses, oléagineux, épices et condiments,
  compléments alimentaires, autres.
- Recherche, filtres et listes reposent sur des composants communs aux deux vues.

#### Ingrédients — règles retenues (phase 4)

- **Bibliothèque de départ** : les ingrédients habituels du Product Owner (liste de courses
  type, `docs/reference/liste-de-courses-type.md`) et ceux du programme, sans doublon ni
  valeur nutritionnelle. Tout est modifiable ou supprimable.
- **Fruits** : un ingrédient générique « Fruits » (en portions, fruit au choix) ; les desserts des
  recettes restent « fruit au choix ». Des fruits précis pourront être ajoutés ensuite.
- **Recherche** insensible à la casse et aux accents (« creme » trouve « Crème fraîche »),
  sur le nom et la remarque ; filtre par catégorie.
- **Nom unique** (comparaison sans accents ni casse) ; au moins une unité ; unité par défaut
  parmi les unités autorisées.
- **Rayon de courses** : par défaut celui de la catégorie, dans l'ordre du parcours en magasin
  du Product Owner : Viandes et poissons · Féculents et céréales · Légumes · Fruits ·
  Produits laitiers · Matières grasses et oléagineux · Sauces et condiments ·
  Compléments alimentaires · Autres. Modifiable par ingrédient (ex. avocat → Fruits).
- **Suppression** refusée tant que l'ingrédient est utilisé (programme, source des matières
  grasses, recettes, inventaire, planning, courses) ; la fiche liste ces usages.
- **Équivalences** (fiche ingrédient) : rattachement à une ou plusieurs lignes du carnet ;
  repères du tableau ; convertisseur vers les autres aliments de la même famille :
  - valeur du tableau utilisée telle quelle ;
  - hors tableau, calcul proportionnel seulement si la ligne a un rapport constant ;
  - sinon « hors des valeurs du carnet », sans extrapolation ;
  - unité et pesée (cru/cuit) doivent correspondre ; un rattachement incohérent est signalé.
- Unité ajoutée : **cuillère à café** (épices).

#### Recettes — règles retenues (phase 5)

- **Bibliothèque de départ** : carnet de recettes du Product Owner (6 recettes, 2 portions :
  dîner puis déjeuner du lendemain ; `docs/reference/carnet-de-recettes.md`).
- **Quantités** saisies pour la recette entière ; affichage possible pour 1 portion.
  « Selon les goûts » = ligne sans quantité. Unités : g, ml, unité, portion, c. à soupe,
  c. à café, pincée. Comme le veut le carnet, féculents pesés crus **sauf tubercules**
  (pommes de terre, patates douces) pesés cuits ; le poids cru à l'achat figure en remarque.
- **Dessert** (accompagnements) : éléments servis avec le plat, comptés dans la conformité :
  un ingrédient précis (ex. yaourt nature 125 g par repas) ou « au choix » dans une famille du
  carnet (ex. 1 portion de fruit au choix). Affichés dans la section Ingrédients, groupe
  « Dessert », en quantité pour la recette entière (avec la quantité par repas), ou pour
  1 portion. Ils serviront au planning et aux courses (« Fruits au choix — N portions »).
- **Rôle** de chaque ingrédient : _principal_ (ajustable au programme : viande, poisson,
  féculents, légumes, matières grasses, fromage) ou _secondaire_ (quantité fixe : aromates,
  épices, sauces, agrumes).
- **Conformité au programme** (par portion, comparée au premier repas « recette au choix ») :
  - viande/poisson/œufs, féculents, laitage, fruit, matières grasses : quantités ramenées à la
    référence du carnet par le moteur d'équivalences ;
  - légumes : somme des légumes en grammes, oignon compris ; les légumes sont saisis en
    grammes (choix du Product Owner) — un légume encore compté à la pièce est signalé ;
  - matières grasses : portions de la recette, complément proposé avec la source par défaut ;
  - statuts : Conforme, À compléter, Au-dessus, Non vérifiable (avec la raison) ;
  - tolérances proposées : ±2 % (quantité fixe), ±10 % (« environ ») — à valider.
- **Adapter au programme** : proposition à confirmer avant enregistrement ; seuls les
  ingrédients principaux de viande/poisson et de féculents sont mis à l'échelle ; les matières
  grasses manquantes sont complétées ; un excès, les légumes, le laitage et le fruit sont
  seulement signalés (« à compléter au repas »).
- **Remplacer par un équivalent** : ingrédients partageant une table du carnet ; quantité
  recalculée par portion (valeurs du carnet ou proportionnel à rapport constant), sinon refus.
- **Photos** : liste des recettes en grille de cartes (photo, nom, durée, portions, badge
  « Conforme » ou « À ajuster ») ; photo en tête de fiche ; une recette sans photo affiche un
  emplacement neutre. Les photos des 6 recettes du carnet sont fournies par le Product Owner ;
  l’import d’une photo pour une nouvelle recette viendra plus tard. Une copie garde la photo.
- **Dupliquer** crée une copie indépendante ; **supprimer** est confirmé et n'affecte pas les
  repas déjà planifiés (instantanés).

### 4.4 Courses

L'inventaire représente **ce que je possède** ; la liste de courses, **ce qu'il me manque**.
Les deux vues sont reliées par le calcul des besoins (planning − inventaire).

- **À acheter** : liste générée depuis le planning pour une période, agrégation des quantités
  compatibles, déduction du stock (jamais négative), regroupement par rayon, cases à cocher
  persistantes, ajout manuel, avancement des achats, utilisable hors connexion (après phase PWA).
  Exemple : 3 × 150 g de poulet = 450 g ; stock 200 g → acheter 250 g.
- **À la maison** : ingrédients disponibles et quantités ; ajout, modification, suppression.
  Mise à jour manuelle en V1.

#### Planning — règles retenues (vue Semaine, livrée avec la phase 8)

- Semaine du lundi au dimanche ; chaque déjeuner et dîner reçoit une recette (ou reste libre).
- Choisir une recette enregistre un **instantané** des ingrédients d'une portion (préparation,
  dessert, complément de matières grasses éventuel) : modifier la recette ensuite ne change
  pas les repas déjà planifiés.
- Repas fixes (petit-déjeuner, collations) : ajoutés automatiquement chaque jour d'après le
  programme ; seuls les aliments rattachés à un ingrédient ou les fruits au choix comptent
  (l'eau et les aliments « selon la préparation » ne s'achètent pas).
- **Rotation du carnet** (dîner du jour → déjeuner du lendemain, dimanche → samedi) : remplit
  uniquement les créneaux vides, jamais un repas déjà choisi. Déjeuner du dimanche et dîner du
  samedi restent libres.

#### Courses › À acheter — règles retenues (phase 8)

- **Source** : repas de la période (recettes planifiées + repas fixes), jamais une liste figée.
  Recalcul à chaque ouverture : toute modification du planning se répercute.
- **Agrégation** par ingrédient ; quantités additionnées si unité et pesée identiques, sinon
  lignes séparées ; « selon les goûts » sans quantité ; fruits au choix en portions.
- **Achat** : pommes de terre converties du poids cuit au poids cru (× 1,22, validé).
- **Stock** : déduit lorsqu'il est compatible (même unité, même pesée), jamais de quantité
  négative ; une ligne entièrement couverte n'apparaît pas (active quand l'inventaire existera).
- **Affichage** : par rayon, dans l'ordre du magasin ; produits restants d'abord ; kg / L au-delà
  de 1 000 g / ml.
- **Interactions** : un appui sur la ligne coche ou décoche ; progression épinglée en haut ;
  « Masquer les produits pris » ; quantité modifiable (retour au calcul possible) ; produits
  ajoutés à la main (nom, quantité facultative, rayon) ; « Tout décocher » confirmé.
- **Conservation** : coches, quantités modifiées et ajouts manuels sont enregistrés par période
  et survivent au recalcul ; une ligne qui disparaît du calcul perd simplement son état.
- **Période** par défaut : du dimanche (aujourd'hui si dimanche) au samedi suivant ; raccourcis
  « Lundi → dimanche » et « 7 jours dès aujourd'hui » ; 31 jours au plus.
- Si des repas de la période peuvent encore être planifiés avec la rotation, la liste le propose
  (« Compléter le planning »).

### 4.5 Espace personnel

- **Programme alimentaire** (référentiel central) : programme actif, quantités de référence,
  créneaux, repas fixes/variables, portions par catégorie ; PDM6 disponible au premier lancement.
  - Repas affichés dans l'ordre chronologique, avec heure, type (fixe / recette au choix) et
    aliments attendus avec leur quantité (« environ 150 g cru », « 100 g minimum »…).
  - Un repas : ajout, modification (nom, heure, type, ajout automatique au planning),
    suppression avec confirmation (les repas déjà planifiés ne sont pas affectés).
  - Un aliment : modification du libellé, de la quantité, de l'unité, de la nature (fixe,
    environ, minimum, maximum), de la pesée (cru/cuit), du caractère facultatif, d'une remarque ;
    « quantité selon la préparation » possible ; retrait avec confirmation. Rattachement au
    choix : saisie libre, ingrédient de la bibliothèque, ou famille d'équivalences (avec
    éventuellement un aliment de référence).
  - Règle des matières grasses : activation, portions par repas, repas concernés, source par défaut.
  - Toute modification est enregistrée localement et confirmée par un message.
- **Paramètres** : à venir (aucun pour l'instant).
