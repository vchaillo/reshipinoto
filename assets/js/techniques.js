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
  const search=get('search'),list=get('list'),topicsBar=get('topics'),reader=get('reader'),page=get('page');
  const [close,prev,next]=reader.querySelectorAll('button');
  let topic=0,entry,index,fromList=false;
  close.innerHTML=icon('close');
  prev.innerHTML=icon('back');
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
    fromList=true;
    history.pushState(null,'',a.href);
    openHash();
  };
  function show(i){
    const steps=entry.steps,step=steps[i];
    if(!step)return;
    index=i;
    const last=i===steps.length-1;
    prev.disabled=i===0;
    next.innerHTML=last?'Terminer '+icon('done'):'Étape suivante '+icon('next');
    Array.from(get('progress').children).forEach((b,j)=>{
      b.classList.toggle('filled',j<=i);
      b.setAttribute('aria-current',j===i?'step':'false');
    });
    page.innerHTML=`${plate(step.image)}<small>Étape ${i+1} sur ${steps.length}</small><h3>${step.label}</h3><p>${step.body}</p><aside><b>À prévoir</b>${entry.kit}</aside>`;
    page.scrollTop=0;
  }
  function openHash(){
    entry=entries.find(l=>l.slug===location.hash.slice(1));
    if(!entry){if(reader.open)reader.close();return;}
    reader.className='tone-'+(topics.indexOf(entry.group)-1);
    get('heading').textContent=entry.title;
    get('progress').innerHTML=entry.steps.map((s,i)=>`<button data-step="${i}" aria-label="Étape ${i+1} · ${s.label}"></button>`).join('');
    show(0);
    if(!reader.open)reader.showModal();
  }
  get('progress').onclick=e=>{if(e.target.dataset.step)show(Number(e.target.dataset.step));};
  prev.onclick=()=>show(index-1);
  next.onclick=()=>index===entry.steps.length-1?reader.close():show(index+1);
  close.onclick=()=>reader.close();
  reader.onclose=()=>{
    if(signal.aborted||reader.open)return;
    if(location.hash){
      if(fromList)history.back();
      else history.replaceState(null,'',location.pathname+location.search);
    }
    fromList=false;
  };
  reader.onkeydown=e=>{
    if(e.key==='ArrowRight')show(index+1);
    if(e.key==='ArrowLeft')show(index-1);
  };
  let start;
  page.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null;};
  page.ontouchend=e=>{
    if(!start)return;
    const end=e.changedTouches[0],x=end.clientX-start.clientX;
    if(Math.abs(x)>60&&Math.abs(x)>2*Math.abs(end.clientY-start.clientY))show(index-Math.sign(x));
    start=null;
  };
  window.addEventListener('hashchange',openHash,{signal});
  draw();openHash();
}
