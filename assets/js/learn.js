

export async function mount(signal,navigate) {
const get = id => document.getElementById(id);
const controls = [...document.querySelectorAll('article input, article select')];
const format = value => value.toLocaleString('fr-FR',{maximumFractionDigits:2});
function update(){
  const values = controls.map(el=>el.value);
  if(get('total')){
    const parts = values.map((value,i)=>value*[4,4,9][i]);
    controls.forEach((el,i)=>el.previousElementSibling.textContent=el.value+' g');
    const total = parts.reduce((a,b)=>a+b,0);
    get('total').textContent = total+' kcal';
    get('bar').innerHTML = parts.map(n=>'<span style="width:'+100*n/(total||1)+'%"></span>').join('');
    get('formula').textContent = parts.join(' + ')+' kcal';
  }
  if(get('meal'))get('meal').textContent = values.join(' · ')+' — avec un filet d’huile d’olive, du citron et un verre d’eau.';
  if(get('grams')){
    get('grams').textContent=values[0]+' g';
    get('labelRows').innerHTML=Object.entries({'Énergie':450,'Matières grasses':18,'dont saturées':6,'Glucides':63,'dont sucres':20,'Fibres':4,'Protéines':7,'Sel':0.6}).map(([name,value],i)=>{
      const unit=i?' g':' kcal';
      return '<tr><th scope="row">'+name+'</th><td>'+format(value)+unit+'</td><td>'+format(value*values[0]/100)+unit+'</td></tr>';
    }).join('');
  }
}
controls.forEach(el=>el.addEventListener('input',update));
update();
}
