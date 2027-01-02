// Restrict cache keys and eviction to this app on the shared GitHub Pages origin.
const root=self.registration.scope;
const prefix='reshipinoto:'+new URL(root).pathname+':';
const version=prefix+'read-55';
const url=path=>new URL(path,root).href;
const sdk=['app','auth','firestore'].map(name=>'https://www.gstatic.com/firebasejs/11.10.0/firebase-'+name+'.js');
const files=[
  "assets/images/pates-au-gorgonzola.webp",
  "assets/images/egg-poches.webp",
  "assets/images/egg-mollets.webp",
  "assets/images/egg-coque.webp",
  "assets/images/egg-durs.webp",
  "assets/images/egg-plat.webp",
  "assets/images/egg-brouilles.webp",
  "assets/images/egg-omelette.webp",

  "assets/images/draft-chutney-oignons.webp",
  "assets/images/draft-celeri-remoulade.webp",
  "assets/images/draft-potatoes.webp",
  "assets/images/draft-concombres-yaourt-grecque.webp",
  "assets/images/draft-guacamole.webp",
  "assets/images/draft-chili-con-carne.webp",
  "assets/images/draft-fajitas.webp",
  "assets/images/draft-burritos.webp",
  "assets/images/draft-cabillaud-beurre-blanc.webp",
  "assets/images/draft-poulet-creme-champignons-lardons.webp",
  "assets/images/draft-glace-pistache.webp",
  "assets/images/draft-veloute-potimarron.webp",
  "assets/images/draft-puree-pommes-de-terre.webp",

  "assets/images/gateau-roule-de-maman-chocolat.webp",
  "assets/images/ecorces-orange-confites.webp",
  "assets/images/quartiers-mandarines-confits.webp",
  "assets/images/croquetas-jambon-fromage.webp",
  "assets/images/croquetas-fromage.webp",
  "assets/images/beignets-cheddar-jalapeno.webp",
  "assets/images/genoise.webp",

  "courses/index.html","assets/js/public-cart.js",
  "admin/index.html","assets/js/admin.js",
  "apprendre/index.html","assets/js/school.js","assets/js/awards.js","data/course.js",
  "assets/css/experience.css",
  "connexion/index.html","assets/js/recipe-techniques.js",
  "assets/images/okonomiyaki.webp",
  "monde/index.html","assets/js/world.js",
  "techniques/index.html","assets/css/techniques.css","assets/js/techniques.js","data/techniques.js","assets/js/technique-art.js",
  "assets/app-192.png",
  "assets/app-512.png",
  "assets/app.svg",
  "assets/css/book.css",
  "assets/css/chefs.css",
  "assets/css/cooking.css",
  "assets/css/dock.css",
  "assets/css/exports.css",
  "assets/css/ideas.css",
  "assets/css/menu.css",
  "assets/css/navigation.css",
  "assets/css/notebook.css",
  "assets/css/planner.css",
  "assets/css/print.css",
  "assets/css/seasonal.css",
  "assets/css/shopping.css",
  "assets/css/styles.css",
  "assets/images/aioli.webp",
  "assets/images/beef-wellington-classique.webp",
  "assets/images/beef-wellington-noel.webp",
  "assets/images/blanquette-de-veau.webp",
  "assets/images/blinis-avocat-citron-aneth.webp",
  "assets/images/blinis-saumon-citron-aneth.webp",
  "assets/images/boeuf-bourguignon.webp",
  "assets/images/boeuf-effiloche-a-la-mexicaine.webp",
  "assets/images/buche-grand-marnier.webp",
  "assets/images/buche-praline-pistache-chocolat.webp",
  "assets/images/bugnes-de-mamie.webp",
  "assets/images/cake-aux-olives-et-au-jambon.webp",
  "assets/images/cake-chorizo-feta.webp",
  "assets/images/cake-citron-pavot.webp",
  "assets/images/carrot-cake.webp",
  "assets/images/coleslaw.webp",
  "assets/images/cookies-au-chocolat.webp",
  "assets/images/couscous-boulettes.webp",
  "assets/images/creme-vichyssoise.webp",
  "assets/images/cremes-brulees.webp",
  "assets/images/crostinis-au-boeuf-et-aux-olives.webp",
  "assets/images/el-pebre.webp",
  "assets/images/empanadas-chorizo.webp",
  "assets/images/entremets-chocolat-clementine.webp",
  "assets/images/filets-de-cabillaud-a-la-moutarde.webp",
  "assets/images/fondant-au-chocolat.webp",
  "assets/images/fondue-savoyarde.webp",
  "assets/images/gaspacho-de-pasteque.webp",
  "assets/images/gateau-au-yaourt.webp",
  "assets/images/gateau-banane-noisette.webp",
  "assets/images/gateau-michoko-petits-beurres.webp",
  "assets/images/gateau-roule-de-maman.webp",
  "assets/images/gougeres.webp",
  "assets/images/gratin-dauphinois.webp",
  "assets/images/houmous.webp",
  "assets/images/huevos-rancheros.webp",
  "assets/images/labne-poires-miel-zaatar.webp",
  "assets/images/lemon-curd-creme-au-citron.webp",
  "assets/images/marinade-mexicaine.webp",
  "assets/images/mayonnaise.webp",
  "assets/images/melange-d-epices-fajitas.webp",
  "assets/images/melange-depices-guacamole.webp",
  "assets/images/muffins-chorizo-parmesan.webp",
  "assets/images/muffins-schoko-bons.webp",
  "assets/images/oeufs-cocotte.webp",
  "assets/images/oeufs-meurette.webp",
  "assets/images/oeufs-mimosa.webp",
  "assets/images/oignons-rouges-confits.webp",
  "assets/images/pain-de-poisson.webp",
  "assets/images/pasta-al-ragu.webp",
  "assets/images/pasta-alla-carbonara.webp",
  "assets/images/pate-a-blinis.webp",
  "assets/images/pate-a-choux.webp",
  "assets/images/pate-a-crepes.webp",
  "assets/images/pate-a-pizza.webp",
  "assets/images/pate-brisee.webp",
  "assets/images/pate-galettes-sarrasin.webp",
  "assets/images/pirouette-cacahuete.webp",
  "assets/images/poulet-basquaise-a-l-huile-de-chorizo.webp",
  "assets/images/praline-pistache.webp",
  "assets/images/quiche-lorraine.webp",
  "assets/images/ravioli-tomates-poivrons-epinards.webp",
  "assets/images/recipe-notebook.webp",
  "assets/images/risotto.webp",
  "assets/images/rougail-saucisses.webp",
  "assets/images/rumstecks-flambes-au-poivre.webp",
  "assets/images/salade-folle-aux-lardons.webp",
  "assets/images/salmorejo.webp",
  "assets/images/sauce-burger.webp",
  "assets/images/sauce-gravy.webp",
  "assets/images/sauce-madere.webp",
  "assets/images/sauce-madere-annie.webp",
  "assets/images/coquilles-saint-jacques-gratinees.webp",
  "assets/images/verrines-courgettes-tomates-confites-fromage-frais.webp",
  "data/editions.json",
  "assets/images/sauce-ranchero.webp",
  "assets/images/sauce-yaourt-tahini.webp",
  "assets/images/saumon-gravlax.webp",
  "assets/images/semoule-aux-herbes.webp",
  "assets/images/shepherd-s-pie.webp",
  "assets/images/sofrito.webp",
  "assets/images/soupe-de-courgettes.webp",
  "assets/images/soupe-froide-aux-poivrons-et-chevre.webp",
  "assets/images/tarte-au-sucre.webp",
  "assets/images/tarte-aux-noix.webp",
  "assets/images/tarte-chocolat-poire-frangipane.webp",
  "assets/images/tarte-soleil.webp",
  "assets/images/tarte-tatin.webp",
  "assets/images/tchoutchouka-aux-oeufs.webp",
  "assets/images/variantes-risotto.webp",
  "assets/images/veloute-de-potimarron.webp",
  "assets/images/welsh-rarebit.webp",
  "assets/js/account.js",
  "assets/js/draft-edition.js",
  "assets/js/missing-photos.js",
  "assets/js/allergens.js",
  "assets/js/app.js",
  "assets/js/balance.js",
  "assets/js/basket-store.js",
  "assets/js/budget.js",
  "assets/js/carousel.js",
  "assets/js/cart.js",
  "assets/js/catalog.js",
  "assets/js/chefs.js",
  "assets/js/collections.js",
  "assets/js/cooking.js",
  "assets/js/dialogs.js",
  "assets/js/dictionary.js",
  "assets/js/diet.js",
  "assets/js/dock.js","assets/js/languages.js",
  "assets/js/editor.js",
  "assets/js/estimates.js",
  "assets/js/exports.js",
  "assets/js/filters.js",
  "assets/js/search-control.js",
  "assets/js/global-search.js",
  "assets/js/firebase-config.js",
  "assets/js/glossary.js",
  "assets/js/groceries.js",
  "assets/js/ideas.js",
  "assets/js/import-demo.js",
  "assets/js/ink.js",
  "assets/js/learn.js",
  "assets/js/local-recipes.js",
  "assets/js/meal-menu.js",
  "assets/js/meal-picker.js",
  "assets/js/missing.js",
  "assets/js/navigation.js",
  "assets/js/notebook.js",
  "assets/js/nutrition.js",
  "assets/js/offline.js",
  "assets/js/plan.js",
  "assets/js/portions.js",
  "assets/js/preferences.js",
  "assets/js/prep.js",
  "assets/js/printing.js",
  "assets/js/profile.js",
  "assets/js/recipe-calendar.js",
  "assets/js/recipe-share.js",
  "assets/js/recipe-view.js",
  "assets/js/variants.js",
  "assets/js/router.js",
  "assets/js/screen.js",
  "assets/js/seasons.js",
  "assets/js/shopping.js",
  "assets/js/single-meal.js",
  "assets/js/studio.js",
  "assets/js/theme.js",
  "assets/js/startup.js",
  "assets/js/week.js",
  "assets/mark.svg",
  "assets/produce/0.webp",
  "assets/produce/1.webp",
  "assets/produce/2.webp",
  "assets/produce/3.webp",
  "assets/produce/4.webp",
  "assets/produce/5.webp",
  "assets/site.webmanifest",
  "data/costs.js",
  "data/glossary.js",
  "data/groups.js",
  "data/market.js",
  "data/produce.js",
  "index.html",
  "importer/index.html",
  "nutrition/index.html",
  "etiquettes/index.html",
  "profil/index.html",
  "panier/index.html",
  "assiette/index.html",
  "menu/index.html",
  "dictionnaire/index.html",
  "carnet/index.html",
  "saisons/index.html",
  "nutriments/index.html"
];
const core=files.filter(path=>!path.endsWith('.webp'));
const pictures=files.filter(path=>path.endsWith('.webp'));
const known=new Set(files.map(url).concat(sdk));
const complete=url('__offline_complete__');
async function fill(cache,paths){
  const queue=paths.slice();
  let errors=0;
  async function worker(){
    while(queue.length){
      const key=url(queue.pop());
      try{
        if(await cache.match(key))continue;
        const response=await fetch(key,{cache:'reload',credentials:'same-origin'});
        if(!response.ok||response.redirected)throw Error(key);
        await cache.put(key,response);
      }catch{errors++;}
    }
  }
  await Promise.all(Array.from({length:6},worker));
  return errors;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  if(await fill(cache,core))throw Error('Missing application files');
  if(!await fill(cache,[...sdk,...pictures]))await cache.put(complete,new Response('ok'));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name);
  await self.clients.claim();
})()));
let retry;
self.addEventListener('message',event=>{
  if(event.data!=='offline-status')return;
  event.waitUntil((async()=>{
    const cache=await caches.open(version);
    if(!await cache.match(complete)&&self.navigator.onLine){
      retry??=fill(cache,[...core,...sdk,...pictures]).finally(()=>{retry=null;});
      if(!await retry)await cache.put(complete,new Response('ok'));
    }
    event.source.postMessage({type:'offline-ready',partial:!await cache.match(complete)});
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const target=new URL(request.url);
  target.search='';target.hash='';
  if(target.href.startsWith(root)&&target.pathname.endsWith('/'))target.pathname+='index.html';
  const key=target.href;
  if(!known.has(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const saved=await cache.match(key);
    if(saved&&(sdk.includes(key)||key.endsWith('.webp')))return saved;
    try{
      const response=await fetch(request);
      if(!response.ok||response.redirected)return saved||response;
      try{await cache.put(key,response.clone());}catch{}
      return response;
    }catch(error){
      if(saved)return saved;
      throw error;
    }
  })());
});

