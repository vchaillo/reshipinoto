import { escape } from './recipe-view.js?v=nutrition1';

export function carousel(items) {
  const root=document.querySelector('#season-carousel');
  const link=document.querySelector('.feature');
  const controls=document.querySelector('#slide-controls');
  if(!items.length){root.hidden=true;return;}
  controls.hidden=items.length<2;
  let index=0, timer, start;
  try {
    const last=sessionStorage.getItem('reshipinoto.feature');
    index=(items.findIndex(i=>i.recipe.id===last)+1)%items.length;
  } catch {}
  const pause=document.querySelector('#slide-auto');
  function show(step){
    index=(index+step+items.length)%items.length;
    const {recipe,inSeason}=items[index];
    link.href='#recette/'+recipe.id;
    link.innerHTML=`<img src="${escape(recipe.photo || 'assets/images/'+recipe.id+'.webp')}" alt="" fetchpriority="high">
      <span class="feature-label">De saison</span>
      <span class="feature-title"><small>${inSeason.join(' · ')}</small>${escape(recipe.name)}</span>`;
    document.querySelector('#slide-number').textContent=(index+1)+' / '+items.length;
    try{sessionStorage.setItem('reshipinoto.feature',recipe.id);}catch{}
  }
  function autoplay(run){
    clearInterval(timer);
    pause.textContent=run?'Ⅱ':'▶';
    pause.setAttribute('aria-label',run?'Suspendre le défilement':'Lancer le défilement');
    link.setAttribute('aria-live',run?'off':'polite');
    timer=run?setInterval(()=>{
      if(!document.hidden && root.offsetWidth && !document.querySelector('dialog[open]') && (!matchMedia('(hover:hover)').matches || !root.matches(':hover')))show(1);
    },8000):null;
  }
  function move(step){autoplay(false);show(step);}
  show(0);
  document.querySelector('#slide-back').onclick=()=>move(-1);
  document.querySelector('#slide-next').onclick=()=>move(1);
  root.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}
  };
  pause.onclick=()=>autoplay(!timer);
  root.onfocusin=e=>{if(e.target!==pause)autoplay(false);};
  link.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null;};
  link.ontouchend=e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    const dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5){
      e.preventDefault();
      move(dx>0?-1:1);
    }
    start=null;
  };
  if(typeof matchMedia==='function')autoplay(items.length>1 && !matchMedia('(prefers-reduced-motion: reduce)').matches);
}
