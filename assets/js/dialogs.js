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
    else dialog.close();
  }
},true);

export function ask(message,action) {
  const dialog=document.createElement('dialog');
  dialog.className='confirmation';
  dialog.setAttribute('aria-labelledby','confirmation-question');
  dialog.innerHTML='<p id="confirmation-question"></p><form method="dialog"><button class="filter" autofocus value="cancel">Annuler</button><button class="primary-button" value="ok"></button></form>';
  dialog.querySelector('p').textContent=message;
  dialog.querySelector('[value=ok]').textContent=action;
  document.body.append(dialog);
  return new Promise(resolve=>{
    // Commit before a new navigation can interrupt the asynchronous close event.
    dialog.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      dialog.close(event.submitter?.value||'cancel');
      resolve(dialog.returnValue==='ok');
    };
    dialog.addEventListener('close',()=>{
      dialog.remove();
      resolve(dialog.returnValue==='ok');
    },{once:true});
    dialog.showModal();
  });
}
