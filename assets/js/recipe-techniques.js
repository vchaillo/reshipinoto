import {lessons} from '../../data/techniques.js?v=compat1';

export const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('œ','oe').replace(/[^a-z0-9]+/g,' ').trim();
export const slug=lesson=>normalize(lesson.title).replaceAll(' ','-');

// Match instructions, not unrelated mentions in notes or optional serving ideas.
export const patterns={
  'emincer-un-oignon':/\b(?:eminc\w* (?:\w+ ){0,3}oignons?|oignons? eminces?|oignons? (?:rouges? )?en (?:fines )?lamelles)/,
  'ciseler-une-echalote':/\b(?:(?:cisel|hach|eminc)\w* (?:\w+ ){0,3}echalotes?|echalotes? (?:cisel|hach|eminc))/,
  'tailler-une-julienne':/\b(?:julienne|fins batonnets)/,
  'tailler-une-brunoise':/\b(?:brunoise|(?:carotte|celeri|courgette|navet)\w* (?:\w+ ){0,3}petits des)/,
  'preparer-une-mirepoix':/\b(?:mirepoix)/,
  'monder-une-tomate':/\b(?:(?:mond|emond|pel)\w* (?:\w+ ){0,2}tomate|tomates? (?:monde|emonde))/,
  'peler-une-orange-a-vif':/\b(?:(?:pel\w* (?:\w+ ){0,5}a vif|supremes? d orange))/,
  'ciseler-du-basilic-en-chiffonnade':/\b(?:cisel\w* (?:\w+ ){0,2}basilic|basilic cisele)/,
  'decouper-un-poulet-roti':/\b(?:decoup\w* (?:\w+ ){0,2}poulet roti)/,
  'lever-les-filets-d-un-poisson-rond':/\b(?:lev\w* (?:\w+ ){0,2}filets? (?:de |du )?(?:poisson|daurade|dorade|bar|truite))/,
  'desareter-un-filet-de-saumon':/\b(?:desaret|(?:retir|enlev)\w* les aretes)/,
  'retirer-la-peau-d-un-filet':/\b(?:(?:retir|enlev)\w* la peau (?:du |des |de )?(?:filet|saumon|poisson))/,
  'trancher-une-piece-de-boeuf':/\b(?:(?:tranch|decoup)\w* (?:\w+ ){0,2}(?:boeuf|rosbif|roti))/,
  'paner-a-l-anglaise':/\b(?:paner|panure|chapelure (?:puis|apres)|oeufs? battus? .*chapelure)/,
  'faire-suer-des-legumes':/\b(?:faire suer|laiss\w* suer|suer (?:les|l|le))/,
  'blanchir-des-haricots-verts':/\b(?:blanch\w* (?:\w+ ){0,2}haricots verts)/,
  'glacer-des-carottes-a-blanc':/\b(?:glac\w* (?:\w+ ){0,2}carottes?|carottes? glacees?)/,
  'pocher-un-oeuf':/\b(?:poch\w* (?:\w+ ){0,2}oeuf|oeufs? poches?)/,
  'cuire-une-omelette-roulee':/\b(?:omelette roulee)/,
  'braiser-une-viande':/\b(?:brais(?:er|e|ee|age)\b)/,
  'cuire-a-la-vapeur':/\b(?:(?:a la |cuisson |panier )vapeur|cuire (?:\w+ ){0,4}vapeur)/,
  'cuire-un-riz-pilaf':/\b(?:riz pilaf|nacr\w* (?:\w+ ){0,2}riz long)/,
  'preparer-un-fond-brun-de-veau':/\b(?:fond (?:brun |de veau)|jus de veau)/,
  'faire-un-fond-blanc-de-volaille':/\b(?:fond (?:blanc|de volaille)|bouillon de (?:poule|volaille))/,
  'realiser-un-fumet-de-poisson':/\b(?:fumet de poisson)/,
  'composer-un-bouquet-garni':/\b(?:bouquet garni)/,
  'faire-un-roux-blanc-blond-ou-brun':/\b(?:(?:un |le )roux\b|roux (?:blanc|brun|blond))/,
  'reussir-une-bechamel':/\b(?:bechamel)/,
  'lier-un-veloute-de-volaille':/\b(?:veloute de volaille)/,
  'deglacer-et-reduire-un-jus':/\b(?:deglac|decoll\w* les sucs|reduire le jus)/,
  'monter-une-sauce-au-beurre':/\b(?:mont\w* (?:\w+ ){0,3}au beurre|incorpor\w* (?:\w+ ){0,2}beurre froid)/,
  'monter-une-mayonnaise':/\b(?:mayonnaise|monter (?:\w+ ){0,2}a l huile)/,
  'emulsionner-une-vinaigrette':/\b(?:vinaigrette)/,
  'beurrer-et-fariner-un-moule':/\b(?:beurr\w* (?:\w+ ){0,5}moules?|(?:moules?|cercles?) beurres?|chemis\w* (?:\w+ ){0,2}moule)/,
  'foncer-une-pate-a-tarte':/\b(?:fonc(?:er|ez|e) |(?:etal|abaiss|dispos)\w* (?:la )?pate (?:\w+ ){0,3}(?:moule|cercle|tourtiere)|fond de tarte)/,
  'cuire-une-tarte-a-blanc':/\b(?:(?:cuire|cuisson|precuire|precui\w*) (?:\w+ ){0,6}a blanc)/,
  'sabler-une-pate-brisee':/\b(?:sabl(?:er|ez|age) |pate brisee)/,
  'fraiser-une-pate':/\b(?:frais(?:er|ez|age)\b|fraser)/,
  'donner-un-tour-simple-au-feuilletage':/\b(?:tour simple|tourage|tours? de feuilletage)/,
  'faire-une-pate-a-choux':/\b(?:pate a choux|dessech\w* (?:\w+ ){0,2}panade)/,
  'garnir-une-poche-a-douille':/\b(?:poche (?:a |munie |sans )?douille|poch\w* (?:\w+ ){0,2}(?:choux|creme))/,
  'petrir-une-pate-a-pain':/\b(?:petr\w* (?:\w+ ){0,2}(?:pate|pain)|petrissage)/,
  'faconner-une-boule-de-pain':/\b(?:boulage|bouler (?:\w+ ){0,2}paton|faconner (?:\w+ ){0,2}boule de pain)/,
  'clarifier-des-oeufs':/\b(?:separ\w* (?:\w+ ){0,2}(?:blancs?|jaunes?)|clarifi\w* (?:\w+ ){0,2}oeufs?)/,
  'monter-des-blancs-en-neige':/\b(?:blancs? (?:\w+ ){0,4}en neige|mont\w* (?:\w+ ){0,2}blancs?)/,
  'incorporer-des-blancs-sans-les-casser':/\b(?:(?:incorpor|ajout|integr)\w* (?:\w+ ){0,4}blancs? (?:montes?|en neige|battus?)|sans (?:les )?cass\w* les blancs)/,
  'fouetter-une-chantilly':/\b(?:chantilly|creme (?:liquide )?(?:montee|fouettee)|mont\w* (?:\w+ ){0,2}creme)/,
  'cuire-une-creme-anglaise-a-la-nappe':/\b(?:creme anglaise|cuire a la nappe)/,
  'preparer-une-creme-patissiere':/\b(?:creme patissiere)/,
  'reussir-une-ganache-noire':/\b(?:ganache (?:au )?chocolat noir|ganache noire)/,
  'cuire-un-caramel-a-sec':/\b(?:caramel a sec|(?:fondre|caramelis\w*) (?:\w+ ){0,2}sucre a sec)/,
  'hydrater-de-la-gelatine-en-feuilles':/\b(?:gelatine)/,
  'cuire-au-bain-marie':/\b(?:bain marie)/,
  'japon-cuire-le-riz-a-la-casserole':/\b(?:riz japonais|riz a sushi)/,
  'colombie-faconner-des-arepas':/\b(?:arepas?)/,
  'mexique-presser-des-tortillas':/\b(?:masa harina|tortillas de mais maison)/,
  'chine-plisser-des-raviolis-jiaozi':/\b(?:jiaozi|pliss\w* (?:\w+ ){0,3}raviolis)/,
  'inde-abaisser-un-chapati':/\b(?:chapati)/,
  'italie-lier-un-risotto':/\b(?:risotto|mantecatura)/,
  'maroc-rouler-et-cuire-le-couscous':/\b(?:couscoussier|couscous (?:\w+ ){0,2}vapeur)/,
  'liban-lisser-un-houmous':/\b(?:houmous|hummus)/,
  'japon-cuire-les-nouilles-soba':/\bsoba\b/,
  'oceanie-faconner-une-pavlova':/\bpavlova\b/,
  'coree-saisir-un-pajeon':/\b(?:pajeon)/,
};
const staples=/^(fond |bouillon de (?:poule|volaille)|fumet de poisson|bouquet garni|bechamel|pate (?:brisee|a choux)|gelatine|mayonnaise|creme (?:patissiere|anglaise)|vinaigrette|chantilly)/;
const curated={
  'boeuf-bourguignon':['braiser-une-viande'],
  'boeuf-effiloche-a-la-mexicaine':['braiser-une-viande'],
  'blanquette-de-veau':['faire-un-roux-blanc-blond-ou-brun'],
  'entremets-chocolat-clementine':['reussir-une-ganache-noire','fouetter-une-chantilly'],
  'buche-praline-pistache-chocolat':['reussir-une-ganache-noire'],
  'quiche-lorraine':['foncer-une-pate-a-tarte'],
  'gougeres':['faire-une-pate-a-choux'],
  'aioli':['monter-une-mayonnaise'],
  'sauce-madere-annie':['faire-un-roux-blanc-blond-ou-brun'],
  'sauce-madere':['monter-une-sauce-au-beurre'],
  'pate-a-pizza':['petrir-une-pate-a-pain'],
  'pate-brisee':['sabler-une-pate-brisee']
};
export function relatedTechniques(recipe){
  const sections=recipe.sections||{};
  const instructions=[recipe.name,...['Préparation','Cuisson'].flatMap(k=>(sections[k]||[]).map(l=>l.text))].filter(Boolean).map(normalize);
  for(const item of sections.Ingrédients||[]){
    const food=normalize(item.text||'').replace(/^\d+(?: \d+)? (?:g |ml |cl |l |feuilles? )?(?:de |d )?/,'');
    if(staples.test(food))instructions.push(food);
  }
  return lessons.filter(lesson=>{
    const key=slug(lesson);
    return curated[recipe.id]?.includes(key)||instructions.some(line=>patterns[key]?.test(line));
  }).map(lesson=>({title:lesson.title,slug:slug(lesson)}));
}

