# Déploiement et installation sur téléphone (phase 10)

PlanRecipe est une application **statique** : Vercel ne sert que le code (HTML, JS, images).
Les données (programme modifié, recettes, planning, coches de courses) restent **dans le
navigateur de chaque appareil** (IndexedDB) et ne sont jamais envoyées à Vercel ni ailleurs.

> ⚠️ Rien n'est publié tant que le Product Owner n'a pas validé et effectué les étapes 1 à 3.

## 1. Dépôt GitHub privé

1. Sur github.com : **New repository** → nom `planrecipe` → **Private** → sans README.
2. Dans le dossier du projet :

   ```bash
   git remote add origin https://github.com/<votre-compte>/planrecipe.git
   git push -u origin main
   ```

## 2. Projet Vercel

1. vercel.com → **Add New… → Project** → importer le dépôt privé (autoriser l'accès GitHub
   à ce seul dépôt).
2. Les réglages sont lus dans `vercel.json` (Vite, `npm run build`, dossier `dist`).
3. **Avant le premier déploiement**, dans _Settings → Environment Variables_ :
   `ACCESS_PASSWORD` = un mot de passe long (≥ 16 caractères, gestionnaire de mots de passe),
   pour les environnements _Production_ et _Preview_.
4. Déployer. Sans `ACCESS_PASSWORD`, le site répond « Protection d'accès non configurée »
   (fermé par défaut).

> Correctif : `vercel.json` était un JSON invalide (`\.` non échappé dans une regex de
> `headers` → « Invalid vercel.json file provided »). Les points s'écrivent `\\.`.
> Vérifier avec `node -e "require('./vercel.json')"` avant de pousser.

## 3. Protection d'accès

- `middleware.ts` (Vercel Routing Middleware) → `deploy/access-gate.ts`. Toute requête sans
  cookie valide est redirigée vers `/__acces` (page de mot de passe).
- Après connexion : cookie `HttpOnly; Secure; SameSite=Lax` valable 400 jours, contenant une
  empreinte SHA-256 du mot de passe (jamais le mot de passe). **Changer `ACCESS_PASSWORD`
  puis redéployer déconnecte tous les appareils.**
- Les icônes (`/icons/*`, `favicon.svg`) restent publiques : iOS les télécharge sans cookie.
- Le site n'est pas indexé (`robots.txt`, `X-Robots-Tag`, balise `robots`).
- Limites, acceptables pour un usage personnel : un seul mot de passe, pas de limitation du
  nombre d'essais (seulement une pause d'une seconde après un échec), pas de comptes.
- Une fois l'application en cache, elle s'ouvre hors connexion **sans** redemander le mot de
  passe : c'est voulu (usage au supermarché). Si le cookie expire (400 jours ou changement de
  mot de passe), l'app continue de fonctionner mais ne se met plus à jour : ouvrir
  `https://<votre-domaine>/__acces` pour se reconnecter.

## 4. Installation sur le téléphone

**iPhone (Safari obligatoire)** : ouvrir l'adresse → mot de passe → bouton Partager →
**Sur l'écran d'accueil**. Ouvrir ensuite PlanRecipe **depuis l'icône** : sur iOS, l'app
installée et Safari ont des données séparées. Il peut être nécessaire de ressaisir le mot de
passe au premier lancement de l'app installée.

**Android (Chrome)** : ouvrir l'adresse → mot de passe → menu ⋮ → **Installer l'application**.

Pour que tout soit disponible hors connexion, ouvrir l'app une première fois en ligne et
attendre quelques secondes (le service worker télécharge l'ensemble des fichiers, ~1,4 Mo).

## 5. Données locales et mises à jour

- Une mise à jour du code ne touche jamais IndexedDB. Quand une nouvelle version est
  téléchargée, un bandeau propose **Mettre à jour** ; rien n'est rechargé sans votre accord.
- Les évolutions de structure passent par `DB_VERSION` + migrations (jamais de suppression de
  base) ; les seeds n'écrasent jamais une donnée modifiée (`insertMissing`,
  `updateIfUnmodified`).
- L'app demande au navigateur un **stockage persistant** (`navigator.storage.persist()`).
- **Sauvegarde** : Espace personnel → _Mes données_ → **Exporter mes données** (fichier JSON).
  Sur téléphone, le fichier passe par le menu de partage (Fichiers, iCloud Drive, Drive…).
  **Importer une sauvegarde** remplace toutes les données de l'appareil (double confirmation,
  opération atomique). C'est aussi le moyen de transférer les données du PC vers le téléphone.
- Désinstaller l'app ou effacer les données du site supprime les données : exporter avant.

## 6. Audit des données de démarrage (2026-11-28)

Fichiers vérifiés : `src/data/seeds/*`, `src/assets/recipes/*`, `docs/reference/*`, ainsi que
l'historique git (aucun PDF ni document personnel n'y a jamais été ajouté).

- ✅ Aucune donnée identifiante : pas de nom, prénom, téléphone, e-mail, adresse, date de
  naissance, ni nom ou coordonnées du diététicien.
- ✅ Aucune mesure corporelle (poids, taille, IMC) ni pathologie, traitement ou diagnostic.
- ℹ️ Contenu lié à la santé, non identifiant, présent dans l'application publiée :
  - le programme « PDM6 », décrit comme _programme de prise de masse établi par le
    diététicien_ (portions, horaires, gainer) ;
  - les recommandations du carnet (eau, poisson, « se peser au maximum une fois par
    semaine »…) ;
  - les 6 recettes du carnet et leurs photos.

  Ce contenu fait partie du code : il est visible par toute personne qui connaît le mot de
  passe, et par quiconque a accès au dépôt privé. **Décision du Product Owner** : le
  conserver tel quel (recommandé avec la protection d'accès) ou le neutraliser avant
  publication.

- ✅ **Décision du Product Owner (2026-11-28)** : conserver le programme PDM6 anonymisé et les
  recettes de référence pour un usage personnel ; exclure les documents originaux (PDF du
  carnet, jamais versionnés) et tout contenu dont les droits de diffusion ne sont pas établis.
  Les photos des recettes (fournies par le PO, provenance non documentée) restent à confirmer.

- ℹ️ L'auteur des commits (nom et e-mail git) figure dans l'historique du dépôt privé, pas dans
  l'application publiée.

## 7. Vérifier localement le build PWA

```bash
npm run build
npm run preview   # http://localhost:4173 — service worker actif
```

Le service worker n'est pas actif avec `npm run dev`. Après un test avec `preview`, le
désinscrire (DevTools → Application → Service workers) pour ne pas servir une ancienne version
sur le même port.
