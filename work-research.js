'use strict';
const WorkResearch=(()=>{
 function parse(data,date=new Date().toISOString()){
  if(data?.error)throw Error('Wikipedia konnte die Anfrage nicht verarbeiten');
  return (data?.query?.pages||[]).filter(p=>Number.isSafeInteger(p.pageid)&&p.pageid>0&&typeof p.title==='string'&&typeof p.extract==='string'&&p.extract.trim()).sort((a,b)=>(a.index||0)-(b.index||0)).slice(0,5).map(p=>({title:p.title.slice(0,200),extract:p.extract.slice(0,1200),date,modified:typeof p.touched==='string'?p.touched:'',url:'https://de.wikipedia.org/w/index.php?'+(Number.isSafeInteger(p.lastrevid)&&p.lastrevid>0?'oldid='+p.lastrevid:'curid='+p.pageid)}));
 }
 async function search(term,fetcher=fetch){
  const q=String(term).trim();if(!q||q.length>200)throw Error('Ungültiger Suchbegriff');
  const u=new URL('https://de.wikipedia.org/w/api.php');for(const [k,v] of Object.entries({action:'query',generator:'search',gsrsearch:q,gsrlimit:'5',gsrnamespace:'0',prop:'extracts|info',exintro:'1',explaintext:'1',exchars:'1200',exlimit:'5',format:'json',formatversion:'2',origin:'*'}))u.searchParams.set(k,v);
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);
  try{const r=await fetcher(u.href,{signal:c.signal,credentials:'omit',cache:'no-store',redirect:'error'});if(!r.ok)throw Error('Quellensuche nicht verfügbar');return parse(await r.json());}finally{clearTimeout(timer);}
 }
 return {parse,search};
})();
if(typeof module!=='undefined')module.exports=WorkResearch;
