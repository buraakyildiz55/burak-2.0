'use strict';
const WorkUI=(()=>{
 let view='home',current=null,query='',reveal=false,typed='',fileSeq=0,fileBusy=false,feedback=null;
 const phaseNames={collect:'Material sammeln',prepare:'Vorbereiten',learn:'Lernen',simulate:'Probeklausur',archive:'Archiviert'};
 const kindNames={note:'Notiz',summary:'Zusammenfassung',card:'Karteikarte',question:'Freie Frage',choice:'Auswahlfrage',numeric:'Rechenaufgabe'};
 const btn=(action,label,extra='',primary=false)=>'<button type="button" class="'+(primary?'primary':'small')+'" data-work="'+action+'" '+extra+'>'+esc(label)+'</button>';
 const key=(name,value)=>'data-'+name+'="'+esc(value)+'"';
 const row=(title,body)=>'<div class="card"><h3>'+esc(title)+'</h3>'+body+'</div>';
 const field=(name,label,value='',type='text',required=false)=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" '+(required?'required ':'')+'value="'+esc(value)+'"></label>';
 const area=(name,label,value='')=>'<label>'+esc(label)+'<textarea name="'+name+'" maxlength="200000">'+esc(value)+'</textarea></label>';
 const text=v=>'<div class="note">'+esc(v)+'</div>';
 const work=()=>state.work||WorkCore.initial();
 const save=fn=>commit(s=>{const w=WorkCore.migrate(s.work);fn(w);return {...s,work:w};});
 function go(v,e=null){view=v;current=e;reveal=false;typed='';feedback=null;render();}
 function editor(title,fields,fn){$('#modal-title').textContent=title;$('#fields').innerHTML=fields;editorAction=async data=>{try{await fn(data);return true;}catch(e){toast(e.message||'Ungültige Eingabe');return false;}};modal.showModal();}
 function examEditor(e=null){editor(e?'Prüfung bearbeiten':'Neue Prüfung',field('title','Titel',e?.title,'text',true)+field('subject','Fach',e?.subject,'text',true)+field('date','Prüfungsdatum',e?.date||day(),'date',true)+area('instructions','Lehrervorgaben',e?.instructions)+area('aids','Erlaubte Hilfsmittel',e?.aids)+field('result','Prüfungsergebnis (optional)',e?.result)+area('topics','Prüfungsthemen (je Zeile eines)',e?.topics?.join('\n'))+area('priorities','Besonders prüfungsrelevante Themen laut Lehrer (je Zeile)',e?.priorityTopics?.join('\n')),data=>save(w=>{const priorityTopics=data.priorities.split('\n').map(t=>t.trim()).filter(Boolean),patch={...data,priorityTopics,topics:[...new Set([...data.topics.split('\n').map(t=>t.trim()).filter(Boolean),...priorityTopics])]};if(e)WorkCore.editExam(w,e.id,patch);else{current=WorkCore.addExam(w,data);WorkCore.editExam(w,current,patch);view='exam';}}));}
 function itemEditor(e,i=null){editor(i?'Lerninhalt bearbeiten':'Lerninhalt hinzufügen',(i?'':'<label>Art<select name="kind">'+Object.entries(kindNames).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select></label>')+field('title','Titel oder Frage',i?.title,'text',true)+field('topic','Thema',i?.topic)+area('body','Inhalt / Erklärung',i?.body)+area('answer','Musterantwort (für Fragen und Karten erforderlich)',i?.answer)+field('source','Quelle (optional)',i?.source)+field('checked','Quellenstand / Prüfdatum',i?.checked)+ '<label>Schwierigkeit<select name="level">'+[['easy','Leicht'],['medium','Mittel'],['hard','Schwer']].map(([v,n])=>'<option value="'+v+'" '+(v===(i?.level||'medium')?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+field('points','Punkte',i?.points||1,'number')+area('options','Nur Auswahlfrage: Optionen je Zeile',i?.options?.join('\n'))+field('keys','Richtige Optionsnummern (z. B. 1,3)',i?.keys?.map(n=>n+1).join(','))+field('number','Nur Rechenaufgabe: Zahlenlösung',i?.number)+field('tolerance','Absolute Toleranz',i?.tolerance??0)+field('unit','Einheit',i?.unit),data=>save(w=>{const kind=i?.kind||data.kind;const d={...data,points:Number(data.points)};if(kind==='choice'){d.options=data.options.split('\n').map(x=>x.trim()).filter(Boolean);d.keys=data.keys.split(',').map(x=>Number(x.trim())-1);}else{delete d.options;delete d.keys;}if(kind==='numeric'){d.number=WorkCore.number(data.number);d.tolerance=WorkCore.number(data.tolerance);}else{delete d.number;delete d.tolerance;delete d.unit;}return i?WorkCore.editItem(w,e.id,i.id,d):WorkCore.addItem(w,e.id,d);}));}
 function itemCard(i,actions=''){return row(i.title,'<p class="muted">'+esc(kindNames[i.kind])+' · '+esc(i.topic||'Ohne Thema')+'</p>'+text(i.body)+(i.answer?'<details><summary>Musterantwort</summary>'+text(i.answer)+'</details>':'')+(i.source?'<p class="muted">Quelle: '+esc(i.source)+' · '+esc(i.checked||'Nicht auf Aktualität geprüft')+'</p>':'')+actions);}
 function examCard(e){const s=WorkCore.stats(e);return row(e.title,'<p>'+esc(e.subject)+' · '+esc(formatDate(e.date))+'</p><p class="muted">'+esc(phaseNames[e.phase])+' · '+s.seen+'/'+s.total+' Fragen bearbeitet</p>'+btn('open','Öffnen',key('id',e.id),true));}
 function renderWork(){
  const w=work(),e=w.exams.find(x=>x.id===current);
  if(['exam','session'].includes(view)&&!e){view='home';current=null;}
  let html='';
  if(view==='home'){
   html='<div class="row"><h2>Beruf</h2>'+btn('search','Suche')+'</div>'+row('BURAK AI','<p>Persönlicher Lernassistent</p><p class="muted">'+esc(WorkAI.status())+'</p>'+btn('ai','KI-Chat öffnen','',true)+' '+btn('ai-config','KI einrichten'))+'<div class="row"><h3>Aktive Prüfungen</h3>'+btn('new','+ Neu','',true)+'</div>'+ (w.exams.filter(e=>e.phase!=='archive').map(examCard).join('')||'<div class="empty">Noch keine Prüfungen.</div>')+row('Dein Wissen',btn('library','Wissensbibliothek')+' '+btn('archive','Prüfungsarchiv')+' '+btn('stats','Lernstatistik')+' '+btn('storage','Speicherverwaltung')+' '+btn('restore-exam','Prüfung importieren')+' '+btn('all-plans','Lernplanung'));
  }else if(view==='exam'){
   const s=WorkCore.stats(e);
   html=btn('home','‹ Beruf')+'<div class="row"><h2>'+esc(e.title)+'</h2>'+btn('edit','Bearbeiten')+'</div><p>'+esc(e.subject)+' · '+esc(formatDate(e.date))+'</p>'+row('Prüfungsphase','<p>'+esc(phaseNames[e.phase])+'</p><label>Phase<select id="work-phase">'+Object.entries(phaseNames).map(([v,n])=>'<option value="'+v+'" '+(v===e.phase?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+(e.instructions?text(e.instructions):'')+(e.aids?'<p>Hilfsmittel: '+esc(e.aids)+'</p>':''))+row('Lernfortschritt','<p>'+s.seen+' / '+s.total+' Fragen bearbeitet · '+(s.accuracy===null?'Noch keine Bewertung':s.accuracy+' % richtige Antworten')+'</p>'+(!['collect','prepare','archive'].includes(e.phase)?btn('start','Lerneinheit beginnen','',true)+' '+btn('weak','Schwache Themen')+' '+btn('mode','Lernmodus / Probeklausur')+(e.session?btn('resume','Fortsetzen'):''):'<p class="muted">Abfragen sind erst in der Lernphase aktiv.</p>'))+row('Prüfungsthemen',(WorkCore.conflicts(e).length?'<p role="status">Mögliche Widersprüche: '+WorkCore.conflicts(e).map(c=>esc(c.title)).join(', ')+'. Musterlösungen und Quellen vergleichen.</p>':'')+WorkCore.topics(e).map(t=>'<p>'+esc(t.title)+(t.priority?' · Hohe Priorität':'')+' · '+(t.missing?'Noch keine Fragen':t.weak+' offen / unsicher von '+t.total)+'</p>').join('')+btn('plan','Lernplanung')+' '+btn('package','Lernpaket importieren')+' '+btn('context','ChatGPT-Auftrag exportieren')+' '+btn('from-library','Aus Bibliothek übernehmen')+' '+btn('exam-ai','BURAK AI öffnen'))+'<div class="row"><h3>Lernmaterial</h3>'+btn('item','+ Inhalt','',true)+'</div>'+ (e.items.map(i=>itemCard(i,'<div class="row">'+btn('edit-item','Bearbeiten',key('id',i.id))+btn('keep','Bibliothek',key('id',i.id))+btn('remove','Löschen',key('id',i.id))+'</div>')).join('')||'<div class="empty">Noch kein Lernmaterial.</div>')+row('Originalunterlagen','<div id="work-files-panel">Dateien werden geladen …</div>');
  }else if(view==='session'){
   const s=e.session;
   html=btn('exam','‹ Prüfung')+'<h2>'+(s?.mode==='mock'?'Probeklausur':'Lerneinheit')+'</h2>';
   if(feedback&&s?.mode==='learn'&&feedback.sessionId===s.id){html+=row(feedback.right?'Richtig beantwortet':'Noch nicht richtig',text(feedback.title)+text(feedback.answer)+btn('next-feedback','Weiter','',true));}
   else if(!s||s.index===s.ids.length){const score=WorkCore.score(e);html+=row('Auswertung',s?'<p>'+s.results.filter(r=>r.correct===true).length+' von '+s.ids.length+' richtig · '+score.points+' / '+score.max+' Punkte ('+score.percent+' %)'+(score.pending?' · '+score.pending+' Bewertungen offen':'')+'</p><p class="muted">Keine offizielle IHK-Note. Freie Antworten werden anhand der Musterlösung selbst bewertet; Teilpunkte sind möglich.</p>'+s.results.map(r=>{const i=e.items.find(x=>x.id===r.id);return '<details '+(r.correct===null?'open':'')+'><summary>'+ (r.correct===null?'Bewertung offen: ':r.correct?'✓ ':'✗ ')+esc(i.title)+'</summary>'+text(i.answer)+(r.submitted?text('Deine Antwort: '+r.submitted):'')+(r.correct===null?'<label>Teilpunkte (0–'+r.max+')<input data-mock-points type="number" min="0" max="'+r.max+'" step="1" value="0"></label>'+btn('review-mock','Bewertung speichern',key('id',i.id),true)+btn('review-ai','KI-Rückmeldung',key('id',i.id))+'<div data-mock-ai role="status"></div>':'<p>'+r.points+' / '+r.max+' Punkte</p>')+'</details>';}).join('')+btn('weak','Schwache Themen wiederholen'): '<p>Keine aktive Lerneinheit.</p>');}
   else{const i=e.items.find(i=>i.id===s.ids[s.index]);let controls=btn('speak-question','Frage vorlesen',key('id',i.id))+' ';
    if(i.kind==='choice'){
     let selected=[];try{selected=JSON.parse(s.draft||'[]');if(!Array.isArray(selected))selected=[];}catch{}
     controls+='<p>'+ (i.keys.length===1?'Eine Antwort auswählen':'Alle richtigen Antworten auswählen')+'</p>'+i.options.map((o,k)=>'<label><input name="work-choice" type="'+(i.keys.length===1?'radio':'checkbox')+'" value="'+k+'" '+(selected.includes(k)?'checked':'')+'> '+esc(o)+'</label>').join('')+btn('submit-objective','Antwort abgeben',key('id',i.id),true);
    }else if(i.kind==='numeric'){controls+='<label>Zahlenwert '+esc(i.unit||'')+'<input id="work-answer" inputmode="decimal" value="'+esc(s.draft)+'"></label>'+btn('submit-objective','Antwort abgeben',key('id',i.id),true);}
    else if(s.mode==='mock'&&i.kind==='question'){controls+='<label>Deine Prüfungsantwort<textarea id="work-answer" maxlength="20000">'+esc(s.draft)+'</textarea></label>'+btn('dictate-answer','Antwort diktieren')+' '+btn('submit-mock-open','Antwort abgeben',key('id',i.id),true);}
    else{controls+=(i.kind==='question'?'<label>Deine Antwort<textarea id="work-answer" maxlength="20000" '+(reveal?'readonly':'')+'>'+esc(s.draft)+'</textarea></label>':'')+ (i.kind==='question'&&!reveal?btn('dictate-answer','Antwort diktieren')+' '+btn('ai-grade','KI-Rückmeldung',key('id',i.id))+'<div id="work-ai-grade" role="status"></div>':'')+(reveal?'<h3>Musterantwort</h3>'+text(i.answer)+'<p class="muted">Selbstbewertung anhand Musterantwort. KI-Rückmeldungen sind unverbindlich.</p>'+btn('grade-no','Noch unsicher',key('id',i.id))+' '+btn('grade-yes','Richtig',key('id',i.id),true):btn('reveal','Antwort anzeigen','',true));}
    html+=row('Frage '+(s.index+1)+' / '+s.ids.length,(s.deadline!==null?'<p id="work-clock" role="timer"></p>':'')+'<p>'+esc(i.topic)+'</p><h3>'+esc(i.title)+'</h3>'+text(i.body)+controls);}
  }else if(view==='library'){html=btn('home','‹ Beruf')+'<h2>Wissensbibliothek</h2>'+ (w.library.map(i=>itemCard(i)).join('')||'<div class="empty">Übernimm Inhalte aus deinen Prüfungen.</div>');}
  else if(view==='archive'){html=btn('home','‹ Beruf')+'<h2>Prüfungsarchiv</h2>'+ (w.exams.filter(e=>e.phase==='archive').map(examCard).join('')||'<div class="empty">Keine abgeschlossenen Prüfungen.</div>');}
  else if(view==='stats'){html=btn('home','‹ Beruf')+'<h2>Lernstatistik</h2>'+ (w.exams.map(e=>{const s=WorkCore.stats(e);return row(e.title,'<p>'+s.seen+' / '+s.total+' Fragen · '+s.attempts+' Versuche · '+(s.accuracy===null?'Noch keine Bewertung':s.accuracy+' % richtig')+'</p>'+e.history.slice(-10).reverse().map(h=>'<p class="muted">'+esc(h.date.slice(0,10))+' · '+(h.mode==='mock'?'Probeklausur':'Lernen')+' · '+h.points+'/'+h.max+' Punkte'+(h.complete?'':' · unvollständig')+'</p>').join(''));}).join('')||'<div class="empty">Noch keine Prüfungen.</div>');}
  else if(view==='all-plans'){html=btn('home','‹ Beruf')+'<h2>Lernplanung</h2>'+ (w.exams.filter(e=>e.phase!=='archive').map(e=>row(e.title,e.plan.map(p=>'<p>'+esc(formatDate(p.date))+' · '+esc(p.topic)+' · '+p.minutes+' Min. '+(p.done?'✓':'')+'</p>').join('')+btn('open','Zur Prüfung',key('id',e.id)))).join('')||'<p>Keine aktiven Prüfungen.</p>');}
  else if(view==='storage'){html=btn('home','‹ Beruf')+'<h2>Speicherverwaltung</h2>'+row('Originaldateien','<div id="work-files-panel">Dateien werden geladen …</div>');}
  else if(view==='ai'){html=WorkAI.render(e||null);}
  else if(view==='search'){html=btn('home','‹ Beruf')+'<h2>Lerninhalte suchen</h2><form id="work-search">'+field('query','Suchbegriff',query,'search',true)+'<button class="primary">Suchen</button></form>'+ (WorkCore.search(w,query).map(i=>itemCard(i,i.examId?btn('open','Zur Prüfung',key('id',i.examId)):'')).join('')||(query?'<div class="empty">Keine Treffer.</div>':''));}
  main.innerHTML='<section class="work-area">'+html+'</section>';
  if($('#work-files-panel'))loadFiles();
  if(view==='ai')WorkAI.mount(e||null,render);
  const p=$('#work-phase');if(p)p.onchange=()=>{const value=p.value;if(value==='archive'&&!confirm('Prüfung archivieren? Alle Lerninhalte bleiben erhalten.')){p.value=e.phase;return;}save(w=>WorkCore.phase(w,e.id,value)).catch(err=>toast(err.message));};
  const form=$('#work-search');if(form)form.onsubmit=event=>{event.preventDefault();query=new FormData(form).get('query');render();};
  const answer=$('#work-answer'),s=e?.session;
  if(view==='session'&&s&&s.index<s.ids.length){
   const storeDraft=value=>{const examId=e.id,sessionId=s.id,itemId=s.ids[s.index];commit(st=>{WorkCore.draft(st.work,examId,sessionId,itemId,value);return st;},undefined,false).catch(()=>{});};
   if(answer)answer.oninput=()=>storeDraft(answer.value);
   for(const input of main.querySelectorAll('[name=work-choice]'))input.onchange=()=>storeDraft(JSON.stringify([...main.querySelectorAll('[name=work-choice]:checked')].map(x=>Number(x.value))));
   tick();
  }
 }
 async function handle(event){const b=event.target.closest('button[data-work]');if(!b||page!=='work')return;const a=b.dataset.work,id=b.dataset.id,e=work().exams.find(x=>x.id===current);
  try{
   if(['home','library','archive','stats','search','storage','all-plans'].includes(a))go(a);
   else if(a.startsWith('file-'))await fileAction(a,id,e,b);
   else if(a==='open')go('exam',id);
   else if(a==='ai')go('ai');
   else if(a==='exam-ai'&&e)go('ai',e.id);
   else if(a==='ai-config')WorkAI.configure(()=>render());
   else if(a==='new')examEditor();
   else if(a==='restore-exam')restoreEditor();
   else if(a==='package'&&e)packageEditor(e);
   else if(a==='context'&&e)await contextExport(e);
   else if(a==='plan'&&e)planEditor(e);
   else if(a==='from-library'&&e)libraryEditor(e);
   else if(a==='mode'&&e)modeEditor(e);
   else if(a==='submit-mock-open'&&e){const answer=$('#work-answer').value.trim();if(!answer&&!confirm('Diese Frage ohne Antwort abgeben?'))return;b.disabled=true;await save(w=>WorkCore.submitOpenMock(w,e.id,id,answer));}
   else if(a==='review-mock'&&e){const points=Number(b.closest('details').querySelector('[data-mock-points]').value);await save(w=>WorkCore.reviewMock(w,e.id,id,points));}
   else if(a==='review-ai'&&e){const i=e.items.find(x=>x.id===id),r=e.session.results.find(x=>x.id===id),target=b.closest('details').querySelector('[data-mock-ai]');if(!confirm('Diese Prüfungsantwort und Musterlösung an deinen KI-Worker senden?'))return;b.disabled=true;target.textContent='KI-Rückmeldung läuft …';try{const result=await WorkAI.evaluate(i,r.submitted);if(target.isConnected)target.textContent=result;}catch(err){if(target.isConnected)target.textContent=err.message;}finally{b.disabled=false;}}
   else if(a==='submit-objective'&&e){const i=e.items.find(x=>x.id===id),mock=e.session.mode==='mock';const answer=i.kind==='choice'?[...main.querySelectorAll('[name=work-choice]:checked')].map(x=>Number(x.value)):$('#work-answer').value;if(i.kind==='choice'?!answer.length:!String(answer).trim()){toast('Bitte Antwort eingeben');return;}b.disabled=true;let right;await save(w=>{right=WorkCore.submit(w,e.id,id,answer);});if(!mock){feedback={sessionId:e.session.id,right,title:i.title,answer:i.answer};render();}}
   else if(a==='edit'&&e)examEditor(e);
   else if(a==='exam'&&e)go('exam',e.id);
   else if(a==='item'&&e)itemEditor(e);
   else if(a==='edit-item'&&e)itemEditor(e,e.items.find(i=>i.id===id));
   else if(a==='remove'&&e&&confirm('Lerninhalt löschen? Eine laufende Abfrage kann dadurch beendet werden.'))await save(w=>WorkCore.removeItem(w,e.id,id));
   else if(a==='keep'&&e){await save(w=>WorkCore.keepItem(w,e.id,id));toast('In Wissensbibliothek gespeichert');}
   else if(['start','weak'].includes(a)&&e){if(e.session&&(e.session.index<e.session.ids.length||WorkCore.score(e).pending)&&!confirm('Laufende oder noch nicht vollständig bewertete Lerneinheit ersetzen? Bisherige Bewertungen bleiben erhalten.'))return;await save(w=>WorkCore.start(w,e.id,a==='weak'));go('session',e.id);}
   else if(a==='resume'&&e)go('session',e.id);
   else if(a==='speak-question'&&e){const i=e.items.find(x=>x.id===id);WorkAI.speak(i.title+' '+i.body);}
   else if(a==='dictate-answer'){WorkAI.dictate($('#work-answer'));}
   else if(a==='ai-grade'&&e){const i=e.items.find(x=>x.id===id),answer=$('#work-answer').value.trim(),target=$('#work-ai-grade');if(!answer)throw Error('Bitte zuerst antworten');if(!confirm('Diese Frage, Musterlösung und deine Antwort zur unverbindlichen KI-Rückmeldung an deinen Worker senden?'))return;b.disabled=true;target.textContent='KI-Rückmeldung läuft …';try{const result=await WorkAI.evaluate(i,answer);if(target.isConnected)target.textContent=result;}catch(err){if(target.isConnected)target.textContent=err.message;}finally{b.disabled=false;}}
   else if(a==='next-feedback'){feedback=null;render();}
   else if(a==='reveal'){reveal=true;render();}
   else if(['grade-yes','grade-no'].includes(a)&&e){b.disabled=true;await save(w=>WorkCore.grade(w,e.id,id,a==='grade-yes',WorkCore.exam(w,e.id).session.draft));reveal=false;typed='';render();}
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

 function modeEditor(e){editor('Lernmodus','<label>Modus<select name="mode"><option value="learn">Lernen (alle Fragearten)</option><option value="mock">Probeklausur (Auswahl, Rechnen, freie Antworten)</option></select></label><label>Schwierigkeit<select name="level"><option value="all">Alle</option><option value="easy">Leicht</option><option value="medium">Mittel</option><option value="hard">Schwer</option></select></label>'+field('minutes','Prüfungsdauer in Minuten',30,'number')+'<label><input type="checkbox" name="weak"> Nur unsichere und fällige Fragen</label><p class="muted">Probeklausur: Lösungen erst nach Ende, Zeit läuft auch beim Schließen der App.</p>',async data=>{if(e.session&&(e.session.index<e.session.ids.length||WorkCore.score(e).pending)&&!confirm('Laufende oder noch nicht vollständig bewertete Lerneinheit ersetzen?'))throw Error('Abgebrochen');await save(w=>WorkCore.start(w,e.id,!!data.weak,data.mode,data.level,Number(data.minutes)));go('session',e.id);});}
 let expiring=false;
 function tick(){const node=$('#work-clock');if(page!=='work'||view!=='session'||!node)return;const s=work().exams.find(x=>x.id===current)?.session;if(!s||s.deadline===null)return;const left=Math.max(0,Math.ceil((s.deadline-Date.now())/1000));node.textContent='Verbleibend: '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(!left&&!expiring){expiring=true;save(w=>WorkCore.expire(w,current)).catch(()=>{}).finally(()=>{expiring=false;});}}
 function packageEditor(e){editor('Lernpaket importieren','<p>Füge ein JSON-Lernpaket von ChatGPT ein oder wähle eine JSON-Datei. Format: burak-learning-v1. Vorhandene Inhalte bleiben erhalten.</p><input type="file" id="work-package-file" accept=".json,application/json">'+area('json','Lernpaket (JSON)'),async data=>{const file=$('#work-package-file').files[0];if(file&&file.size>2*1024*1024)throw Error('Lernpaket zu groß');const raw=file?await file.text():data.json;if(raw.length>2*1024*1024)throw Error('Lernpaket zu groß');const pack=JSON.parse(raw);let n;await save(w=>{n=WorkCore.importPack(w,e.id,pack);});toast(n+' neue Lerninhalte');});}
 function libraryEditor(e){const items=work().library;editor('Aus Bibliothek übernehmen',items.map(i=>'<label><input type="checkbox" name="library-item" value="'+esc(i.id)+'"> '+esc(i.title)+'</label>').join('')||'<p>Bibliothek leer.</p>',()=>save(w=>{const picked=[...$('#fields').querySelectorAll('[name=library-item]:checked')];for(const x of picked)WorkCore.transfer(w,e.id,x.value);}));}
 function planEditor(e){editor('Lernplanung',field('minutes','Verfügbare Minuten pro Tag',e.minutes,'number',true)+'<p>Bestehende erledigte Lerneinheiten bleiben erhalten; offene werden neu geplant.</p>'+e.plan.map(p=>'<label><input type="checkbox" data-plan-date="'+esc(p.date)+'" '+(p.done?'checked':'')+'> '+esc(p.date)+' · '+esc(p.topic)+' · '+p.minutes+' Min.</label>'+(p.blocks?'<div class="muted">'+p.blocks.map(b=>esc(b.topic)+' ('+b.minutes+' Min.)').join(' · ')+'</div>':'')).join(''),async data=>{const done=[...$('#fields').querySelectorAll('[data-plan-date]')].map(x=>({date:x.dataset.planDate,done:x.checked}));await save(w=>{const latest=WorkCore.exam(w,e.id);for(const d of done){const p=latest.plan.find(x=>x.date===d.date);if(p)p.done=d.done;}WorkCore.makePlan(w,e.id,day(),Number(data.minutes));});});}
 async function contextExport(e){const snap=await WorkFiles.snapshot(db);const rows=WorkFiles.examFiles(snap.rows,e.id);const instruction={format:'burak-chatgpt-context-v1',instruction:'Erstelle aus den separat hochgeladenen Prüfungsunterlagen ein JSON-Lernpaket im Format burak-learning-v1. Verwende geprüfte Quellen, kennzeichne Unsicherheit, keine erfundenen Quellen. items: kind note|summary|card|question|choice|numeric, title, body, answer, topic, source, checked, level easy|medium|hard, points. choice: options als Texte, keys als nullbasierte Indizes. numeric: number, tolerance, unit. topics als Textliste. Nur JSON, maximal 1000 items. Bestehende Inhalte nicht unnötig wiederholen.',exam:{title:e.title,subject:e.subject,date:e.date,instructions:e.instructions,aids:e.aids,topics:e.topics},existing:e.items.map(i=>({title:i.title,topic:i.topic,attempts:i.attempts,correct:i.correct})),files:rows.map(r=>fileName(r,e))};download(new Blob([JSON.stringify(instruction,null,2)],{type:'application/json'}),'BURAK-ChatGPT-Auftrag.json');toast('Auftrag exportiert. Originaldateien separat exportieren und in ChatGPT hochladen.');}
 function restoreEditor(){editor('Prüfung aus Sicherung importieren','<p>Importiert eine Kopie der Prüfung und ihrer Originaldateien. Bestehende Prüfungen und Planung bleiben unverändert.</p><input id="work-restore-file" type="file" accept=".json,application/json" required>',async()=>{const file=$('#work-restore-file').files[0];if(!file||file.size>WorkFiles.MAX_BACKUP)throw Error('Datei fehlt oder zu groß');const raw=JSON.parse(await file.text());if(raw.format!=='burak-exam-files-v1'||!raw.exam)throw Error('Kein Einzelprüfungsexport');const files=await WorkFiles.unpack(raw.files,[raw.exam.id]);let newId;await commit(st=>{newId=WorkCore.restoreExam(st.work,raw.exam);return st;},(rows,st)=>{WorkFiles.add(rows,st.work.exams.map(x=>x.id),newId,files.map(r=>({hash:r.hash,blob:r.blob,name:r.refs[0].name})));return rows;});go('exam',newId);toast('Prüfung wiederhergestellt');});}
 function init(){main.addEventListener('click',handle);setInterval(tick,1000);}
 return {render:renderWork,init};
})();
