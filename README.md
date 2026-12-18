# Reshipinoto · レシピノート

[Accueil](https://vchaillo.github.io/reshipinoto/) · [Menu](https://vchaillo.github.io/reshipinoto/menu/) · [Panier](https://vchaillo.github.io/reshipinoto/panier/) · [Saisons](https://vchaillo.github.io/reshipinoto/saisons/) · [Profil](https://vchaillo.github.io/reshipinoto/profil/)

Application monopage en français, hébergée sur GitHub Pages. Le navigateur charge les recettes publiées depuis Firestore. Une fois connecté, le panier et les menus sont enregistrés dans la sous-collection Firestore `users/{uid}/planner`. Un document contient le panier et chaque semaine utilise un document distinct. Les anciennes données locales restent sur leur appareil et ne sont pas importées automatiquement.

## Navigation

Le routeur utilise l’API History. Les pages partagent un en-tête, un pied de page et les modèles HTML de `index.html`. Chaque module de vue expose `mount(signal, navigate)`. À chaque changement de vue, le routeur annule le signal pour libérer les écouteurs et les ressources de la vue précédente.

Les répertoires comme `menu/` et `profil/` contiennent les points d’entrée requis pour les accès directs et les rechargements sur GitHub Pages. Les anciens fichiers HTML restent accessibles et l’adresse est normalisée en conservant les paramètres et les fragments. Pour ajouter une vue, déclarer la route dans `assets/js/router.js`, ajouter son modèle dans `index.html`, puis créer un point d’entrée sur le modèle de `menu/index.html`.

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
| `index.html` | Structure commune et modèles de vue |
| `*/index.html` | Accès directs aux routes |
| `assets/css/` | Thème et mise en page responsive |
| `assets/js/` | Catalogue, portions, découverte, calendrier et exercices |
| `assets/images/` | Une illustration WebP par identifiant de recette |
| `assets/produce/` | Planches de 3 colonnes et 4 rangées pour les produits |
| `data/recipes.json` | Instantané pour les tests locaux |
| `data/produce.js` | Mois de saison et coordonnées des icônes |
| `tests/` | Contrôles de données et simulations des interactions |

## Contenu

Pour ajouter une recette, garder un identifiant unique et stable, puis ajouter son image sous `assets/images/<id>.webp`. Les liens existants utilisent `#recette/<id>`. Le rendement de base sert au calcul des portions. Conserver les statuts de vérification et les sources. Vérifier les ingrédients avant de définir le champ végétarien. Ne publier ni export privé, ni identifiants internes, ni URL temporaire signée.

Le calendrier suit les repères français de l’ADEME complétés par Manger Bouger. Les mois vont de 1 à 12. Chaque icône est définie par le numéro de planche, la colonne et la ligne, tous indexés à partir de zéro.

La page Importer une recette est réservée au compte administrateur. Elle permet de rechercher une recette sur Wikilivres et de simuler un import depuis un lien.

## Publication

GitHub Pages sert la racine de la branche `gh-pages`. Les sources vivent sur `main`. Après avoir validé et poussé les changements sur main, exécuter `npm run deploy` depuis une copie propre de main avec accès en écriture au dépôt. La commande teste la version, prépare uniquement les fichiers publics et pousse un commit sur gh-pages. Elle ne modifie pas la branche de travail. Vérifier ensuite les pages publiques, la recherche et une fiche de recette.

## Dictionnaire culinaire

Les définitions et les variantes se trouvent dans `data/glossary.js`. Les fiches sont accessibles via `dictionnaire/#emincer`. Conserver les noms existants pour préserver les liens. Les liens de préparation ouvrent une définition sur place et les ingrédients à cocher restent indépendants.

## Grocery costs and weekly menus

The French grocery prices workflow refreshes data/market.js on the first of every month at 05:27 UTC. It also runs on changes to the importer and supports manual dispatch. The source is [Open Prices by Open Food Facts](https://huggingface.co/datasets/openfoodfacts/open-prices) under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). The derived market data is shared under the same license. The importer takes a median of store-day medians over 180 days, excluding discounts and requiring at least five samples from three locations. Failed imports leave the deployed snapshot in place.

Maintain normalized quantities in data/costs.js alongside recipe edits. Quantities use grams, millilitres, individual units or cents for miscellaneous costs. Reference rates are illustrative euros per kg, litre or item. Check assumptions for unmeasured ingredients and alternative products. Ingredient costs exclude energy, waste and the cost of buying full packs.

Maintain the editorial component lists in data/groups.js when adding recipes. A meal counts each family once, regardless of the number of dishes. The weekly average excludes empty slots. This is a composition aid, not a nutritional assessment. Menus are stored by Monday date in Firestore. The private basket document includes a separate settings object for dietary options and notebook layout. The demo storage adapter only runs without Firebase.

## Profils et publication

La configuration Web est intégrée. Le mode de démonstration est réservé aux tests sans configuration Firebase. Les anciennes envies locales restent distinctes des données du compte. Une fois connecté, le panier et les menus sont enregistrés dans la sous-collection Firestore `users/{uid}/planner`. Un document contient le panier et chaque semaine utilise un document distinct. Les anciennes données locales restent sur leur appareil et ne sont pas importées automatiquement.

### Accès au catalogue

La base Firestore du site est initialisée. Le site lit les fiches publiées dans `recipes`. L’ancien fichier JSON sert aux tests et reste exclu du déploiement. Retirer une fiche de la galerie ne supprime pas ses versions déjà diffusées ni ses copies privées.

Seul le compte administrateur gère les recettes et le profil. L’icône du profil dans l’en-tête ouvre la connexion Google. L’application vérifie la lecture de system/owner avant de charger le profil et déconnecte les autres comptes. Les règles Firestore protègent les données. Elles ne bloquent pas la création de comptes Firebase Auth. Le carnet et l’import sont réservés au compte administrateur. Les options œufs et produits laitiers se règlent par appareil.

Le régime par défaut s’applique à la galerie et aux suggestions de repas. Les filtres combinent la mention végétarienne et des indices dans les ingrédients et sous-recettes. Ils restent indicatifs.

Pour actualiser les règles depuis le compte administrateur, ouvrir **Mon carnet → Copier les règles Firestore** et les publier dans **Firestore Database → Règles**. Le modèle `firestore.rules` ne contient aucun identifiant réel. Le workflow Firestore vérifie les accès avec des comptes fictifs sur émulateur.

Les allergènes sont déduits des ingrédients, y compris les sous-recettes reconnues. Les mentions ne garantissent pas la composition réelle des produits ni l’absence de traces.
