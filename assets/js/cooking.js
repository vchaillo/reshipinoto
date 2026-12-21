import { annotate } from './glossary.js?v=compat1';
import { escape } from './recipe-view.js?v=compat1';
import { icon } from './ink.js?v=compat1';
const plain=text=>text.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').trim();

export function cookingSteps(recipe){
  const steps=[];
  let group='';
  for(const line of recipe.sections.Préparation||[]){
    const text=plain(line.text);
    if(line.kind==='group')group=text;
    else if(text)steps.push({group,text});
  }
  const heat=/enfour|cuire|cuisson|mijot|grill|poêle|rôtir|bouillir|revenir|dorer|frire/i;
  const cooked=steps.filter(step=>heat.test(step.text));
  const heatLines=recipe.sections.Cuisson||[];
  if(heatLines.some(line=>line.kind==='group')){
    let title='Cuisson';
    for(const line of heatLines){
      if(line.kind==='group')title='Cuisson · '+plain(line.text);
      else if(plain(line.text))steps.push({group:title,text:plain(line.text)});
    }
    return steps;
  }
  const cooking=heatLines.map(line=>plain(line.text)).filter(Boolean).join(' ');
  if(!cooking && cooked.length && cooked.at(-1)!==steps.at(-1)){
    steps.push({group:'Cuisson · récapitulatif',text:cooked.map(step=>step.text).join(' ')});
  }else if(cooking && !/\b(?:aucune|sans cuisson|pas de cuisson)\b/i.test(cooking)){
    steps.push({group:cooked.length?'Cuisson · récapitulatif':'Cuisson',text:cooking});
  }
  return steps;
}

