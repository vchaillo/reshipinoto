

export async function mount(signal,navigate) {
const get = id => document.getElementById(id);
const controls = [...document.querySelectorAll('article input, article select')];
const format = value => value.toLocaleString('fr-FR',{maximumFractionDigits:2});
function update(){
  const values = controls.map(el=>el.value);
  if(get('total')){
    const parts = values.map((value,i)=>value*[4,4,9][i]);
    controls.forEach((el,i)=>el.previousElementSibling.textContent=el.value+' g');
    const total = parts.reduce((a,b)=>a+b,0);
    get('total').textContent = total+' kcal';
    get('bar').innerHTML = parts.map(n=>'<span style="width:'+100*n/(total||1)+'%"></span>').join('');
    get('formula').textContent = parts.join(' + ')+' kcal';
  }
  if(get('meal'))get('meal').textContent = values.join(' · ')+' — avec un filet d’huile d’olive, du citron et un verre d’eau.';
  if(get('grams')){
    get('grams').textContent=values[0]+' g';
    get('labelRows').innerHTML=Object.entries({'Énergie':450,'Matières grasses':18,'dont saturées':6,'Glucides':63,'dont sucres':20,'Fibres':4,'Protéines':7,'Sel':0.6}).map(([name,value],i)=>{
      const unit=i?' g':' kcal';
      return '<tr><th scope="row">'+name+'</th><td>'+format(value)+unit+'</td><td>'+format(value*values[0]/100)+unit+'</td></tr>';
    }).join('');
  }
}
controls.forEach(el=>el.addEventListener('input',update));
update();
const guides=[
 ['Énergie et satiété','Deux collations, un même chiffre ?','Une pomme et une petite portion de biscuits peuvent apporter une énergie comparable. Leur volume, leur teneur en eau et en fibres diffèrent. Observe ce qui te rassasie et combien de temps, en tenant compte du reste de ton repas.',
  'Lire le calcul','Chaque gramme de lipides apporte environ 9 kcal, contre 4 pour les glucides ou les protéines. Cela renseigne sur l’énergie, pas sur la qualité des matières grasses. Pour interpréter une étiquette, regarde aussi les fibres et le sel.',
  'Que représentent 10 g de lipides ?','90 kcal','40 kcal','10 × 9 donnent 90 kcal. Ce calcul ne donne pas la valeur énergétique totale du plat.'],
 ['Fibres et micronutriments','Ce que les trois compteurs ne montrent pas','Les fibres participent au transit. Les lentilles en apportent avec des protéines végétales. Remplace une partie du riz par des lentilles et ajoute une tomate ou des herbes pour varier les textures.',
  'Des associations utiles','Le fer participe au transport de l’oxygène. La vitamine C aide à absorber le fer des végétaux. Essaie une salade de lentilles au poivron cru et au citron. Pour le calcium, pense aussi aux produits laitiers et vérifie les teneurs si tu choisis une boisson végétale enrichie.',
  'Comment enrichir du riz en fibres ?','Ajouter de l’huile','Ajouter des pois chiches','Les pois chiches apportent des fibres. L’huile apporte des lipides.'],
 ['Des repères pour la semaine','Changer un ingrédient à la fois','Pour les adultes, les repères français proposent au moins cinq portions de fruits et légumes par jour, des légumes secs au moins deux fois par semaine et un féculent complet au moins une fois par jour. Pars de ce que tu manges déjà.',
  'Trois idées de menus','Lundi, prépare des lentilles aux carottes avec du pain complet. Mercredi, assemble des pois chiches, du concombre et une sauce au yaourt. Vendredi, sers du poisson avec du riz complet et des légumes rôtis. Complète selon tes goûts et ton appétit.',
  'Les lentilles et les pois chiches appartiennent à quelle famille ?','Les légumes secs','Les céréales','Les légumineuses comme les haricots secs, les pois chiches et les lentilles apportent notamment des fibres.'],
 ['Comparer deux produits','Commencer par la même unité','Pour comparer deux pains, utilise les valeurs pour 100 g. Si le premier contient 1,2 g de sel et le second 0,9 g, le second apporte 0,3 g de moins pour 100 g. Pour une tranche de 50 g, l’écart est de 0,15 g.',
  'Interpréter le Nutri-Score','Le score synthétise plusieurs caractéristiques nutritionnelles pour 100 g ou 100 ml. Compare surtout des produits qui ont le même usage. Regarde ensuite la liste des ingrédients, les allergènes et la quantité que tu prévois de servir.',
  'Quel chiffre comparer entre deux paquets de tailles différentes ?','Le total du paquet','La valeur pour 100 g','La base commune permet de comparer. La portion permet ensuite d’estimer ce que tu consommes.']
];
const index=['nutrition','nutriments','assiette','etiquettes'].indexOf(location.pathname.split('/').filter(Boolean).at(-1));
if(index>=0){
  const [title,first,copy,second,detail,question,a,b,answer]=guides[index];
  const section=document.createElement('section');
  section.className='nutri-extra';
  section.innerHTML=`<small>En pratique · 0${index+1}</small><h2>${title}</h2>
    <details open><summary>${first}</summary><p>${copy}</p></details>
    <details><summary>${second}</summary><p>${detail}</p></details>
    <div><h3>${question}</h3><button class="filter">${a}</button> <button class="filter">${b}</button><p role="status"></p></div>
    <a target="_blank" rel="noopener" href="https://www.mangerbouger.fr/manger-mieux">Les conseils de Manger Bouger ↗</a>`;
  section.querySelectorAll('button').forEach((button,j)=>button.onclick=()=>{
    section.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    section.querySelector('[role=status]').textContent=(j===index%2?'Exact ! ':'À revoir. ')+answer;
  });
  document.querySelector('.nutrition-guide .next').before(section);
}
}
