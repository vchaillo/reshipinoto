import { escape } from './recipe-view.js?v=spa1';

export function carousel(items,signal) {
  const root=document.querySelector('#season-carousel');
  const link=document.querySelector('.feature');
  const controls=document.querySelector('#slide-controls');
  if(!items.length){root.hidden=true;return;}
  controls.hidden=items.length<2;
  const pause=document.querySelector('#slide-auto');
  const reduced=typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wrap=i=>(i+items.length)%items.length;
  let index=0, timer, drag, motion, suppressClick=false;
  try {
    const last=sessionStorage.getItem('reshipinoto.feature');
    index=wrap(items.findIndex(i=>i.recipe.id===last)+1);
  } catch {}

  function panel(step){
    const {recipe,inSeason}=items[wrap(index+step)];
    return `<span class="dish-slide" style="transform:translateX(${step*100}%)" aria-hidden="${!!step}">
      <img src="${escape(recipe.photo || 'assets/images/'+recipe.id+'.webp')}" alt="" draggable="false" fetchpriority="${step?'low':'high'}">
      <span class="feature-title"><small>${escape(inSeason.join(' · '))}</small>${escape(recipe.name)}</span></span>`;
  }
  function paint(){
    const offsets=items.length>1?[0,-1,1]:[0];
    link.innerHTML='<span class="feature-track">'+offsets.map(panel).join('')+'</span><span class="feature-label">De saison</span>';
  }
  function select(step){
    index=wrap(index+step);
    const id=items[index].recipe.id;
    link.href='#recette/'+id;
    try{sessionStorage.setItem('reshipinoto.feature',id);}catch{}
  }
  function settle(){
    if(!motion)return;
    motion.cancel();
    motion=null;
    paint();
  }
  function move(step,dx=0){
    settle();
    select(step);
    const track=link.firstElementChild;
    if(reduced || !track?.animate){paint();return;}
    motion=track.animate([
      {transform:'translateX('+dx+'px)'},
      {transform:'translateX('+(-step*100)+'%)'}
    ],{duration:step?480:240,easing:'cubic-bezier(.22,.74,.19,1)',fill:'forwards'});
    motion.onfinish=settle;
  }
  function autoplay(run){
    clearInterval(timer);
    pause.textContent=run?'Ⅱ':'▶';
    pause.setAttribute('aria-label',run?'Suspendre le défilement':'Lancer le défilement');
    link.setAttribute('aria-live',run?'off':'polite');
    timer=run?setInterval(()=>{
      if(!drag && !document.hidden && root.offsetWidth && !document.querySelector('dialog[open]') && (!matchMedia('(hover:hover)').matches || !root.matches(':hover')))move(1);
    },8000):null;
  }
  signal?.addEventListener('abort',()=>{clearInterval(timer);motion?.cancel();},{once:true});
  select(0);
  paint();
  if(items.length<2)return;
  function navigate(step){autoplay(false);move(step);}
  document.querySelector('#slide-back').onclick=()=>navigate(-1);
  document.querySelector('#slide-next').onclick=()=>navigate(1);
  root.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();navigate(e.key==='ArrowRight'?1:-1);}
  };
  pause.onclick=()=>autoplay(!timer);
  root.onfocusin=e=>{if(e.target!==pause)autoplay(false);};
  link.ondragstart=e=>e.preventDefault();
  link.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return;
    settle();
    suppressClick=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0};
    link.setPointerCapture(e.pointerId);
  };
  link.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(!suppressClick && Math.abs(dx)<Math.max(7,Math.abs(e.clientY-drag.y)))return;
    suppressClick=true;
    drag.dx=Math.sign(dx)*Math.min(link.clientWidth,Math.abs(dx));
    if(!reduced)link.firstElementChild.style.transform='translateX('+drag.dx+'px)';
  };
  link.onpointerup=link.onpointercancel=link.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    const {dx}=drag;
    drag=null;
    if(!suppressClick)return;
    autoplay(false);
    const commit=e.type==='pointerup' && Math.abs(dx)>=Math.min(65,link.clientWidth*.16);
    move(commit?-Math.sign(dx):0,dx);
  };
  link.onclick=e=>{if(suppressClick && e.detail)e.preventDefault();};
  if(typeof matchMedia==='function')autoplay(!reduced);
}
