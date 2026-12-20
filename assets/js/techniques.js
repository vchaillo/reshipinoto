import {lessons} from '../../data/techniques.js';
import {plate} from './technique-art.js';
import {icon} from './ink.js';
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('œ','oe').replace(/[^a-z0-9]+/g,' ').trim();
const topics=['Toutes',...new Set(lessons.map(l=>l.group))];
const entries=lessons.map(l=>({...l,slug:normalize(l.title).replaceAll(' ','-'),
  search:normalize([l.title,l.kit,l.group,...l.steps.map(s=>s.body)].join(' '))}));
const covers=['sticks','breast','pan','roast','corner','peak','rice'];
export function mount(signal){
  const get=id=>document.getElementById('tech-'+id);
  const search=get('search'),list=get('list'),topicsBar=get('topics'),reader=get('reader'),library=get('library');
  let topic=0,fromList=false,offset=0,source;
  topicsBar.innerHTML=topics.map((name,i)=>`<button data-topic="${i}">${name}</button>`).join('');
  function draw(){
    const words=normalize(search.value).split(' ');
    const rows=entries.filter(l=>(!topic||l.group===topics[topic])&&words.every(w=>l.search.includes(w)));
    get('count').textContent=rows.length?rows.length+(rows.length===1?' fiche illustrée':' fiches illustrées'):'Aucune fiche trouvée.';
    Array.from(topicsBar.children).forEach((el,i)=>el.setAttribute('aria-pressed',i===topic));
    list.innerHTML=topics.slice(1).map((name,i)=>{
      const set=rows.filter(l=>l.group===name);
      if(!set.length)return '';
      return `<section class="tone-${i}"><h2>${name}</h2><div>`+set.map((l,n)=>
        `<a href="techniques/#${l.slug}" data-slug="${l.slug}">${plate(!n&&!search.value?covers[i]:l.steps[1].image)}<span>${l.title}<small>${l.steps.length} étapes</small></span>${icon('next')}</a>`).join('')+'</div></section>';
    }).join('')||'<button type="button">Voir toutes les techniques</button>';
  }
  search.oninput=draw;
  topicsBar.onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    topic=Number(button.dataset.topic);
    draw();
    button.scrollIntoView({block:'nearest',inline:'nearest'});
  };
  list.onclick=e=>{
    if(e.target.closest('button')){
      topic=0;search.value='';topicsBar.scrollLeft=0;draw();search.focus();return;
    }
    const a=e.target.closest('a');
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    offset=window.scrollY;
    source=a;
    fromList=true;
    history.pushState(null,'',a.href);
    openHash();
  };
  function openHash(){
    const entry=entries.find(l=>l.slug===location.hash.slice(1));
    if(!entry){
      if(reader.hidden)return;
      reader.hidden=true;
      library.hidden=false;
      document.title='Techniques culinaires · Reshipinoto';
      source?.focus({preventScroll:true});
      window.scrollTo({top:offset,behavior:'instant'});
      fromList=false;
      return;
    }
    library.hidden=true;
    reader.hidden=false;
    reader.className='tone-'+(topics.indexOf(entry.group)-1);
    document.title=entry.title+' · Reshipinoto';
    reader.innerHTML=`
      <a class="back-link" href="techniques/">${icon('back')} Techniques culinaires</a>
      <header>
        <div><small>${entry.group}</small><h1 id="tech-heading" tabindex="-1">${entry.title}</h1></div>
        <aside><h2>À prévoir</h2><ul>${entry.kit.split(' · ').map(item=>`<li>${item}</li>`).join('')}</ul></aside>
      </header>
      <ol>${entry.steps.map((step,i)=>`<li>
        ${plate(step.image)}
        <div><h2><span>${i+1}</span> ${step.label}</h2><p>${step.body}</p></div>
      </li>`).join('')}</ol>`;
    reader.querySelector('a').onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      if(fromList)history.back();
      else{
        history.replaceState(null,'',location.pathname+location.search);
        openHash();
      }
    };
    get('heading').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  }
  window.addEventListener('hashchange',openHash,{signal});
  draw();openHash();
}
