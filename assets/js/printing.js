import { scaleIngredient } from './portions.js';

export function setupPrinting({ searchable, selectedYield, normalize, escape, inline, current, results }) {
  const dialog = document.querySelector('#binder');
  const list = document.querySelector('#pick-list');
  const search = dialog.querySelector('input');
  const submit = document.querySelector('#print-now');
  const sheets = document.querySelector('#sheets');
  const selected = new Set();
  const recipes = searchable.map(item => item.recipe);
  const visible = () => searchable.filter(item => normalize(search.value).trim().split(/\s+/).every(word => item.text.includes(word)));
  const status = r => r.incomplete ? 'Fiche incomplète' : r.review ? 'À vérifier' : '';

  function count() {
    submit.disabled = !selected.size;
    submit.textContent = `Imprimer / PDF · ${selected.size} fiche${selected.size > 1 ? 's' : ''}`;
  }
  function draw() {
    const items = visible();
    list.innerHTML = items.map(({recipe:r}) => `<label><input type="checkbox" value="${escape(r.id)}" ${selected.has(r.id) ? 'checked' : ''}>
      <span>${escape(r.name)} <small>${status(r)}</small></span></label>`).join('') || 'Aucune recette trouvée.';
    document.querySelector('#pick-all').textContent = search.value.trim() ? 'Cocher les résultats' : 'Tout sélectionner';
    count();
  }
  document.querySelector('#print-picker').addEventListener('click', () => {
    search.value = '';
    selected.clear();
    const filtered = results();
    if (filtered.length < recipes.length) filtered.forEach(({recipe}) => selected.add(recipe.id));
    draw();
    list.scrollTop = 0;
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
  submit.addEventListener('click', () => window.print());

  function page(r) {
    const base = r.yield;
    const amount = selectedYield.get(r.id) ?? base?.base;
    const portions = base ? `${base.estimate ? '≈ ' : ''}${amount} ${amount === 1 ? base.unit : base.plural}` : r.portions;
    function block(title) {
      const lines = r.sections[title];
      if (!lines?.length) return '';
      let number = 0;
      return `<h3>${title}</h3>` + lines.map(({kind,text}) => {
        const value = inline(kind === 'check' && base ? scaleIngredient(text, amount/base.base) : text, false);
        if (kind === 'group') return `<strong>${value}</strong>`;
        const marker = kind === 'step' ? ++number + '.' : kind === 'check' ? '□' : '';
        return `<p><b>${marker}</b>${value}</p>`;
      }).join('');
    }
    return `<article><div class="sheet-content">
      <div class="imprint">Reshipinoto ✳ <span>${escape(r.category)}</span></div>
      <h2>${escape(r.name)}</h2>
      <strong>${escape([portions,status(r)].filter(Boolean).join(' · '))}</strong>
      <div class="columns"><div>${block('Ingrédients')}</div>
      <div>${block('Préparation')}${block('Cuisson')}${block('Notes')}</div></div>
      </div><div class="pencil">Mes notes</div></article>`;
  }
  window.addEventListener('beforeprint', () => {
    const batch = current() ? [current()] : dialog.open ? recipes.filter(r => selected.has(r.id)) : results().map(item => item.recipe);
    sheets.innerHTML = batch.map(page).join('');
    // Measure using physical page dimensions and shrink dense recipes only.
    for (const sheet of sheets.children) {
      const content = sheet.firstElementChild;
      const available = sheet.clientHeight - 2 * parseFloat(getComputedStyle(sheet).paddingTop);
      for (let size = 12; size >= 7; size -= 0.25) {
        content.style.fontSize = size + 'pt';
        if (content.offsetHeight <= available) break;
      }
      sheet.lastElementChild.hidden = content.offsetHeight + 105 > available;
      if (content.offsetHeight > available) content.style.zoom = (available - 2) / content.offsetHeight;
    }
  });
  window.addEventListener('afterprint', () => { sheets.replaceChildren(); });
}
