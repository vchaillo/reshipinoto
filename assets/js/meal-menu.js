import {prepareSheet,dismissSheet} from './dialogs.js?v=compat1';
import {icon} from './ink.js?v=compat1';
import {shareText} from './notebook.js?v=variants55';
import { pageActions } from './exports.js?v=compat1';
export const courses=['Apéritif','Entrée','Plat','Accompagnement','Dessert'];
export function courseFor(id, recipe, overrides) {
  if(courses.includes(overrides?.[id])) return overrides[id];
  if(id==='fruit')return 'Dessert';
  if(!recipe)return ['tofu','beans','chickpea','squash'].includes(id)?'Plat':'Accompagnement';
  return ({'Apéritifs':'Apéritif','Entrées':'Entrée','Desserts':'Dessert','Sauces':'Accompagnement','Condiments':'Accompagnement'})[recipe.category] || 'Plat';
}
export function sections(ids,lookup,overrides){
  return courses.map(title=>({title,ids:ids.filter(id=>courseFor(id,lookup.get(id),overrides)===title)}))
    .filter(group=>group.ids.length);
}

const el=id=>document.getElementById(id);
function drawMenu(canvas,title,date,groups){
  canvas.width=2100;
  canvas.height=2970;
  const c=canvas.getContext('2d');
  c.fillStyle='#fffdf8';
  c.fillRect(0,0,canvas.width,canvas.height);
  c.textAlign='center';
  const lines=[];
  let y=0;
  function paragraph(text,font,height,color){
    c.font=font;
    let line='';
    for(const word of text.split(/\s+/)){
      if(line&&c.measureText(line+' '+word).width>1650){
        lines.push({line,font,color,y});
        y+=height;
        line='';
      }
      line+=(line?' ':'')+word;
    }
    lines.push({line,font,color,y});
    y+=height;
  }
  paragraph(title,'600 142px Fraunces, Georgia, serif',170,'#30241e');
  paragraph(date,'500 50px "DM Sans", sans-serif',72,'#716052');
  for(const group of groups){
    y+=114;
    paragraph(group.title.toLocaleUpperCase('fr'),'600 46px "DM Sans", sans-serif',108,'#a63d27');
    for(const name of group.names)paragraph(name,'500 82px Fraunces, Georgia, serif',112,'#30241e');
  }
  const scale=Math.min(1,2410/(y+140));
  c.translate(1050,(2970-(y+140)*scale)/2+140*scale);
  c.scale(scale,scale);
  for(const row of lines){
    c.font=row.font;
    c.fillStyle=row.color;
    c.fillText(row.line,0,row.y,1650);
  }
}

export function openMenu(period,date,groups,links=""){
  const dialog=el('meal-share'),canvas=el('menu-card'),message=el('menu-status');
  const input=el('menu-name'),actions=pageActions(dialog,message);
  prepareSheet(dialog).classList.add('always-sheet');
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();dismissSheet(dialog);};
  const mode=value=>{
    el('menu-image').hidden=value!=='image';el('menu-links').hidden=value!=='link';
    dialog.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===value)));
  };
  dialog.querySelectorAll('[data-mode]').forEach(b=>{b.hidden=!links;b.onclick=()=>mode(b.dataset.mode);});
  mode('image');
  el('menu-link-copy').innerHTML=icon('copy');
  el('menu-link-copy').onclick=async()=>{try{await navigator.clipboard.writeText(links);el('menu-link-copy').innerHTML=icon('done');}catch{message.textContent='Copie indisponible.';}};
  el('menu-link-share').onclick=async()=>{try{await shareText(period,links);}catch{message.textContent='Partage indisponible.';}};
  let timer,revision=0;
  function release(){
    revision++;
    clearTimeout(timer);
    actions.reset();
  }
  function render(){
    release();
    const version=revision;
    const title=input.value.trim()||period;
    canvas.setAttribute('aria-label',[title,date,...groups.flatMap(g=>[g.title,...g.names])].join(' · '));
    drawMenu(canvas,title,date,groups);
    timer=setTimeout(async()=>{
      try{await actions.prepare(canvas,title,'menu-reshipinoto');}
      catch{if(version===revision)message.textContent='Impossible de préparer le fichier.';}
    },120);
  }
  input.value='';
  input.oninput=render;
  dialog.onclose=release;
  dialog.showModal();
  dialog.scrollTop=0;
  render();
  const first=revision;
  document.fonts.ready.then(()=>{if(first===revision&&dialog.open)render();});
}

