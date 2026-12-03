'use strict';
const $=s=>document.querySelector(s), main=$('#main'), nav=$('#nav'), modal=$('#modal');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const id=()=>crypto.randomUUID?.()||`${Date.now()}-${Math.random()}`;
const initial=()=>({...PlannerCore.initial(),work:WorkCore.initial()});
let state=initial(), db, page='today', selected=day(), editorAction=null, toastTimer;
const tabs=[['today','Heute','<path d="M3 11 12 3l9 8v10h-6v-7H9v7H3z"/>'],['plan','Planung','<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>'],['islam','Islam','<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/><path d="M17 3v6m-3-3h6"/>'],['money','Finanzen','<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 11h-6v5h6M3 8l13-5"/>'],['goals','Ziele','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'],['work','Lernen','<path d="m2 9 10-5 10 5-10 5zM6 11v6l6 3 6-3v-6m4-2v7"/>']];
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open('burak2',1);r.onupgradeneeded=()=>r.result.createObjectStore('app');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function read(key='state'){return new Promise((resolve,reject)=>{const r=db.transaction('app').objectStore('app').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
// Read and write in the same transaction so two v0.3 windows cannot overwrite
// each other's unrelated changes using an old in-memory snapshot.
function writeTransform(transform,replaceFiles){return new Promise((resolve,reject)=>{
 const tx=db.transaction('app','readwrite'), store=tx.objectStore('app'), request=store.get('state');
 let next, failure;
 request.onsuccess=()=>{try{
  const raw=request.result,current=raw?validate(raw):initial();
  next=validate(transform(structuredClone(current)));
  if(typeof replaceFiles==='function'){const files=store.get(WorkFiles.KEY);files.onsuccess=()=>{try{const rows=replaceFiles(files.result||[],next);WorkFiles.valid(rows,next.work.exams.map(e=>e.id));store.put(rows,WorkFiles.KEY);}catch(e){failure=e;tx.abort();}};}else if(replaceFiles!==undefined){WorkFiles.valid(replaceFiles,next.work.exams.map(e=>e.id));store.put(replaceFiles,WorkFiles.KEY);}
  if(raw?.version===1){const backup=store.get('pre-v0.3.0');backup.onsuccess=()=>{if(!backup.result)store.put(raw,'pre-v0.3.0');store.put(next,'state');};}
  else store.put(next,'state');
 }catch(e){failure=e;tx.abort();}};
 tx.oncomplete=()=>resolve(next);tx.onabort=()=>reject(failure||tx.error||Error('Transaktion abgebrochen'));tx.onerror=()=>reject(failure||tx.error);
});}
let queue=Promise.resolve();function commit(transform,replaceFiles,redraw=true){const job=queue.then(async()=>{state=await writeTransform(transform,replaceFiles);if(redraw)render();});queue=job.catch(()=>{});return job.catch(e=>{toast('Speichern fehlgeschlagen.');throw e;});}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3500);}
function formatDate(s){return new Date(s+'T12:00:00').toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});}
function render(){document.documentElement.dataset.theme=state.theme;nav.innerHTML=tabs.map(([key,title,svg])=>`<button data-page="${key}" class="${page===key?'active':''}" ${page===key?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${svg}</svg>${title}</button>`).join('');if(page==='today'||page==='plan')renderDay();else if(page==='work')WorkUI.render();else if(page==='goals')renderNotes();else if(page==='settings')renderSettings();else renderPlaceholder();}
function renderDay(){PlannerUI.render();}
function renderNotes(){main.innerHTML=`<div class="row"><h2>Entwicklung</h2><button class="primary" data-action="add-note">+ Notiz</button></div><p>Deine Gedanken an einem Ort.</p>${state.notes.map(n=>`<article class="card"><div class="row"><h3>${esc(n.title)}</h3><div class="p-note-actions"><button class="small" data-action="copy-note" data-id="${esc(n.id)}">Kopieren</button><button class="small" data-action="edit-note" data-id="${esc(n.id)}">Bearbeiten</button></div></div><div class="note">${esc(n.body)}</div><p class="muted">${esc(n.date)}</p></article>`).join('')||'<div class="empty">Noch keine Notizen.</div>'}<p>Gewohnheiten, Ziele, Tagebuch und Schlaftracker folgen.</p>`;}
function renderPlaceholder(){const info={islam:['Islam','Diyanet-Gebetszeiten, Qibla-Kompass, Gebetstracker und religiöse Inhalte.'],money:['Finanzen','Einnahmen, Ausgaben, Konten, Budgets und Sparziele nach dem Vorbild von Monee.'],work:['Ausbildung','Arbeitszeiten, Prüfungen, Lernorganisation und Schulnotizen.']}[page];main.innerHTML=`<h2>${info[0]}</h2><div class="card"><span class="eyebrow green">IN ENTWICKLUNG</span><p>${info[1]}</p><p>Dieser Bereich ist in Version 0.1 noch nicht funktionsfähig.</p></div>`;}
function renderSettings(){main.innerHTML=`<h2>Einstellungen</h2><div class="card"><h3>Erscheinungsbild</h3><label for="theme">Design</label><select id="theme"><option value="dark" ${state.theme==='dark'?'selected':''}>Dunkel</option><option value="light" ${state.theme==='light'?'selected':''}>Hell</option></select></div><div class="card"><h3>Datensicherung</h3><p>Deine Daten liegen in der lokalen Browser-Datenbank. Ein Backup ist wichtig, falls der Speicher gelöscht wird.</p><button class="settings-btn" data-action="export">Backup exportieren</button><button class="settings-btn" data-action="import">Backup wiederherstellen</button><button class="settings-btn" data-action="export-legacy">Sicherung vor V0.3 exportieren</button><p class="muted">Backups sind unverschlüsselte JSON-Dateien. Bewahre sie geschützt auf.</p></div><div class="card" id="update-card"></div><div class="card"><h3>BURAK 2.0 · v0.5.0-dev.9</h3><p>Tagesplanung – lokale Erinnerungen bei aktiver App; Apple-Kurzbefehl optional. Keine Face-ID-Sperre oder Diyanet-Verbindung.</p></div>`;$('#theme').onchange=e=>{const value=e.target.value;commit(s=>({...s,theme:value})).catch(()=>{});};renderUpdateCard();PlannerUI.settings();}
function openEditor(kind,existing){if(kind==='task'){PlannerUI.open(existing||null);return;}const isTask=kind==='task', x=existing||{};$('#modal-title').textContent=existing?'Bearbeiten':isTask?'Neue Aufgabe':'Neue Notiz';$('#fields').innerHTML=`<label for="title">Titel</label><input id="title" name="title" required maxlength="200" value="${esc(x.title)}">${isTask?`<label for="date">Datum</label><input id="date" name="date" type="date" required value="${esc(x.date||selected)}"><label for="time">Uhrzeit (optional)</label><input id="time" name="time" type="time" value="${esc(x.time)}"><label for="duration">Dauer in Minuten (optional)</label><input id="duration" name="duration" type="number" min="1" max="1440" value="${esc(x.duration)}">`:`<label for="body">Notiz</label><textarea id="body" name="body" maxlength="50000">${esc(x.body)}</textarea>`}${existing?'<button class="danger settings-btn" type="button" id="delete-item">Eintrag löschen</button>':''}`;const collection=isTask?'tasks':'notes';editorAction=async data=>{const item=isTask?{id:x.id||id(),title:data.title.trim(),date:data.date,time:data.time,duration:data.duration?Number(data.duration):null,done:x.done||false}:{id:x.id||id(),title:data.title.trim(),body:data.body,date:x.date||day()};if(!item.title){toast('Bitte einen Titel eingeben.');return false;}if(isTask)selected=item.date;await commit(s=>({...s,[collection]:existing?s[collection].map(t=>t.id===x.id?item:t):[...s[collection],item]}));return true;};if(existing)$('#delete-item').onclick=async()=>{if(confirm('Eintrag wirklich löschen?')){try{await commit(s=>({...s,[collection]:s[collection].filter(t=>t.id!==x.id)}));modal.close();}catch{}}};modal.showModal();}
$('#editor').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;try{if(await editorAction(Object.fromEntries(new FormData(e.target)))){modal.close();toast('Gespeichert');}}catch{}finally{button.disabled=false;}};$('#close').onclick=()=>modal.close();$('#settings').onclick=()=>{page='settings';render();};nav.onclick=e=>{const b=e.target.closest('button[data-page]');if(!b)return;page=b.dataset.page;if(page==='today')selected=day();render();};
async function copyNote(note){
 if(!note)return;
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(note.body);
  else throw Error('Clipboard unavailable');
  toast('Notiz kopiert');
 }catch{
  const area=document.createElement('textarea');area.value=note.body;area.setAttribute('readonly','');area.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(area);
  area.focus();area.select();area.setSelectionRange(0,area.value.length);
  let ok=false;try{ok=document.execCommand('copy');}catch{}finally{area.remove();}
  toast(ok?'Notiz kopiert':'Kopieren nicht möglich. Bitte Text manuell auswählen.');
 }
}
function refreshLocal(){
 if(!db||modal.open)return;
 const job=queue.then(async()=>{const saved=await read();if(saved)state=validate(saved);render();toast('Ansicht aktualisiert');});
 queue=job.catch(()=>{});job.catch(()=>toast('Aktualisieren fehlgeschlagen.'));
 if(navigator.onLine)checkUpdates();
}
function downloadBackup(data,suffix=''){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='BURAK-2.0-Backup-'+day()+suffix+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
main.onclick=e=>{const b=e.target.closest('button[data-action]');if(!b)return;const {action,id}=b.dataset;switch(action){case 'today':selected=day();render();break;case 'add-task':openEditor('task');break;case 'edit-task':openEditor('task',state.tasks.find(t=>t.id===id));break;case 'toggle':commit(s=>({...s,tasks:s.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)})).catch(()=>{});break;case 'add-note':openEditor('note');break;case 'edit-note':openEditor('note',state.notes.find(t=>t.id===id));break;case 'copy-note':copyNote(state.notes.find(t=>t.id===id));break;case 'export':queue.then(()=>WorkFiles.snapshot(db)).then(async snap=>{const saved=validate(snap.state||state);WorkFiles.valid(snap.rows,saved.work.exams.map(e=>e.id));downloadBackup({...saved,workFiles:await WorkFiles.pack(snap.rows)});}).catch(()=>toast('Backup fehlgeschlagen.'));break;case 'export-legacy':queue.then(()=>read('pre-v0.3.0')).then(saved=>saved?downloadBackup(saved,'-vor-v0.3'):toast('Keine ältere Sicherung vorhanden.')).catch(()=>toast('Backup fehlgeschlagen.'));break;case 'import':$('#import').click();break;}};
const validDay=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v));
function validate(s){const next=PlannerCore.migrate(s);return {...next,work:WorkCore.migrate(next.work)};}
$('#import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>WorkFiles.MAX_BACKUP)throw Error('Datei zu groß (maximal 80 MiB)');const raw=JSON.parse(await file.text()),{workFiles:packed,...data}=raw;if(raw.format==='burak-exam-files-v1')throw Error('Einzelprüfungsexport – kein vollständiges App-Backup');const next=validate(data);for(const exam of next.work.exams)exam.aiGrants=[];const rows=await WorkFiles.unpack(packed===undefined?[]:packed,next.work.exams.map(e=>e.id));if(confirm('Alle aktuellen lokalen Einträge UND Prüfungsdateien durch dieses Backup ersetzen? Ältere Backups enthalten keine Prüfungsdateien.')){await commit(()=>next,rows);toast('Backup wiederhergestellt');}}catch(err){toast('Import fehlgeschlagen: '+err.message);}finally{e.target.value='';}};
// Version and update UI; the IndexedDB schema is intentionally unchanged.
const APP_VERSION='0.5.0-dev.9';
let updateReg=null, updateStatus='Update-Dienst wird gestartet …', updateChecking=false, updateApplying=false, updateReload=false, lastUpdateCheck=0, waitingRelease=null;
const watchedWorkers=new WeakSet();
function renderUpdateCard(){
 const card=$('#update-card');if(!card)return;
 const waiting=!!updateReg?.waiting;
 card.innerHTML=`<h3>Softwareupdate</h3><p>Installierte Version: <strong>${APP_VERSION}</strong></p><p role="status">${esc(updateStatus)}</p>${waitingRelease&&waiting?`<p><strong>Version ${esc(waitingRelease.version)}</strong></p><p>${esc(waitingRelease.notes)}</p>`:''}<button type="button" class="settings-btn" id="check-update" ${updateChecking||updateApplying?'disabled':''}>Nach Updates suchen</button>${waiting||updateReload?`<button type="button" class="primary settings-btn" id="apply-update" ${updateApplying?'disabled':''}>${updateReload?'App neu laden':'Update installieren'}</button>`:''}<p class="muted">Neue Versionen werden beim Öffnen geprüft und normalerweise aktiviert, wenn alle App-Fenster geschlossen sind. Deine Einträge bleiben in der lokalen Datenbank. Vor größeren Updates ein Backup erstellen.</p><details><summary>Neuerungen in ${APP_VERSION}</summary><p>Lernen: eine Lernzentrale je Prüfung. KI und weitere Lernmethoden noch in Entwicklung.</p></details>`;
 $('#check-update').onclick=()=>checkUpdates(true);
 const button=$('#apply-update');if(button)button.onclick=applyUpdate;
}
function setUpdateStatus(msg){updateStatus=msg;renderUpdateCard();}
function inspectWaiting(){
 if(!updateReg?.waiting)return false;
 setUpdateStatus('Update verfügbar – bereit zur Installation.');
 const worker=updateReg.waiting;
 try{const channel=new MessageChannel();channel.port1.onmessage=e=>{if(e.data?.type==='RELEASE'&&worker===updateReg?.waiting){waitingRelease={version:String(e.data.version),notes:String(e.data.notes)};renderUpdateCard();}channel.port1.close();};worker.postMessage({type:'GET_RELEASE'},[channel.port2]);setTimeout(()=>channel.port1.close(),3000);}catch{}
 return true;
}
function watchWorker(worker){if(!worker||watchedWorkers.has(worker))return;watchedWorkers.add(worker);const changed=()=>{if(worker.state==='installed'){if(!inspectWaiting()){setUpdateStatus(navigator.serviceWorker.controller?'Update wird vorbereitet …':'Offline-Speicher eingerichtet.');setTimeout(()=>inspectWaiting(),300);}}else if(worker.state==='redundant'&&!updateReg?.waiting){setUpdateStatus('Update konnte nicht vorbereitet werden. Erneut versuchen.');}};worker.addEventListener('statechange',changed);changed();}
async function checkUpdates(manual=false){
 if(!updateReg||updateChecking||updateApplying)return;
 if(!manual&&Date.now()-lastUpdateCheck<60000)return;
 if(!navigator.onLine){setUpdateStatus('Offline – Updates werden mit Internet geprüft.');return;}
 lastUpdateCheck=Date.now();updateChecking=true;setUpdateStatus('Suche nach Updates …');
 try{await updateReg.update();watchWorker(updateReg.installing);if(!inspectWaiting())setUpdateStatus(updateReg.installing?'Update wird vorbereitet …':'Keine neuere Version gefunden.');}
 catch{setUpdateStatus('Update-Prüfung fehlgeschlagen. Bitte später erneut versuchen.');}
 finally{updateChecking=false;renderUpdateCard();}
}
async function applyUpdate(){
 if(updateApplying||modal.open)return;
 if(!updateReload&&!updateReg?.waiting)return;
 if(!confirm('Vor dem Update alle anderen BURAK-2.0-Fenster schließen und ein Backup speichern. Update jetzt installieren?'))return;
 updateApplying=true;setUpdateStatus('Speichervorgänge werden abgeschlossen; Update wird aktiviert …');
 try{await queue; if(updateReload){location.reload();return;}const worker=updateReg.waiting;if(!worker){updateApplying=false;setUpdateStatus('Update wird bereits aktiviert. Bitte App erneut öffnen.');return;}worker.postMessage({type:'SKIP_WAITING'});setTimeout(()=>{if(updateApplying){updateApplying=false;setUpdateStatus('Aktivierung dauert länger. App schließen und erneut öffnen.');}},12000);}
 catch{updateApplying=false;setUpdateStatus('Update konnte nicht aktiviert werden. Bitte erneut versuchen.');}
}
async function setupUpdates(){
 if(!('serviceWorker' in navigator)||!window.isSecureContext){setUpdateStatus('Updates und Offline-Cache erfordern eine sichere Web-App.');return;}
 let hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadController){hadController=true;return;}updateReload=true;if(updateApplying){queue.then(()=>location.reload());}else setUpdateStatus('Neue Version aktiviert. Lade die App neu, wenn du fertig bist.');});
 try{updateReg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});updateReg.addEventListener('updatefound',()=>watchWorker(updateReg.installing));watchWorker(updateReg.installing);if(!inspectWaiting())setUpdateStatus('Update-Dienst bereit.');await checkUpdates();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdates();});window.addEventListener('online',()=>checkUpdates(true));}
 catch{setUpdateStatus('Update-Dienst konnte nicht eingerichtet werden.');}
}
document.addEventListener('DOMContentLoaded',async()=>{try{db=await openDB();const saved=await read();if(saved)state=validate(saved);render();PlannerUI.init();WorkUI.init();setupUpdates();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!modal.open){const refresh=queue.then(async()=>{const saved=await read();if(saved&&!modal.open){state=validate(saved);render();}});queue=refresh.catch(()=>{});}});}catch(e){main.textContent='Lokale Datenbank konnte nicht geladen werden. Öffne die App in Safari oder einem aktuellen Browser.';$('#settings').disabled=true;}});
