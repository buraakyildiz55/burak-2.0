'use strict';
const WorkUI=(()=>{
 let view='home',current=null,query='',reveal=false,typed='',fileSeq=0,fileBusy=false;
 const phaseNames={collect:'Material sammeln',prepare:'Vorbereiten',learn:'Lernen',simulate:'Probeklausur',archive:'Archiviert'};
 const kindNames={note:'Notiz',summary:'Zusammenfassung',card:'Karteikarte',question:'Freie Frage'};
 const btn=(action,label,extra='',primary=false)=>'<button type="button" class="'+(primary?'primary':'small')+'" data-work="'+action+'" '+extra+'>'+esc(label)+'</button>';
 const key=(name,value)=>'data-'+name+'="'+esc(value)+'"';
 const row=(title,body)=>'<div class="card"><h3>'+esc(title)+'</h3>'+body+'</div>';
 const field=(name,label,value='',type='text',required=false)=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" '+(required?'required ':'')+'value="'+esc(value)+'"></label>';
 const area=(name,label,value='')=>'<label>'+esc(label)+'<textarea name="'+name+'" maxlength="200000">'+esc(value)+'</textarea></label>';
 const text=v=>'<div class="note">'+esc(v)+'</div>';
 const work=()=>state.work||WorkCore.initial();
 const save=fn=>commit(s=>{const w=WorkCore.migrate(s.work);fn(w);return {...s,work:w};});
 function go(v,e=null){view=v;current=e;reveal=false;typed='';render();}
 function editor(title,fields,fn){$('#modal-title').textContent=title;$('#fields').innerHTML=fields;editorAction=async data=>{try{await fn(data);return true;}catch(e){toast(e.message||'Ungültige Eingabe');return false;}};modal.showModal();}
 function examEditor(e=null){editor(e?'Prüfung bearbeiten':'Neue Prüfung',field('title','Titel',e?.title,'text',true)+field('subject','Fach',e?.subject,'text',true)+field('date','Prüfungsdatum',e?.date||day(),'date',true)+area('instructions','Lehrervorgaben',e?.instructions)+area('aids','Erlaubte Hilfsmittel',e?.aids),data=>save(w=>{if(e)WorkCore.editExam(w,e.id,data);else{current=WorkCore.addExam(w,data);view='exam';}}));}
 function itemEditor(e,i=null){editor(i?'Lerninhalt bearbeiten':'Lerninhalt hinzufügen',(i?'':'<label>Art<select name="kind">'+Object.entries(kindNames).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select></label>')+field('title','Titel oder Frage',i?.title,'text',true)+field('topic','Thema',i?.topic)+area('body','Inhalt / Erklärung',i?.body)+area('answer','Musterantwort (für Fragen und Karten erforderlich)',i?.answer)+field('source','Quelle (optional)',i?.source),data=>save(w=>i?WorkCore.editItem(w,e.id,i.id,data):WorkCore.addItem(w,e.id,data)));}
 function itemCard(i,actions=''){return row(i.title,'<p class="muted">'+esc(kindNames[i.kind])+' · '+esc(i.topic||'Ohne Thema')+'</p>'+text(i.body)+(i.answer?'<details><summary>Musterantwort</summary>'+text(i.answer)+'</details>':'')+(i.source?'<p class="muted">Quelle: '+esc(i.source)+'</p>':'')+actions);}
 function examCard(e){const s=WorkCore.stats(e);return row(e.title,'<p>'+esc(e.subject)+' · '+esc(formatDate(e.date))+'</p><p class="muted">'+esc(phaseNames[e.phase])+' · '+s.seen+'/'+s.total+' Fragen bearbeitet</p>'+btn('open','Öffnen',key('id',e.id),true));}
 function renderWork(){
  const w=work(),e=w.exams.find(x=>x.id===current);
  if(['exam','session'].includes(view)&&!e){view='home';current=null;}
  let html='';
  if(view==='home'){
   html='<div class="row"><h2>Beruf</h2>'+btn('search','Suche')+'</div>'+row('BURAK AI','<p>Persönlicher Lernassistent</p><p class="muted">Online-KI noch nicht eingerichtet. Lokales Lernen verfügbar; keine Kosten.</p>')+'<div class="row"><h3>Aktive Prüfungen</h3>'+btn('new','+ Neu','',true)+'</div>'+ (w.exams.filter(e=>e.phase!=='archive').map(examCard).join('')||'<div class="empty">Noch keine Prüfungen.</div>')+row('Dein Wissen',btn('library','Wissensbibliothek')+' '+btn('archive','Prüfungsarchiv')+' '+btn('stats','Lernstatistik')+' '+btn('storage','Speicherverwaltung'));
  }else if(view==='exam'){
   const s=WorkCore.stats(e);
   html=btn('home','‹ Beruf')+'<div class="row"><h2>'+esc(e.title)+'</h2>'+btn('edit','Bearbeiten')+'</div><p>'+esc(e.subject)+' · '+esc(formatDate(e.date))+'</p>'+row('Prüfungsphase','<p>'+esc(phaseNames[e.phase])+'</p><label>Phase<select id="work-phase">'+Object.entries(phaseNames).map(([v,n])=>'<option value="'+v+'" '+(v===e.phase?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+(e.instructions?text(e.instructions):'')+(e.aids?'<p>Hilfsmittel: '+esc(e.aids)+'</p>':''))+row('Lernfortschritt','<p>'+s.seen+' / '+s.total+' Fragen bearbeitet · '+(s.accuracy===null?'Noch keine Bewertung':s.accuracy+' % richtige Antworten')+'</p>'+(!['collect','prepare','archive'].includes(e.phase)?btn('start','Lerneinheit beginnen','',true)+' '+btn('weak','Schwache Themen')+(e.session?btn('resume','Fortsetzen'):''):'<p class="muted">Abfragen sind erst in der Lernphase aktiv.</p>'))+'<div class="row"><h3>Lernmaterial</h3>'+btn('item','+ Inhalt','',true)+'</div>'+ (e.items.map(i=>itemCard(i,'<div class="row">'+btn('edit-item','Bearbeiten',key('id',i.id))+btn('keep','Bibliothek',key('id',i.id))+btn('remove','Löschen',key('id',i.id))+'</div>')).join('')||'<div class="empty">Noch kein Lernmaterial.</div>')+row('Originalunterlagen','<div id="work-files-panel">Dateien werden geladen …</div>');
  }else if(view==='session'){
   const s=e.session;
   html=btn('exam','‹ Prüfung')+'<h2>Lerneinheit</h2>';
   if(!s||s.index===s.ids.length){html+=row('Auswertung',s?'<p>'+s.results.filter(r=>r.correct).length+' von '+s.ids.length+' selbst als richtig bewertet.</p>'+btn('weak','Schwache Themen wiederholen'): '<p>Keine aktive Lerneinheit.</p>');}
   else{const i=e.items.find(i=>i.id===s.ids[s.index]);html+=row('Frage '+(s.index+1)+' / '+s.ids.length,'<p>'+esc(i.topic)+'</p><h3>'+esc(i.title)+'</h3>'+text(i.body)+(i.kind==='question'?'<label>Deine Antwort<textarea id="work-answer" '+(reveal?'readonly':'')+'>'+esc(typed)+'</textarea></label>':'')+(reveal?'<h3>Musterantwort</h3>'+text(i.answer)+'<p class="muted">Selbstbewertung (keine KI-Bewertung).</p>'+btn('grade-no','Noch unsicher',key('id',i.id))+' '+btn('grade-yes','Richtig',key('id',i.id),true):btn('reveal','Antwort anzeigen','',true)));}
  }else if(view==='library'){html=btn('home','‹ Beruf')+'<h2>Wissensbibliothek</h2>'+ (w.library.map(i=>itemCard(i)).join('')||'<div class="empty">Übernimm Inhalte aus deinen Prüfungen.</div>');}
  else if(view==='archive'){html=btn('home','‹ Beruf')+'<h2>Prüfungsarchiv</h2>'+ (w.exams.filter(e=>e.phase==='archive').map(examCard).join('')||'<div class="empty">Keine abgeschlossenen Prüfungen.</div>');}
  else if(view==='stats'){html=btn('home','‹ Beruf')+'<h2>Lernstatistik</h2>'+ (w.exams.map(e=>{const s=WorkCore.stats(e);return row(e.title,'<p>'+s.seen+' / '+s.total+' Fragen · '+s.attempts+' Versuche · '+(s.accuracy===null?'Noch keine Bewertung':s.accuracy+' % richtig')+'</p>');}).join('')||'<div class="empty">Noch keine Prüfungen.</div>');}
  else if(view==='storage'){html=btn('home','‹ Beruf')+'<h2>Speicherverwaltung</h2>'+row('Originaldateien','<div id="work-files-panel">Dateien werden geladen …</div>');}
  else if(view==='search'){html=btn('home','‹ Beruf')+'<h2>Lerninhalte suchen</h2><form id="work-search">'+field('query','Suchbegriff',query,'search',true)+'<button class="primary">Suchen</button></form>'+ (WorkCore.search(w,query).map(i=>itemCard(i,i.examId?btn('open','Zur Prüfung',key('id',i.examId)):'')).join('')||(query?'<div class="empty">Keine Treffer.</div>':''));}
  main.innerHTML='<section class="work-area">'+html+'</section>';
  if($('#work-files-panel'))loadFiles();
  const p=$('#work-phase');if(p)p.onchange=()=>{const value=p.value;if(value==='archive'&&!confirm('Prüfung archivieren? Alle Lerninhalte bleiben erhalten.')){p.value=e.phase;return;}save(w=>WorkCore.phase(w,e.id,value)).catch(err=>toast(err.message));};
  const form=$('#work-search');if(form)form.onsubmit=event=>{event.preventDefault();query=new FormData(form).get('query');render();};
  const answer=$('#work-answer');if(answer)answer.oninput=()=>{typed=answer.value;};
 }
 async function handle(event){const b=event.target.closest('button[data-work]');if(!b||page!=='work')return;const a=b.dataset.work,id=b.dataset.id,e=work().exams.find(x=>x.id===current);
  try{
   if(['home','library','archive','stats','search','storage'].includes(a))go(a);
   else if(a.startsWith('file-'))await fileAction(a,id,e,b);
   else if(a==='open')go('exam',id);
   else if(a==='new')examEditor();
   else if(a==='edit'&&e)examEditor(e);
   else if(a==='exam'&&e)go('exam',e.id);
   else if(a==='item'&&e)itemEditor(e);
   else if(a==='edit-item'&&e)itemEditor(e,e.items.find(i=>i.id===id));
   else if(a==='remove'&&e&&confirm('Lerninhalt löschen? Eine laufende Abfrage kann dadurch beendet werden.'))await save(w=>WorkCore.removeItem(w,e.id,id));
   else if(a==='keep'&&e){await save(w=>WorkCore.keepItem(w,e.id,id));toast('In Wissensbibliothek gespeichert');}
   else if(['start','weak'].includes(a)&&e){if(e.session&&e.session.index<e.session.ids.length&&!confirm('Laufende Lerneinheit ersetzen? Bisherige Bewertungen bleiben erhalten.'))return;await save(w=>WorkCore.start(w,e.id,a==='weak'));go('session',e.id);}
   else if(a==='resume'&&e)go('session',e.id);
   else if(a==='reveal'){reveal=true;render();}
   else if(['grade-yes','grade-no'].includes(a)&&e){b.disabled=true;await save(w=>WorkCore.grade(w,e.id,id,a==='grade-yes'));reveal=false;typed='';render();}
  }catch(err){toast(err.message||'Vorgang fehlgeschlagen');b.disabled=false;}
 }

 const size=n=>n>=1048576?(n/1048576).toLocaleString('de-DE',{maximumFractionDigits:2})+' MiB':Math.ceil(n/1024)+' KiB';
 const accepted='.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv';
 const fileName=(r,e)=>r.refs.find(a=>a.examId===e.id).name;
 function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 async function loadFiles(){
  const seq=++fileSeq,target=$('#work-files-panel'),examId=current,mode=view;if(!target)return;
  try{
   const snap=await WorkFiles.snapshot(db),rows=snap.rows,w=WorkCore.migrate(snap.state?.work);
   WorkFiles.valid(rows,w.exams.map(e=>e.id));
   if(seq!==fileSeq||target!==$('#work-files-panel')||page!=='work'||mode!==view||examId!==current)return;
   const sum=WorkFiles.total(rows),warning=sum>=WorkFiles.WARN?'<p role="status">Speicherwarnung: Originaldateien nähern sich der App-Grenze. Bitte sichern und bereinigen.</p>':'';
   if(mode==='storage'){
    target.innerHTML='<p><strong>'+size(sum)+' / 40 MiB</strong> Originaldateien (einmalig gespeichert)</p>'+warning+'<p class="muted">Nur Originaldateien; Lerntexte, Browser-Overhead und andere App-Daten sind nicht eingerechnet.</p>'+w.exams.map(e=>row(e.title,'<p>'+size(WorkFiles.label(rows,e.id))+' zugeordnet · '+size(WorkFiles.reclaim(rows,e.id))+' bei Entfernung freigebbar</p>'+btn('open','Zur Prüfung',key('id',e.id)))).join('');
   }else{
    const e=w.exams.find(x=>x.id===examId);if(!e)return;const list=WorkFiles.examFiles(rows,e.id).sort((a,b)=>fileName(a,e).localeCompare(fileName(b,e),'de'));
    target.innerHTML='<p>'+list.length+' Dateien · '+size(WorkFiles.label(rows,e.id))+' zugeordnet · '+size(WorkFiles.reclaim(rows,e.id))+' freigebbar</p>'+warning+
    '<label><input id="work-compress" type="checkbox"> Bilder optional verkleinern (Originalauflösung kann verloren gehen; für Schaltpläne deaktiviert lassen)</label>'+
    '<label>Fotos und Dateien auswählen<input id="work-upload" type="file" accept="'+accepted+',image/*" multiple></label>'+
    '<label>Foto aufnehmen<input id="work-camera" type="file" accept="image/*" capture="environment"></label>'+
    '<p class="muted">Max. 15 MiB je Datei, 40 MiB Originaldateien insgesamt. Lokal gespeichert; noch keine KI-Übertragung.</p>'+
    (list.length?btn('file-clean','Dateien bereinigen / exportieren', '',true):'<p>Keine Originaldateien.</p>')+
    list.map(r=>row(fileName(r,e),'<p class="muted">'+size(r.blob.size)+(r.refs.length>1?' · Auch in anderer Prüfung verwendet':'')+'</p>'+(r.blob.type.startsWith('image/')&&!['image/heic','image/heif'].includes(r.blob.type)?btn('file-preview','Vorschau',key('id',r.hash))+' ':'')+btn('file-download','Exportieren',key('id',r.hash))+' '+btn('file-rename','Umbenennen',key('id',r.hash))+' '+btn('file-delete','Entfernen',key('id',r.hash)))).join('');
    for(const input of [$('#work-upload'),$('#work-camera')])input.onchange=async()=>{const picked=Array.from(input.files||[]);const compress=$('#work-compress').checked;input.value='';if(!picked.length||fileBusy)return;fileBusy=true;try{
     const prepared=[];let bytes=0;for(const item of picked){bytes+=item.size;if(bytes>WorkFiles.MAX_TOTAL)throw Error('Auswahl größer als 40 MiB');prepared.push(await WorkFiles.prepare(item,compress));}
     const result=await WorkFiles.mutate(db,(rows,ids)=>WorkFiles.add(rows,ids,e.id,prepared));toast(result.added+' neu, '+result.linked+' verknüpft, '+result.duplicates+' Duplikate.');if(page==='work')render();
    }catch(err){toast(err.message||'Dateiimport fehlgeschlagen');}finally{fileBusy=false;}};
   }
  }catch(err){if(seq===fileSeq&&target=== $('#work-files-panel'))target.textContent='Dateien konnten nicht geladen werden: '+err.message;}
 }
 async function fileAction(action,h,e,b){
  if(!e||fileBusy)return;fileBusy=true;
  try{
   const snap=await WorkFiles.snapshot(db),list=WorkFiles.examFiles(snap.rows,e.id),r=list.find(x=>x.hash===h);
   if(action==='file-download'&&r){download(r.blob,fileName(r,e));return;}
   if(action==='file-preview'&&r&&['image/jpeg','image/png','image/webp','image/gif'].includes(r.blob.type)){const url=URL.createObjectURL(r.blob),d=document.createElement('dialog'),heading=document.createElement('h2'),img=document.createElement('img'),close=document.createElement('button');heading.textContent=fileName(r,e);img.src=url;img.alt=fileName(r,e);img.style.cssText='max-width:100%;max-height:65vh;object-fit:contain';close.textContent='Schließen';close.onclick=()=>d.close();d.append(heading,img,close);document.body.append(d);d.addEventListener('close',()=>{URL.revokeObjectURL(url);d.remove();},{once:true});d.showModal();return;}
   if(action==='file-rename'&&r){const name=prompt('Dateiname einschließlich Endung',fileName(r,e));if(name!==null){await WorkFiles.mutate(db,rows=>WorkFiles.rename(rows,e.id,h,name));render();}return;}
   if(action==='file-delete'&&r){if(!confirm('Datei aus dieser Prüfung entfernen? Lerninhalte und andere Prüfungen bleiben erhalten.'))return;const freed=await WorkFiles.mutate(db,rows=>WorkFiles.remove(rows,e.id,[h]));toast(size(freed)+' freigegeben');render();return;}
   if(action==='file-clean'){
    const existing=list.map(x=>x.hash);
    $('#modal-title').textContent='Originaldateien bereinigen';
    $('#fields').innerHTML='<p>Wähle die zu entfernenden Dateien. Lerninhalte bleiben erhalten.</p>'+list.map(x=>'<label><input type="checkbox" name="remove" value="'+esc(x.hash)+'" '+(e.phase==='archive'?'checked':'')+'> '+esc(fileName(x,e))+' · '+size(x.blob.size)+(x.refs.length>1?' (geteilt)':'')+'</label>').join('')+'<p id="work-free-preview"></p><button type="button" class="settings-btn" id="work-export-files">Alle Originaldateien dieser Prüfung sichern (JSON)</button><p class="muted">Export separat speichern und kontrollieren, bevor du löscht.</p>';
    const preview=()=>{const chosen=new Set(Array.from($('#fields').querySelectorAll('input[name=remove]:checked'),x=>x.value));$('#work-free-preview').textContent='Freigebbar (geschätzt): '+size(list.reduce((s,x)=>s+(chosen.has(x.hash)&&x.refs.length===1?x.blob.size:0),0));};
    for(const checkbox of $('#fields').querySelectorAll('input[name=remove]'))checkbox.onchange=preview;preview();
    $('#work-export-files').onclick=async ev=>{ev.target.disabled=true;try{const latest=await WorkFiles.snapshot(db);const exam=WorkCore.migrate(latest.state?.work).exams.find(x=>x.id===e.id);if(!exam)throw Error('Prüfung fehlt');const packed=await WorkFiles.pack(WorkFiles.scoped(latest.rows,e.id));download(new Blob([JSON.stringify({format:'burak-exam-files-v1',exam,files:packed})],{type:'application/json'}),'BURAK-Pruefung-'+day()+'.json');toast('Export erstellt');}catch(err){toast(err.message);}finally{ev.target.disabled=false;}};
    editorAction=async()=>{const chosen=Array.from($('#fields').querySelectorAll('input[name=remove]:checked'),x=>x.value).filter(x=>existing.includes(x));if(!chosen.length){toast('Keine Dateien ausgewählt');return false;}if(!confirm('Ausgewählte Originaldateien endgültig aus dieser Prüfung entfernen?'))return false;try{const freed=await WorkFiles.mutate(db,rows=>WorkFiles.remove(rows,e.id,chosen));toast(size(freed)+' freigegeben');render();return true;}catch(err){toast(err.message);return false;}};
    modal.showModal();
   }
  }finally{fileBusy=false;}
 }
 function init(){main.addEventListener('click',handle);}
 return {render:renderWork,init};
})();
