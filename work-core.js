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
 const initial=()=>({version:1,exams:[],library:[]});
 const phases=['collect','prepare','learn','simulate','archive'];
 const kinds=['note','summary','card','question'];
 function validateItem(i){
  need(obj(i)&&required(i.id)&&kinds.includes(i.kind)&&required(i.title)&&txt(i.body)&&txt(i.answer)&&txt(i.source,2000)&&txt(i.topic,200),'Ungültiger Lerninhalt');
  if(['card','question'].includes(i.kind))need(required(i.answer,200000),'Musterantwort fehlt');
  need(Number.isInteger(i.attempts)&&i.attempts>=0&&Number.isInteger(i.correct)&&i.correct>=0&&i.correct<=i.attempts,'Ungültiger Lernstand');
  return i;
 }
 function migrate(w){
  if(w===undefined)return initial();
  need(obj(w)&&w.version===1&&ids(w.exams)&&ids(w.library),'Ungültige Berufsdaten');
  for(const e of w.exams){
   need(required(e.title)&&required(e.subject)&&validDate(e.date)&&txt(e.instructions)&&txt(e.aids,2000)&&phases.includes(e.phase)&&ids(e.items)&&txt(e.result,200)&&txt(e.created,100),'Ungültige Prüfung');
   for(const i of e.items)validateItem(i);
   need(e.session===null||obj(e.session)&&Array.isArray(e.session.ids)&&e.session.ids.length>0&&new Set(e.session.ids).size===e.session.ids.length&&e.session.ids.every(id=>e.items.some(i=>i.id===id&&['card','question'].includes(i.kind)))&&Number.isInteger(e.session.index)&&e.session.index>=0&&e.session.index<=e.session.ids.length&&Array.isArray(e.session.results)&&e.session.results.length===e.session.index&&e.session.results.every((r,j)=>obj(r)&&r.id===e.session.ids[j]&&typeof r.correct==='boolean'),'Ungültige Lerneinheit');
  }
  for(const i of w.library)validateItem(i);
  return w;
 }
 function exam(w,id){const e=w.exams.find(e=>e.id===id);need(e,'Prüfung nicht gefunden');return e;}
 function addExam(w,data){
  const e={id:uid(),title:data.title.trim(),subject:data.subject.trim(),date:data.date,instructions:data.instructions||'',aids:data.aids||'',phase:'collect',items:[],session:null,result:'',created:now()};
  w.exams.push(e);migrate(w);return e.id;
 }
 function editExam(w,id,data){const e=exam(w,id);for(const k of ['title','subject','date','instructions','aids','result'])if(Object.hasOwn(data,k))e[k]=data[k];migrate(w);}
 function phase(w,id,p){need(phases.includes(p),'Ungültige Phase');const e=exam(w,id);e.phase=p;migrate(w);}
 function addItem(w,id,data){const e=exam(w,id);const i={id:uid(),kind:data.kind,title:data.title.trim(),body:data.body||'',answer:data.answer||'',topic:data.topic||'',source:data.source||'',attempts:0,correct:0};validateItem(i);e.items.push(i);return i.id;}
 function editItem(w,id,itemId,data){const i=exam(w,id).items.find(x=>x.id===itemId);need(i,'Lerninhalt fehlt');for(const k of ['title','body','answer','source','topic'])if(Object.hasOwn(data,k))i[k]=data[k];validateItem(i);}
 function removeItem(w,id,itemId){const e=exam(w,id);e.items=e.items.filter(x=>x.id!==itemId);if(e.session?.ids.includes(itemId))e.session=null;}
 function keepItem(w,id,itemId){const i=exam(w,id).items.find(x=>x.id===itemId);need(i,'Lerninhalt fehlt');if(!w.library.some(x=>x.origin===i.id))w.library.push({...i,id:uid(),origin:i.id,subject:exam(w,id).subject});migrate(w);}
 function start(w,id,weakOnly=false){const e=exam(w,id);need(!['collect','prepare','archive'].includes(e.phase),'Zuerst Lernphase starten');const items=e.items.filter(x=>['card','question'].includes(x.kind)&&(!weakOnly||!x.attempts||x.correct<x.attempts));need(items.length,'Keine passenden Lernfragen');items.sort((a,b)=>(a.attempts?a.correct/a.attempts:-1)-(b.attempts?b.correct/b.attempts:-1));e.session={ids:items.map(x=>x.id),index:0,results:[]};}
 function grade(w,id,itemId,correct){const e=exam(w,id),s=e.session;need(s&&s.ids[s.index]===itemId&&typeof correct==='boolean','Frage nicht mehr aktuell');const i=e.items.find(x=>x.id===itemId);need(i,'Frage fehlt');i.attempts++;if(correct)i.correct++;s.results.push({id:itemId,correct});s.index++;migrate(w);}
 function stats(e){const items=e.items.filter(i=>['card','question'].includes(i.kind)),attempts=items.reduce((s,i)=>s+i.attempts,0),correct=items.reduce((s,i)=>s+i.correct,0);return {total:items.length,seen:items.filter(i=>i.attempts).length,attempts,correct,accuracy:attempts?Math.round(correct/attempts*100):null};}
 function search(w,q){const term=q.trim().toLocaleLowerCase('de');if(!term)return [];return [...w.exams.flatMap(e=>e.items.map(i=>({...i,examId:e.id,subject:e.subject}))),...w.library.map(i=>({...i,examId:null}))].filter(i=>[i.title,i.body,i.answer,i.topic,i.subject,i.source].some(x=>String(x||'').toLocaleLowerCase('de').includes(term)));}
 return {initial,migrate,exam,addExam,editExam,phase,addItem,editItem,removeItem,keepItem,start,grade,stats,search};
})();
if(typeof module!=='undefined')module.exports=WorkCore;
