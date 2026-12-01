'use strict';
const WorkFiles=(()=>{
 const MiB=1024*1024,MAX_FILE=15*MiB,MAX_TOTAL=40*MiB,WARN=30*MiB,MAX_BACKUP=80*MiB,KEY='work-files';
 const types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',heic:'image/heic',heif:'image/heif',pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',txt:'text/plain',csv:'text/csv'};
 const need=(v,msg)=>{if(!v)throw Error(msg);};
 const cleanName=n=>String(n||'').replace(/[\\/\u0000-\u001f\u007f]/g,'_').trim().slice(0,240);
 const ext=n=>n.split('.').pop().toLowerCase();
 const type=n=>types[ext(n)]||'';
 const group=mime=>mime.startsWith('image/')?'Fotos und Bilder':mime==='application/pdf'?'PDF-Dokumente':mime.startsWith('text/')?'Textdateien':'Office-Dokumente';
 const total=rows=>rows.reduce((s,r)=>s+r.blob.size,0);
 const examFiles=(rows,id)=>rows.filter(r=>r.refs.some(x=>x.examId===id));
 const label=(rows,id)=>rows.reduce((s,r)=>s+(r.refs.some(x=>x.examId===id)?r.blob.size:0),0);
 const reclaim=(rows,id)=>rows.reduce((s,r)=>s+(r.refs.length===1&&r.refs[0].examId===id?r.blob.size:0),0);
 function valid(rows,examIds){
  need(Array.isArray(rows)&&rows.length<=2000,'Ungültiger Dateikatalog');
  const hashes=new Set(), allowed=new Set(examIds);
  for(const r of rows){
   need(r&&typeof r.hash==='string'&&/^[a-f0-9]{64}$/.test(r.hash)&&!hashes.has(r.hash),'Ungültige oder doppelte Datei-ID');hashes.add(r.hash);
   need(r.blob instanceof Blob&&r.blob.size>0&&r.blob.size<=MAX_FILE&&Object.values(types).includes(r.blob.type),'Ungültige Dateidaten');
   if(r.quality!==undefined)need(r.quality&&typeof r.quality.warning==='string'&&r.quality.warning.length<=500,'Ungültiger Dateihinweis');
   need(Array.isArray(r.refs)&&r.refs.length>0&&r.refs.length<=2000,'Ungültige Dateiverknüpfung');const seen=new Set();
   for(const a of r.refs){need(a&&allowed.has(a.examId)&&!seen.has(a.examId)&&typeof a.name==='string'&&a.name===cleanName(a.name)&&!!type(a.name)&&type(a.name)===r.blob.type,'Ungültige Dateiverknüpfung');seen.add(a.examId);}
  }
  need(total(rows)<=MAX_TOTAL,'Dateispeichergrenze erreicht');return rows;
 }
 async function hash(blob){const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');}
 async function prepare(file,compress=false){
  let name=cleanName(file.name),mime=type(name);need(mime,'Dateityp nicht unterstützt: '+name);
  need(file.size>0&&file.size<=MAX_FILE,'Datei leer oder größer als 15 MiB: '+name);
  let blob=new Blob([file],{type:mime}),compressed=false;
  if(compress&&['image/jpeg','image/png','image/webp'].includes(mime)){
   let bitmap;
   try{bitmap=await createImageBitmap(blob);if(bitmap.width*bitmap.height<=50000000){
    const scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const out=await new Promise(resolve=>canvas.toBlob(resolve,mime,0.88));
    if(out&&out.type===mime&&out.size>0&&out.size<blob.size){blob=out;compressed=true;}
   }}catch{}finally{bitmap?.close();}
  }
  let quality;
  if(['image/jpeg','image/png','image/webp','image/gif'].includes(mime)&&typeof createImageBitmap==='function'){
   let picture;try{picture=await createImageBitmap(blob);if(Math.min(picture.width,picture.height)<500)quality={warning:'Geringe Bildauflösung – Text oder Zeichnung möglicherweise schwer lesbar.'};}catch{quality={warning:'Bild konnte nicht lokal dekodiert werden. Bitte Original überprüfen.'};}finally{picture?.close();}
  }
  return {hash:await hash(blob),blob,name,compressed,...(quality?{quality}:{})};
 }
 function add(rows,examIds,id,entries){
  need(examIds.includes(id),'Prüfung nicht gefunden');let added=0,duplicates=0,linked=0;
  for(const item of entries){
   let r=rows.find(x=>x.hash===item.hash);
   if(r){need(r.blob.type===item.blob.type,'Identische Datei mit abweichendem Dateityp');if(r.refs.some(x=>x.examId===id)){duplicates++;continue;}r.refs.push({examId:id,name:item.name});linked++;}
   else{rows.push({hash:item.hash,blob:item.blob,refs:[{examId:id,name:item.name}],...(item.quality?{quality:item.quality}:{})});added++;}
  }
  valid(rows,examIds);return {added,duplicates,linked};
 }
 function remove(rows,id,hashes){
  const wanted=new Set(hashes),before=total(rows);
  for(const r of rows)if(wanted.has(r.hash))r.refs=r.refs.filter(a=>a.examId!==id);
  for(let i=rows.length-1;i>=0;i--)if(!rows[i].refs.length)rows.splice(i,1);
  return before-total(rows);
 }
 function rename(rows,id,h,name){const r=rows.find(x=>x.hash===h),a=r?.refs.find(x=>x.examId===id);need(a,'Datei nicht gefunden');name=cleanName(name);need(type(name)===r.blob.type,'Dateiendung muss erhalten bleiben');a.name=name;}
 function encode(blob){return blob.arrayBuffer().then(buf=>{const bytes=new Uint8Array(buf);let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(binary);});}
 async function pack(rows){const out=[];for(const r of rows)out.push({hash:r.hash,type:r.blob.type,refs:r.refs,data:await encode(r.blob),...(r.quality?{quality:r.quality}:{})});return out;}
 async function unpack(raw,examIds){
  need(Array.isArray(raw)&&raw.length<=2000,'Ungültige Dateisicherung');const rows=[];let size=0;
  for(const r of raw){
   need(r&&typeof r.data==='string'&&r.data.length<=Math.ceil(MAX_FILE/3)*4&&typeof r.type==='string'&&Object.values(types).includes(r.type),'Ungültige Dateisicherung');
   const binary=atob(r.data);size+=binary.length;need(size<=MAX_TOTAL,'Dateisicherung zu groß');
   const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0)),blob=new Blob([bytes],{type:r.type});
   need(await hash(blob)===r.hash,'Datei-Prüfsumme fehlerhaft');rows.push({hash:r.hash,blob,refs:r.refs,...(r.quality?{quality:r.quality}:{})});
  }
  return valid(rows,examIds);
 }
 // Read both keys in the same transaction. File operations never rewrite planner state.
 function snapshot(db){return new Promise((resolve,reject)=>{
  const tx=db.transaction('app'),store=tx.objectStore('app'),s=store.get('state'),r=store.get(KEY);
  tx.oncomplete=()=>resolve({state:s.result,rows:r.result||[]});tx.onabort=()=>reject(tx.error||Error('Lesen fehlgeschlagen'));tx.onerror=()=>reject(tx.error);
 });}
 function mutate(db,fn){return new Promise((resolve,reject)=>{
  const tx=db.transaction('app','readwrite'),store=tx.objectStore('app'),s=store.get('state'),r=store.get(KEY);let result,error;
  r.onsuccess=()=>{try{const ids=(s.result?.work?.exams||[]).map(e=>e.id),rows=valid(r.result||[],ids);result=fn(rows,ids);valid(rows,ids);store.put(rows,KEY);}catch(e){error=e;tx.abort();}};
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||tx.error||Error('Speichern fehlgeschlagen'));tx.onerror=()=>reject(error||tx.error);
 });}
 function scoped(rows,id){return examFiles(rows,id).map(r=>({...r,refs:r.refs.filter(a=>a.examId===id)}));}
 return {KEY,MAX_FILE,MAX_TOTAL,MAX_BACKUP,WARN,cleanName,type,group,total,examFiles,label,reclaim,valid,hash,prepare,add,remove,rename,pack,unpack,snapshot,mutate,scoped};
})();
if(typeof module!=='undefined')module.exports=WorkFiles;
