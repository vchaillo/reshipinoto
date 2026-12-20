import {catalog} from './account.js?v=flow1';
import {cover,escape} from './recipe-view.js?v=rice1';
import {lessons} from '../../data/techniques.js';
import {slug} from './recipe-techniques.js';
import {plate} from './technique-art.js';

const regions=[
  ['Asie',105,'okonomiyaki houmous labne-poires-miel-zaatar sauce-yaourt-tahini',/^(Japon|Corée|Chine|Inde|Liban) ·/],
  ['Europe',15,'pasta-alla-carbonara pasta-al-ragu risotto ravioli-tomates-poivrons-epinards crostinis-au-boeuf-et-aux-olives pate-a-pizza variantes-risotto boeuf-bourguignon quiche-lorraine blanquette-de-veau aioli fondue-savoyarde gougeres pate-a-crepes pate-galettes-sarrasin salade-folle-aux-lardons oeufs-meurette oeufs-mimosa gratin-dauphinois cremes-brulees tarte-tatin buche-praline-pistache-chocolat buche-grand-marnier entremets-chocolat-clementine saumon-gravlax beef-wellington-noel beef-wellington-classique shepherd-s-pie welsh-rarebit salmorejo gaspacho-de-pasteque',/^(Italie ·|Foncer une pâte|Faire un roux|Réussir une béchamel|Monter une mayonnaise|Faire une pâte à choux|Préparer un fond brun|Cuire une crème anglaise)/],
  ['Afrique',20,'couscous-boulettes tchoutchouka-aux-oeufs semoule-aux-herbes rougail-saucisses',/^Maroc ·/],
  ['Amérique du Nord',-99,'boeuf-effiloche-a-la-mexicaine huevos-rancheros marinade-mexicaine sauce-ranchero melange-d-epices-fajitas melange-depices-guacamole cookies-au-chocolat coleslaw carrot-cake',/^Mexique ·/],
  ['Amérique du Sud',-60,'el-pebre empanadas-chorizo',/^Colombie ·/],
  ['Océanie',142,'',/^Océanie ·/]
];

