'use strict';
const PlannerCore = (function createPlannerCore(){
 const pad=n=>String(n).padStart(2,'0');
 const dateKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
 const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
 const stamp=d=>Date.parse(d+'T00:00:00Z')/86400000;
 const shift=(d,n)=>new Date((stamp(d)+n)*86400000).toISOString().slice(0,10);
 const weekday=d=>(new Date(d+'T00:00:00Z').getUTCDay()+6)%7;
 const monday=d=>shift(d,-weekday(d));
 const minutes=t=>t?Number(t.slice(0,2))*60+Number(t.slice(3,5)):null;
 const clock=n=>`${pad(Math.floor(n/60)%24)}:${pad(n%60)}`;
 const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`;
 const categories=[['work','Arbeit','#3b82f6','💼'],['education','Ausbildung','#6366f1','🎓'],['study','Lernen','#a855f7','📚'],['faith','Religion','#10b981','☪'],['money','Finanzen','#eab308','€'],['personal','Persönliches','#ec4899','●'],['social','Familie & Freunde','#f97316','♥'],['home','Haushalt','#14b8a6','⌂'],['sleep','Schlaf','#818cf8','☾'],['leisure','Freizeit','#94a3b8','☕'],['other','Sonstiges','#64748b','◆']].map(([id,name,color,icon])=>({id,name,color,icon}));
 const initial=()=>({version:2,theme:'dark',tasks:[],notes:[],categories:categories.map(x=>({...x})),templates:[],templateRuns:{},overdueMode:'list',reminderLog:{},lastReconcile:null});
 const isText=(v,max=200)=>typeof v==='string'&&v.length<=max;
 const isClock=v=>v===''||typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
 const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const unique=a=>a.every(isObj)&&new Set(a.map(x=>x.id)).size===a.length;
 const need=(v,msg)=>{if(!v)throw Error(msg);};
 function normalizeRule(r){if(r==null||r.kind==='none')return null;need(isObj(r)&&['daily','weekly','monthly','yearly'].includes(r.kind)&&Number.isInteger(r.interval)&&r.interval>=1&&r.interval<=365,'Ungültige Wiederholung');const days=r.days??[];need(Array.isArray(days)&&days.every(d=>Number.isInteger(d)&&d>=0&&d<=6),'Ungültige Wochentage');need(r.until==null||validDate(r.until),'Ungültiges Serienende');return {...r,days:[...new Set(days)],until:r.until??null};}
 function normalizeTask(t,{legacy=false,template=false}={}){
  need(isObj(t)&&isText(t.id)&&t.id&&isText(t.title)&&t.title.trim(),'Ungültige Aufgabe');
  need((!legacy&&(t.date===null||template))||validDate(t.date),'Ungültiges Datum');
  need(isClock(t.time)&&typeof t.done==='boolean'&&(t.duration===null||Number.isInteger(t.duration)&&t.duration>=1&&t.duration<=1440),'Ungültige Zeit');
  const subtasks=t.subtasks??[], reminders=t.reminders??[], overrides=t.overrides??{};
  need(isText(t.description??'',50000)&&isText(t.categoryId??'')&&['normal','low','high'].includes(t.priority??'normal'),'Ungültige Aufgabendetails');
  need(Array.isArray(subtasks)&&subtasks.every(x=>isObj(x)&&isText(x.id)&&isText(x.title)&&x.title.trim()&&typeof x.done==='boolean')&&unique(subtasks),'Ungültige Unteraufgaben');
  need(Array.isArray(reminders)&&reminders.every(n=>Number.isInteger(n)&&n>=0&&n<=525600),'Ungültige Erinnerungen');
  const allowedOverride=new Set(['title','date','time','duration','done','description','categoryId','priority','subtasks','reminders']);
  need(isObj(overrides)&&Object.entries(overrides).every(([d,x])=>validDate(d)&&(x===null||isObj(x)&&Object.keys(x).every(k=>allowedOverride.has(k))&&!!normalizeTask({...t,...x,id:t.id,repeat:null,overrides:{}},{template}))), 'Ungültige Serienausnahmen');
  const repeat=normalizeRule(t.repeat);
  need(!repeat||validDate(t.date),'Serienaufgaben benötigen ein Datum');
  need(repeat||Object.keys(overrides).length===0,'Serienausnahmen ohne Serie');
  return {...t,date:template?null:t.date,description:t.description??'',categoryId:t.categoryId??'',priority:t.priority??'normal',subtasks,reminders:[...new Set(reminders)],repeat,overrides};
 }
 function migrate(s){
  need(isObj(s)&&[1,2].includes(s.version)&&['dark','light'].includes(s.theme)&&Array.isArray(s.tasks)&&Array.isArray(s.notes),'Ungültiges Backupformat');
  const tasks=s.tasks.map(t=>normalizeTask(t,{legacy:s.version===1}));need(unique(tasks),'Doppelte Aufgaben');
  need(s.notes.every(n=>isObj(n)&&isText(n.id)&&n.id&&isText(n.title)&&n.title.trim()&&isText(n.body,50000)&&validDate(n.date))&&unique(s.notes),'Ungültige Notizen');
  const next={...initial(),...s,version:2,tasks};
  need(Array.isArray(next.categories)&&unique(next.categories)&&next.categories.every(c=>isObj(c)&&isText(c.id)&&c.id&&isText(c.name)&&c.name.trim()&&/^#[0-9a-f]{6}$/i.test(c.color)&&isText(c.icon,32)),'Ungültige Kategorien');
  need(Array.isArray(next.templates)&&unique(next.templates)&&next.templates.every(t=>isObj(t)&&isText(t.id)&&t.id&&isText(t.name)&&t.name.trim()&&Array.isArray(t.tasks)&&t.tasks.length>0&&unique(t.tasks)&&Array.isArray(t.days)&&t.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6)&&validDate(t.start)),'Ungültige Vorlagen');
  next.templates=next.templates.map(t=>({...t,tasks:t.tasks.map(x=>normalizeTask({...x,repeat:null,overrides:{}},{template:true}))}));
  need(isObj(next.templateRuns)&&Object.values(next.templateRuns).every(v=>v===true)&&isObj(next.reminderLog)&&Object.values(next.reminderLog).every(v=>Number.isFinite(v)&&v>=0)&&['stay','auto','list'].includes(next.overdueMode)&&(next.lastReconcile===null||validDate(next.lastReconcile)),'Ungültige Planungseinstellungen');
  return next;
 }
 function matches(t,d){
  if(!t.date||d<t.date)return false;
  const r=t.repeat;if(!r)return d===t.date;
  if(r.until&&d>r.until)return false;
  const delta=stamp(d)-stamp(t.date);
  if(r.kind==='daily')return delta%r.interval===0;
  if(r.kind==='weekly')return Math.floor((stamp(monday(d))-stamp(monday(t.date)))/7)%r.interval===0&&(r.days.length?r.days:[weekday(t.date)]).includes(weekday(d));
  const months=(Number(d.slice(0,4))-Number(t.date.slice(0,4)))*12+Number(d.slice(5,7))-Number(t.date.slice(5,7));
  if(r.kind==='monthly')return months%r.interval===0&&d.slice(8)===t.date.slice(8);
  return months%(12*r.interval)===0&&d.slice(5)===t.date.slice(5);
 }
 function occurrence(t,d){
  const override=t.repeat?t.overrides[d]:undefined;if(override===null||!matches(t,d)&&override===undefined)return null;
  return {...t,date:d,done:t.repeat?false:t.done,subtasks:t.repeat?t.subtasks.map(x=>({...x,done:false})):t.subtasks,...override,_origin:t.id,_slot:d};
 }
 function onDate(s,d){
  const out=[];
  for(const t of s.tasks){
   const o=occurrence(t,d);if(o&&o.date===d)out.push(o);
   if(t.repeat)for(const [slot,override] of Object.entries(t.overrides)){if(slot!==d&&override?.date===d){const moved=occurrence(t,slot);if(moved)out.push(moved);}}
  }
  return out.sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')||a.title.localeCompare(b.title));
 }
 function inbox(s){return s.tasks.filter(t=>t.date===null).map(t=>({...t,_origin:t.id,_slot:null}));}
 function strip(t){const {_origin,_slot,...x}=t;return x;}
 function change(s,o,patch,scope='one'){
  const t=s.tasks.find(t=>t.id===o._origin);if(!t)return s;
  if(!t.repeat){const changed={...t,...patch};if(changed.repeat&&changed.done){changed.overrides={[changed.date]:{done:true,subtasks:changed.subtasks}};changed.done=false;}s.tasks=s.tasks.map(x=>x.id===t.id?changed:x);return s;}
  if(scope==='all'){s.tasks=s.tasks.map(x=>x.id===t.id?{...x,...patch}:x);return s;}
  if(scope==='future'){
   const until=shift(o._slot,-1), before={},after={};
   for(const [d,v] of Object.entries(t.overrides))(d<o._slot?before:after)[d]=v;
   // Apply the edit to the selected exception without discarding its completion history.
   const selectedOverride=after[o._slot], newDate=Object.hasOwn(patch,'date')?patch.date:o._slot;
   delete after[o._slot];
   const replacement={...t,...patch,id:uid(),date:newDate,done:false,overrides:after};
   if(replacement.repeat&&selectedOverride&&newDate){const history={};if(selectedOverride.done!==undefined)history.done=selectedOverride.done;if(selectedOverride.subtasks&&patch.subtasks===undefined)history.subtasks=selectedOverride.subtasks;else if(selectedOverride.subtasks&&patch.subtasks)history.subtasks=patch.subtasks.map(x=>({...x,done:!!selectedOverride.subtasks.find(y=>y.id===x.id)?.done}));if(Object.keys(history).length)replacement.overrides[newDate]={...replacement.overrides[newDate],...history};}
   if(!replacement.repeat){replacement.done=selectedOverride?.done??o.done;replacement.subtasks=(patch.subtasks??o.subtasks).map(x=>({...x,done:!!o.subtasks.find(y=>y.id===x.id)?.done}));}
   if(!replacement.repeat){replacement.overrides={};for(const [slot,v] of Object.entries(after)){if(v!==null&&slot!==o._slot)s.tasks.push({...strip(occurrence(t,slot)),...v,id:uid(),repeat:null,overrides:{}});}}
   const old={...t,repeat:{...t.repeat,until},overrides:before};
   s.tasks=s.tasks.flatMap(x=>x.id===t.id?(o._slot===t.date?[replacement]:[old,replacement]):[x]);return s;
  }
  if(patch.date===null){s.tasks.push({...strip(o),...patch,id:uid(),repeat:null,overrides:{}});t.overrides[o._slot]=null;return s;}
  const {repeat,overrides,id,...safe}=patch;
  if(!occurrence(t,o._slot))return s;
  t.overrides[o._slot]={...(t.overrides[o._slot]??{}),...safe};return s;
 }
 function remove(s,o,scope='one'){
  const t=s.tasks.find(t=>t.id===o._origin);if(!t)return s;
  if(!t.repeat||scope==='all'||scope==='future'&&o._slot===t.date)s.tasks=s.tasks.filter(x=>x.id!==t.id);
  else if(scope==='future'){t.repeat={...t.repeat,until:shift(o._slot,-1)};t.overrides=Object.fromEntries(Object.entries(t.overrides).filter(([d])=>d<o._slot));}
  else t.overrides[o._slot]=null;return s;
 }
 // Conflict pairs include only unfinished occurrences, clipped to the selected day.
 function conflicts(s,d){
  const blocks=[];
  for(const [date,offset] of [[shift(d,-1),-1440],[d,0]]){
   for(const task of onDate(s,date)){
    if(task.done||!task.time)continue;
    const start=minutes(task.time)+offset,end=start+(task.duration||1);
    if(end>0&&start<1440)blocks.push({task,start:Math.max(0,start),end:Math.min(1440,end)});
   }
  }
  const pairs=[];
  for(let i=0;i<blocks.length;i++)for(let j=i+1;j<blocks.length;j++){
   const a=blocks[i],b=blocks[j],start=Math.max(a.start,b.start),end=Math.min(a.end,b.end);
   if(start<end)pairs.push({a:a.task,b:b.task,start,end,minutes:end-start});
  }
  return pairs;
 }
 // Only explicitly selected, still-open occurrences may move; never change a whole series.
 function replan(s,changes){
  const seen=new Set();
  for(const item of changes){
   const o=item.original,k=JSON.stringify([o._origin,o._slot]);
   need(!seen.has(k),'Doppelte Aufgabe');seen.add(k);
   const base=s.tasks.find(t=>t.id===o._origin);
   const live=base&&occurrence(base,o._slot);
   need(live&&!live.done&&JSON.stringify(live)===JSON.stringify(o),'Aufgaben wurden inzwischen geändert. Bitte neu öffnen.');
   need(validDate(item.date)&&isClock(item.time),'Ungültige neue Zeit');
  }
  for(const item of changes)change(s,item.original,{date:item.date,time:item.time},'one');
  return s;
 }
 function applyTemplate(s,t,d,{automatic=false}={}){
  const key=t.id+'@'+d;if(Object.hasOwn(s.templateRuns,key))return s;
  if(automatic&&(d<t.start||!t.days.includes(weekday(d))))return s;
  for(const item of t.tasks)s.tasks.push({...item,id:uid(),date:d,done:false,repeat:null,overrides:{},templateId:t.id,automaticTemplate:automatic,subtasks:item.subtasks.map(x=>({...x,id:uid(),done:false}))});
  s.templateRuns[key]=true;return s;
 }
 function reconcile(s,today,visible=today){
  let start=s.lastReconcile&&s.lastReconcile<today?shift(s.lastReconcile,1):today;
  if(start<shift(today,-366))start=shift(today,-366);
  for(const t of s.templates){for(let d=start;d<=today;d=shift(d,1))applyTemplate(s,t,d,{automatic:true});if(visible>today)applyTemplate(s,t,visible,{automatic:true});}
  if(s.overdueMode==='auto'){
   // Move individual unfinished tasks once; preserve series history for explicit handling.
   for(const t of s.tasks)if(!t.repeat&&!t.automaticTemplate&&t.date&&t.date<today&&!t.done){t.originalDate=t.originalDate??t.date;t.date=today;}
  }
  s.lastReconcile=today;return s;
 }
 function plannedCount(s,d,today){return onDate(s,d).length+(d>=today?s.templates.filter(t=>d>=t.start&&t.days.includes(weekday(d))&&!Object.hasOwn(s.templateRuns,t.id+'@'+d)).reduce((n,t)=>n+t.tasks.length,0):0);}
 function overdue(s,today,window=90){
  const out=s.tasks.filter(t=>!t.repeat&&t.date&&t.date<today&&!t.done).map(t=>({...t,_origin:t.id,_slot:t.date}));
  for(let d=shift(today,-window);d<today;d=shift(d,1))for(const o of onDate(s,d))if(o.repeat&&!o.done)out.push(o);
  return out.sort((a,b)=>a.date.localeCompare(b.date));
 }
 function gaps(items,start=0,end=1440){
  let cursor=start;const out=[];
  for(const t of items.filter(x=>x.time).sort((a,b)=>a.time.localeCompare(b.time))){
   const a=minutes(t.time),b=Math.min(end,a+(t.duration??1));if(a>=end)break;if(b<=start&&a<start)continue;if(a>cursor)out.push({start:cursor,end:a});cursor=Math.max(cursor,b,a);
  }
  if(cursor<end)out.push({start:cursor,end});return out;
 }
 return {initial,migrate,normalizeTask,dateKey,validDate,shift,weekday,monday,minutes,clock,uid,onDate,inbox,change,remove,applyTemplate,reconcile,plannedCount,overdue,gaps,matches,occurrence,conflicts,replan};
})();
