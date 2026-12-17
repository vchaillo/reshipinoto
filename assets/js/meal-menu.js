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
// Vertical レシピノート wordmark. Use strokes so exports work without Japanese system fonts.
function signature(c){
  c.save();
  c.translate(948,94);
  c.strokeStyle='#282825';
  c.lineWidth=3.6;
  c.lineCap='round';
  for(const path of [
    'M9 5 L9 36 Q25 31 36 16',
    'M9 4 L18 9 M4 16 L13 21 M8 36 Q27 32 36 13',
    'M7 5 V30 Q7 36 14 36 H34 M7 21 Q20 18 31 12 M39 4 A4 4 0 1 1 31 4 A4 4 0 1 1 39 4',
    'M32 4 Q27 27 7 36',
    'M20 3 V37',
    'M13 3 V37 M13 16 Q21 18 33 25'
  ]){
    c.stroke(new Path2D(path));
    c.translate(0,55);
  }
  c.restore();
}
function drawMenu(canvas,title,subtitle,groups){
  const c=canvas.getContext('2d');
  const ink='#232522',red='#b63722',muted='#625f55';
  const heading='500 86px Fraunces, Georgia, serif';
  const serif='400 48px Fraunces, Georgia, serif';
  const sans='500 30px "DM Sans", sans-serif';
  let y=220;
  const rows=[];
  function paragraph(text,font,lineHeight){
    c.font=font;
    let line='';
    for(const word of text.split(/\s+/)){
      if(line && c.measureText(line+' '+word).width>787){
        rows.push([line,y,font]);y+=lineHeight;line='';
      }
      line+=(line?' ':'')+word;
    }
    rows.push([line,y,font]);y+=lineHeight;
  }
  paragraph(title,heading,96);
  rows.push([subtitle,y-29,sans,muted]);
  for(const group of groups){
    y+=91;
    rows.push([group.title.toLocaleUpperCase('fr').split('').join(' '),y,'600 28px "DM Sans", sans-serif',red]);
    y+=68;
    for(const name of group.names){
      paragraph(name,serif,61);
      y+=9;
    }
  }
  canvas.width=1080;
  canvas.height=Math.max(840,y+116);
  if(canvas.height>16000)return;
  c.fillStyle='#faf7ee';c.fillRect(0,0,1080,canvas.height);
  signature(c);
  c.fillStyle='#d44029';c.beginPath();c.arc(967,493,38,0,Math.PI*2);c.fill();
  c.strokeStyle='#d0cabc';c.lineWidth=2;c.beginPath();c.moveTo(92,92);c.lineTo(874,92);c.stroke();
  for(const [text,at,font,color=ink] of rows){
    c.font=font;c.fillStyle=color;c.fillText(text,92,at,790);
  }
  c.fillStyle=muted;c.font='500 26px "DM Sans", sans-serif';
  c.fillText('R E S H I P I N O T O',92,canvas.height-70);
}

export function openMenu(period,date,groups){
  const dialog=el('meal-share'),canvas=el('menu-card'),message=el('menu-status');
  const input=el('menu-name'),plain=el('menu-text');
  const download=el('menu-download'),send=el('menu-send');
  const details=groups.map(g=>g.title+'\n'+g.names.map(n=>'• '+n).join('\n'));
  let revision=0;
  function release(){
    revision++;
    if(download.hasAttribute('href'))URL.revokeObjectURL(download.href);
    download.removeAttribute('href');
    send.onclick=null;
    download.hidden=send.hidden=true;
  }
  function render(){
    release();
    const current=revision;
    const name=input.value.trim();
    const title=name||period;
    const subject=title+' · '+date;
    const text=[subject,...details].join('\n\n');
    const encoded=encodeURIComponent(text);
    el('menu-wa').href='https://wa.me/?text='+encoded;
    el('menu-mail').href='mailto:?subject='+encodeURIComponent(subject)+'&body='+encoded;
    message.textContent='';
    plain.value=text;
    canvas.setAttribute('aria-label',text);
    drawMenu(canvas,title,date,groups);
    canvas.hidden=canvas.height>16000;
    plain.hidden=!canvas.hidden;
    if(canvas.hidden){
      message.textContent='Menu trop long pour une image. Utilise le texte.';
      return;
    }
    canvas.toBlob(blob=>{
      if(current!==revision)return;
      if(!blob){message.textContent='Image indisponible. Utilise le texte.';return;}
      download.href=URL.createObjectURL(blob);
      download.hidden=false;
      if(!navigator.canShare || !navigator.share)return;
      const files=[new File([blob],download.download,{type:'image/png'})];
      if(!navigator.canShare({files}))return;
      send.hidden=false;
      send.onclick=async()=>{
        try{await navigator.share({files,title:subject});}
        catch(error){if(error.name!=='AbortError')message.textContent='Télécharge l’image pour la joindre à ton message.';}
      };
    },'image/png');
  }
  input.value='';
  input.oninput=render;
  el('menu-copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(plain.value);message.textContent='Menu copié.';}
    catch{plain.hidden=false;plain.select();message.textContent='Sélectionne et copie le menu.';}
  };
  dialog.onclose=release;
  dialog.showModal();
  dialog.scrollTop=0;
  render();
  const first=revision;
  document.fonts?.ready.then(()=>{if(first===revision && dialog.open)render();});
}
