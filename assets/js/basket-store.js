import {readPlan,savePlan} from './account.js?v=variants55';
export function readCart(){
  try{
    const saved=readPlan('basket');
    if(Array.isArray(saved?.entries)&&Array.isArray(saved.checked))return saved;
  }catch{}
  return {entries:[],checked:[]};
}
export function persist(cart){
  try{
    savePlan('basket',cart);
    window.dispatchEvent(new Event('cartchange'));
    return true;
  }catch{return false;}
}

