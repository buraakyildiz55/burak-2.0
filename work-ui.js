'use strict';
const WorkUI=(()=>{
 let view='home',current=null,query='',reveal=false,typed='';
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
   html='<div class="row"><h2>Beruf</h2>'+btn('search','Suche')+'</div>'+row('BURAK AI','<p>Persönlicher Lernassistent</p><p class="muted">Online-KI noch nicht eingerichtet. Lokales Lernen verfügbar; keine Kosten.</p>')+'<div class="row"><h3>Aktive Prüfungen</h3>'+btn('new','+ Neu','',true)+'</div>'+ (w.exams.filter(e=>e.phase!=='archive').map(examCard).join('')||'<div class="empty">Noch keine Prüfungen.</div>')+row('Dein Wissen',btn('library','Wissensbibliothek')+' '+btn('archive','Prüfungsarchiv')+' '+btn('stats','Lernstatistik'));
  }else if(view==='exam'){
   const s=WorkCore.stats(e);
   html=btn('home','‹ Beruf')+'<div class="row"><h2>'+esc(e.title)+'</h2>'+btn('edit','Bearbeiten')+'</div><p>'+esc(e.subject)+' · '+esc(formatDate(e.date))+'</p>'+row('Prüfungsphase','<p>'+esc(phaseNames[e.phase])+'</p><label>Phase<select id="work-phase">'+Object.entries(phaseNames).map(([v,n])=>'<option value="'+v+'" '+(v===e.phase?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+(e.instructions?text(e.instructions):'')+(e.aids?'<p>Hilfsmittel: '+esc(e.aids)+'</p>':''))+row('Lernfortschritt','<p>'+s.seen+' / '+s.total+' Fragen bearbeitet · '+(s.accuracy===null?'Noch keine Bewertung':s.accuracy+' % richtige Antworten')+'</p>'+(!['collect','prepare','archive'].includes(e.phase)?btn('start','Lerneinheit beginnen','',true)+' '+btn('weak','Schwache Themen')+(e.session?btn('resume','Fortsetzen'):''):'<p class="muted">Abfragen sind erst in der Lernphase aktiv.</p>'))+'<div class="row"><h3>Lernmaterial</h3>'+btn('item','+ Inhalt','',true)+'</div>'+ (e.items.map(i=>itemCard(i,'<div class="row">'+btn('edit-item','Bearbeiten',key('id',i.id))+btn('keep','Bibliothek',key('id',i.id))+btn('remove','Löschen',key('id',i.id))+'</div>')).join('')||'<div class="empty">Noch kein Lernmaterial.</div>');
  }else if(view==='session'){
   const s=e.session;
   html=btn('exam','‹ Prüfung')+'<h2>Lerneinheit</h2>';
   if(!s||s.index===s.ids.length){html+=row('Auswertung',s?'<p>'+s.results.filter(r=>r.correct).length+' von '+s.ids.length+' selbst als richtig bewertet.</p>'+btn('weak','Schwache Themen wiederholen'): '<p>Keine aktive Lerneinheit.</p>');}
   else{const i=e.items.find(i=>i.id===s.ids[s.index]);html+=row('Frage '+(s.index+1)+' / '+s.ids.length,'<p>'+esc(i.topic)+'</p><h3>'+esc(i.title)+'</h3>'+text(i.body)+(i.kind==='question'?'<label>Deine Antwort<textarea id="work-answer" '+(reveal?'readonly':'')+'>'+esc(typed)+'</textarea></label>':'')+(reveal?'<h3>Musterantwort</h3>'+text(i.answer)+'<p class="muted">Selbstbewertung (keine KI-Bewertung).</p>'+btn('grade-no','Noch unsicher',key('id',i.id))+' '+btn('grade-yes','Richtig',key('id',i.id),true):btn('reveal','Antwort anzeigen','',true)));}
  }else if(view==='library'){html=btn('home','‹ Beruf')+'<h2>Wissensbibliothek</h2>'+ (w.library.map(i=>itemCard(i)).join('')||'<div class="empty">Übernimm Inhalte aus deinen Prüfungen.</div>');}
  else if(view==='archive'){html=btn('home','‹ Beruf')+'<h2>Prüfungsarchiv</h2>'+ (w.exams.filter(e=>e.phase==='archive').map(examCard).join('')||'<div class="empty">Keine abgeschlossenen Prüfungen.</div>');}
  else if(view==='stats'){html=btn('home','‹ Beruf')+'<h2>Lernstatistik</h2>'+ (w.exams.map(e=>{const s=WorkCore.stats(e);return row(e.title,'<p>'+s.seen+' / '+s.total+' Fragen · '+s.attempts+' Versuche · '+(s.accuracy===null?'Noch keine Bewertung':s.accuracy+' % richtig')+'</p>');}).join('')||'<div class="empty">Noch keine Prüfungen.</div>');}
  else if(view==='search'){html=btn('home','‹ Beruf')+'<h2>Lerninhalte suchen</h2><form id="work-search">'+field('query','Suchbegriff',query,'search',true)+'<button class="primary">Suchen</button></form>'+ (WorkCore.search(w,query).map(i=>itemCard(i,i.examId?btn('open','Zur Prüfung',key('id',i.examId)):'')).join('')||(query?'<div class="empty">Keine Treffer.</div>':''));}
  main.innerHTML='<section class="work-area">'+html+'</section>';
  const p=$('#work-phase');if(p)p.onchange=()=>{const value=p.value;if(value==='archive'&&!confirm('Prüfung archivieren? Alle Lerninhalte bleiben erhalten.')){p.value=e.phase;return;}save(w=>WorkCore.phase(w,e.id,value)).catch(err=>toast(err.message));};
  const form=$('#work-search');if(form)form.onsubmit=event=>{event.preventDefault();query=new FormData(form).get('query');render();};
  const answer=$('#work-answer');if(answer)answer.oninput=()=>{typed=answer.value;};
 }
 async function handle(event){const b=event.target.closest('button[data-work]');if(!b||page!=='work')return;const a=b.dataset.work,id=b.dataset.id,e=work().exams.find(x=>x.id===current);
  try{
   if(['home','library','archive','stats','search'].includes(a))go(a);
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
 function init(){main.addEventListener('click',handle);}
 return {render:renderWork,init};
})();
