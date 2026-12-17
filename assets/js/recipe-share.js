const el=id=>document.getElementById(id);

// Use the browser's actual line breaks, font metrics and column positions.
async function imageOf(view){
  const image=view.querySelector('img');
  if(image)await image.decode();
  await document.fonts.ready;
  // Fit the whole recipe on one portrait A4 canvas at 10 pixels per mm.
  const canvas=document.createElement('canvas');
  canvas.width=2100;
  canvas.height=2970;
  const fits=()=>view.offsetHeight*canvas.width<=view.offsetWidth*canvas.height;
  if(!fits())view.classList.add('dense');
  for(let width=1080;!fits() && width<=1800;width+=40)view.style.width=width+'px';
  const rect=view.getBoundingClientRect();
  const scale=Math.min(canvas.width/rect.width,canvas.height/rect.height);
  const c=canvas.getContext('2d');
  c.fillStyle='#fcf7ef';c.fillRect(0,0,canvas.width,canvas.height);
  c.translate((canvas.width-rect.width*scale)/2,0);
  c.scale(scale,scale);
  c.translate(-rect.left,-rect.top);
  c.textBaseline='middle';
  function paint(node){
    const s=getComputedStyle(node),b=node.getBoundingClientRect();
    if(!b.width||!b.height||node.classList.contains('sr-nutri'))return;
    if(node.tagName==='IMG'){
      const k=Math.max(b.width/image.naturalWidth,b.height/image.naturalHeight);
      const w=image.naturalWidth*k,h=image.naturalHeight*k;
      c.save();c.beginPath();c.roundRect(b.x,b.y,b.width,b.height,12);c.clip();
      c.drawImage(image,b.x+(b.width-w)/2,b.y+(b.height-h)/2,w,h);c.restore();
      return;
    }
    if(node.tagName==='INPUT'){
      c.strokeStyle='#948b7e';c.strokeRect(b.x,b.y,b.width,b.height);return;
    }
    for(const edge of ['Top','Bottom']){
      if(parseFloat(s['border'+edge+'Width'])){
        c.fillStyle=s['border'+edge+'Color'];c.fillRect(b.x,edge==='Top'?b.top:b.bottom,b.width,1);
      }
    }
    if(node.tagName==='LI'){
      const num=node.parentNode.start+Array.from(node.parentNode.children).indexOf(node);
      c.fillStyle='#f2e6d6';c.beginPath();c.arc(b.x+15,b.y+26,15,0,Math.PI*2);c.fill();
      c.font='700 16px "DM Sans", sans-serif';c.textAlign='center';c.fillStyle='#a63d27';
      c.fillText(String(num),b.x+15,b.y+27);c.textAlign='left';
    }
    for(const child of node.childNodes){
      if(child.nodeType===1){paint(child);continue;}
      if(child.nodeType!==3||!child.textContent.trim())continue;
      c.font=[s.fontStyle,s.fontWeight,s.fontSize,s.fontFamily].join(' ');
      if('letterSpacing' in c)c.letterSpacing=s.letterSpacing==='normal'?'0px':s.letterSpacing;
      c.fillStyle=s.color;
      const range=document.createRange();
      for(const token of child.textContent.matchAll(/\S+/gu)){
        range.setStart(child,token.index);
        range.setEnd(child,token.index+token[0].length);
        const box=range.getBoundingClientRect();
        const word=s.textTransform==='uppercase'?token[0].toLocaleUpperCase('fr'):token[0];
        if(range.getClientRects().length<=1)c.fillText(word,box.x,box.y+box.height/2,box.width);
        else {
          let at=token.index;
          for(const letter of word){
            range.setStart(child,at);at+=letter.length;range.setEnd(child,at);
            const pos=range.getBoundingClientRect();
            c.fillText(letter,pos.x,pos.y+pos.height/2);
          }
        }
      }
    }
  }
  paint(view);
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG unavailable')),'image/png'));
}

function plain(view){
  const copy=view.cloneNode(true);
  for(const node of copy.querySelectorAll('svg,input,.sr-nutri'))node.remove();
  for(const row of copy.querySelectorAll('li'))row.prepend((row.parentNode.start+Array.from(row.parentNode.children).indexOf(row))+'. ');
  for(const row of copy.querySelectorAll('label'))row.prepend('• ');
  for(const node of copy.querySelectorAll('h1,h2,h3,p,strong,li,label,small,.byline,.eyebrow,.nutrition-head,.nutrition-chips,.allergen-note'))node.append('\n');
  for(const node of copy.querySelectorAll('h2,h3,.allergen-note'))node.prepend('\n');
  for(const node of copy.querySelectorAll('.nutrition-chips>span'))node.append('  ');
  return copy.textContent.replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}

export function sharing(){
  let format='image',revision=0,timer,update;
  const preview=el('image-preview'),field=el('text-preview'),state=el('share-state');
  const download=el('download-recipe'),send=el('send-recipe');
  function reset(){
    revision++;
    clearTimeout(timer);
    preview.hidden=download.hidden=send.hidden=field.hidden=true;
    for(const id of ['copy-recipe','recipe-wa','recipe-mail'])el(id).hidden=true;
    if(preview.src)URL.revokeObjectURL(preview.src);
    preview.removeAttribute('src');download.removeAttribute('href');
    send.onclick=null;
    state.textContent='';
  }
  function native(payload){
    if(!navigator.share || (payload.files&&!navigator.canShare?.(payload)))return;
    send.hidden=false;
    send.onclick=async()=>{
      try{await navigator.share(payload);}
      catch(error){if(error.name!=='AbortError')state.textContent='Partage indisponible sur cet appareil.';}
    };
  }
  function refresh(recipe,markup){
    reset();
    update=()=>refresh(recipe,markup);
    const token=revision;
    el('as-image').setAttribute('aria-pressed',String(format==='image'));
    el('as-text').setAttribute('aria-pressed',String(format==='text'));
    if(!markup){state.textContent='Choisis une quantité entre 1 et 100.';return;}
    const view=document.createElement('div');
    view.className='recipe-view';
    view.innerHTML=markup;
    if(format==='text'){
      const text=plain(view);
      field.value=text;
      field.hidden=false;
      for(const id of ['copy-recipe','recipe-wa','recipe-mail'])el(id).hidden=false;
      el('recipe-wa').href='https://wa.me/?text='+encodeURIComponent(text);
      el('recipe-mail').href='mailto:?subject='+encodeURIComponent(recipe.name)+'&body='+encodeURIComponent(text);
      native({text,title:recipe.name});
      return;
    }
    state.textContent='Préparation de la fiche…';
    timer=setTimeout(async()=>{
      const frame=document.createElement('div');
      frame.className='paper-frame export-surface';
      frame.setAttribute('aria-hidden','true');
      frame.append(view);document.body.append(frame);
      try{
        const blob=await imageOf(view);
        if(token!==revision)return;
        preview.src=download.href=URL.createObjectURL(blob);
        download.download=recipe.id+'.png';
        preview.hidden=download.hidden=false;
        state.textContent='';
        native({title:recipe.name,files:[new File([blob],download.download,{type:'image/png'})]});
      }catch{if(token===revision)state.textContent='Image indisponible. Essaie le format texte.';}
      finally{frame.remove();}
    },125);
  }
  el('as-image').onclick=()=>{format='image';update();};
  el('as-text').onclick=()=>{format='text';update();};
  el('copy-recipe').onclick=async()=>{
    try{await navigator.clipboard.writeText(field.value);state.textContent='Fiche copiée.';}
    catch{field.select();state.textContent='Copie le texte sélectionné.';}
  };
  return {reset,refresh};
}
