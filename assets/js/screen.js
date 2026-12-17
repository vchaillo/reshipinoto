// A lock is scoped to a visible recipe, including returns from the app switcher.
export function recipeScreen(signal){
  const wake=globalThis.navigator?.wakeLock;
  if(!wake)return ()=>{};
  let open=false,away=false,lock,pending=false;
  const wanted=()=>open&&!away&&document.visibilityState==='visible';
  async function sync(){
    if(!wanted()){
      const previous=lock;
      lock=null;
      if(previous)await previous.release().catch(()=>{});
      return;
    }
    if(lock||pending)return;
    pending=true;
    try{
      const current=await wake.request('screen');
      if(!wanted()){await current.release();return;}
      lock=current;
      current.addEventListener('release',()=>{if(lock===current)lock=null;},{once:true});
    }catch{
      // Battery policy or a browser setting can deny the request.
    }finally{pending=false;}
  }
  signal.addEventListener('abort',()=>{open=false;sync();},{once:true});
  document.addEventListener('visibilitychange',sync,{signal});
  document.addEventListener('pointerdown',sync,{passive:true,signal});
  window.addEventListener('pagehide',()=>{away=true;sync();},{signal});
  window.addEventListener('pageshow',()=>{away=false;sync();},{signal});
  return visible=>{open=visible;sync();};
}
