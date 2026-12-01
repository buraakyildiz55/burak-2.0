'use strict';
const PlannerUI = (function createPlannerUI(){
 const C=PlannerCore;
 let mode='day', picked=new Map(), drag=null, timer=null, syncing=false, reminderBusy=false,lastToday=day(), lastPlanUndo=null;
 const E=esc, D=C.shift;
 const weekDays=['Mo','Di','Mi','Do','Fr','Sa','So'];
 const selectedDate=()=>selected;
 const labelDate=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{day:'numeric',month:'long'});
 const monthLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'});
 const button=(action,label,extra='')=>`<button type="button" data-p="${action}" ${extra}>${label}</button>`;
 const opt=(v,l,cur)=>`<option value="${E(v)}" ${String(v)===String(cur)?'selected':''}>${E(l)}</option>`;
 const dayButton=(d,label,cls='')=>button('date',label,`data-date="${d}" class="${cls} ${d===selected?'selected':''}"`);
 const cat=t=>state.categories.find(c=>c.id===t.categoryId)||{name:'Ohne Kategorie',color:'#10b981',icon:'◆'};
 const key=o=>JSON.stringify([o._origin,o._slot??null]);
 function remember(o){const k=key(o);picked.set(k,o);return E(k);}
 const fmtDur=n=>n>=60?`${Math.floor(n/60)} Std.${n%60?' '+n%60+' Min.':''}`:`${n} Min.`;
 function week(){
  const m=C.monday(selected);
  return `<div class="p-week"><div class="row"><button data-p="prevweek" aria-label="Vorherige Woche">‹</button>${button('month',E(monthLabel(selected)),'class="p-month-title"')}<button data-p="nextweek" aria-label="Nächste Woche">›</button></div><div class="p-week-grid">${weekDays.map((w,i)=>{const d=D(m,i);return dayButton(d,`<small>${w}</small><strong>${Number(d.slice(8))}</strong><i class="${C.plannedCount(state,d,day())?'has':''}"></i>`,'p-week-day');}).join('')}</div></div>`;
 }
 function month(){
  const first=selected.slice(0,7)+'-01', base=C.monday(first);
  return `<div class="p-month"><div class="row">${button('prevmonth','‹')}<h3>${E(monthLabel(selected))}</h3>${button('nextmonth','›')}</div><div class="p-month-grid">${weekDays.map(x=>`<small>${x}</small>`).join('')}${Array.from({length:42},(_,i)=>{const d=D(base,i);return dayButton(d,`<strong>${Number(d.slice(8))}</strong><small>${C.plannedCount(state,d,day())||'·'}</small>`,d.slice(0,7)!==selected.slice(0,7)?'outside':'');}).join('')}</div></div>`;
 }
 function task(o,continuation=null,conflicted=false){
  const c=cat(o), k=remember(o), count=o.subtasks.filter(x=>x.done).length;
  const showTime=continuation?'00:00':o.time, showDuration=continuation??o.duration;
  const end=showTime&&showDuration?C.minutes(showTime)+showDuration:null;
  return `<article class="p-task ${o.done?'p-done':''} ${conflicted?'p-task-conflict':''}" style="--task:${c.color};--block:${Math.min(104,Math.max(58,48+(showDuration??0)/4))}px" ${showTime?`data-drop-time="${E(showTime)}" data-drop-duration="${showDuration||5}"`:''}><div class="p-time">${E(showTime||'Flexibel')}${end!==null?`<small>${C.clock(end)}${end>=1440?' +1':''}</small>`:''}</div><div class="p-block"><span class="p-cat" aria-hidden="true">${E(c.icon)}</span><button class="p-task-text" data-p="edit" data-key="${k}"><strong>${E(o.title)}</strong><small>${E(c.name)}${continuation?' · vom Vortag':''}${showDuration?' · '+fmtDur(showDuration):''}${o.repeat?' · ↻':''}${o.priority==='high'?' · Wichtig':''}${conflicted?' · ⚠ Überschneidung':''}${o.subtasks.length?' · '+count+'/'+o.subtasks.length:''}</small></button>${button('toggle',o.done?'✓':'○',`class="p-check" data-key="${k}" aria-label="${o.done?'Als offen markieren':'Erledigen'}"`)}<button type="button" class="p-drag" data-p="move" data-key="${k}" aria-label="Aufgabe verschieben">⠿</button></div></article>`;
 }
 function render(){
  picked=new Map();
  if(page==='today'){mode='day';selected=day();}
  const all=C.onDate(state,selected), done=all.filter(x=>x.done).length, percent=all.length?Math.round(done/all.length*100):0;
  let content='';
  if(mode==='overview')content=`<section class="card p-calendar-card">${month()}</section><div class="p-menu">${[['day','Tagesplanung','Einzelnen Tag öffnen'],['week','Wochenplanung','Alle sieben Tage im Überblick'],['inbox','Posteingang','Ungeplante Aufgaben'],['overdue','Überfällige Aufgaben','Offene Aufgaben nachholen'],['templates','Tagesvorlagen','Wiederkehrende Tagesabläufe'],['replan','Tag umplanen','Offene Aufgaben gemeinsam verschieben'],['categories','Kategorien','Farben und Gruppen verwalten']].map(([a,t,h])=>button(a,`<strong>${t}</strong><small>${h}</small><span aria-hidden="true">›</span>`,'class="p-menu-item"')).join('')}</div>`;
  else if(mode==='week'){const m=C.monday(selected);content=`<h3>Wochenplanung</h3>${week()}${Array.from({length:7},(_,i)=>{const d=D(m,i),tasks=C.onDate(state,d);return `<section class="card p-week-summary">${dayButton(d,E(formatDate(d)),'p-week-open')}<small>${tasks.filter(t=>t.done).length} / ${C.plannedCount(state,d,day())} erledigt</small>${tasks.filter(t=>!t.done).slice(0,3).map(t=>`<p>${E(t.time||'Flexibel')} · ${E(t.title)}</p>`).join('')}</section>`;}).join('')}`;}
  else if(mode==='month')content=month();
  else if(mode==='inbox')content=`<h3>Posteingang</h3>${C.inbox(state).map(o=>task(o)).join('')||'<div class="empty">Keine ungeplanten Aufgaben.</div>'}`;
  else if(mode==='overdue')content=`<h3>Überfällige Aufgaben</h3>${state.overdueMode==='stay'?'<p>Deine Aufgaben bleiben am ursprünglichen Tag. Hier kannst du sie trotzdem ansehen.</p>':''}${C.overdue(state,day()).map(o=>`<div class="p-overdue-date">${E(labelDate(o.date))}</div>${task(o)}`).join('')||'<div class="empty">Keine überfälligen Aufgaben.</div>'}<p>Serien: offene Vorkommen der letzten 90 Tage.</p>`;
  else if(mode==='templates')content=templates();
  else if(mode==='categories')content=categories();
  else {
   const timed=all.filter(x=>x.time), flex=all.filter(x=>!x.time);
   const spill=C.onDate(state,D(selected,-1)).filter(t=>t.time&&C.minutes(t.time)+(t.duration??0)>1440).map(t=>({o:t,duration:C.minutes(t.time)+t.duration-1440}));
   const occupied=[...spill.map(t=>({time:'00:00',duration:t.duration})),...timed];
   const conflicts=C.conflicts(state,selected), marked=new Set(conflicts.flatMap(p=>[key(p.a),key(p.b)]));
   const blocks=[...spill.map(t=>({at:0,html:task(t.o,t.duration,marked.has(key(t.o))),order:1})),...timed.map(o=>({at:C.minutes(o.time),html:task(o,null,marked.has(key(o))),order:1}))];
   const conflictHTML=conflicts.length?`<section class="p-conflict" role="status"><strong>⚠ ${conflicts.length} offene Überschneidung${conflicts.length===1?'':'en'}</strong>${conflicts.map(p=>`<div><b>${C.clock(p.start)} – ${p.end===1440?'24:00':C.clock(p.end)} · ${p.minutes} Min.</b><br>${E(p.a.title)} ↔ ${E(p.b.title)}</div>`).join('')}</section>`:'';
   const next=page==='today'&&timed.find(t=>!t.done&&C.minutes(t.time)>=new Date().getHours()*60+new Date().getMinutes());
   const nextHTML=next?`<div class="card p-next"><span class="eyebrow green">ALS NÄCHSTES</span><strong>${E(next.time)} · ${E(next.title)}</strong></div>`:'';
   {const start=0,end=1440;
    for(const g of C.gaps(occupied,start,end))if(g.end-g.start>=5)blocks.push({at:g.start,order:2,html:`<div class="p-gap" data-drop-time="${C.clock(g.start)}" data-drop-duration="${g.end-g.start}"><small>${C.clock(g.start)}</small><button data-p="gap" data-time="${C.clock(g.start)}" data-duration="${g.end-g.start}">+ Freie Zeit · ${fmtDur(g.end-g.start)}</button></div>`});
   }
   if(selected===day()){const now=new Date(),at=now.getHours()*60+now.getMinutes();blocks.push({at,order:0,html:`<div class="p-now"><strong>${C.clock(at)}</strong><i></i><small>Jetzt</small></div>`});}
   blocks.sort((a,b)=>a.at-b.at||a.order-b.order);
   content=`<div class="card hero"><div class="row"><div><div class="muted">Tagesfortschritt</div><div class="big">${percent} %</div></div><span class="green">${done} / ${all.length} erledigt</span></div><div class="progress" role="progressbar" aria-label="Tagesfortschritt" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><div style="width:${percent}%"></div></div></div>${nextHTML}<div class="row section"><h3>Zeitstrahl</h3>${button('replan','Tag umplanen','class="small"')}</div>${conflictHTML}${blocks.map(b=>b.html).join('')}${!all.length&&!spill.length?'<div class="empty">Noch keine Aufgaben für diesen Tag.</div>':''}${flex.length?`<h3 class="section">Ohne Uhrzeit</h3>${flex.map(o=>task(o)).join('')}`:''}`;
  }
  const todayPage=page==='today', overview=mode==='overview';
  const heading=todayPage?'Mein Tag':overview?'Planung':({day:'Tagesplanung',week:'Wochenplanung',month:'Monatskalender',inbox:'Posteingang',overdue:'Überfällig',templates:'Tagesvorlagen',categories:'Kategorien'}[mode]||'Planung');
  const top=todayPage?`<div class="p-today-links">${button('plan-day','In Planung öffnen','class="small"')}${button('inbox','Posteingang','class="small"')}${button('overdue','Überfällig','class="small"')}</div>`:overview?'':`<div class="p-subnav">${button('overview','‹ Planung','class="small"')}${button('today','Heute','class="small"')}</div>`;
  main.innerHTML=`<section class="${todayPage?'p-today-screen':'p-plan-screen'}"><div class="row"><div><div class="muted">${E(overview?monthLabel(selected):formatDate(selected))}</div><h2>${heading}</h2></div></div>${top}${lastPlanUndo?button('undo-plan','Letzte Umplanung rückgängig','class="settings-btn"'):''}${!todayPage&&mode==='day'?week():''}${content}</section><button class="p-add primary" data-p="add" aria-label="Neue Aufgabe">+</button>`;

 }
 function navigate(d){page='plan';selected=d;mode='day';render();sync();}
 function open(o=null,defaults={}){
  const x=o||{title:'',date:mode==='inbox'?null:selected,time:'',duration:null,description:'',categoryId:'',priority:'normal',subtasks:[],reminders:[],repeat:null,...defaults};
  const r=x.repeat||{kind:'none',interval:1,days:[],until:null};
  $('#modal-title').textContent=o?'Aufgabe bearbeiten':'Neue Aufgabe';
  $('#fields').innerHTML=`<label>Titel<input name="title" required maxlength="200" value="${E(x.title)}"></label><label>Datum (leer = Posteingang)<input name="date" type="date" value="${E(x.date)}"></label><label>Beginn<input name="time" type="time" value="${E(x.time)}"></label><details ${o?'open':''}><summary>Weitere Optionen</summary><label>Ende<input name="end" type="time" value="${x.time&&x.duration?C.clock(C.minutes(x.time)+x.duration):''}"></label><label>Dauer in Minuten<input name="duration" type="number" min="1" max="1440" value="${E(x.duration)}"></label><p class="muted">Ende berechnet die Dauer, auch über Mitternacht. Wenn kein Ende gewählt ist, gilt die Dauer.</p><label>Beschreibung<textarea name="description" maxlength="50000">${E(x.description)}</textarea></label><label>Kategorie<select name="categoryId">${opt('','Keine',x.categoryId)}${state.categories.map(c=>opt(c.id,c.name,x.categoryId)).join('')}</select></label><label>Priorität<select name="priority">${[['normal','Normal'],['low','Niedrig'],['high','Hoch']].map(([v,l])=>opt(v,l,x.priority)).join('')}</select></label><label>Wiederholung<select name="repeat">${[['none','Nie'],['daily','Täglich'],['weekly','Wöchentlich / Wochentage'],['monthly','Monatlich'],['yearly','Jährlich']].map(([v,l])=>opt(v,l,r.kind)).join('')}</select></label><div class="p-presets" aria-label="Wiederholungsvorlagen"><button type="button" data-preset="workdays">Werktage</button><button type="button" data-preset="weekend">Wochenende</button></div><label>Intervall<input name="interval" type="number" min="1" max="365" value="${r.interval}"></label><fieldset><legend>Wochentage (leer = Starttag)</legend><div class="p-day-checks">${weekDays.map((d,i)=>`<label><input type="checkbox" name="weekday" value="${i}" ${r.days.includes(i)?'checked':''}>${d}</label>`).join('')}</div></fieldset><label>Serienende (optional)<input name="until" type="date" value="${E(r.until)}"></label><label>Unteraufgaben (eine je Zeile)<textarea name="subtasks">${E(x.subtasks.map(t=>t.title).join('\n'))}</textarea></label>${x.subtasks.length?`<div class="p-subtasks">${x.subtasks.map(t=>`<label><input type="checkbox" name="subdone" value="${E(t.id)}" ${t.done?'checked':''}>${E(t.title)}</label>`).join('')}</div>`:''}<label>Erinnerungen in Minuten vorher (mit Komma trennen)<input name="reminders" placeholder="0, 10, 30" value="${E(x.reminders.join(', '))}"></label><div class="p-presets" aria-label="Erinnerung hinzufügen">${[[0,'Zum Beginn'],[5,'5 Min.'],[10,'10 Min.'],[15,'15 Min.'],[30,'30 Min.'],[60,'1 Std.'],[120,'2 Std.'],[1440,'1 Tag']].map(([n,label])=>`<button type="button" data-reminder="${n}">${label}</button>`).join('')}<button type="button" data-reminder="clear">Keine</button></div><p class="muted">Erinnerungen ohne Datum oder Uhrzeit bleiben inaktiv.</p></details>${o?.repeat?`<label>Änderung gilt für<select name="scope">${opt('one','Nur diese Aufgabe','one')}${opt('future','Diese und zukünftige','')}${opt('all','Gesamte Serie','')}</select></label><p class="muted">Wiederholungsregel nur für die Serie ändern.</p>`:''}${o?`<button type="button" class="settings-btn" id="p-apple">An Apple-Erinnerungen übergeben</button><button type="button" class="danger settings-btn" id="p-delete">Eintrag löschen</button>`:`<button type="button" class="settings-btn p-save-apple" id="p-save-apple">Speichern &amp; Apple-Erinnerung erstellen</button>`}`;
  const fields=$('#fields');
  const endInput=fields.querySelector('[name=end]'), durationInput=fields.querySelector('[name=duration]');
  let endChanged=false;endInput.oninput=()=>{endChanged=true;};durationInput.oninput=()=>{endInput.value='';endChanged=false;};
  fields.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{fields.querySelector('[name=repeat]').value='weekly';fields.querySelector('[name=interval]').value='1';fields.querySelectorAll('[name=weekday]').forEach(x=>{x.checked=b.dataset.preset==='workdays'?Number(x.value)<5:Number(x.value)>=5;});});
  fields.querySelectorAll('[data-reminder]').forEach(b=>b.onclick=()=>{const input=fields.querySelector('[name=reminders]');if(b.dataset.reminder==='clear'){input.value='';return;}const values=input.value.split(',').map(x=>x.trim()).filter(Boolean);if(!values.includes(b.dataset.reminder))values.push(b.dataset.reminder);input.value=values.join(', ');});
  let appleRequested=false;
  editorAction=async data=>{
   const exportApple=appleRequested;appleRequested=false;
   const f=new FormData($('#editor')), date=data.date||null, start=data.time||'', end=data.end||'';
   let duration=data.duration?Number(data.duration):null;
   if(start&&end&&(endChanged||!duration))duration=(C.minutes(end)-C.minutes(start)+1440)%1440||1440;
   const rule=data.repeat==='none'?null:{kind:data.repeat,interval:Number(data.interval),days:f.getAll('weekday').map(Number),until:data.until||null};
   const lines=data.subtasks.split('\n').map(s=>s.trim()).filter(Boolean), used=new Set();
   const subtasks=lines.map(title=>{const prev=x.subtasks.find(t=>t.title===title&&!used.has(t.id));if(prev)used.add(prev.id);return {id:prev?.id||C.uid(),title,done:prev?f.getAll('subdone').includes(prev.id):false};});
   const reminders=data.reminders.trim()?data.reminders.split(',').map(s=>s.trim()).map(s=>/^\d+$/.test(s)?Number(s):NaN):[];
   const scope=data.scope||'one';
   // Unplanned tasks retain reminders as preferences; they are inactive until scheduled.
   const effectiveRule=o?.repeat&&scope==='one'&&!date?null:rule;
   if(rule?.until&&date&&rule.until<date&&!(o?.repeat&&scope==='one')){toast('Serienende liegt vor dem Beginn.');return false;}
   let next;try{next=C.normalizeTask({id:o?._origin||C.uid(),title:data.title.trim(),date,time:start,duration,done:x.done??false,description:data.description,categoryId:data.categoryId,priority:data.priority,repeat:effectiveRule,subtasks,reminders,overrides:{}});}catch(e){toast(e.message);return false;}
   if(o?.repeat&&scope==='one'&&date&&JSON.stringify(rule)!==JSON.stringify(o.repeat)){toast('Wiederholung bitte für die Serie ändern.');return false;}
   if(o?.repeat&&scope==='all'&&date!==o.date){toast('Datum einer einzelnen Serienaufgabe bitte einzeln ändern.');return false;}
   if(o?.repeat&&scope==='all')next.date=state.tasks.find(t=>t.id===o._origin).date;
   if(o?.repeat&&scope!=='one'&&!date&&rule){toast('Eine Serie benötigt ein Datum.');return false;}
   if(o?.repeat&&scope==='all'&&!rule&&Object.keys(state.tasks.find(t=>t.id===o._origin).overrides).length){toast('Serie mit Ausnahmen bitte ab diesem Termin beenden.');return false;}
   const {id,overrides,...patch}=next;
   if(o?.repeat&&scope!=='one'){delete patch.done;patch.subtasks=patch.subtasks.map(t=>({...t,done:false}));}
   if(exportApple&&(!date||!start)){toast('Für Apple-Erinnerungen Datum und Uhrzeit festlegen.');return false;}
   if(date){if(date!==day())page='plan';selected=date;mode='day';}
   await commit(s=>o?C.change(s,o,patch,scope):({...s,tasks:[...s.tasks,next]}));
   if(exportApple)apple(next);return true;
  };
  if(o){
   $('#p-delete').onclick=async()=>{if(confirm('Eintrag im gewählten Umfang wirklich löschen?')){try{await commit(s=>C.remove(s,o,fields.querySelector('[name=scope]')?.value||'one'));modal.close();}catch{}}};
   $('#p-apple').onclick=()=>apple(o);
  }else{
   $('#p-save-apple').onclick=()=>{
    const form=$('#editor');if(!form.reportValidity())return;
    appleRequested=true;
    try{form.requestSubmit(form.querySelector(':scope > button[type=submit]'));}finally{appleRequested=false;}
   };
  }
  modal.showModal();
 }
 function apple(o){
  if(!o.date||!o.time){toast('Zuerst Datum und Uhrzeit festlegen.');return;}
  const payload=JSON.stringify({title:o.title,description:o.description,date:o.date,time:o.time,reminders:o.reminders.length?o.reminders:[0]});
  if(payload.length>4000){toast('Aufgabenbeschreibung für die Apple-Übergabe zu lang.');return;}
  if(confirm('Kurzbefehle öffnen? Der Kurzbefehl „BURAK 2.0 Erinnerung“ muss zuerst auf deinem iPhone eingerichtet werden. Es werden nur die gespeicherten Aufgabendaten übergeben.'))location.href='shortcuts://run-shortcut?name='+encodeURIComponent('BURAK 2.0 Erinnerung')+'&input=text&text='+encodeURIComponent(payload);
 }
 function categories(){return `<div class="row"><h3>Kategorien</h3>${button('cat-add','+ Kategorie')}</div>${state.categories.map(c=>`<div class="card row"><span style="color:${c.color}">${E(c.icon)} ${E(c.name)}</span>${button('cat-edit','Bearbeiten',`data-id="${E(c.id)}"`)}</div>`).join('')}`;}
 function editCategory(c){
  $('#modal-title').textContent=c?'Kategorie bearbeiten':'Neue Kategorie';
  $('#fields').innerHTML=`<label>Name<input name="name" required maxlength="200" value="${E(c?.name)}"></label><label>Farbe<input name="color" type="color" value="${c?.color||'#10b981'}"></label><label>Symbol<input name="icon" maxlength="32" value="${E(c?.icon||'◆')}"></label>${c?'<button type="button" class="danger settings-btn" id="p-delete">Kategorie löschen</button>':''}`;
  editorAction=async f=>{if(!f.name.trim()){toast('Name erforderlich');return false;}const next={id:c?.id||C.uid(),name:f.name.trim(),color:f.color,icon:f.icon||'◆'};await commit(s=>({...s,categories:c?s.categories.map(x=>x.id===c.id?next:x):[...s.categories,next]}));return true;};
  if(c)$('#p-delete').onclick=async()=>{if(confirm('Kategorie löschen? Aufgaben bleiben erhalten.')){try{await commit(s=>{s.categories=s.categories.filter(x=>x.id!==c.id);for(const t of [...s.tasks,...s.templates.flatMap(v=>v.tasks)]){if(t.categoryId===c.id)t.categoryId='';for(const v of Object.values(t.overrides||{}))if(v?.categoryId===c.id)v.categoryId='';}return s;});modal.close();}catch{}}};
  modal.showModal();
 }
 function templates(){return `<div class="row"><h3>Tagesvorlagen</h3>${button('tpl-add','Tag als Vorlage')}</div><p>Speichere einen Tagesablauf und plane ihn manuell oder automatisch an gewählten Wochentagen ein. Bereits geplante Aufgaben bleiben erhalten.</p>${state.templates.map(t=>`<div class="card"><div class="row"><strong>${E(t.name)}</strong>${button('tpl-edit','Bearbeiten',`data-id="${E(t.id)}"`)}</div><p>${t.tasks.length} Aufgaben · ${t.days.length?t.days.map(i=>weekDays[i]).join(', '):'Manuell'}</p><div class="row">${button('tpl-apply','Anwenden',`data-id="${E(t.id)}"`)}${button('tpl-copy','Duplizieren',`data-id="${E(t.id)}"`)}</div></div>`).join('')||'<div class="empty">Plane einen Tag und speichere ihn als Vorlage.</div>'}`;}
 function editTemplate(t){
  const items=t?t.tasks:C.onDate(state,selected).map(o=>{const {_origin,_slot,...x}=o;return {...x,id:C.uid(),date:null,done:false,repeat:null,overrides:{},subtasks:x.subtasks.map(a=>({...a,done:false}))};});
  $('#modal-title').textContent=t?'Tagesvorlage bearbeiten':'Tag als Vorlage speichern';
  $('#fields').innerHTML=`<label>Name<input name="name" required maxlength="200" value="${E(t?.name)}"></label><label>Automatisch ab<input name="start" type="date" required value="${E(t?.start||day())}"></label><fieldset><legend>Automatische Wochentage (optional)</legend><div class="p-day-checks">${weekDays.map((d,i)=>`<label><input type="checkbox" name="weekday" value="${i}" ${t?.days.includes(i)?'checked':''}>${d}</label>`).join('')}</div></fieldset><p>${items.length} Aufgaben aus ${t?'der Vorlage':E(labelDate(selected))}.</p><div class="p-subtasks">${items.map((a,i)=>`<label><input type="checkbox" name="items" value="${i}" checked>${E(a.time)} ${E(a.title)}</label><div class="p-template-edit"><label>Titel<input name="tt-${i}" maxlength="200" value="${E(a.title)}"></label><label>Beginn<input name="tm-${i}" type="time" value="${E(a.time)}"></label><label>Dauer (Min.)<input name="td-${i}" type="number" min="1" max="1440" value="${E(a.duration)}"></label></div>`).join('')}</div>${t?'<button type="button" class="danger settings-btn" id="p-delete">Vorlage löschen</button>':''}`;
  editorAction=async f=>{const form=new FormData($('#editor')),chosen=form.getAll('items').map(i=>{const a=items[Number(i)];return {...a,title:String(form.get('tt-'+i)||'').trim(),time:String(form.get('tm-'+i)||''),duration:form.get('td-'+i)?Number(form.get('td-'+i)):null};});if(!f.name.trim()||!chosen.length||chosen.some(x=>!x.title)){toast('Name und mindestens eine Aufgabe erforderlich.');return false;}const next={id:t?.id||C.uid(),name:f.name.trim(),tasks:chosen,days:form.getAll('weekday').map(Number),start:f.start};await commit(s=>{s.templates=t?s.templates.map(x=>x.id===t.id?next:x):[...s.templates,next];if(!t)s.templateRuns[next.id+'@'+selected]=true;return s;});return true;};
  if(t)$('#p-delete').onclick=async()=>{if(confirm('Vorlage löschen? Bereits geplante Aufgaben bleiben.')){try{await commit(s=>({...s,templates:s.templates.filter(x=>x.id!==t.id)}));modal.close();}catch{}}};
  modal.showModal();
 }
 function apply(t){
  $('#modal-title').textContent='Vorlage anwenden';
  $('#fields').innerHTML=`<p>${E(t.name)} · bestehende Aufgaben bleiben erhalten.</p><label>Von<input type="date" required name="from" value="${selected}"></label><label>Bis<input type="date" required name="to" value="${selected}"></label>`;
  editorAction=async f=>{if(f.to<f.from||f.to>D(f.from,366)){toast('Bitte Zeitraum bis maximal 367 Tage wählen.');return false;}
   let conflict=false;for(let d=f.from;d<=f.to;d=D(d,1)){if(state.templateRuns[t.id+'@'+d])continue;const a=C.onDate(state,d);if(t.tasks.some(x=>x.time&&a.some(y=>y.time&&C.minutes(x.time)<C.minutes(y.time)+(y.duration||1)&&C.minutes(y.time)<C.minutes(x.time)+(x.duration||1))))conflict=true;}
   if(conflict&&!confirm('Zeitliche Überschneidungen erkannt. Trotzdem zusätzlich einplanen?'))return false;
   await commit(s=>{for(let d=f.from;d<=f.to;d=D(d,1))C.applyTemplate(s,t,d);return s;});return true;};
  modal.showModal();
 }
 function replanDay(){
  const date=selected, originals=C.onDate(state,date).filter(t=>!t.done);
  if(!originals.length){toast('Keine offenen Aufgaben zum Umplanen.');return;}
  let preview=null;
  $('#modal-title').textContent='Tag umplanen';
  $('#fields').innerHTML=`<p>${E(formatDate(date))} · Erledigte Aufgaben bleiben unverändert. Entferne den Haken bei festen Terminen.</p><div class="p-replan-tools"><label>Gemeinsam verschieben (Minuten)<input type="number" id="p-shift" min="-10080" max="10080" step="1" value="30"></label><button type="button" id="p-shift-apply">Zeit verschieben</button><button type="button" id="p-tomorrow">Auf morgen</button></div><div class="p-replan-list">${originals.map((o,i)=>`<section class="p-replan-row"><label><input type="checkbox" name="rp-pick" value="${i}" checked> ${E(o.title)}</label><div class="p-replan-dates"><label>Neuer Tag<input type="date" name="rp-date-${i}" required value="${E(o.date)}"></label><label>Neue Uhrzeit<input type="time" name="rp-time-${i}" value="${E(o.time)}"></label></div><small>Bisher: ${E(o.time||'Flexibel')} · ${o.duration?fmtDur(o.duration):'Ohne Dauer'}</small></section>`).join('')}</div><button type="button" class="settings-btn" id="p-preview-plan">Vorschau anzeigen</button><div id="p-plan-preview" aria-live="polite"></div><p class="muted">Apple-Erinnerungen werden nicht automatisch mit verschoben.</p>`;
  const f=$('#fields'), out=$('#p-plan-preview');
  const get=(i,type)=>f.querySelector('[name="rp-'+type+'-'+i+'"]');
  const rows=()=>Array.from(f.querySelectorAll('[name=rp-pick]')).filter(n=>n.checked).map(n=>Number(n.value));
  function invalidate(){preview=null;out.textContent='';}
  function changes(){return rows().map(i=>({original:originals[i],date:get(i,'date').value,time:get(i,'time').value})).filter(v=>v.date!==v.original.date||v.time!==v.original.time);}
  f.addEventListener('input',invalidate);f.addEventListener('change',invalidate);
  // These handlers live on the dialog body, which is reused; remove them when it closes.
  modal.addEventListener('close',()=>{f.removeEventListener('input',invalidate);f.removeEventListener('change',invalidate);},{once:true});
  $('#p-shift-apply').onclick=()=>{
   const n=Number($('#p-shift').value);
   if(!Number.isInteger(n)||Math.abs(n)>10080){toast('Bitte ganze Minuten zwischen -10080 und 10080 eingeben.');return;}
   for(const i of rows()){const d=get(i,'date'),t=get(i,'time');if(!C.validDate(d.value)||!t.value)continue;const sum=C.minutes(t.value)+n;d.value=D(d.value,Math.floor(sum/1440));t.value=C.clock((sum%1440+1440)%1440);}invalidate();
  };
  $('#p-tomorrow').onclick=()=>{for(const i of rows())get(i,'date').value=D(date,1);invalidate();};
  function showPreview(){
   try{
    const edits=changes();if(!edits.length){toast('Keine Änderungen ausgewählt.');return false;}
    const simulation=C.replan(structuredClone(state),edits);
    const dates=[...new Set([date,...edits.map(v=>v.date),...edits.map(v=>D(v.date,1))])];
    const conflicts=dates.flatMap(d=>C.conflicts(simulation,d).map(p=>({...p,date:d})));
    preview=JSON.stringify(edits);
    out.innerHTML=`<div class="card"><strong>${edits.length} Änderungen</strong>${edits.map(v=>`<p>${E(v.original.title)}: ${E(labelDate(v.original.date))} ${E(v.original.time||'Flexibel')} → ${E(labelDate(v.date))} ${E(v.time||'Flexibel')}</p>`).join('')}${conflicts.length?`<div class="p-conflict"><strong>Offene Überschneidungen nach der Umplanung:</strong>${conflicts.map(p=>`<p>${E(labelDate(p.date))} · ${E(p.a.title)} ↔ ${E(p.b.title)} · ${p.minutes} Min.</p>`).join('')}</div>`:'<p class="green">Keine offenen Überschneidungen im geprüften Zeitraum.</p>'}<p>Mit Speichern übernehmen.</p></div>`;
    return true;
   }catch(e){toast(e.message);return false;}
  }
  $('#p-preview-plan').onclick=showPreview;
  editorAction=async()=>{
   const edits=changes();if(!preview||preview!==JSON.stringify(edits)){showPreview();return false;}
   let undo;
   await commit(s=>{
    const ids=new Set(edits.map(v=>v.original._origin));
    const before=structuredClone(s.tasks.filter(t=>ids.has(t.id)));
    C.replan(s,edits);
    undo={before,after:structuredClone(s.tasks.filter(t=>ids.has(t.id)))};
    return s;
   });
   lastPlanUndo=undo;render();return true;
  };
  modal.showModal();
 }
 async function undoPlan(){
  if(!lastPlanUndo)return;
  const snapshot=lastPlanUndo;
  if(!confirm('Letzte Umplanung rückgängig machen?'))return;
  try{
   await commit(s=>{
    const current=s.tasks.filter(t=>snapshot.after.some(v=>v.id===t.id));
    if(JSON.stringify(current)!==JSON.stringify(snapshot.after))throw Error('Aufgaben wurden inzwischen geändert.');
    s.tasks=s.tasks.map(t=>snapshot.before.find(v=>v.id===t.id)||t);return s;
   });
   lastPlanUndo=null;render();toast('Umplanung rückgängig gemacht');
  }catch{toast('Rückgängig nicht möglich: Aufgaben wurden inzwischen geändert.');}
 }
 function move(o,date,time=o.time){if(o.date===date&&o.time===time)return;commit(s=>C.change(s,o,{date,time},'one')).catch(()=>{});}
 function event(e){
  const b=e.target.closest('button[data-p]');if(!b)return;
  const a=b.dataset.p,o=picked.get(b.dataset.key),t=state.templates.find(x=>x.id===b.dataset.id);
  if(['overview','day','week','month','inbox','overdue','templates','categories','plan-day'].includes(a)){page='plan';mode=a==='plan-day'?'day':a;nav.querySelectorAll('button[data-page]').forEach(n=>{const active=n.dataset.page==='plan';n.classList.toggle('active',active);if(active)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');});render();return;}
  if(a==='date')navigate(b.dataset.date);
  else if(a==='today'){page='today';selected=day();mode='day';render();sync();}
  else if(a==='replan')replanDay();
  else if(a==='undo-plan')undoPlan();
  else if(a==='prevweek'||a==='nextweek'){selected=D(selected,a==='prevweek'?-7:7);render();sync();}
  else if(a==='prevmonth'||a==='nextmonth'){const d=new Date(selected.slice(0,7)+'-01T12:00:00');d.setMonth(d.getMonth()+(a==='prevmonth'?-1:1));selected=C.dateKey(d);render();sync();}
  else if(a==='add')open();
  else if(a==='gap')open(null,{date:selected,time:b.dataset.time,duration:Number(b.dataset.duration)});
  else if((a==='edit'||a==='move')&&o)open(o);
  else if(a==='toggle'&&o)commit(s=>{const base=s.tasks.find(t=>t.id===o._origin);if(!base)return s;const live=base.repeat?C.occurrence(base,o._slot):base;return live?C.change(s,o,{done:!live.done}):s;}).catch(()=>{});
  else if(a==='cat-add')editCategory(null);
  else if(a==='cat-edit')editCategory(state.categories.find(c=>c.id===b.dataset.id));
  else if(a==='tpl-add')editTemplate(null);
  else if(a==='tpl-edit'&&t)editTemplate(t);
  else if(a==='tpl-copy'&&t)commit(s=>({...s,templates:[...s.templates,{...t,id:C.uid(),name:t.name.slice(0,192)+' (Kopie)',days:[]}]})).catch(()=>{});
  else if(a==='tpl-apply'&&t)apply(t);
 }
 function sync(){
  if(syncing||!db)return;const now=day(),next=C.reconcile(structuredClone(state),now,selected);
  if(JSON.stringify(next)===JSON.stringify(state))return;syncing=true;
  commit(s=>C.reconcile(s,now,selected)).catch(()=>{}).finally(()=>{syncing=false;});
 }
 function reminders(){
  if(reminderBusy||!db)return;
  const now=Date.now(),today=day(),found=[];
  for(let offset=-1;offset<=366;offset++){const d=D(today,offset);for(const t of C.onDate(state,d))if(!t.done&&t.time)for(const m of t.reminders){const at=new Date(d+'T'+t.time+':00').getTime()-m*60000,k=key(t)+'@'+t.date+'@'+t.time+'@'+m;if(at<=now&&at>now-120000&&!state.reminderLog[k])found.push({k,title:t.title});}}
  if(!found.length)return;reminderBusy=true;commit(s=>{for(const x of found)s.reminderLog[x.k]=now;for(const [k,v] of Object.entries(s.reminderLog))if(v<now-30*86400000)delete s.reminderLog[k];return s;}).then(()=>toast('Erinnerung: '+found.map(x=>x.title).join(' · '))).catch(()=>{}).finally(()=>{reminderBusy=false;});
 }
 function settings(){
  main.insertAdjacentHTML('beforeend',`<div class="card"><h3>Tagesplanung</h3><label>Überfällige Aufgaben<select id="p-overdue-mode">${[['stay','Am ursprünglichen Tag belassen'],['list','Separate Liste'],['auto','Automatisch auf heute verschieben']].map(([v,l])=>opt(v,l,state.overdueMode)).join('')}</select></label><p>Serienaufgaben und automatisch erzeugte Vorlagenaufgaben bleiben im ursprünglichen Verlauf und können einzeln nachgeholt werden.</p><p>Lokale Erinnerungen funktionieren bei aktiver App. Die Apple-Übergabe benötigt einen manuell eingerichteten Kurzbefehl.</p></div>`);
  $('#p-overdue-mode').onchange=e=>{const v=e.target.value;commit(s=>C.reconcile({...s,overdueMode:v},day(),selected)).catch(()=>{});};
 }
 function init(){
  main.addEventListener('click',event);
  nav.addEventListener('click',e=>{if(!e.target.closest('button[data-page]'))return;mode=page==='plan'?'overview':'day';if(page==='today'||page==='plan'){render();sync();}});
  function dropAt(d){
   const target=document.elementFromPoint(d.px,d.py)?.closest('[data-drop-time],.p-week-day');
   if(!target||!main.contains(target))return null;
   let time=target.dataset.dropTime||d.o.time;
   if(target.dataset.dropTime){
    const rect=target.getBoundingClientRect(),part=Math.max(0,Math.min(.999,(d.py-rect.top)/Math.max(1,rect.height)));
    const base=C.minutes(target.dataset.dropTime),span=Number(target.dataset.dropDuration)||5;
    time=C.clock(Math.min(1439,base+Math.min(span-1,Math.floor(part*span/5)*5)));
   }
   return {target,date:target.dataset.date||selected,time};
  }
  function showDrop(d){
   const next=dropAt(d);
   if(d.target!==next?.target){d.target?.classList.remove('p-drop');d.target=next?.target;d.target?.classList.add('p-drop');}
   d.preview.textContent=d.o.title+' · '+(next?labelDate(next.date)+' · '+(next.time||'Flexibel'):'Kein Ablageziel');
   d.preview.classList.toggle('p-preview-invalid',!next);
   const height=d.preview.offsetHeight;
   d.preview.style.top=Math.max(8,Math.min(window.innerHeight-height-8,d.py-height-20))+'px';
  }
  function dragFrame(d){
   if(drag!==d||!d.active)return;
   const top=70,bottom=Math.min(window.innerHeight-30,nav.getBoundingClientRect().top-10);
   let speed=0;
   if(d.py<top)speed=-Math.min(15,Math.ceil((top-d.py)/4));
   else if(d.py>bottom-65)speed=Math.min(15,Math.ceil((d.py-(bottom-65))/4));
   if(speed)window.scrollBy(0,speed);
   showDrop(d);d.frame=requestAnimationFrame(()=>dragFrame(d));
  }
  function clearDrag(d){
   if(!d)return;
   cancelAnimationFrame(d.frame);d.preview?.remove();d.target?.classList.remove('p-drop');
   d.source?.classList.remove('p-drag-source');
   if(d.handle?.hasPointerCapture?.(d.id))d.handle.releasePointerCapture(d.id);
  }
  main.addEventListener('pointerdown',e=>{
   const b=e.target.closest('.p-drag');if(!b||drag||e.button!==0||e.isPrimary===false)return;
   const o=picked.get(b.dataset.key);if(!o)return;
   drag={o,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,id:e.pointerId,active:false,handle:b,source:b.closest('.p-task')};
   b.setPointerCapture?.(e.pointerId);
  });
  main.addEventListener('pointermove',e=>{
   const d=drag;if(!d||d.id!==e.pointerId)return;d.px=e.clientX;d.py=e.clientY;
   if(!d.active&&Math.hypot(d.px-d.x,d.py-d.y)>8){
    d.active=true;d.source?.classList.add('p-drag-source');
    d.preview=document.createElement('div');d.preview.className='p-drag-preview';d.preview.setAttribute('aria-hidden','true');document.body.append(d.preview);dragFrame(d);
   }
   if(d.active){e.preventDefault();showDrop(d);}
  });
  main.addEventListener('pointerup',e=>{
   const d=drag;if(!d||d.id!==e.pointerId)return;d.px=e.clientX;d.py=e.clientY;
   const next=d.active?dropAt(d):null;drag=null;clearDrag(d);if(!d.active)return;
   if(next)move(d.o,next.date,next.time);
   const suppress=ev=>{ev.stopImmediatePropagation();ev.preventDefault();};
   main.addEventListener('click',suppress,{capture:true,once:true});setTimeout(()=>main.removeEventListener('click',suppress,true),350);
  });
  const cancelDrag=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;clearDrag(d);};
  main.addEventListener('pointercancel',cancelDrag);
  main.addEventListener('lostpointercapture',cancelDrag);
  window.addEventListener('blur',()=>{const d=drag;drag=null;clearDrag(d);});
  let swipe=null;
  document.addEventListener('touchstart',e=>{
   if(e.touches.length!==1||modal.open||drag||e.target.closest('button,input,textarea,select,dialog,nav'))return;
   swipe={x:e.touches[0].clientX,y:e.touches[0].clientY,top:window.scrollY<=1,pulling:false};
  },{passive:true});
  document.addEventListener('touchmove',e=>{
   if(!swipe||!swipe.top||drag||modal.open||e.touches.length!==1)return;
   const d=e.touches[0],x=d.clientX-swipe.x,y=d.clientY-swipe.y;
   if(y>25&&y>Math.abs(x)*1.5){swipe.pulling=true;if(e.cancelable)e.preventDefault();}
  },{passive:false});
  document.addEventListener('touchcancel',()=>{swipe=null;},{passive:true});
  document.addEventListener('touchend',e=>{
   if(!swipe)return;const d=e.changedTouches[0],x=d.clientX-swipe.x,y=d.clientY-swipe.y,started=swipe;swipe=null;
   if(drag||modal.open)return;
   if(started.top&&started.pulling&&y>80&&y>Math.abs(x)*1.5){refreshLocal();return;}
   if(page==='plan'&&mode==='day'&&Math.abs(x)>75&&Math.abs(x)>Math.abs(y)*1.5)navigate(D(selected,x<0?1:-1));
  },{passive:true});
  timer=setInterval(()=>{if(document.visibilityState!=='visible')return;if(!modal.open&&!drag){if(page==='today'&&selected!==day()&&selected===lastToday)selected=day();lastToday=day();sync();if((page==='today'||page==='plan')&&mode==='day')render();}reminders();},30000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){sync();reminders();}});
  sync();reminders();
 }
 return {render,open,settings,init};
})();
