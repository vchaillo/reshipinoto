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

La configuration Web est intégrée. Le mode de démonstration est réservé aux tests sans configuration Firebase. Les anciennes envies locales restent distinctes des données du compte. Le panier et les menus restent locaux.

### Accès au catalogue

La base Firestore du site est initialisée. Le site lit les fiches publiées dans `recipes`. L’ancien fichier JSON sert aux tests et reste exclu du déploiement. Retirer une fiche de la galerie ne supprime pas ses versions déjà diffusées ni ses copies privées.

Seul le compte administrateur gère les recettes et le profil. L’icône du profil dans l’en-tête ouvre la connexion Google. L’application vérifie la lecture de system/owner avant de charger le profil et déconnecte les autres comptes. Les règles Firestore protègent les données. Elles ne bloquent pas la création de comptes Firebase Auth. Le carnet et l’import sont réservés au compte administrateur. Les options œufs et produits laitiers se règlent par appareil.

Le régime par défaut s’applique à la galerie et aux suggestions de repas. Les filtres combinent la mention végétarienne et des indices dans les ingrédients et sous-recettes. Ils restent indicatifs.

Pour actualiser les règles depuis le compte administrateur, ouvrir **Mon carnet → Copier les règles Firestore** et les publier dans **Firestore Database → Règles**. Le modèle `firestore.rules` ne contient aucun identifiant réel. Le workflow Firestore vérifie les accès avec des comptes fictifs sur émulateur.

Les allergènes sont déduits des ingrédients, y compris les sous-recettes reconnues. Les mentions ne garantissent pas la composition réelle des produits ni l’absence de traces.
