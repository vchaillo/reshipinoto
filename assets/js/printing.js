import { sharing } from './recipe-share.js?v=compat1';
import {prepareSheet,dismissSheet} from './dialogs.js?v=compat1';
export function setupPrinting({ signal, selectedYield, searchable, normalize, escape, render, current, results, batchTitle }) {
  const dialog = prepareSheet(document.querySelector('#binder'));
  const close=dialog.querySelector('form[method=dialog]');
  if(close)close.onsubmit=event=>{event.preventDefault();dismissSheet(dialog);};
  const list = document.querySelector('#pick-list');
  const search = dialog.querySelector('input[type=search]');
  const submit = document.querySelector('#print-now');
  const sheets = document.querySelector('#sheets');
  const selection = document.querySelector('#print-selection');
  const title = document.querySelector('#binder-title');
  const price = document.querySelector('#include-price');
  const nutrition = document.querySelector('#include-nutrition');
  const selected = new Set();
  const recipes = () => searchable.map(item => item.recipe);
  const visible = () => searchable.filter(item => normalize(search.value).trim().split(/\s+/).every(word => item.text.includes(word)));
  const status = r => r.incomplete ? 'Fiche incomplète' : r.review ? 'À vérifier' : '';

  const size=document.querySelector('#export-size');
  const quantity=document.querySelector('#export-count');
  const sharingPanel=document.querySelector('#recipe-sharing');
  let share,sharingMode=false;
  function showOptions(mode){
    sharingMode=mode;
    dialog.classList?.toggle('sharing',mode);
    submit.hidden=mode;
    document.querySelector('#print-help').hidden=mode;
    if(sharingPanel)sharingPanel.hidden=!mode;
    document.querySelector('#export-title').textContent=mode?'Partager la recette':'Reshipinoto · A4';
    const unit=current()?.yield;
    size.querySelector('span').textContent=unit?(unit.unit==='personne'?'Personnes':'Quantité · '+unit.plural):'Personnes par recette (facultatif)';
    size.hidden=!!current()&&!unit;
    quantity.required=!!unit;
    quantity.value=unit?selectedYield.get(current().id)??unit.base:'';
    if(mode)share??=sharing();
    refresh();
  }
  function output(recipe){
    const amounts=new Map(selectedYield);
    if(dialog.open && quantity.value && recipe.yield && (current()||recipe.yield.unit==='personne')){
      amounts.set(recipe.id,Number(quantity.value));
    }
    return render(recipe,{selectedYield:amounts,showPrice:price.checked,showNutrition:nutrition.checked});
  }
  const minus=document.querySelector('#export-minus'),plus=document.querySelector('#export-plus');
  function step(delta){
    quantity.value=String(Math.max(1,Math.min(100,Number(quantity.value)+delta)));
    refresh();
  }
  if(minus)minus.onclick=()=>step(-1);
  if(plus)plus.onclick=()=>step(1);
  function refresh(){
    count();
    const unit=current()?.yield;
    if(sharingMode&&unit){
      const n=Number(quantity.value);
      document.querySelector('#export-output').textContent=n+' '+(n===1?unit.unit:unit.plural);
      minus.disabled=n<=1;
      plus.disabled=n>=100;
    }
    if(sharingMode)share.refresh(current(),quantity.checkValidity()?output(current()):'');
  }
  quantity.addEventListener('input',refresh);
  for(const input of [price,nutrition])input.addEventListener('change',refresh);
  signal?.addEventListener('abort',()=>share?.reset(),{once:true});
  dialog.onclose=()=>{share?.reset();sharingMode=false;};
  function count() {
    submit.disabled = !selected.size || (quantity.checkValidity && !quantity.checkValidity());
    submit.textContent = sharingMode ? "Imprimer / PDF" : `Imprimer / PDF · ${selected.size} fiche${selected.size > 1 ? 's' : ''}`;
  }
  function draw() {
    const items = visible();
    list.innerHTML = items.map(({recipe:r}) => `<label><input type="checkbox" value="${escape(r.id)}" ${selected.has(r.id) ? 'checked' : ''}>
      <span>${escape(r.name)} <small>${status(r)}</small></span></label>`).join('') || 'Aucune recette trouvée.';
    document.querySelector('#pick-all').textContent = search.value.trim() ? 'Cocher les résultats' : 'Tout sélectionner';
    count();
  }
  document.querySelector('#print-picker')?.addEventListener('click', () => {
    selection.hidden = false;
    title.textContent = batchTitle ? batchTitle() : 'Mes fiches';
    search.value = '';
    selected.clear();
    const filtered = results();
    if (batchTitle || filtered.length < recipes().length) filtered.forEach(({recipe}) => selected.add(recipe.id));
    draw();
    list.scrollTop = 0;
    showOptions(false);
    dialog.showModal();
  });
  search.addEventListener('input', draw);
  list.addEventListener('change', ({target}) => {
    if (target.checked) selected.add(target.value);
    else selected.delete(target.value);
    count();
  });
  document.querySelector('#pick-all').addEventListener('click', () => {
    visible().forEach(({recipe}) => selected.add(recipe.id));
    draw();
  });
  document.querySelector('#pick-none').addEventListener('click', () => { selected.clear(); draw(); });
  // Render the same component as the detail view at a stable desktop width.
  function prepare() {
    const batch = current() ? [current()] : dialog.open
      ? recipes().filter(r => selected.has(r.id)) : results().map(item => item.recipe);
    sheets.innerHTML = batch.map(recipe =>
      `<article><div class="paper-frame"><div class="recipe-view">${output(recipe)}</div></div></article>`
    ).join('');
  }

  function fit() {
    for (const sheet of sheets.children) {
      const frame = sheet.firstElementChild;
      const view = frame.firstElementChild;
      const width = frame.clientWidth;
      const height = frame.clientHeight - 3;
      // Preserve the two columns and photo ratio. Only tighten long pages.
      let layout = 940;
      view.style.width = layout + 'px';
      const fits = () => view.offsetHeight * width <= height * layout;
      view.classList.toggle('dense', false);
      if (!fits()) view.classList.add('dense');
      while (!fits() && layout < 1800) {
        layout += 40;
        view.style.width = layout + 'px';
      }
      view.style.transform = 'scale(' + Math.min(width/layout, height/view.offsetHeight) + ')';
    }
  }

  let preparing = false;
  async function printRecipes(event) {
    if (preparing) return;
    preparing = true;
    const button = event.currentTarget;
    const text = button.textContent;
    button.disabled = true;
    button.textContent = 'Préparation…';
    try {
      prepare();
      // The print event itself cannot await network requests.
      const images = Array.from(sheets.querySelectorAll('img'));
      await Promise.allSettled(images.map(image => image.decode()));
      if (document.fonts) await document.fonts.ready;
      fit();
      if(!signal?.aborted)window.print();
    } finally {
      button.disabled = false;
      button.textContent = text;
      preparing = false;
    }
  }
  submit.addEventListener('click', printRecipes);
  window.addEventListener('beforeprint', () => {
    if(document.getElementById?.('print-output')?.isConnected)return;
    if (!preparing) prepare();
    fit();
  },{signal});
  window.addEventListener('afterprint', () => { sheets.replaceChildren(); },{signal});
  return (mode=false) => {
    selected.clear();
    selected.add(current().id);
    selection.hidden = true;
    title.textContent = current().name;
    dialog.showModal();
    showOptions(mode===true);
  };
}
