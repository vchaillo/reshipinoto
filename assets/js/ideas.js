import {account,ready} from './account.js?v=flow1';
import {studio} from './studio.js?v=discover3';

export async function mount(signal,navigate){
  await ready;
  if(signal.aborted)return;
  if(!account.user||account.error)return navigate('profil/',true);
  const host=document.getElementById('main');
  host.setAttribute('aria-busy','true');
  host.hidden=false;
  try{await studio(true,signal,navigate);}
  catch(error){
    if(signal.aborted)return;
    console.error(error);
    document.getElementById('studio-status').textContent='Carnet indisponible. Recharge la page.';
  }finally{host.removeAttribute('aria-busy');}
}

