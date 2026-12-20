// Display strings only. Recipe records, form values and search keys stay in French.
const labels=`Explorer|Explore|Esplora|Explorar
Recettes|Recipes|Ricette|Recetas
Carnet|Book|Ricettario|Recetario
Panier|Basket|Spesa|Cesta
Saisons|Seasons|Stagioni|Temporadas
Profil|Profile|Profilo|Perfil
Mon profil|My profile|Il mio profilo|Mi perfil
Mon carnet|My cookbook|Il mio ricettario|Mi recetario
Mon panier|Shopping list|Lista della spesa|Lista de la compra
Cuisines du monde|World cuisines|Cucine del mondo|Cocinas del mundo
Techniques culinaires|Cooking techniques|Tecniche di cucina|Técnicas de cocina
Dictionnaire culinaire|Culinary dictionary|Dizionario culinario|Diccionario culinario
Fruits et légumes de saison|Seasonal fruit and vegetables|Frutta e verdura di stagione|Frutas y verduras de temporada
Comprendre la nutrition|Understanding nutrition|Capire la nutrizione|Entender la nutrición
Nutrition|Nutrition|Nutrizione|Nutrición
Connexion|Sign in|Accedi|Iniciar sesión
Se déconnecter|Sign out|Esci|Cerrar sesión
Partager l’application|Share the app|Condividi l’app|Compartir la aplicación
Langue|Language|Lingua|Idioma
Clair|Light|Chiaro|Claro
Sombre|Dark|Scuro|Oscuro
Système|System|Sistema|Sistema
Apparence|Appearance|Aspetto|Apariencia
Lien copié|Link copied|Link copiato|Enlace copiado
Une recette au hasard|Random recipe|Ricetta a caso|Receta al azar
Recettes de saison|Seasonal recipes|Ricette di stagione|Recetas de temporada
Toutes les recettes|All recipes|Tutte le ricette|Todas las recetas
On mange quoi ?|What’s cooking?|Cosa mangiamo?|¿Qué comemos?
Les recettes|Recipes|Le ricette|Las recetas
Les collections|Collections|Le raccolte|Las colecciones
Collections|Collections|Raccolte|Colecciones
Créer|Create|Crea|Crear
Recette|Recipe|Ricetta|Receta
Collection|Collection|Raccolta|Colección
Nouvelle recette|New recipe|Nuova ricetta|Nueva receta
Nouvelle collection|New collection|Nuova raccolta|Nueva colección
Créer manuellement|Create manually|Crea a mano|Crear a mano
Fichier|File|File|Archivo
Photo|Photo|Foto|Foto
Préparer la fiche|Prepare recipe|Prepara la ricetta|Preparar la receta
Enregistrer|Save|Salva|Guardar
Fermer|Close|Chiudi|Cerrar
Annuler|Cancel|Annulla|Cancelar
Modifier|Edit|Modifica|Editar
Supprimer|Delete|Elimina|Eliminar
Partager|Share|Condividi|Compartir
Copier|Copy|Copia|Copiar
Imprimer|Print|Stampa|Imprimir
Télécharger|Download|Scarica|Descargar
Filtres|Filters|Filtri|Filtros
Végétarien|Vegetarian|Vegetariano|Vegetariano
Végan|Vegan|Vegano|Vegano
De saison|In season|Di stagione|De temporada
Recette végétarienne|Vegetarian recipe|Ricetta vegetariana|Receta vegetariana
Préparation|Preparation|Preparazione|Preparación
Cuisson|Cooking|Cottura|Cocción
Ingrédients|Ingredients|Ingredienti|Ingredientes
Ajouter au menu|Add to menu|Aggiungi al menu|Añadir al menú
Ajouter au panier|Add to basket|Aggiungi alla spesa|Añadir a la cesta
Cuisiner|Cook|Cucina|Cocinar
Par mois|By month|Per mese|Por mes
Toute l’année|All year|Tutto l’anno|Todo el año
Fruits|Fruit|Frutta|Frutas
Légumes|Vegetables|Verdura|Verduras
Fais tourner le globe et touche un continent.|Spin the globe and tap a continent.|Gira il globo e tocca un continente.|Gira el globo y toca un continente.
Asie|Asia|Asia|Asia
Europe|Europe|Europa|Europa
Afrique|Africa|Africa|África
Amérique du Nord|North America|America del Nord|América del Norte
Amérique du Sud|South America|America del Sud|América del Sur
Océanie|Oceania|Oceania|Oceanía`;

export function localize(language){
  const column=['fr','en','it','es'].indexOf(language);
  const dictionary=new Map(labels.split('\n').map(line=>{
    const row=line.split('|');return [row[0],row[column]];
  }));
  function translate(text){
    const key=text.trim().replace(/\s+/g,' ');
    const value=dictionary.get(key);
    return value?text.replace(text.trim(),()=>value):text;
  }
  function visit(node){
    if(node.nodeType===3){
      const value=translate(node.data);
      if(node.data!==value)node.data=value;
      return;
    }
    if(node.nodeType!==1||node.matches('script,style,svg,textarea,option,[lang=ja],[contenteditable]'))return;
    for(const attr of ['aria-label','title','placeholder']){
      if(node.hasAttribute(attr)){
        const original=node.getAttribute(attr),value=translate(original);
        if(original!==value)node.setAttribute(attr,value);
      }
    }
    for(const child of node.childNodes)visit(child);
  }
  visit(document.body);
  new MutationObserver(records=>{
    for(const record of records){
      for(const node of record.addedNodes)if(node.isConnected&&!node.parentElement?.closest('textarea,option,script,style,[contenteditable]'))visit(node);
    }
  }).observe(document.body,{subtree:true,childList:true});
}
