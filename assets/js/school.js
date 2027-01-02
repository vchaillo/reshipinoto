import {course} from '../../data/course.js?v=compat1';
import {lessons} from '../../data/techniques.js?v=compat1';
import {plate} from './technique-art.js?v=compat1';
import {slug} from './recipe-techniques.js?v=compat1';
import {ready,account} from './account.js?v=variants55';
import {progress,save,count,badges} from './awards.js?v=variants55';
import {icon} from './ink.js?v=compat1';

export async function mount(signal){
  await ready;
  if(signal.aborted)return;
  const host=document.getElementById('school'),state=progress();
  const guides=course.map(c=>lessons.find(l=>l.title.startsWith(c.guide)));
  const total=course.length;
  const completed=c=>state.work[c.recipe]?.done;
  const next=()=>course.findIndex(c=>!completed(c));
  let temporary=false;
  function persist(){temporary=!save(state);}
  function summary(){
    const n=count(state),pct=Math.round(n*100/total);
    const points=course.reduce((sum,c)=>sum+(completed(c)?100:state.work[c.recipe]?.quiz?25:0),0);
    return `<div class="school-stats"><div><strong>${n} / ${total} ateliers</strong><span>${points} XP</span></div>
      <progress value="${n}" max="${total}" aria-label="Progression">${pct}%</progress>
      <small>${temporary?'Stockage indisponible · progression temporaire':account.user?'Progression sur cet appareil · compte connecté':'Progression sur cet appareil · mode invité'}</small></div>`;
  }
  function display(html){
    host.innerHTML=html;
    host.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  }
  function overview(){
    const i=next(),current=course[i];
    display(`<section class="school-hero">
      ${plate(guides[i<0?0:i].steps[1].image)}
      <small>${i<0?'13 ateliers réussis':state.started?'Prochain atelier':'13 ateliers · 26 leçons'}</small>
      <h2>${i<0?'À toi de jouer !':state.started?current.title:'Des bases au premier service'}</h2>
      <p>${i<0?'Refais ton service avec un autre menu de saison.':state.started?current.task:'Apprends un geste, teste tes choix et réalise une recette chez toi. Chaque atelier se termine par une autoévaluation.'}</p>
      <a class="primary-button" href="apprendre/#atelier-${i<0?1:i+1}">${i<0?'Revoir le parcours':state.started?'Reprendre':'Commencer'}</a></section>
      ${summary()}
      <h2>Les ateliers</h2>
      <div class="school-list">${course.map((c,k)=>{
        const done=completed(c);
        return `<a href="apprendre/#atelier-${k+1}" class="${done?'finished':k===i?'current':''}"><b>${done?'✓':String(k+1).padStart(2,'0')}</b>
          <div><strong>${c.title}</strong><small>${c.name} · ${c.time} min</small><small>${done?'Terminé':state.work[c.recipe]?.quiz?'Défi pratique':state.work[c.recipe]?'En cours':''}</small></div>${icon('next')}</a>`;
      }).join('')}</div>
      <section id="school-badges"></section>
      <p class="fine">Entraînement personnel sans certification. Durées indicatives hors repos prolongé. Les exercices sont validés par toi, sans évaluation professionnelle.</p>
      <a class="fine" href="https://www.anses.fr/fr/article/comment-garantir-lhygiene-aliments-son-refrigerateur" target="_blank" rel="noopener">Hygiène et conservation · Anses ↗</a>`);
    badges(host.querySelector('#school-badges'));
  }
  function workshop(i){
    const c=course[i],guide=guides[i];
    state.started=true;
    const w=state.work[c.recipe]??={checks:[]};
    persist();
    const [question,a,b,correct,why]=c.quiz;
    display(`<a href="apprendre/#parcours" class="school-back">‹ Tous les ateliers</a>
      <section class="school-hero">${plate(guide.steps[1].image)}<small>Atelier ${i+1} sur ${total} · ${c.time} min</small><h2>${c.title}</h2><p>${c.name}</p></section>
      ${summary()}
      ${c.lessons.map(([title,text],j)=>`<section class="study"><small>Leçon 0${j+1}</small><h2>${title}</h2><p>${text}</p></section>`).join('')}
      <a class="study-guide" href="techniques/#${slug(guide)}">${icon('techniques/')} ${guide.title} ↗</a>
      <section class="study"><small>Quiz · 25 XP</small><h2>${question}</h2>
      <div class="quiz">${[a,b].map((answer,j)=>`<button data-answer="${j}" ${w.quiz?'disabled':''} class="${w.quiz&&j===correct?'right':''}">${answer}</button>`).join('')}</div>
      <p role="status">${w.quiz?'Bien vu ! '+why:''}</p></section>
      <section class="study"><small>À toi de cuisiner · 75 XP</small><h2>${c.name}</h2><p>${c.task}</p>
      <a class="study-guide" href="./#recette/${c.recipe}">${icon('carnet/')} Ouvrir la recette ↗</a>
      ${i===total-1?'<a class="study-guide" href="./#recette/filets-de-cabillaud-a-la-moutarde">Le plat ↗</a><a class="study-guide" href="./#recette/cremes-brulees">Le dessert ↗</a>':''}
      <h3>Après dégustation</h3>
      ${c.checks.map((text,k)=>`<label><input type="checkbox" ${w.checks[k]?'checked':''} ${w.done?'disabled':''}>${text}</label>`).join('')}
      <p class="fine" id="objective"></p><button id="finish" class="primary-button" disabled>${w.done?'Atelier terminé ✓':'Valider ma pratique'}</button>
      <div role="status" id="result"></div></section><a href="apprendre/#parcours" class="school-back">Retour au parcours</a>`);
    const finish=host.querySelector('#finish'),result=host.querySelector('#result');
    function sync(){
      const remaining=c.checks.filter((_,k)=>!w.checks[k]).length;
      host.querySelector('#objective').textContent=w.done?'':!w.quiz?'Réponds au quiz pour valider cet atelier.':remaining?'Critères à vérifier · '+remaining:'Les trois critères sont remplis.';
      finish.disabled=!!w.done||!w.quiz||!!remaining;
      host.querySelector('.school-stats').outerHTML=summary();
      if(w.done){
        const n=next();
        result.innerHTML=n<0?'<a class="study-guide" href="apprendre/#parcours">Voir mes badges et mon bilan</a>':`<a class="study-guide" href="apprendre/#atelier-${n+1}">Continuer · ${course[n].title} →</a>`;
      }
    }
    host.querySelectorAll('[data-answer]').forEach(button=>button.onclick=()=>{
      const ok=+button.dataset.answer===correct;
      button.classList.add(ok?'right':'retry');
      button.closest('.quiz').nextElementSibling.textContent=(ok?'Bien vu ! ':'Réessaie. ')+why;
      if(!ok)return;
      w.quiz=true;
      host.querySelectorAll('[data-answer]').forEach(b=>b.disabled=true);
      persist();sync();
    });
    host.querySelectorAll('input').forEach((box,k)=>box.onchange=()=>{
      w.checks[k]=box.checked;persist();sync();
    });
    finish.onclick=()=>{
      if(finish.disabled||w.done)return;
      w.done=true;persist();sync();
      host.querySelectorAll('input').forEach(box=>box.disabled=true);
      finish.textContent='Bravo ! +75 XP';
      const reward={1:'Premier service',5:'Main sûre',[total]:'Brigade'}[count(state)];
      if(reward)result.insertAdjacentHTML('afterbegin','<strong>Badge obtenu · '+reward+'</strong>');
      result.scrollIntoView({block:'nearest'});
    };
    sync();
  }
  function route(){
    const i=Number(location.hash.match(/^#atelier-(\d+)$/)?.[1])-1;
    if(course[i])workshop(i);else overview();
  }
  window.addEventListener('hashchange',route,{signal});
  route();
}
