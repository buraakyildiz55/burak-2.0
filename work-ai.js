'use strict';
const WorkAI=(()=>{
 let endpoint='',token='',statusText='Offline-Lernen verfügbar · KI noch nicht eingerichtet',busy=false;
 const save=fn=>commit(s=>{fn(WorkCore.migrate(s.work));return s;});
 const button=(label,action,id='')=>'<button type="button" class="small" data-ai="'+action+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
 const configValid=(url,key)=>{let u;try{u=new URL(url);}catch{throw Error('Ungültige Worker-Adresse');}if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev')||u.username||u.password||u.search||u.hash||u.pathname!=='/'||key.length<32||key.length>256)throw Error('HTTPS-Worker-Adresse und privater Zugangsschlüssel (mind. 32 Zeichen) erforderlich');return u.origin;};
 const status=()=>!navigator.onLine?'Offline – gespeicherte Inhalte verfügbar':statusText;
 function configure(refresh){
  if(busy){toast('Bitte laufende Anfrage beenden.');return;}
  $('#modal-title').textContent='BURAK AI einrichten';
  $('#fields').innerHTML='<p>Nur einen eigenen Cloudflare Workers Free-Dienst verwenden. Kein Workers Paid, keine Abrechnung aktivieren. Anbieterlimit derzeit 10.000 Neurons/Tag; verbleibendes Kontingent wird nicht lokal geschätzt.</p><label>Worker-Adresse<input name="endpoint" type="url" required value="'+esc(endpoint)+'" placeholder="https://…workers.dev"></label><label>Privater App-Zugangsschlüssel<input name="token" type="password" required autocomplete="off"></label><label><input name="confirm" type="checkbox" required> Ich habe den reinen kostenlosen Tarif überprüft und sende Daten nur an meinen eigenen Dienst.</label><p class="muted">Zugangsschlüssel nur für diese App-Sitzung, nicht in Backups. Keine Cloudflare-API-Schlüssel eingeben.</p>';
  editorAction=async data=>{try{if(!data.confirm)throw Error('Free-Tarif bestätigen');endpoint=configValid(data.endpoint,data.token);token=data.token;statusText='KI konfiguriert – Verbindung noch nicht geprüft';refresh();return true;}catch(e){toast(e.message);return false;}};
  modal.showModal();
 }
 async function request(path,data){
  if(!endpoint||!token)throw Error('KI zuerst einrichten');
  if(!navigator.onLine)throw Error('Offline – bitte lokale Lerninhalte verwenden');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),90000);
  try{
   const res=await fetch(endpoint+path,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(data),signal:controller.signal,credentials:'omit',cache:'no-store',redirect:'error'});
   const result=await res.json().catch(()=>({}));
   if(!res.ok){statusText=res.status===429?'KI-Limit oder Kapazität erreicht – offline weiterlernen':'KI nicht verfügbar – lokal weiterlernen';throw Error(typeof result.error==='string'?result.error:statusText);}
   if(typeof result.text!=='string'||!result.text.trim())throw Error('Keine verwertbare KI-Antwort');
   statusText='KI verbunden · Free-Tarif laut deiner Bestätigung (Restkontingent beim Anbieter)';return result.text;
  }finally{clearTimeout(timer);}
 }
 function render(e){
  const messages=e?.chat||state.work.chat||[];
  const history=messages.map(m=>'<article class="card"><h3>'+esc(m.role==='user'?'Du':m.role==='analysis'?'Dokumentanalyse (KI, ungeprüft)':'BURAK AI (KI, ungeprüft)')+'</h3><div class="note">'+esc(m.text)+'</div>'+ (m.role!=='user'?button('Vorlesen','speak',m.id):'')+(e&&m.role!=='user'?button('Als Lernnotiz behalten','keep',m.id)+button('Als Lernpaket prüfen','import',m.id):'')+'</article>').join('');
  return '<button type="button" class="small" data-work="'+(e?'exam':'home')+'">‹ '+(e?'Prüfung':'Lernen')+'</button><h2>BURAK AI</h2><p>'+esc(e?.title||'Allgemeiner Lernchat')+'</p><div class="card"><p id="ai-status">'+esc(status())+'</p>'+button('Verbindung einrichten','config')+' '+button('Verbindung trennen','disconnect')+'<p class="muted">KI-Antworten sind keine verifizierte Webrecherche. Quellen separat prüfen.</p></div>'+history+'<div class="card"><label>Deine Frage<textarea id="ai-prompt" maxlength="8000" placeholder="Was möchtest du lernen?"></textarea></label><label>Erklärungsniveau<select id="ai-level"><option>Berufsschule</option><option>IHK-Prüfung</option><option>Einfach und praktisch</option></select></label><label><input type="checkbox" id="ai-context"> Relevante Lerntexte und Chatverlauf an meinen Worker senden</label><p class="muted">Nachrichten werden an den eingerichteten Worker gesendet. Nur freigegebene Prüfungsdateien können separat analysiert werden.</p>'+button('Senden','send')+' '+button('Lokal in Lerninhalten suchen','offline')+' '+button('Diktieren','dictate')+' '+button('Sprachaufnahme','record')+' '+button('Chat exportieren','export-chat')+' '+button('Chat leeren','clear-chat')+(e?' '+button('Lernpaket erstellen','generate'):'')+'<div id="ai-progress" role="status"></div></div>'+(e?'<div class="card"><h3>Originalunterlagen analysieren</h3><div id="ai-files">Lade Dateiliste …</div></div>':'')+'<div class="card"><h3>Aktuelle Quellen recherchieren</h3><label>Öffentlicher Suchbegriff<input id="ai-search" maxlength="200" placeholder="z. B. Kündigungsfrist Ausbildung"></label>'+button('Wikipedia-Quellensuche','research')+'<div id="ai-search-results"></div><p><a href="https://www.gesetze-im-internet.de/" target="_blank" rel="noopener noreferrer">Gesetze im Internet</a> · <a href="https://www.ihk.de/" target="_blank" rel="noopener noreferrer">IHK</a> · <a href="https://www.bibb.de/" target="_blank" rel="noopener noreferrer">BIBB</a></p><p class="muted">Wikipedia ist eine Orientierung, keine amtliche Rechtsquelle. Für rechtliche oder normative Aussagen die Originalquelle kontrollieren. Die App kennzeichnet Abrufdatum getrennt von fachlicher Prüfung.</p></div>';
 }
 function context(e){const arr=e?.chat||state.work.chat||[];const items=(e?.items||[]).slice().sort((a,b)=>(a.attempts?a.correct/a.attempts:-1)-(b.attempts?b.correct/b.attempts:-1)).slice(0,25).map(i=>({title:i.title,topic:i.topic,body:i.body.slice(0,1000),answer:i.answer.slice(0,1000),source:i.source,checked:i.checked,attempts:i.attempts,correct:i.correct}));return JSON.stringify({exam:e?{title:e.title,subject:e.subject,instructions:e.instructions,aids:e.aids,topics:e.topics}:null,items,history:arr.slice(-8).map(m=>({role:m.role,text:m.text.slice(0,1500)}))}).slice(0,30000);}
 function speak(value){if(!('speechSynthesis' in window))throw Error('Sprachausgabe nicht verfügbar');const utterance=new SpeechSynthesisUtterance(value.slice(0,8000));utterance.lang='de-DE';const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('de'));if(voice)utterance.voice=voice;else if(!confirm('Keine lokale deutsche Stimme gefunden. Browser-Sprachdienst verwenden?'))return;speechSynthesis.cancel();speechSynthesis.speak(utterance);}
 function dictate(input){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)throw Error('Spracherkennung nicht verfügbar. Verwende die iPhone-Tastaturdiktierfunktion.');if(!confirm('Der Spracherkennungsdienst des Browsers kann Audio extern verarbeiten. Diktat starten?'))return;const r=new R();r.lang='de-DE';r.interimResults=false;r.onresult=ev=>{input.value+=(input.value?' ':'')+ev.results[0][0].transcript;input.dispatchEvent(new Event('input',{bubbles:true}));};r.onerror=()=>toast('Diktat nicht verfügbar.');r.start();}
 function parsePack(s){let value=s.trim();if(value.startsWith(String.fromCharCode(96).repeat(3)))value=value.replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\s*\x60{3}$/,'');return JSON.parse(value);}
 function mount(e,refresh){
  const scope=main.querySelector('.work-area');if(!scope)return;
  const panel=$('#ai-files'),prompt=$('#ai-prompt'),progress=$('#ai-progress');const id=e?.id||null;
  if(panel)WorkFiles.snapshot(db).then(snap=>{if(!panel.isConnected)return;const rows=WorkFiles.examFiles(snap.rows,id);const permitted=new Set((WorkCore.exam(WorkCore.migrate(snap.state?.work),id).aiGrants||[]).filter(g=>g.endpoint===endpoint).map(g=>g.hash));
   panel.innerHTML=rows.map(r=>{const name=r.refs.find(a=>a.examId===id).name;return '<label><input type="checkbox" name="ai-file" value="'+esc(r.hash)+'" '+(permitted.has(r.hash)?'checked':'')+'> '+esc(name)+'</label>';}).join('')+'<p class="muted">Nur angekreuzte, ausdrücklich freigegebene Dateien. Maximal 4 MiB pro KI-Analyse; Originale bleiben unverändert.</p>'+button('Freigaben speichern / widerrufen','grant')+' '+button('Freigegebene Dateien analysieren','analyze');
  }).catch(()=>{if(panel.isConnected)panel.textContent='Dateiliste nicht verfügbar.';});
  let researchResults=[];
  scope.onclick=async ev=>{const b=ev.target.closest('button[data-ai]');if(!b||busy)return;const action=b.dataset.ai;
   try{
    if(action==='config'){configure(refresh);return;}
    if(action==='disconnect'){endpoint='';token='';statusText='KI getrennt · Offline-Lernen verfügbar';refresh();return;}
    const latest=id?WorkCore.exam(state.work,id):null,messages=latest?.chat||state.work.chat||[],message=messages.find(x=>x.id===b.dataset.id);
    if(action==='offline'){const hits=WorkCore.offlineSearch(state.work,id,prompt.value);if(!hits.length){if(progress)progress.textContent='Keine passenden gespeicherten Lerninhalte gefunden. Keine KI-Antwort erzeugt.';return;}if(progress)progress.textContent='Lokale Fundstellen (keine KI-Antwort):\n'+hits.map(i=>i.title+'\n'+(i.body||i.answer).slice(0,700)+'\nQuelle: '+(i.source||'Nicht angegeben')).join('\n\n');return;}
    if(action==='export-chat'){const blob=new Blob([JSON.stringify({format:'burak-chat-v1',messages},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='BURAK-Chat-'+day()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return;}
    if(action==='clear-chat'){if(confirm('Chatverlauf endgültig löschen? Lerninhalte und Originaldateien bleiben erhalten.'))await save(w=>WorkCore.clearChat(w,id));return;}
    if(action==='research-save'&&id){const r=researchResults[Number(b.dataset.id)];if(!r)throw Error('Fundstelle nicht verfügbar');await save(w=>WorkCore.addItem(w,id,{kind:'note',title:r.title.slice(0,200),body:'Wikipedia-Auszug zur Orientierung (CC BY-SA, Artikelversion siehe Link):\n'+r.extract,source:r.url,checked:'Abgerufen '+r.date,verification:'retrieved'}));toast('Fundstelle gespeichert');return;}
    if(action==='research'){const input=$('#ai-search'),target=$('#ai-search-results'),term=input.value.trim();if(!term)throw Error('Suchbegriff eingeben');if(!navigator.onLine)throw Error('Offline – Quellenrecherche benötigt Internet');if(!confirm('Diesen öffentlichen Suchbegriff an Wikipedia senden? Keine privaten Unterlagen oder Chatdaten werden übertragen.'))return;b.disabled=true;busy=true;target.textContent='Quellen werden gesucht …';try{researchResults=await WorkResearch.search(term);if(!target.isConnected)return;target.innerHTML=researchResults.map((r,j)=>'<article class="card"><h3>'+esc(r.title)+'</h3><p>'+esc(r.extract)+'</p><p class="muted">Abgerufen: '+esc(r.date)+' · letzte Artikeländerung: '+esc(r.modified||'unbekannt')+'</p><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">Originalartikel / Version</a> '+(id?button('Als Quellenhinweis behalten','research-save',j):'')+'</article>').join('')||'<p>Keine Fundstellen.</p>';}catch(err){if(target.isConnected)target.textContent=err.message;}return;}
    if(action==='speak'&&message){speak(message.text);return;}
    if(action==='dictate'){dictate(prompt);return;}
    if(action==='record'){await record(prompt,b);return;}
    if(action==='keep'&&message&&id){await save(w=>WorkCore.addItem(w,id,{kind:'note',title:'KI-Notiz '+day(),body:message.text.slice(0,200000),source:'BURAK AI – nicht unabhängig geprüft'}));toast('Als Lernnotiz gespeichert');return;}
    if(action==='import'&&message&&id){const pack=parsePack(message.text);if(!confirm('KI-Lernpaket hinzufügen? Antworten und Quellen vor dem Lernen fachlich kontrollieren.'))return;let n;await save(w=>{n=WorkCore.importPack(w,id,pack);});toast(n+' neue Lerninhalte');return;}
    if(action==='grant'&&id){if(!endpoint)throw Error('KI zuerst einrichten');const hashes=[...scope.querySelectorAll('[name=ai-file]:checked')].map(x=>x.value);if(hashes.length&&!confirm('Diese '+hashes.length+' Dateien für den eigenen Worker freigeben? Die Auswahl kann jederzeit widerrufen werden.'))return;await save(w=>WorkCore.grants(w,id,endpoint,hashes));toast('Dateifreigaben gespeichert');return;}
    busy=true;b.disabled=true;if(progress)progress.textContent='Anfrage läuft …';
    if(action==='send'||action==='generate'){
     if(!endpoint||!token)throw Error('KI zuerst einrichten');const question=prompt.value.trim();if(!question&&action==='send')throw Error('Bitte eine Frage eingeben');const useContext=!!$('#ai-context').checked;
     const task=action==='generate'?'Erstelle ein kurzes JSON-Lernpaket aus den freigegebenen Lerntexten, maximal 8 Einträge. Format {"format":"burak-learning-v1","topics":[],"items":[{"kind":"choice","title":"","body":"","answer":"","topic":"","source":"","checked":"","level":"medium","points":1,"options":[],"keys":[]}]}. keys sind nullbasierte Indizes. Weitere kinds summary, card, question, numeric (number,tolerance,unit). Keine erfundenen Quellen. Nur JSON. '+question:question;
     if(!confirm('Nachricht'+(useContext?' einschließlich ausgewähltem Lernkontext':'')+' an deinen KI-Worker senden?'))return;
     const data={prompt:task,level:$('#ai-level').value,context:useContext?context(latest):''};
     await commit(s=>{WorkCore.chat(s.work,id,'user',question||'Lernpaket erstellen');return s;},undefined,false);
     const result=await request('/chat',data);await save(w=>WorkCore.chat(w,id,'assistant',result.slice(0,200000)));
    }else if(action==='analyze'&&id){
     if(!endpoint||!token)throw Error('KI zuerst einrichten');const checked=new Set([...scope.querySelectorAll('[name=ai-file]:checked')].map(x=>x.value));const snap=await WorkFiles.snapshot(db),exam=WorkCore.exam(WorkCore.migrate(snap.state?.work),id);const allowed=new Set(exam.aiGrants.filter(g=>g.endpoint===endpoint).map(g=>g.hash));const selected=WorkFiles.examFiles(snap.rows,id).filter(r=>allowed.has(r.hash)&&checked.has(r.hash));if(!selected.length)throw Error('Keine freigegebenen Dateien ausgewählt');
     if(!confirm(selected.length+' freigegebene Dateien jetzt analysieren?'))return;
     for(const r of selected){if(r.blob.size>4*1024*1024){await commit(s=>{WorkCore.chat(s.work,id,'analysis',r.refs.find(a=>a.examId===id).name+': zu groß für KI-Analyse (4 MiB).');return s;},undefined,false);continue;}
      const current=await WorkFiles.snapshot(db),ce=WorkCore.exam(WorkCore.migrate(current.state?.work),id);if(!ce.aiGrants.some(g=>g.endpoint===endpoint&&g.hash===r.hash)||!WorkFiles.examFiles(current.rows,id).some(x=>x.hash===r.hash))continue;
      const packed=(await WorkFiles.pack(WorkFiles.scoped([r],id)))[0],name=packed.refs[0].name;
      const result=await request('/analyze',{name,type:packed.type,data:packed.data});
      await commit(s=>{WorkCore.chat(s.work,id,'analysis',name+'\n'+result.slice(0,180000));return s;},undefined,false);
     }refresh();
    }
   }catch(err){toast(err.message||'KI-Anfrage fehlgeschlagen');if(progress?.isConnected)progress.textContent=err.message||'Fehler';}
   finally{busy=false;b.disabled=false;if(progress?.isConnected&&progress.textContent==='Anfrage läuft …')progress.textContent='';const st=$('#ai-status');if(st)st.textContent=status();}
  };
 }
 let recording=null;
 async function record(input,button){
  if(recording){if(recording.input===input){recording.recorder.stop();return;}throw Error('Andere Sprachaufnahme aktiv');}
  if(!endpoint||!token)throw Error('Sprachaufnahme mit KI benötigt den eingerichteten kostenlosen Worker. Alternativ Diktieren verwenden.');
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error('Sprachaufnahme nicht unterstützt. Alternativ iPhone-Diktat verwenden.');
  if(!confirm('Mikrofon für maximal 60 Sekunden aktivieren? Die Aufnahme wird erst nach separater Bestätigung übertragen.'))return;
  button.disabled=true;let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!input.isConnected){stream.getTracks().forEach(t=>t.stop());return;}
   const preferred=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
   const recorder=preferred?new MediaRecorder(stream,{mimeType:preferred}):new MediaRecorder(stream),chunks=[];
   const active={recorder,input,discard:false,timer:null,watch:null};recording=active;
   const oldText=button.textContent;button.textContent='Aufnahme beenden';
   const stopDiscard=()=>{active.discard=true;if(recorder.state!=='inactive')recorder.stop();};
   recorder.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data);};
   recorder.onerror=()=>{active.discard=true;try{if(recorder.state!=='inactive')recorder.stop();}catch{}stream.getTracks().forEach(t=>t.stop());clearTimeout(active.timer);clearInterval(active.watch);recording=null;if(button.isConnected)button.textContent=oldText;toast('Sprachaufnahme fehlgeschlagen');};
   recorder.onstop=async()=>{clearTimeout(active.timer);clearInterval(active.watch);stream.getTracks().forEach(t=>t.stop());recording=null;if(button.isConnected)button.textContent=oldText;if(active.discard||!input.isConnected)return;
    const blob=new Blob(chunks,{type:recorder.mimeType||'audio/mp4'});if(!blob.size||blob.size>4*1024*1024){toast('Aufnahme leer oder größer als 4 MiB.');return;}
    if(!confirm('Diese Sprachaufnahme an deinen KI-Worker zur Transkription senden? Audio wird nicht dauerhaft in BURAK 2.0 gespeichert.'))return;
    if(busy){toast('Eine andere KI-Anfrage läuft. Aufnahme nicht übertragen.');return;}busy=true;if(button.isConnected){button.disabled=true;button.textContent='Transkription …';}
    try{const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});const text=await request('/transcribe',{data,type:blob.type});if(input.isConnected){input.value+=(input.value?' ':'')+text;input.dispatchEvent(new Event('input',{bubbles:true}));toast('Transkription eingefügt – bitte kontrollieren.');}}
    catch(err){toast(err.message||'Transkription fehlgeschlagen');}finally{busy=false;if(button.isConnected){button.disabled=false;button.textContent=oldText;}}
   };
   recorder.start();active.timer=setTimeout(()=>{if(recorder.state!=='inactive')recorder.stop();},60000);active.watch=setInterval(()=>{if(!input.isConnected||document.visibilityState==='hidden')stopDiscard();},500);
  }catch(err){stream?.getTracks().forEach(t=>t.stop());recording=null;throw err;}finally{if(button.isConnected)button.disabled=false;}
 }
 async function evaluate(item,answer){if(busy)throw Error('Eine KI-Anfrage läuft bereits');busy=true;try{return await request('/chat',{prompt:'Bewerte die folgende freie Antwort fachlich anhand der Musterlösung. Unterscheide richtig, teilweise richtig und falsch; nenne konkrete Verbesserungen und prüfe Rechenweg/Einheiten, falls relevant. Keine verbindliche Note. Frage: '+item.title.slice(0,1000)+' '+item.body.slice(0,1500)+'\nMusterlösung: '+item.answer.slice(0,2500)+'\nAntwort: '+answer.slice(0,3000),level:'Berufsschule',context:''});}finally{busy=false;}}
 return {status,configure,render,mount,speak,dictate,evaluate,record};
})();
