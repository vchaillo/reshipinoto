import {observePublicCart,togglePublicCart} from './account.js?v=variants55';
export async function mount(signal){
  const token=new URLSearchParams(location.search).get('list');
  const status=document.getElementById('public-status'),list=document.getElementById('public-lines');
  let timer,local;
  try{local=JSON.parse(localStorage.getItem('cart-share-'+token)||'null');}catch{}
  const unavailable=()=>{clearTimeout(timer);status.textContent='Cette liste a expiré ou n’est plus disponible.';list.replaceChildren();};
  const stop=await observePublicCart(token,data=>{
    if(signal.aborted)return;
    clearTimeout(timer);
    const until=data.expiresAt.toMillis()-Date.now();
    if(until<=0)return unavailable();
    const expire=()=>{const left=data.expiresAt.toMillis()-Date.now();if(left<=0)unavailable();else timer=setTimeout(expire,Math.min(left,2147483647));};
    timer=setTimeout(expire,Math.min(until,2147483647));
    status.textContent=data.editable?'Liste partagée · Les modifications sont synchronisées.':'Liste partagée · Les cases restent sur cet appareil.';
    const checked=new Set(data.editable?data.checked:local||data.checked);
    list.replaceChildren(...data.lines.filter(line=>typeof line==='string').sort((a,b)=>Number(checked.has(a))-Number(checked.has(b))).map(line=>{
      const label=document.createElement('label'),input=document.createElement('input'),name=document.createElement('span');
      label.className='public-cart-line';input.type='checkbox';input.checked=checked.has(line);name.textContent=line;
      input.onchange=async()=>{
        if(data.editable){
          input.disabled=true;
          try{await togglePublicCart(token,line,input.checked);}catch{input.checked=!input.checked;status.textContent='Modification impossible.';}finally{input.disabled=false;}
        }else{
          input.checked?checked.add(line):checked.delete(line);
          local=[...checked];try{localStorage.setItem('cart-share-'+token,JSON.stringify(local));}catch{}
          if(input.checked)list.append(label);else list.prepend(label);
        }
      };
      label.append(input,name);return label;
    }));
  },unavailable);
  if(signal.aborted){stop();clearTimeout(timer);return;}
  signal.addEventListener('abort',()=>{stop();clearTimeout(timer);},{once:true});
}
