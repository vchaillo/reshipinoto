import { icon } from './ink.js?v=compat1';

export function decorate(dialog){
  const close=dialog.querySelector('form[method=dialog] button');
  close.setAttribute('aria-label','Fermer');
  close.innerHTML=icon('close');
  dialog.querySelectorAll('[data-glyph]').forEach(control=>{
    control.innerHTML=icon(control.dataset.glyph)+'<span>'+control.textContent+'</span>';
  });
}

function encode(canvas,type){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Encoding failed')),type,.95));
}

// Embed the exact preview as one A4 page. PDF offsets are byte offsets, including binary data.
function pdfPage(canvas,jpeg){
  const parts=[],offsets=[];
  let size=0;
  function add(data){
    const part=typeof data==='string'?new TextEncoder().encode(data):data;
    parts.push(part);
    size+=part.size??part.byteLength;
  }
  function object(header,stream){
    offsets.push(size);
    add(offsets.length+' 0 obj\n<< '+header);
    if(stream){
      add(' /Length '+(stream.size??stream.length)+' >>\nstream\n');
      add(stream);
      add('\nendstream');
    }else add(' >>');
    add('\nendobj\n');
  }
  add('%PDF-1.4\n');
  object('/Type /Catalog /Pages 2 0 R');
  object('/Type /Pages /Kids [3 0 R] /Count 1');
  object('/Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.89] /Resources << /XObject << /PageImage 4 0 R >> >> /Contents 5 0 R');
  object('/Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',jpeg);
  object('', 'q 595.276 0 0 841.89 0 0 cm /PageImage Do Q');
  const start=size;
  add('xref\n0 6\n0000000000 65535 f \n');
  offsets.forEach(offset=>add(String(offset).padStart(10,'0')+' 00000 n \n'));
  add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}

export function printOnly(node){
  const previous=document.getElementById('print-output');
  previous?.remove();
  node.id='print-output';
  document.body.append(node);
  window.addEventListener('afterprint',()=>node.remove(),{once:true});
  window.print();
}

export function pageActions(dialog,state){
  decorate(dialog);
  const send=dialog.querySelector('[data-glyph=share]');
  const save=dialog.querySelector('[data-glyph=download]');
  const print=dialog.querySelector('[data-glyph=printer]');
  let revision=0;
  function reset(){
    revision++;
    if(save.hasAttribute('href'))URL.revokeObjectURL(save.href);
    save.removeAttribute('href');
    save.setAttribute('aria-disabled','true');
    send.disabled=print.disabled=true;
    send.onclick=print.onclick=null;
    state.textContent='';
  }
  async function prepare(canvas,title,filename){
    reset();
    const version=revision;
    const [image,jpeg]=await Promise.all([encode(canvas,'image/png'),encode(canvas,'image/jpeg')]);
    if(version!==revision)return;
    const pdf=pdfPage(canvas,jpeg);
    save.href=URL.createObjectURL(pdf);
    save.download=filename+'.pdf';
    save.removeAttribute('aria-disabled');
    send.disabled=print.disabled=false;
    send.onclick=async()=>{
      try{
        const file=new File([image],filename+'.png',{type:'image/png'});
        if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
          await navigator.share({title,files:[file]});
        }else if(navigator.clipboard?.write&&window.ClipboardItem){
          await navigator.clipboard.write([new ClipboardItem({'image/png':image})]);
          state.textContent='Image copiée. Colle-la dans ton message.';
        }else state.textContent='Partage indisponible. Enregistre le PDF pour le joindre à ton message.';
      }catch(error){
        if(error.name!=='AbortError')state.textContent='Partage indisponible. Tu peux enregistrer le PDF.';
      }
    };
    print.onclick=()=>{
      const page=document.createElement('canvas');
      page.width=canvas.width;page.height=canvas.height;
      page.getContext('2d').drawImage(canvas,0,0);
      printOnly(page);
    };
  }
  return {reset,prepare};
}

