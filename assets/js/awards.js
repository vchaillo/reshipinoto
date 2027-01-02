import {icon} from './ink.js?v=compat1';
import {account} from './account.js?v=variants55';
import {course} from '../../data/course.js?v=compat1';

const key=()=> 'reshipinoto.school.v1.'+(account.user?.uid||'guest');
const memory=new Map();
export function progress(){
  let stored=memory.get(key());
  try{stored??=JSON.parse(localStorage.getItem(key()));}catch{}
  return {started:false,flags:{},work:{},...stored};
}
export function save(state){
  memory.set(key(),state);
  try{localStorage.setItem(key(),JSON.stringify(state));return true;}catch{return false;}
}
export function award(flag){
  const state=progress();
  if(!state.flags[flag]){state.flags[flag]=true;save(state);}
}
export function count(state){
  return course.filter(c=>state.work[c.recipe]?.done).length;
}
export function badges(host){
  const state=progress(),n=count(state);
  const items=[
    ['hat','Premier service','Termine un atelier',n>=1],
    ['season','Main sûre','Termine cinq ateliers',n>=5],
    ['techniques/','Brigade','Termine tous les ateliers',n===course.length],
    ['carnet/','Auteur','Crée une recette complète',state.flags.author],
    ['share','Table ouverte','Publie ton carnet',state.flags.publisher]
  ];
  host.innerHTML=`<h2>Mes badges <small>${items.filter(i=>i[3]).length}/${items.length}</small></h2>
    <div class="medals">${items.map(([symbol,name,goal,earned])=>`<div class="${earned?'earned':''}"><i>${icon(symbol)}</i><div><strong>${name}</strong><small>${earned?'Obtenu · ':''}${goal}</small></div></div>`).join('')}</div>
    <a class="filter" href="apprendre/">Mon parcours · ${n}/${course.length}</a>`;
}

