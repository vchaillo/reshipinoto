const key='reshipinoto.cart.v1';
export function readCart() {
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved?.entries) && Array.isArray(saved.checked)) return saved;
  } catch {}
  return {entries:[],checked:[]};
}
export function persist(cart) {
  try {
    localStorage.setItem(key,JSON.stringify(cart));
    window.dispatchEvent(new Event('cartchange'));
    return true;
  } catch {return false;}
}
