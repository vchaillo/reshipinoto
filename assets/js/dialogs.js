// A backdrop event targets the dialog itself, as does a click on its padding.
function backdrop(event) {
  const dialog=event.target;
  if (!(dialog instanceof HTMLDialogElement) || !dialog.open) return null;
  const {left,right,top,bottom}=dialog.getBoundingClientRect();
  return event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom ? dialog : null;
}
let pressed=null;
document.addEventListener('pointerdown',event=>{
  pressed=event.isPrimary && event.button===0 ? backdrop(event) : null;
},true);
document.addEventListener('pointercancel',()=>{ pressed=null; },true);
document.addEventListener('click',event=>{
  const dialog=pressed;
  pressed=null;
  if(dialog && backdrop(event)===dialog) {
    if(dialog.requestClose) dialog.requestClose();
    else if(dialog.classList.contains('bottom-sheet')){
      const cancel=new Event('cancel',{cancelable:true});
      if(dialog.dispatchEvent(cancel))dismissSheet(dialog);
    }else dialog.close();
  }
},true);

// Keep sheets in the top layer until their exit motion has finished.
const closingSheets=new WeakMap();
export function dismissSheet(dialog,after){
  if(!dialog.open||closingSheets.has(dialog))return;
  const complete=()=>{
    closingSheets.delete(dialog);
    dialog.classList.remove('sheet-leaving');
    if(!dialog.open)return;
    dialog.close();
    after?.();
  };
  if((!dialog.classList.contains('always-sheet')&&!matchMedia('(max-width: 1024px), (display-mode: standalone)').matches)||
     matchMedia('(prefers-reduced-motion: reduce)').matches||!dialog.animate){
    complete();return;
  }
  const start=getComputedStyle(dialog).transform;
  dialog.classList.add('sheet-leaving');
  const motion=dialog.animate([{transform:start==='none'?'translateY(0)':start},{transform:'translateY(100%)'}],
    {duration:280,easing:'cubic-bezier(.2,.8,.25,1)',fill:'forwards'});
  closingSheets.set(dialog,motion);
  motion.finished.then(()=>{
    motion.cancel();complete();
  },()=>{closingSheets.delete(dialog);dialog.classList.remove('sheet-leaving');});
}
const preparedSheets=new WeakSet();
export function prepareSheet(dialog){
  if(preparedSheets.has(dialog))return dialog;
  preparedSheets.add(dialog);
  dialog.classList.add('bottom-sheet');
  dialog.addEventListener('cancel',event=>{
    if(event.defaultPrevented||typeof dialog.oncancel==='function')return;
    event.preventDefault();
    dismissSheet(dialog);
  });
  let drag;
  dialog.addEventListener('touchstart',event=>{
    const touch=event.touches[0];
    if(event.touches.length!==1||dialog.scrollTop>0||touch.clientY-dialog.getBoundingClientRect().top>85||event.target.closest('button,input,select,a,textarea'))return;
    drag={x:touch.clientX,y:touch.clientY,start:performance.now(),distance:0};
  },{passive:true});
  dialog.addEventListener('touchmove',event=>{
    if(!drag||event.touches.length!==1)return;
    const touch=event.touches[0],distance=touch.clientY-drag.y;
    if(!drag.distance&&(distance<0||Math.abs(touch.clientX-drag.x)>Math.abs(distance))){drag=null;return;}
    if(distance>5||drag.distance){
      event.preventDefault();
      drag.distance=Math.max(0,distance);
      dialog.style.transform='translateY('+drag.distance+'px)';
    }
  },{passive:false});
  function endDrag(event){
    if(!drag)return;
    const {distance,start}=drag;drag=null;
    if(event.type==='touchend'&&(distance>95||(distance>35&&distance/(performance.now()-start)>.5))){
      if(dialog.requestClose)dialog.requestClose();
      else if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dismissSheet(dialog);
      if(closingSheets.has(dialog)||!dialog.open)return;
    }
    dialog.style.removeProperty('transform');
    if(distance&&!matchMedia('(prefers-reduced-motion: reduce)').matches)dialog.animate([{transform:'translateY('+distance+'px)'},{transform:'none'}],{duration:200,easing:'ease-out'});
  }
  dialog.addEventListener('touchend',endDrag);
  dialog.addEventListener('touchcancel',endDrag);
  dialog.addEventListener('close',()=>{
    drag=null;dialog.style.removeProperty('transform');
    closingSheets.get(dialog)?.cancel();
    closingSheets.delete(dialog);
    dialog.classList.remove('sheet-leaving');
  });
  return dialog;
}

export function ask(message,action,sheet=false) {
  const dialog=document.createElement('dialog');
  dialog.className='confirmation';
  dialog.setAttribute('aria-labelledby','confirmation-question');
  dialog.innerHTML='<p id="confirmation-question"></p><form method="dialog"><button class="filter" autofocus value="cancel">Annuler</button><button class="primary-button" value="ok"></button></form>';
  dialog.querySelector('p').textContent=message;
  dialog.querySelector('[value=ok]').textContent=action;
  if(sheet)prepareSheet(dialog).classList.add('always-sheet');
  document.body.append(dialog);
  return new Promise(resolve=>{
    // Commit before a new navigation can interrupt the asynchronous close event.
    dialog.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const value=event.submitter?.value||'cancel';
      if(sheet){dialog.returnValue=value;dismissSheet(dialog,()=>resolve(value==='ok'));}
      else{dialog.close(value);resolve(value==='ok');}
    };
    dialog.addEventListener('close',()=>{
      dialog.remove();
      resolve(dialog.returnValue==='ok');
    },{once:true});
    dialog.showModal();
  });
}


// Keep native-like gestures and lock the background only in the installed app.
if (typeof matchMedia!=='undefined' && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) {
  const viewport = document.querySelector('meta[name="viewport"]');
  if (viewport) viewport.content += ', maximum-scale=1, user-scalable=no';

  const style = document.createElement('style');
  style.textContent = `
    html { touch-action: pan-x pan-y; }
    html:has(dialog[open]) { overflow: hidden; overscroll-behavior: none; }
    dialog[open] { overscroll-behavior: contain; }
    @media (max-width: 680px) {
      input:not([type=checkbox],[type=radio],[type=range]), textarea, select {
        font-size: max(16px, 1em);
      }
    }
  `;
  document.head.append(style);

  for (const type of ['gesturestart', 'gesturechange']) {
    document.addEventListener(type, event => event.preventDefault(), { passive: false });
  }
  document.addEventListener('touchmove', event => {
    if (event.touches.length > 1) event.preventDefault();
  }, { passive: false });

  let locked = null;
  function syncScrollLock() {
    const body = document.body;
    if (document.querySelector('dialog[open]')) {
      if (locked) return;
      const keys = ['position', 'top', 'left', 'width', 'overflow'];
      locked = { x: window.scrollX, y: window.scrollY,
        styles: keys.map(key => [key, body.style[key]]) };
      Object.assign(body.style, {
        position: 'fixed', top: -locked.y + 'px', left: -locked.x + 'px',
        width: '100%', overflow: 'hidden'
      });
    } else if (locked) {
      const previous = locked;
      locked = null;
      for (const [key, value] of previous.styles) body.style[key] = value;
      window.scrollTo({ left: previous.x, top: previous.y, behavior: 'instant' });
    }
  }
  new MutationObserver(syncScrollLock).observe(document.body, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['open']
  });
  syncScrollLock();
}

