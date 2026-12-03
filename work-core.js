'use strict';
const WorkCore=(()=>{
 const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random();
 const now=()=>new Date().toISOString();
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const txt=(x,max=200000)=>typeof x==='string'&&x.length<=max;
 const required=(x,max=200)=>txt(x,max)&&x.trim().length>0;
 const need=(v,msg)=>{if(!v)throw Error(msg);};
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 const ids=a=>Array.isArray(a)&&a.every(x=>obj(x)&&required(x.id))&&new Set(a.map(x=>x.id)).size===a.length;
 const initial=()=>({version:1,exams:[],library:[],chat:[]});
 const phases=['collect','prepare','learn','simulate','archive'];
 const kinds=['note','summary','card','question','choice','numeric'];
 const quiz=i=>['card','question','choice','numeric'].includes(i.kind);
 const objective=i=>['choice','numeric'].includes(i.kind);
 const levels=['easy','medium','hard'];
 const normalize=s=>String(s??'').trim().normalize('NFC').toLocaleLowerCase('de');
 function number(v){const s=String(v??'').trim();return /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s.replace(',','.')):NaN;}
 function validateItem(i){
  need(obj(i)&&required(i.id)&&kinds.includes(i.kind)&&required(i.title)&&txt(i.body)&&txt(i.answer)&&txt(i.source,2000)&&txt(i.topic,200),'Ungültiger Lerninhalt');
  if(quiz(i))need(required(i.answer,200000),'Musterantwort fehlt');
  need(Number.isInteger(i.attempts)&&i.attempts>=0&&Number.isInteger(i.correct)&&i.correct>=0&&i.correct<=i.attempts,'Ungültiger Lernstand');
  i.level??='medium';i.points??=1;i.checked??='';i.verification??='unverified';i.streak??=0;i.due??=null;i.last??=null;
  need(levels.includes(i.level)&&Number.isInteger(i.points)&&i.points>=1&&i.points<=100&&txt(i.checked,100)&&['unverified','manual','retrieved'].includes(i.verification)&&Number.isInteger(i.streak)&&i.streak>=0&&i.streak<=10000&&(i.due===null||Number.isFinite(i.due))&&(i.last===null||typeof i.last==='boolean'),'Ungültige Lerndetails');
  if(i.kind==='choice'){
   need(Array.isArray(i.options)&&i.options.length>=2&&i.options.length<=8&&i.options.every(x=>required(x,2000))&&new Set(i.options.map(normalize)).size===i.options.length,'Ungültige Antwortoptionen');
   need(Array.isArray(i.keys)&&i.keys.length>0&&i.keys.length<i.options.length&&new Set(i.keys).size===i.keys.length&&i.keys.every(n=>Number.isInteger(n)&&n>=0&&n<i.options.length),'Ungültige richtige Antworten');
  }
  if(i.kind==='numeric')need(Number.isFinite(i.number)&&Number.isFinite(i.tolerance)&&i.tolerance>=0&&txt(i.unit,100),'Ungültige Rechenlösung');
  return i;
 }
 function migrate(w){
  if(w===undefined)return initial();
  need(obj(w)&&w.version===1&&ids(w.exams)&&ids(w.library),'Ungültige Berufsdaten');
  w.chat??=[];validateChat(w.chat);
  for(const e of w.exams){
   need(required(e.title)&&required(e.subject)&&validDate(e.date)&&txt(e.instructions)&&txt(e.aids,2000)&&phases.includes(e.phase)&&ids(e.items)&&txt(e.result,200)&&txt(e.created,100),'Ungültige Prüfung');
   for(const i of e.items)validateItem(i);
   e.minutes??=60;e.plan??=[];e.topics??=[];e.excludedTopics??=[];e.fileTopics??={};
   need(Array.isArray(e.excludedTopics)&&e.excludedTopics.every(t=>required(t,200))&&obj(e.fileTopics)&&Object.entries(e.fileTopics).every(([hash,t])=>/^[a-f0-9]{64}$/.test(hash)&&required(t,200)),'Ungültige Themenzuordnung');e.priorityTopics??=[];e.history??=[];e.chat??=[];e.aiGrants??=[];validateChat(e.chat);need(Array.isArray(e.aiGrants)&&e.aiGrants.every(g=>obj(g)&&txt(g.endpoint,500)&&/^[a-f0-9]{64}$/.test(g.hash)),'Ungültige KI-Freigaben');
   need(Array.isArray(e.priorityTopics)&&e.priorityTopics.every(t=>required(t,200))&&Array.isArray(e.history)&&e.history.length<=2000&&e.history.every(h=>obj(h)&&required(h.id)&&['learn','mock'].includes(h.mode)&&txt(h.date,100)&&Number.isInteger(h.points)&&Number.isInteger(h.max)&&h.points>=0&&h.max>=h.points&&Number.isInteger(h.answered)&&Number.isInteger(h.total)&&h.total>=h.answered&&h.answered>=0&&typeof h.complete==='boolean'),'Ungültiger Lernverlauf');
   need(Number.isInteger(e.minutes)&&e.minutes>=5&&e.minutes<=720&&Array.isArray(e.topics)&&e.topics.every(t=>required(t,200))&&Array.isArray(e.plan)&&e.plan.every(p=>obj(p)&&validDate(p.date)&&required(p.topic)&&Number.isInteger(p.minutes)&&p.minutes>=0&&typeof p.done==='boolean'&&(p.blocks===undefined||Array.isArray(p.blocks)&&p.blocks.every(b=>obj(b)&&required(b.topic)&&Number.isInteger(b.minutes)&&b.minutes>=1)&&p.blocks.reduce((n,b)=>n+b.minutes,0)===p.minutes)),'Ungültiger Lernplan');
   if(e.session!==null){
    const s=e.session;
    need(obj(s)&&Array.isArray(s.ids)&&s.ids.length>0&&new Set(s.ids).size===s.ids.length&&s.ids.every(id=>e.items.some(i=>i.id===id&&quiz(i)))&&Number.isInteger(s.index)&&s.index>=0&&s.index<=s.ids.length&&Array.isArray(s.results)&&s.results.length===s.index&&s.results.every((r,j)=>obj(r)&&r.id===s.ids[j]&&(typeof r.correct==='boolean'||r.correct===null)),'Ungültige Lerneinheit');
    s.id??=uid();s.mode??='learn';s.draft??='';s.steps??='';s.deadline??=null;
    need(required(s.id)&&['learn','mock'].includes(s.mode)&&txt(s.draft,20000)&&txt(s.steps,20000)&&(s.mode==='mock'?Number.isFinite(s.deadline):s.deadline===null),'Ungültiger Sitzungsentwurf');
    if(s.mode==='mock')need(s.ids.every(id=>e.items.some(i=>i.id===id&&(objective(i)||i.kind==='question'))),'Ungültige Probeklausur');
    for(const r of s.results){
     const item=e.items.find(i=>i.id===r.id);r.max??=item.points;r.submitted??='';if(r.correct!==null)r.points??=r.correct?r.max:0;
     need(Number.isInteger(r.max)&&r.max>=1&&r.max<=100&&txt(r.submitted,20000),'Ungültiges Prüfungsergebnis');
     if(r.correct===null)need(s.mode==='mock'&&item.kind==='question'&&r.points===null,'Ungültige offene Bewertung');
     else need(Number.isInteger(r.points)&&r.points>=0&&r.points<=r.max&&r.correct===(r.points===r.max),'Ungültige Bewertung');
    }
   }
  }
  for(const i of w.library)validateItem(i);
  return w;
 }
 function validateChat(a){need(ids(a)&&a.length<=2000&&a.every(x=>['user','assistant','analysis'].includes(x.role)&&txt(x.text,200000)&&txt(x.date,100)),'Ungültiger KI-Chat');}
 function chat(w,id,role,value){migrate(w);const a=id?exam(w,id).chat:w.chat;need(a.length<2000,'Chatlimit erreicht. Chat zunächst exportieren.');const entry={id:uid(),role,text:value,date:now()};validateChat([entry]);a.push(entry);return entry.id;}
 function grants(w,id,endpoint,hashes){const e=exam(w,id);e.aiGrants=e.aiGrants.filter(g=>g.endpoint!==endpoint).concat([...new Set(hashes)].map(hash=>({endpoint,hash})));migrate(w);}
 function exam(w,id){const e=w.exams.find(e=>e.id===id);need(e,'Prüfung nicht gefunden');return e;}
 function addExam(w,data){
  const e={id:uid(),title:data.title.trim(),subject:data.subject.trim(),date:data.date,instructions:data.instructions||'',aids:data.aids||'',phase:'collect',items:[],session:null,result:'',created:now(),minutes:60,plan:[],topics:[]};
  w.exams.push(e);migrate(w);return e.id;
 }
 function editExam(w,id,data){const e=exam(w,id);for(const k of ['title','subject','date','instructions','aids','result','minutes','topics','priorityTopics','excludedTopics'])if(Object.hasOwn(data,k))e[k]=data[k];
  if(e.session?.ids.slice(e.session.index).some(id=>e.excludedTopics?.includes(e.items.find(i=>i.id===id)?.topic))){archiveSession(e);e.session=null;}
  migrate(w);}
 function phase(w,id,p){need(phases.includes(p),'Ungültige Phase');const e=exam(w,id);e.phase=p;migrate(w);}
 function makeItem(data){
  const i={id:uid(),kind:data.kind,title:String(data.title??'').trim(),body:data.body||'',answer:data.answer||'',topic:data.topic||'',source:data.source||'',level:data.level||'medium',points:data.points??1,checked:data.checked||'',verification:data.verification||'unverified',attempts:0,correct:0,streak:0,due:null,last:null};
  if(i.kind==='choice'){i.options=data.options;i.keys=data.keys;}
  if(i.kind==='numeric'){i.number=data.number;i.tolerance=data.tolerance??0;i.unit=data.unit||'';}
  return validateItem(i);
 }
 function addItem(w,id,data){const e=exam(w,id),i=makeItem(data);e.items.push(i);return i.id;}
 function editItem(w,id,itemId,data){const i=exam(w,id).items.find(x=>x.id===itemId);need(i,'Lerninhalt fehlt');for(const k of ['title','body','answer','source','topic','level','points','checked','verification','options','keys','number','tolerance','unit'])if(Object.hasOwn(data,k))i[k]=data[k];validateItem(i);}
 function removeItem(w,id,itemId){const e=exam(w,id);if(e.session?.ids.includes(itemId)){archiveSession(e);e.session=null;}e.items=e.items.filter(x=>x.id!==itemId);}
 function keepItem(w,id,itemId){const i=exam(w,id).items.find(x=>x.id===itemId);need(i,'Lerninhalt fehlt');if(!w.library.some(x=>x.origin===i.id))w.library.push({...i,id:uid(),origin:i.id,subject:exam(w,id).subject});migrate(w);}
 function transfer(w,id,itemId){const i=w.library.find(x=>x.id===itemId);need(i,'Bibliotheksinhalt fehlt');return addItem(w,id,i);}
 function start(w,id,weakOnly=false,mode='learn',level='all',minutes=30,at=Date.now(),topic=null){
  const e=exam(w,id);need(!['collect','prepare','archive'].includes(e.phase),'Zuerst Lernphase starten');need(['learn','mock'].includes(mode)&&(['all','adaptive'].includes(level)||levels.includes(level)),'Ungültiger Lernmodus');
  if(mode==='mock')need(Number.isInteger(minutes)&&minutes>=1&&minutes<=240,'Prüfungsdauer 1–240 Minuten');
  const items=e.items.filter(x=>quiz(x)&&!e.excludedTopics?.includes(x.topic)&&(topic===null||x.topic===topic)&&(mode!=='mock'||objective(x)||x.kind==='question')&&(['all','adaptive'].includes(level)||x.level===level)&&(!weakOnly||needsReview(x,at)));
  need(items.length,'Keine passenden Lernfragen');
  if(level==='adaptive'&&mode==='learn')items.sort((a,b)=>adaptiveScore(e,b,at)-adaptiveScore(e,a,at));else items.sort((a,b)=>(a.attempts?a.correct/a.attempts:-1)-(b.attempts?b.correct/b.attempts:-1));
  if(level==='adaptive'&&mode==='learn'&&items.length>20)items.length=20;
  archiveSession(e);
  e.session={id:uid(),topic,ids:items.map(x=>x.id),index:0,results:[],mode,draft:'',steps:'',deadline:mode==='mock'?at+minutes*60000:null};return e.session;
 }
 function grade(w,id,itemId,correct,submitted='',at=Date.now()){
  const e=exam(w,id),s=e.session;need(s&&s.ids[s.index]===itemId&&typeof correct==='boolean','Frage nicht mehr aktuell');const i=e.items.find(x=>x.id===itemId);need(i,'Frage fehlt');
  i.attempts++;if(correct)i.correct++;i.last=correct;i.streak=correct?Math.min(10000,i.streak+1):0;i.due=at+(correct?Math.min(30,2**Math.min(5,i.streak-1)):0)*86400000;
  s.results.push({id:itemId,correct,submitted:String(submitted).slice(0,20000),points:correct?i.points:0,max:i.points});s.index++;s.draft='';s.steps='';migrate(w);
 }
 function evaluate(i,answer){
  if(i.kind==='choice'){const a=Array.isArray(answer)?answer:[];return a.length===i.keys.length&&new Set(a).size===a.length&&a.every(k=>i.keys.includes(k));}
  if(i.kind==='numeric'){const v=number(answer);return Number.isFinite(v)&&Math.abs(v-i.number)<=i.tolerance+Number.EPSILON*Math.max(1,Math.abs(i.number))*4;}
  return null;
 }
 function submit(w,id,itemId,answer,at=Date.now(),steps=''){
  const e=exam(w,id),s=e.session,i=e.items.find(x=>x.id===itemId);need(s&&i&&objective(i),'Keine automatische Bewertung verfügbar');
  if(s.deadline!==null&&at>=s.deadline){expire(w,id,at);return false;}
  const result=evaluate(i,answer);grade(w,id,itemId,result,Array.isArray(answer)?JSON.stringify(answer):String(answer)+(i.kind==='numeric'&&steps?'\nRechenweg: '+steps:''),at);return result;
 }
 function submitOpenMock(w,id,itemId,answer,at=Date.now(),ignoreDeadline=false){const e=exam(w,id),s=e.session,i=e.items.find(x=>x.id===itemId);need(s?.mode==='mock'&&s.ids[s.index]===itemId&&i?.kind==='question'&&txt(answer,20000),'Ungültige offene Prüfungsantwort');if(!ignoreDeadline&&at>=s.deadline){expire(w,id,at);return false;}s.results.push({id:itemId,correct:null,submitted:answer,points:null,max:i.points});s.index++;s.draft='';s.steps='';migrate(w);return true;}
 function reviewMock(w,id,itemId,points,at=Date.now()){const e=exam(w,id),s=e.session,r=s?.results.find(x=>x.id===itemId);need(s?.mode==='mock'&&s.index===s.ids.length&&r?.correct===null&&Number.isInteger(points)&&points>=0&&points<=r.max,'Ungültige Teilpunktbewertung');const i=e.items.find(x=>x.id===itemId),correct=points===r.max;i.attempts++;if(correct)i.correct++;i.last=correct;i.streak=correct?Math.min(10000,i.streak+1):0;i.due=at+(correct?Math.min(30,2**Math.min(5,i.streak-1)):0)*86400000;r.points=points;r.correct=correct;migrate(w);}
 function expire(w,id,at=Date.now()){const e=exam(w,id),s=e.session;if(!s||s.index>=s.ids.length||s.deadline===null||at<s.deadline)return false;const current=e.items.find(x=>x.id===s.ids[s.index]);if(s.draft.trim()){if(current.kind==='question')submitOpenMock(w,id,current.id,s.draft,at,true);else{let a=s.draft;if(current.kind==='choice'){try{a=JSON.parse(a);}catch{a=[];}}grade(w,id,current.id,evaluate(current,a)===true,s.draft+(s.steps?'\nRechenweg: '+s.steps:''),at);}}while(s.index<s.ids.length)grade(w,id,s.ids[s.index],false,'Zeit abgelaufen',at);return true;}
 function draft(w,id,sessionId,itemId,value){const s=exam(w,id).session;if(s?.id===sessionId&&s.ids[s.index]===itemId){need(txt(value,20000),'Antwort zu lang');s.draft=value;}}
 function draftSteps(w,id,sessionId,itemId,value){const s=exam(w,id).session;if(s?.id===sessionId&&s.ids[s.index]===itemId){need(txt(value,20000),'Rechenweg zu lang');s.steps=value;}}
 function needsReview(i,at=Date.now()){return !i.attempts||i.last===false||i.due===null||i.due<=at||i.correct/i.attempts<0.7&&i.streak<2;}
 function adaptiveScore(e,i,at=Date.now()){const peers=e.items.filter(x=>quiz(x)&&x.topic===i.topic&&x.attempts),attempts=peers.reduce((n,x)=>n+x.attempts,0),correct=peers.reduce((n,x)=>n+x.correct,0),accuracy=attempts?correct/attempts:0;const target=accuracy>=0.85&&attempts>=3?2:accuracy>=0.55?1:0;return (needsReview(i,at)?100:0)+(i.last===false?40:0)+(e.priorityTopics.includes(i.topic)?12:0)+(i.due!==null&&i.due<=at?15:0)+(i.attempts?0:8)-Math.abs(levels.indexOf(i.level)-target)*5;}
 function reviewCount(e,at=Date.now()){return e.items.filter(i=>quiz(i)&&needsReview(i,at)).length;}
 function stats(e){const items=e.items.filter(quiz),attempts=items.reduce((s,i)=>s+i.attempts,0),correct=items.reduce((s,i)=>s+i.correct,0);return {total:items.length,seen:items.filter(i=>i.attempts).length,attempts,correct,accuracy:attempts?Math.round(correct/attempts*100):null};}
 function score(e){const s=e.session;if(!s)return null;const max=s.ids.reduce((n,id,j)=>n+(s.results[j]?.max??e.items.find(i=>i.id===id).points),0),points=s.results.reduce((n,r)=>n+(r.points??0),0),pending=s.results.filter(r=>r.correct===null).length;return {points,max,percent:max?Math.round(points/max*100):0,pending};}
 function archiveSession(e){const s=e.session;if(!s?.results.length||e.history.some(h=>h.id===s.id))return;const sc=score(e);if(e.history.length>=2000)throw Error('Lernverlaufsgrenze erreicht');e.history.push({id:s.id,mode:s.mode,date:now(),points:sc.points,max:sc.max,answered:s.results.length,total:s.ids.length,complete:s.index===s.ids.length&&!sc.pending});}
 function topics(e){return [...new Set([...e.topics,...(e.excludedTopics||[]),...Object.values(e.fileTopics||{}),...e.items.map(i=>i.topic).filter(Boolean)])].map(t=>{const a=e.items.filter(i=>i.topic===t&&quiz(i)),tried=a.filter(i=>i.attempts),weak=a.filter(i=>needsReview(i));return {title:t,total:a.length,seen:tried.length,weak:weak.length,missing:!a.length,priority:e.priorityTopics.includes(t)};});}
 function makePlan(w,id,today,minutes){
  const e=exam(w,id);need(validDate(today)&&Number.isInteger(minutes)&&minutes>=5&&minutes<=720,'Ungültige Lernzeit');need(today<=e.date,'Prüfungsdatum liegt in der Vergangenheit');
  const days=Math.min(60,Math.max(1,Math.round((Date.parse(e.date)-Date.parse(today))/86400000))),items=topics(e).filter(t=>!e.excludedTopics?.includes(t.title)).sort((a,b)=>Number(b.priority)-Number(a.priority)||Number(b.missing)-Number(a.missing)||b.weak-a.weak);need(items.length,'Zuerst Prüfungsthemen oder Lerninhalte eintragen');
  e.minutes=minutes;const kept=e.plan.filter(p=>p.done),dates=[];
  for(let d=0;d<days;d++){const date=new Date(Date.parse(today)+d*86400000).toISOString().slice(0,10);if(!kept.some(p=>p.date===date))dates.push(date);}
  const budget=dates.length*minutes;const unit=Math.max(1,Math.min(25,Math.floor(budget/Math.max(1,items.length+1))));
  const next=[];let cursor=0;
  for(let d=0;d<dates.length;d++){
   const blocks=[];let left=minutes;
   while(left>0){
    const finalReview=cursor>=items.length&&d===dates.length-1&&left<=Math.max(unit,Math.floor(minutes/4));
    const topic=finalReview?'Wiederholung / Probeklausur':items[cursor%items.length].title;
    const take=Math.min(left,unit);const prior=blocks.at(-1);
    if(prior?.topic===topic)prior.minutes+=take;else blocks.push({topic,minutes:take});
    left-=take;cursor++;
   }
   next.push({date:dates[d],topic:[...new Set(blocks.map(b=>b.topic))].join(' · ').slice(0,200),minutes,done:false,blocks});
  }
  e.plan=[...kept,...next].sort((a,b)=>a.date.localeCompare(b.date));return e.plan;
 }
 function togglePlan(w,id,date){const p=exam(w,id).plan.find(x=>x.date===date);need(p,'Lerneinheit fehlt');p.done=!p.done;}
 function importPack(w,id,pack){
  need(obj(pack)&&pack.format==='burak-learning-v1'&&Array.isArray(pack.items)&&pack.items.length>0&&pack.items.length<=1000,'Ungültiges Lernpaket (burak-learning-v1)');
  const e=exam(w,id),items=pack.items.map(data=>makeItem({...data,verification:'unverified'}));let added=0;
  for(const i of items){if(e.items.some(x=>x.kind===i.kind&&normalize(x.title)===normalize(i.title)&&x.answer===i.answer&&x.body===i.body&&JSON.stringify(x.options)===JSON.stringify(i.options)&&JSON.stringify(x.keys)===JSON.stringify(i.keys)&&x.number===i.number&&x.tolerance===i.tolerance&&x.unit===i.unit))continue;e.items.push(i);added++;}
  if(pack.topics!==undefined){need(Array.isArray(pack.topics)&&pack.topics.every(t=>required(t,200)),'Ungültige Themen');e.topics=[...new Set([...e.topics,...pack.topics])];}
  if(pack.priorityTopics!==undefined){need(Array.isArray(pack.priorityTopics)&&pack.priorityTopics.every(t=>required(t,200)),'Ungültige Prioritätsthemen');e.priorityTopics=[...new Set([...e.priorityTopics,...pack.priorityTopics])];e.topics=[...new Set([...e.topics,...pack.priorityTopics])];}
  migrate(w);return added;
 }
 function restoreExam(w,source){const imported=JSON.parse(JSON.stringify(source));migrate({version:1,exams:[imported],library:[]});const map=new Map();for(const i of imported.items){const n=uid();map.set(i.id,n);i.id=n;}if(imported.session){const s=imported.session;s.id=uid();s.ids=s.ids.map(id=>map.get(id));s.results=s.results.map(r=>({...r,id:map.get(r.id)}));}
  imported.id=uid();imported.aiGrants=[];w.exams.push(imported);migrate(w);return imported.id;
 }
 function conflicts(e){const groups=new Map();for(const i of e.items){if(!quiz(i))continue;const key=normalize(i.title);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i);}return [...groups.values()].filter(g=>g.length>1&&new Set(g.map(i=>JSON.stringify([normalize(i.answer),i.kind,i.number,i.unit,i.options,i.keys]))).size>1).map(g=>({title:g[0].title,items:g.map(i=>({id:i.id,source:i.source,answer:i.answer}))}));}
 function offlineSearch(w,id,q){const tokens=normalize(q).split(/[^\p{L}\p{N}]+/u).filter(t=>t.length>=3&&!['der','die','das','und','was','wie','ist','sind','eine','einer','einem','den','dem','des','mit','für','mir','ich','von','bitte','kann'].includes(t));if(!tokens.length)return [];const items=id?exam(w,id).items:w.exams.flatMap(e=>e.items).concat(w.library);return items.map(i=>({i,n:tokens.reduce((n,t)=>n+(normalize(i.title+' '+i.topic).includes(t)?3:0)+(normalize(i.body+' '+i.answer).includes(t)?1:0),0)})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n).slice(0,5).map(x=>x.i);}
 function clearChat(w,id){if(id)exam(w,id).chat=[];else w.chat=[];}
 function search(w,q){const term=q.trim().toLocaleLowerCase('de');if(!term)return [];return [...w.exams.flatMap(e=>e.items.map(i=>({...i,examId:e.id,subject:e.subject}))),...w.library.map(i=>({...i,examId:null}))].filter(i=>[i.title,i.body,i.answer,i.topic,i.subject,i.source].some(x=>String(x||'').toLocaleLowerCase('de').includes(term)));}
 return {initial,migrate,exam,addExam,editExam,phase,addItem,editItem,removeItem,keepItem,transfer,start,grade,submit,expire,draft,evaluate,number,stats,score,topics,makePlan,togglePlan,importPack,restoreExam,search,chat,grants,submitOpenMock,reviewMock,conflicts,offlineSearch,clearChat,draftSteps,reviewCount,adaptiveScore};
})();
if(typeof module!=='undefined')module.exports=WorkCore;