export function cookingMode(detail,signal){
  let active;
  const progress=new Map();
  const close=()=>active?.close();
  signal.addEventListener('abort',close,{once:true});
  return recipe=>{
    close();
    if(!recipe)return;
    const steps=cookingSteps(recipe);
    const start=detail.querySelector('#cook-start');
    if(!steps.length||!start)return;
    let index=progress.get(recipe.id)??0;
    function label(){
      start.innerHTML=icon('hat')+(index?'Reprendre · Étape '+(index+1):'Cuisiner');
      start.hidden=false;
    }
    label();
    start.onclick=()=>{
      const dialog=document.createElement('dialog');
      active=dialog;
      dialog.id='cook';
      dialog.setAttribute('aria-label','Mode cuisine · '+recipe.name);
      dialog.innerHTML=`
        <div class="cook-inner">
          <div class="cook-top">
            <button id="cook-close" aria-label="Quitter le mode cuisine" autofocus>${icon('close')}</button>
            <strong></strong>
            <button id="cook-list" aria-label="Ingrédients" aria-expanded="false" aria-controls="cook-items">${icon('list')}</button>
          </div>
          <div class="cook-track"><span></span></div>
          <div id="cook-stage" aria-live="polite" aria-atomic="true" tabindex="0">
            <div class="cook-copy"><div id="cook-count"></div><p id="cook-group"></p><p id="cook-text"></p></div>
          </div>
          <div id="cook-items" hidden><div id="cook-yield"></div></div>
          <div class="cook-actions">
            <button id="cook-prev" aria-label="Étape précédente">${icon('back')}</button>
            <button id="cook-next"></button>
          </div>
          <button id="cook-return" hidden>${icon('back')} Retour à l’étape</button>
        </div>`;
      const find=selector=>dialog.querySelector(selector);
      const stage=find('#cook-stage'),items=find('#cook-items'),list=find('#cook-list');
      const prev=find('#cook-prev'),next=find('#cook-next');
      find('strong').textContent=recipe.name;
      const source=detail.querySelector('#ingredients-list');
      list.hidden=!source?.querySelector('.recipe-section');
      // Keep the original ingredient nodes and their change handler in the recipe.
      if(!list.hidden){
        find('#cook-yield').textContent=detail.querySelector('#yield-output, .portions')?.textContent||'';
        const copy=source.firstElementChild.cloneNode(true);
        for(const link of copy.querySelectorAll('a:not([data-word]),button'))link.replaceWith(link.textContent);
        items.append(copy);
        items.onchange=event=>{
          const input=event.target;
          if(!input.matches('[data-ingredient]'))return;
          source.querySelector('[data-ingredient="'+input.dataset.ingredient+'"]').checked=input.checked;
        };
      }
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      let motion,drag;
      function animate(node,dx,dy=0){
        motion?.cancel();
        if(!reduced.matches)motion=node.animate([
          {transform:'translate('+dx+'px,'+dy+'px)',opacity:.15},
          {transform:'none',opacity:1}
        ],{duration:270,easing:'cubic-bezier(.2,.72,.24,1)'});
      }
      function showList(open){
        drag=null;
        list.setAttribute('aria-expanded',String(open));
        items.hidden=find('#cook-return').hidden=!open;
        stage.hidden=find('.cook-actions').hidden=open;
        if(!open)list.focus({preventScroll:true});
        animate(open?items:stage,0,open?35:-20);
      }
      function draw(direction){
        const {group,text}=steps[index];
        find('#cook-count').textContent='Étape '+(index+1)+' sur '+steps.length;
        find('#cook-group').textContent=group;
        find('#cook-text').innerHTML=annotate(text,escape);
        find('.cook-track span').style.transform='scaleX('+((index+1)/steps.length)+')';
        stage.scrollTop=0;
        prev.disabled=index===0;
        next.innerHTML=index===steps.length-1?'Terminer '+icon('done'):'Suivante '+icon('next');
        if(direction)animate(find('.cook-copy'),direction*70);
      }
      function move(direction){
        if(dialog.classList.contains('finished')||index+direction<0||index+direction>=steps.length)return;
        index+=direction;
        progress.set(recipe.id,index);
        draw(direction);
      }
      prev.onclick=()=>move(-1);
      next.onclick=()=>{
        if(index<steps.length-1)return move(1);
        progress.delete(recipe.id);
        index=0;
        label();
        motion?.cancel();
        dialog.classList.add('finished');
        list.hidden=prev.hidden=true;
        stage.scrollTop=0;
        stage.innerHTML=`
          <div class="cook-finale">
            <svg aria-hidden="true" viewBox="0 0 180 145" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="90" cy="73" r="68" fill="currentColor" opacity=".075" stroke="none"/>
              <g class="dish">
                <path d="M32 67Q90 76 148 67Q138 111 106 114H74Q42 111 32 67Z" fill="var(--paper)"/>
                <path d="M74 114L70 122H110L106 114M32 67Q90 58 148 67"/>
                <path class="dish-check" pathLength="1" d="M77 91l9 9 18-19"/>
              </g>
              <g class="steam"><path d="M68 51c9-13-10-14 0-27"/><path d="M90 50c12-14-12-19 0-35"/><path d="M112 51c9-13-10-14 0-27"/></g>
            </svg>
            <h2>Bon appétit !</h2>
            <p lang="ja">いただきます</p>
          </div>`;
        next.textContent='Retour à la recette';
        next.onclick=()=>dialog.close();
      };
      list.onclick=()=>showList(items.hidden);
      find('#cook-return').onclick=()=>showList(false);
      find('#cook-close').onclick=()=>dialog.close();
      dialog.oncancel=event=>{
        if(!items.hidden){event.preventDefault();showList(false);}
      };
      dialog.onkeydown=event=>{
        if(!items.hidden||event.altKey||event.metaKey||event.ctrlKey)return;
        if(['ArrowRight','ArrowLeft'].includes(event.key)){
          event.preventDefault();
          move(event.key==='ArrowRight'?1:-1);
        }
      };
      stage.onpointerdown=event=>{
        if(event.target.closest('a')||!event.isPrimary||event.button!==0){drag=null;return;}
        stage.setPointerCapture(event.pointerId);
        drag={x:event.clientX,y:event.clientY};
      };
      stage.onpointercancel=()=>{drag=null;};
      stage.onpointerup=event=>{
        if(!drag||!event.isPrimary)return;
        const x=event.clientX-drag.x,y=event.clientY-drag.y;
        drag=null;
        if(Math.abs(x)>Math.max(46,Math.abs(y)*1.5))move(x<0?1:-1);
      };
      dialog.onclose=()=>{
        if(active===dialog)active=null;
        dialog.remove();
        label();
      };
      detail.append(dialog);
      draw(0);
      dialog.showModal();
    };
  };
}
