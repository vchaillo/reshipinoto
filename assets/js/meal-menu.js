export const courses=['Apéritif','Entrée','Plat','Accompagnement','Dessert'];
export function courseFor(id, recipe, overrides) {
  if(courses.includes(overrides?.[id])) return overrides[id];
  if(id==='fruit')return 'Dessert';
  if(!recipe)return ['tofu','beans','chickpea','squash'].includes(id)?'Plat':'Accompagnement';
  return ({'Apéritifs':'Apéritif','Entrées':'Entrée','Desserts':'Dessert','Sauces':'Accompagnement','Condiments':'Accompagnement'})[recipe.category] || 'Plat';
}
export function sections(ids,lookup,overrides){
  return courses.map(title=>({title,ids:ids.filter(id=>courseFor(id,lookup.get(id),overrides)===title)}))
    .filter(group=>group.ids.length);
}

const el=id=>document.getElementById(id);
function sprig(ctx,x,y,flip){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(flip,1);
  ctx.strokeStyle='#526449';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(75,9,142,-50);ctx.stroke();
  for(const [a,b,angle] of [[24,0,-1.2],[45,-3,.55],[67,-9,-1.15],[88,-16,.3],[110,-29,-1.1],[132,-42,-.45]]){
    ctx.save();ctx.translate(a,b);ctx.rotate(angle);
    ctx.fillStyle='#758464';ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(19,-17,43,0);ctx.quadraticCurveTo(17,14,0,0);ctx.fill();ctx.restore();
  }
  ctx.restore();
}
function drawMenu(canvas,period,date,groups){
  const c=canvas.getContext('2d');
  const serif='500 47px Fraunces, Georgia, serif';
  c.font=serif;
  let y=393;
  const rows=[];
  for(const group of groups){
    rows.push([group.title.toLocaleUpperCase('fr').split('').join(' '),y,'bold 29px "DM Sans", sans-serif','#a63d27']);
    y+=72;
    for(const name of group.names){
      let line='';
      for(const word of name.split(' ')){
        if(line && c.measureText(line+' '+word).width>855){
          rows.push([line,y,serif]);y+=59;line='';
        }
        line+=(line?' ':'')+word;
      }
      rows.push([line,y,serif]);y+=71;
    }
    y+=49;
  }
  canvas.width=1080;
  canvas.height=Math.max(970,y+140);
  const height=canvas.height;
  c.fillStyle='#fbf6e9';c.fillRect(0,0,1080,height);
  c.strokeStyle='#617458';c.lineWidth=3;c.strokeRect(38,38,1004,height-76);
  c.lineWidth=1;c.strokeRect(49,49,982,height-98);
  c.textAlign='center';
  function write(text,at,font,ink='#332921'){
    c.fillStyle=ink;c.font=font;c.fillText(text,540,at,888);
  }
  write('M  E  N  U',127,'bold 28px "DM Sans", sans-serif','#526449');
  write(period,240,'italic 650 106px Fraunces, Georgia, serif','#a63d27');
  write(date,302,'34px "DM Sans", sans-serif','#526449');
  const gap=(height-y-140)/2;
  for(const [text,at,font,ink] of rows)write(text,at+gap,font,ink);
  for(const flip of [-1,1])sprig(c,540+flip*18,height-141,flip);
  c.fillStyle='#a63d27';c.beginPath();c.arc(540,height-144,8,0,Math.PI*2);c.fill();
  write('Reshipinoto',height-80,'600 46px Caveat, Georgia, serif','#526449');
}

export function openMenu(period,date,groups){
  const dialog=el('meal-share'),canvas=el('menu-card'),message=el('menu-status');
  const title=period+' · '+date;
  const text=[title,...groups.map(g=>g.title+'\n'+g.names.map(n=>'• '+n).join('\n'))].join('\n\n');
  const encoded=encodeURIComponent(text);
  el('menu-wa').href='https://wa.me/?text='+encoded;
  el('menu-mail').href='mailto:?subject='+encodeURIComponent(title)+'&body='+encoded;
  message.textContent='';
  const plain=el('menu-text');
  canvas.setAttribute('aria-label',text);
  plain.value=text;
  plain.hidden=true;
  const download=el('menu-download'),send=el('menu-send');
  send.hidden=true;
  download.hidden=true;
  canvas.hidden=false;
  el('menu-copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(text); message.textContent='Menu copié.';}
    catch{plain.hidden=false;plain.select();message.textContent='Sélectionne et copie le menu.';}
  };
  dialog.showModal();
  dialog.scrollTop=0;
  let cancelled=false;
  dialog.onclose=()=>{
    cancelled=true;
    if(download.hasAttribute('href')) URL.revokeObjectURL(download.href);
    download.removeAttribute('href');
    send.onclick=null;
  };
  function render(){
    if(cancelled)return;
    drawMenu(canvas,period,date,groups);
    if(canvas.height>16000){
      canvas.hidden=true;plain.hidden=false;
      message.textContent='Menu trop long pour une image. Utilise le texte.';
      return;
    }
    canvas.toBlob(blob=>{
      if(cancelled)return;
      if(!blob){message.textContent='Image indisponible. Utilise le texte.';return;}
      download.href=URL.createObjectURL(blob);
      download.hidden=false;
      if(!navigator.canShare || !navigator.share)return;
      const files=[new File([blob],download.download,{type:'image/png'})];
      if(!navigator.canShare({files}))return;
      send.hidden=false;
      send.onclick=async()=>{
        try{await navigator.share({files,title});}
        catch(error){if(error.name!=='AbortError')message.textContent='Télécharge l’image pour la joindre à ton message.';}
      };
    },'image/png');
  }
  if(document.fonts) document.fonts.ready.then(render);
  else render();
}
