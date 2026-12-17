# Reshipinoto · レシピノート

[Carnet](https://vchaillo.github.io/reshipinoto/) · [Rechercher des recettes](https://vchaillo.github.io/reshipinoto/idees.html) · [Saisons](https://vchaillo.github.io/reshipinoto/saisons.html) · [Nutrition](https://vchaillo.github.io/reshipinoto/nutrition.html)

Site statique en français. Le navigateur charge les fiches publiques depuis un instantané JSON. Aucune clé Notion ni synchronisation en arrière-plan.

## Développement

Depuis la racine du dépôt, avec Node.js 22.12 ou plus récent, npm, Git et Python 3.

```sh
npm test
npm start
```

Ouvrir http://127.0.0.1:8000. Aucun paquet à installer. Les modules et les requêtes JSON nécessitent un serveur HTTP.

## Organisation

| Chemin | Responsabilité |
| --- | --- |
| `*.html` | Points d’entrée publics et navigation |
| `assets/css/` | Thème et mise en page responsive |
| `assets/js/` | Catalogue, portions, découverte, calendrier et exercices |
| `assets/images/` | Une illustration WebP par identifiant de recette |
| `assets/produce/` | Planches de 3 colonnes et 4 rangées pour les produits |
| `data/recipes.json` | Données publiques des recettes |
| `data/produce.js` | Mois de saison et coordonnées des icônes |
| `tests/` | Contrôles de données et simulations des interactions |

## Contenu

Pour ajouter une recette, garder un identifiant unique et stable, puis ajouter son image sous `assets/images/<id>.webp`. Les liens existants utilisent `#recette/<id>`. Le rendement de base sert au calcul des portions. Conserver les statuts de vérification et les sources. Vérifier les ingrédients avant de définir le champ végétarien. Ne publier ni export privé, ni identifiants internes, ni URL temporaire signée.

Le calendrier suit les repères français de l’ADEME complétés par Manger Bouger. Les mois vont de 1 à 12. Chaque icône est définie par le numéro de planche, la colonne et la ligne, tous indexés à partir de zéro.

La liste Découvrir conserve les envies, les liens, les notes et les fiches du carnet local dans ce navigateur. La recherche interroge Wikilivres en français via MediaWiki et propose une recherche Google par site. Les brouillons restent dans le stockage local du navigateur sous `reshipinoto.ideas.v1`. Les exports JSON permettent de les reprendre avant publication manuelle. Effacer les données du site supprime les brouillons locaux. Les polices sont chargées depuis Google Fonts.

## Publication

GitHub Pages sert la racine de la branche `gh-pages`. Les sources vivent sur `main`. Après avoir validé et poussé les changements sur main, exécuter `npm run deploy` depuis une copie propre de main avec accès en écriture au dépôt. La commande teste la version, prépare uniquement les fichiers publics et pousse un commit sur gh-pages. Elle ne modifie pas la branche de travail. Vérifier ensuite les pages publiques, la recherche et une fiche de recette.

## Dictionnaire culinaire

Les définitions et les variantes se trouvent dans `data/glossary.js`. Les fiches sont accessibles via `dictionnaire.html#emincer`. Conserver les noms existants pour préserver les liens. Les liens de préparation ouvrent une définition sur place et les ingrédients à cocher restent indépendants.

## Grocery costs and weekly menus

The French grocery prices workflow refreshes data/market.js on the first of every month at 05:27 UTC. It also runs on changes to the importer and supports manual dispatch. The source is [Open Prices by Open Food Facts](https://huggingface.co/datasets/openfoodfacts/open-prices) under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). The derived market data is shared under the same license. The importer takes a median of store-day medians over 180 days, excluding discounts and requiring at least five samples from three locations. Failed imports leave the deployed snapshot in place.

Maintain normalized quantities in data/costs.js alongside recipe edits. Quantities use grams, millilitres, individual units or cents for miscellaneous costs. Reference rates are illustrative euros per kg, litre or item. Check assumptions for unmeasured ingredients and alternative products. Ingredient costs exclude energy, waste and the cost of buying full packs.

Maintain the editorial component lists in data/groups.js when adding recipes. A meal counts each family once, regardless of the number of dishes. The weekly average excludes empty slots. This is a composition aid, not a nutritional assessment. Menus stay in localStorage by Monday date.

## Profils et publication

La démo de profil modifie uniquement le navigateur actif. Les anciennes envies locales restent distinctes des données du compte. Le panier et les menus restent locaux.

### Activer Firebase

1. Dans la [console Firebase](https://console.firebase.google.com/), créer un projet et enregistrer une application Web. Conserver la configuration publique Web. Ne jamais déposer de compte de service dans le dépôt.
2. Activer Google dans Authentication et ajouter le domaine autorisé `vchaillo.github.io`. Créer la base Cloud Firestore Standard `(default)` en mode production.
3. Publier [firestore.rules](firestore.rules) avec son identifiant provisoire. Les utilisateurs peuvent alors lire les recettes publiées et gérer leur propre profil. Les opérations éditoriales restent désactivées.
4. Remplacer la valeur null dans [firebase-config.js](assets/js/firebase-config.js) par la configuration Web. Faire le premier démarrage sur une copie locale avec `npm start` et autoriser temporairement `localhost` dans Authentication pour éviter une galerie vide sur Pages.
5. Se connecter avec Google et relever son UID Firebase dans Profil ou Authentication. Dans les règles Firestore, remplacer `REMPLACER_PAR_MON_UID` par cet UID exact et publier. Fermer puis rouvrir le profil. Le test de lecture de `system/catalog` détermine si les commandes de gestion sont disponibles. La protection des données repose sur les règles Firestore.
6. Cliquer sur « Importer les 86 recettes ». Le lot atomique initialise une base vide avec les identifiants historiques, les crédits de chef et un propriétaire unique. Il laisse 8 fiches incomplètes et 12 à vérifier. Un marqueur empêche une deuxième initialisation. Contrôler les 66 fiches publiques depuis une fenêtre privée, puis déployer les fichiers configurés. Retirer localhost si inutile.
7. Après migration, retirer l’instantané public `data/recipes.json` de la publication Pages et adapter les vérifications liées au jeu de données initial. Les anciennes versions du dépôt et les images déjà diffusées peuvent demeurer accessibles. La dépublication retire une fiche des futures lectures publiques dans Firestore. Elle ne révoque pas les copies existantes.

Dans « Rechercher des recettes », le propriétaire retrouve les statuts à rechercher, à tester, à peaufiner, incomplète, à vérifier, privée et publiée. Un titre de groupe commence par `## ` dans l’éditeur. Pour les nouvelles fiches, les prix et les repères nutritionnels nécessitent des données complémentaires.