// Simplified coastlines in longitude/latitude pairs, split at the antimeridian.
const land=[
  ['60,69 87,73 103,77 114,72 135,72 144,68 165,69 180,66 180,61 165,59 161,51 155,52 159,62 141,57 142,47 134,43 130,43 129,35 125,34 124,40 118,38 123,31 120,23 108,20 109,11 105,9 100,15 104,2 101,2 97,14 91,22 86,21 78,7 72,19 67,25 57,27 60,22 51,15 43,12 35,28 34,35 26,37 27,42 41,42 49,45 54,51 60,55','131,32 137,35 140,41 144,44 145,40 140,34 134,30','95,6 104,0 106,-6 99,-3','108,3 117,7 119,-2 113,-5 109,-4','106,-6 116,-7 114,-9 106,-8','120,19 126,10 125,5 121,9','79,9 82,7 81,5'],
  ['-10,36 -9,43 -2,44 -5,48 4,51 9,55 15,54 21,55 26,59 19,60 14,56 8,58 5,62 15,68 26,71 38,68 42,66 48,68 60,69 60,55 54,51 49,45 41,42 32,46 27,42 23,40 24,36 20,38 18,43 13,45 18,40 16,38 10,44 7,43 3,42 0,38 -5,36','-7,50 -5,55 -7,58 -3,59 1,52 0,50','-11,52 -10,55 -6,55 -6,52','-24,64 -20,67 -13,66 -14,63'],
  ['-17,15 -15,24 -7,35 10,37 13,32 22,33 32,31 35,23 43,12 51,12 48,5 42,-2 40,-11 34,-20 35,-25 27,-33 18,-35 12,-24 12,-14 8,0 10,5 2,6 -7,4 -14,8','49,-12 50,-19 46,-26 43,-22 44,-16'],
  ['-168,65 -158,71 -140,69 -121,71 -106,68 -96,74 -80,72 -79,65 -92,61 -84,52 -78,54 -76,62 -62,58 -54,50 -68,46 -73,41 -80,33 -81,25 -85,30 -97,28 -96,20 -90,19 -87,22 -86,16 -82,10 -77,8 -80,7 -92,15 -104,19 -110,28 -116,31 -124,41 -125,51 -136,58 -149,60 -164,55 -157,62 -166,61','-73,78 -54,83 -22,82 -14,76 -23,68 -43,59 -51,65 -57,75','-85,23 -77,22 -74,20 -81,21'],
  ['-80,8 -72,12 -61,10 -50,2 -49,-1 -35,-6 -39,-16 -43,-23 -51,-26 -57,-36 -64,-42 -66,-49 -64,-55 -72,-53 -76,-43 -71,-27 -70,-18 -77,-12 -82,-4'],
  ['113,-22 116,-16 124,-14 131,-11 139,-17 143,-11 147,-19 154,-27 151,-35 145,-39 137,-35 131,-31 117,-35 113,-29','144,-41 149,-41 147,-44 145,-44','130,-2 136,-3 145,-4 151,-10 143,-8 137,-6','166,-46 173,-40 174,-42 169,-47','174,-35 178,-38 175,-41']
];
function globe(canvas,onPick,signal){
  const ctx=canvas.getContext('2d'),size=canvas.width,half=size/2,deg=Math.PI/180;
  const map=document.createElement('canvas');
  map.width=1440;map.height=720;
  const pen=map.getContext('2d');
  pen.translate(720,360);pen.scale(4,-4);
  land.forEach((polygons,i)=>{
    pen.fillStyle='rgb('+(i+1)*32+',0,0)';
    for(const points of polygons){
      pen.beginPath();
      for(const pair of points.split(' '))pen.lineTo(...pair.split(',').map(Number));
      pen.closePath();pen.fill();
    }
  });
  const mask=pen.getImageData(0,0,map.width,map.height).data;
  const frame=ctx.createImageData(size,size),pixels=new Uint32Array(frame.data.buffer);
  const xMap=new Int16Array(pixels.length),yMap=new Int32Array(pixels.length);
  const palette=['#d0e7e6','#9ebc95','#ddae76','#e4bc6c','#87b8ac','#a3bc78','#c99984','#c95335'];
  const colors=palette.map(hex=>{
    pen.fillStyle=hex;pen.fillRect(-180,89,1,1);
    return new Uint32Array(pen.getImageData(0,0,1,1).data.buffer)[0];
  });
  // Cache the inverse orthographic projection. Rotation only shifts longitude.
  for(let i=0;i<pixels.length;i++){
    const x=(i%size+.5-half)/half,y=(half-Math.floor(i/size)-.5)/half;
    if(x*x+y*y>1){yMap[i]=-1;continue;}
    xMap[i]=Math.round(720+4*Math.atan2(x,Math.sqrt(1-x*x-y*y))/deg);
    yMap[i]=Math.floor(360-4*Math.asin(y)/deg)*1440;
  }
  let angle=75,selected=0,drag,animation;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function region(i,shift){
    if(yMap[i]<0)return -1;
    const pos=(yMap[i]+(xMap[i]+shift)%1440)*4;
    return mask[pos+3]>127?Math.round(mask[pos]/32)-1:-1;
  }
  const shade=ctx.createRadialGradient(205,150,30,300,300,300);
  shade.addColorStop(0,'#ffffff38');shade.addColorStop(.72,'#ffffff00');shade.addColorStop(1,'#153f493c');
  function paint(){
    const shift=(Math.round(angle*4)%1440+1440)%1440;
    for(let i=0;i<pixels.length;i++){
      if(yMap[i]<0)continue;
      const r=region(i,shift);
      pixels[i]=colors[r===selected?7:r+1];
    }
    ctx.putImageData(frame,0,0);
    ctx.save();ctx.beginPath();ctx.arc(half,half,half,0,2*Math.PI);ctx.clip();
    ctx.strokeStyle='#fff7';ctx.lineWidth=1.1;
    for(let a=-60;a<=60;a+=30){
      const y=half*(1-Math.sin(a*deg));
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(size,y);ctx.stroke();
    }
    for(let a=-90+((90-angle)%30+30)%30;a<90;a+=30){
      ctx.beginPath();
      for(let b=-90;b<=90;b+=3)ctx.lineTo(half*(1+Math.sin(a*deg)*Math.cos(b*deg)),half*(1-Math.sin(b*deg)));
      ctx.stroke();
    }
    ctx.fillStyle=shade;ctx.fillRect(0,0,size,size);ctx.restore();
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    cancelAnimationFrame(animation);canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,start:angle,moved:false};
  };
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary)return;
    const dx=e.clientX-drag.x;
    if(Math.hypot(dx,e.clientY-drag.y)>5)drag.moved=true;
    if(drag.moved){
      angle=drag.start-dx*155/canvas.clientWidth;
      cancelAnimationFrame(animation);animation=requestAnimationFrame(paint);
    }
  };
  canvas.onpointercancel=()=>{drag=null;};
  canvas.onpointerup=e=>{
    if(!drag||!e.isPrimary)return;
    const {moved}=drag;drag=null;
    if(moved)return;
    const box=canvas.getBoundingClientRect();
    const i=Math.floor((e.clientY-box.top)*size/box.height)*size+Math.floor((e.clientX-box.left)*size/box.width);
    const key=region(i,(Math.round(angle*4)%1440+1440)%1440);
    if(key>=0)onPick(key);
  };
  signal.addEventListener('abort',()=>cancelAnimationFrame(animation),{once:true});
  return key=>{
    selected=key;
    cancelAnimationFrame(animation);
    const start=performance.now(),from=angle,delta=((regions[key][1]-from)%360+540)%360-180;
    function tick(now){
      const t=reduced.matches?1:Math.min(1,(now-start)/550);
      angle=from+delta*(1-(1-t)**3);paint();
      if(t<1)animation=requestAnimationFrame(tick);
    }
    tick(start);
  };
}

