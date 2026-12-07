export const START=800000000,TARGET=50000000000;
export const CHATS=["Strategie & Fortschritt","Auction House","Bazaar & Crafting","Passive Income","Active Money Making","Investments","Finanzbuchhaltung"];
export const REQUESTS=["Erstelle den besten aktuellen Tagesplan und verteile Aufgaben und Kapital.","Prüfe AH-Angebote, tatsächliche Verkäufe, Gebühren und Nettogewinn.","Prüfe aktuelle Bazaar-, Crafting- und Fusion-Chancen samt Handelsvolumen.","Prüfe Forge, Minions und sonstige passive Erträge.","Vergleiche aktive Methoden inklusive Einstiegskosten und Nettoraten.","Prüfe Updates, Mayor, Events und Investmentchancen.","Gleiche bestätigte Buchungen ab und berechne den realisierten Nettogewinn."];
export function day(d=new Date()){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);}
export function amount(v){if(v===null||v===undefined||v==="")return null;const n=Number(v);if(!Number.isSafeInteger(n)||n<0)throw Error("Coins müssen eine nichtnegative ganze Zahl sein.");return n;}
export function coins(v){return v==null?"Unbekannt":new Intl.NumberFormat("de-DE").format(v)+" Coins";}
export function short(v){if(v==null)return "—";const a=Math.abs(v);return a>=1e9?(v/1e9).toLocaleString("de-DE",{maximumFractionDigits:2})+"B":a>=1e6?(v/1e6).toLocaleString("de-DE",{maximumFractionDigits:2})+"M":v.toLocaleString("de-DE");}
export function ledgerRow(v,date){const kind=v.kind,title=String(v.title||'').trim();if(!['trade','income','expense'].includes(kind)||!title||title.length>200)throw Error('Art oder Beschreibung ungültig.');const cost=amount(v.cost),revenue=amount(v.revenue),fees=amount(v.fees)??0;if((kind==='trade'&&(cost===null||revenue===null))||(kind==='income'&&revenue===null)||(kind==='expense'&&cost===null))throw Error('Benötigte Beträge fehlen. Null ausdrücklich eingeben.');if((kind==='income'&&cost!==null&&cost!==0)||(kind==='expense'&&revenue!==null&&revenue!==0))throw Error('Beträge passen nicht zur Buchungsart.');return {title,kind,cost:cost??0,revenue:revenue??0,fees,status:'confirmed',date};}
export function bazaarRows(payload,query=''){if(!payload?.success||!Number.isFinite(payload.lastUpdated)||!payload.products)throw Error('Ungültige Bazaar-Antwort.');const q=query.trim().toUpperCase().replace(/ /g,'_');return Object.entries(payload.products).filter(([id])=>!q||id.includes(q)).map(([id,v])=>({id,buy:v.quick_status?.buyPrice,sell:v.quick_status?.sellPrice,buyVolume:v.quick_status?.buyMovingWeek,sellVolume:v.quick_status?.sellMovingWeek})).filter(x=>[x.buy,x.sell,x.buyVolume,x.sellVolume].every(Number.isFinite)&&x.buy>0&&x.sell>0).sort((a,b)=>Math.min(b.buyVolume,b.sellVolume)-Math.min(a.buyVolume,a.sellVolume)).slice(0,25);}
export function net(t){return t.kind==="income"?t.revenue-t.fees:t.kind==="expense"?-t.cost-t.fees:t.revenue-t.cost-t.fees;}
export function total(rows){return rows.filter(t=>t.status==="confirmed").reduce((n,t)=>n+net(t),0);}
export function parsePlan(raw,date){let input=String(raw??"").trim();if(!input)throw Error("Bitte zuerst den Tagesplan aus Chat 00 einfügen. Vorhandene Aufgaben bleiben unverändert.");const fenced=input.match(/^```(?:json)?\s*\n([\s\S]*?)\n?```\s*$/i);if(fenced)input=fenced[1].trim();let plan;try{plan=JSON.parse(input);}catch{throw Error("Der Tagesplan ist unvollständig oder ungültig. Bitte den vollständigen JSON-Code aus Chat 00 kopieren.");}return validatePlan(plan,date);}
export function validatePlan(p,date){if(!p||p.date!==date||!Array.isArray(p.tasks)||p.tasks.length<1||p.tasks.length>30)throw Error("Der Plan muss das gewählte Datum und 1–30 Aufgaben enthalten.");const ids=new Set();return p.tasks.map(t=>{if(typeof t.id!=="string"||!/^[a-zA-Z0-9_-]{1,60}$/.test(t.id)||ids.has(t.id)||!Number.isInteger(t.chat)||t.chat<0||t.chat>6||typeof t.title!=="string"||!t.title.trim()||t.title.length>200||typeof t.prompt!=="string"||!t.prompt.trim()||t.prompt.length>10000)throw Error("Ungültige oder doppelte Aufgabe.");ids.add(t.id);return {id:t.id,title:t.title.trim(),chat:t.chat,prompt:t.prompt.trim(),date};});}
// Match only exact task identifiers or normalized titles within the same chat.
export function taskKey(t){return t.chat+"|"+String(t.title).normalize("NFKC").toLowerCase().trim().replace(/\s+/g," ");}
export function reconcilePlan(incoming,existing,date){
 const active=existing.filter(t=>t.date===date&&!t.archived);
 const done=active.filter(t=>t.done),seen=new Set(),writes=new Map(),used=new Set();
 // Preserve completed records, even if the new plan omits them.
 for(const t of done){const k=taskKey(t);if(seen.has(k))writes.set(t.id,{archived:true});else{seen.add(k);used.add(t.id);}}
 const incomingKeys=new Set();
 incoming.forEach((t,i)=>{
   const key=date+"_"+t.id,k=taskKey(t);
   if(incomingKeys.has(k))return;incomingKeys.add(k);
   const exact=active.find(x=>x.id===key);
   if(exact&&exact.done){if(taskKey(exact)!==k)throw Error("Eine erledigte Aufgaben-ID wurde für eine andere Aufgabe wiederverwendet. Bitte Chat 00 um einen korrigierten Plan bitten.");return;}
   if(seen.has(k))return;
   const candidate=active.find(x=>!x.done&&!used.has(x.id)&&taskKey(x)===k);
   const target=candidate?.id||key;
   if(used.has(target))throw Error("Aufgaben-ID kollidiert mit einer bestehenden Aufgabe.");
   const old=existing.find(x=>x.id===target);
   if(old?.done&&taskKey(old)!==k)throw Error("Aufgaben-ID gehört zu einer bereits erledigten anderen Aufgabe.");
   const {id,...rest}=t;
   writes.set(target,{...rest,archived:false,done:old?.done===true,order:i});
   used.add(target);seen.add(k);
 });
 for(const t of active)if(!t.done&&!used.has(t.id))writes.set(t.id,{archived:true});
 return [...writes].map(([id,value])=>({id,value}));
}
export function prompt(chat,context,task="",date=day()){return "ROAD TO 50B | "+date+" | Chat "+String(chat).padStart(2,"0")+" – "+CHATS[chat]+"\nAccount: Its_Burak55 | Profil: Apple | Ziel: 50B liquide Coins\n"+context+"\nAuftrag: "+(task||REQUESTS[chat])+"\nPrüfe aktuelle Quellen, unterscheide bestätigte Daten und Schätzungen. Keine fehlenden Werte als null interpretieren. Berücksichtige offene Positionen und Kapitalbindung. Gib eine konkrete Empfehlung und nächste Schritte."+(chat===0?"\nErstelle zusätzlich einen JSON-Tagesplan (ohne Markdown) im Format "+JSON.stringify({date,tasks:[{id:"marktcheck",chat:1,title:"Beispielaufgabe",prompt:"Konkreter Auftrag"}]})+". Liefere einen vollständigen Ersatzplan für die noch offenen Aufgaben, keine Ergänzungsliste. Verwende vorhandene stabile IDs für unveränderte Aufgaben (ohne Datumspräfix), wiederverwende erledigte IDs niemals für andere Aufgaben, vermeide inhaltliche Wiederholungen und plane erledigte Aufgaben nicht erneut ein. Ersetze die Beispielaufgabe durch echte Aufgaben, Chatnummern 0–6.": "");}
export function validChatLink(s){if(!s)return "";const u=new URL(s);if(u.protocol!=="https:"||!["chatgpt.com","chat.openai.com"].includes(u.hostname)||!/^\/(?:c\/|g\/)/.test(u.pathname))throw Error("Bitte einen direkten ChatGPT-Chatlink verwenden.");return u.href;}
