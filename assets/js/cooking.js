import { annotate } from './glossary.js?v=compat1';
import { escape } from './recipe-view.js?v=variants55';
import { icon } from './ink.js?v=compat1';
const ingredientIcon='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="5" height="5" rx="1.2"/><rect x="3" y="10" width="5" height="5" rx="1.2"/><rect x="3" y="17" width="5" height="5" rx="1.2"/><path d="M12 5.5h8M12 12.5h8M12 19.5h8"/></svg>';
const interactive='a, button, input, select, textarea, label, [role="button"], [contenteditable]';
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
            <button id="cook-list" aria-label="Ingrédients" aria-expanded="false" aria-controls="cook-items">${ingredientIcon}<span>Ingrédients</span></button>
          </div>
          <div class="cook-track"><span></span></div>
          <div id="cook-stage" aria-live="polite" aria-atomic="true" tabindex="0">
            <div class="cook-copy"><div id="cook-count"></div><p id="cook-group"></p><p id="cook-text"></p><p id="cook-hint">Touchez pour avancer</p></div>
          </div>
          <div id="cook-items" hidden aria-label="Liste des ingrédients"><h2>Ingrédients</h2><div id="cook-yield"></div></div>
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
        // The panel has its own heading; keep named ingredient groups but avoid repeating it.
        for(const heading of copy.querySelectorAll('h2,h3')){
          if(heading.textContent.trim()==='Ingrédients')heading.remove();
        }
        for(const link of copy.querySelectorAll('a:not([data-word]),button'))link.replaceWith(link.textContent);
        items.append(copy);
        items.onchange=event=>{
          const input=event.target;
          if(!input.matches('[data-ingredient]'))return;
          source.querySelector('[data-ingredient="'+input.dataset.ingredient+'"]').checked=input.checked;
        };
      }
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      let motion,panelMotion,drag,suppressTap=false,listOpen=false;
      const actions=find('.cook-actions'),returnButton=find('#cook-return');
      const easing='cubic-bezier(.22,.78,.22,1)';
      function play(node,frames,options){
        if(!reduced.matches&&typeof node.animate==='function')return node.animate(frames,options);
      }
      function animateStep(direction){
        motion?.cancel();
        motion=play(find('.cook-copy'),[
          {transform:'translateX('+direction*48+'px) scale(.98)',opacity:0},
          {transform:'translateX('+direction*5+'px) scale(1)',opacity:1,offset:.72},
          {transform:'none',opacity:1}
        ],{duration:380,easing});
      }
      function showList(open){
        if(open===listOpen||dialog.classList.contains('finished'))return;
        drag=null;
        listOpen=open;
        panelMotion?.cancel();
        list.setAttribute('aria-expanded',String(open));
        stage.inert=open;
        if(open)stage.setAttribute('aria-hidden','true');
        else stage.removeAttribute('aria-hidden');
        stage.classList.toggle('ingredients-open',open);
        actions.hidden=open;
        returnButton.hidden=!open;
        if(open){
          items.hidden=false;
          items.removeAttribute('aria-hidden');
          items.inert=false;
          items.scrollTop=0;
          panelMotion=play(items,[
            {transform:'translateY(100%)',opacity:1},
            {transform:'none',opacity:1}
          ],{duration:340,easing});
        }else{
          list.focus({preventScroll:true});
          items.setAttribute('aria-hidden','true');
          items.inert=true;
          panelMotion=play(items,[
            {transform:'none',opacity:1},
            {transform:'translateY(100%)',opacity:1}
          ],{duration:260,easing:'cubic-bezier(.55,.05,.8,.45)'});
          const hide=()=>{if(!listOpen)items.hidden=true;};
          if(panelMotion)panelMotion.onfinish=hide;
          else hide();
        }
      }
      function draw(direction){
        const {group,text}=steps[index];
        find('#cook-count').textContent='Étape '+(index+1)+' sur '+steps.length;
        find('#cook-group').textContent=group;
        find('#cook-text').innerHTML=annotate(text,escape);
        find('#cook-hint').hidden=index!==0||steps.length===1;
        find('.cook-track span').style.transform='scaleX('+((index+1)/steps.length)+')';
        stage.scrollTop=0;
        prev.disabled=index===0;
        next.innerHTML=index===steps.length-1?'Terminer '+icon('done'):'Suivante '+icon('next');
        if(direction)animateStep(direction);
      }
      function move(direction){
        if(listOpen||dialog.classList.contains('finished')||index+direction<0||index+direction>=steps.length)return;
        index+=direction;
        progress.set(recipe.id,index);
        draw(direction);
      }
      prev.onclick=()=>move(-1);
      function advance(){
        if(listOpen||dialog.classList.contains('finished'))return;
        if(index<steps.length-1)return move(1);
        progress.delete(recipe.id);
        index=0;
        label();
        motion?.cancel();
        dialog.classList.add('finished');
        list.hidden=prev.hidden=true;
        stage.classList.remove('tap-ready');
        stage.scrollTop=0;
        stage.innerHTML=`
          <div class="cook-finale">
            <svg aria-hidden="true" viewBox="0 0 180 145" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
              <circle class="dish-halo" cx="90" cy="73" r="68" fill="currentColor" opacity=".075" stroke="none"/>
              <circle class="dish-ring" cx="90" cy="73" r="65" stroke-width="1.3" opacity=".22" pathLength="1"/>
              <g class="dish-sparks" stroke-width="2.3">
                <path d="M26 30v10M21 35h10M146 24v12M140 30h12M157 85v8M153 89h8"/>
                <circle cx="22" cy="91" r="2" fill="currentColor" stroke="none"/><circle cx="137" cy="114" r="2" fill="currentColor" stroke="none"/>
              </g>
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
      }
      next.onclick=advance;
      list.onclick=()=>showList(!listOpen);
      find('#cook-return').onclick=()=>showList(false);
      find('#cook-close').onclick=()=>dialog.close();
      dialog.oncancel=event=>{
        if(listOpen){event.preventDefault();showList(false);}
      };
      dialog.onkeydown=event=>{
        if(listOpen||event.altKey||event.metaKey||event.ctrlKey)return;
        if(['ArrowRight','ArrowLeft'].includes(event.key)){
          event.preventDefault();
          move(event.key==='ArrowRight'?1:-1);
        }
      };
      stage.classList.add('tap-ready');
      stage.onpointerdown=event=>{
        suppressTap=false;
        if(listOpen||dialog.classList.contains('finished')||event.target.closest(interactive)||!event.isPrimary||event.button!==0){drag=null;return;}
        drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
        // Keep the gesture on the stage even when a swipe ends beyond its edge.
        stage.setPointerCapture?.(event.pointerId);
      };
      stage.onpointermove=event=>{
        if(!drag||drag.id!==event.pointerId)return;
        if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>10)drag.moved=true;
      };
      stage.onpointercancel=()=>{drag=null;suppressTap=true;};
      stage.onpointerup=event=>{
        if(!drag||drag.id!==event.pointerId||!event.isPrimary)return;
        const x=event.clientX-drag.x,y=event.clientY-drag.y;
        suppressTap=drag.moved||Math.hypot(x,y)>10;
        drag=null;
        if(Math.abs(x)>Math.max(46,Math.abs(y)*1.5))move(x<0?1:-1);
      };
      stage.onclick=event=>{
        if(suppressTap||listOpen||event.target.closest(interactive))return;
        advance();
      };
      dialog.onclose=()=>{
        motion?.cancel();
        panelMotion?.cancel();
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