export async function mount(signal){
  const buttons=document.getElementById('continents'),content=document.getElementById('journey');
  let recipes=null,selected=0;
  const rotate=globe(document.getElementById('earth'),select,signal);
  function show(){
    const [name,,ids,pattern]=regions[selected];
    const rows=ids.split(' ').map(id=>recipes?.get(id)).filter(Boolean);
    const guides=lessons.filter(l=>pattern.test(l.title));
    content.innerHTML=`<h2>${name}</h2><h3>Techniques culinaires</h3><div class="world-guides">${guides.map(l=>
      `<a href="techniques/#${slug(l)}">${plate(l.steps[1].image)}<span>${escape(l.title)}</span></a>`).join('')}</div>
      <h3>Recettes</h3><div class="world-recipes">${rows.map(r=>
        `<a class="recipe-card" href="./#recette/${encodeURIComponent(r.id)}"><div class="card-photo">${cover(r,true)}</div><strong>${escape(r.name)}</strong></a>`).join('')||
        `<p class="fine">${!recipes?'Chargement…':'Aucune recette de cette région dans le catalogue pour le moment.'}</p>`}</div>`;
  }
  function select(key){
    selected=key;
    rotate(key);
    Array.from(buttons.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===key)));
    show();
  }
  regions.forEach(([name],i)=>{
    const button=document.createElement('button');button.textContent=name;
    button.onclick=()=>select(i);buttons.append(button);
  });
  select(0);
  const rows=await catalog();
  if(signal.aborted)return;
  recipes=new Map(rows.map(r=>[r.id,r]));
  show();
}
