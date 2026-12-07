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
export function parsePlan(raw,date){
 let input=String(raw??"").trim();if(!input)throw Error("Bitte zuerst den Tagesplan aus Chat 00 einfügen. Vorhandene Aufgaben bleiben unverändert.");
 if(input.length>500000)throw Error("Tagesplan zu groß.");
 let plan;try{plan=JSON.parse(input);}catch{
  const blocks=[...input.matchAll(/^[ \t]*\x60\x60\x60(?:json)?[ \t]*\r?\n([\s\S]*?)^[ \t]*\x60\x60\x60[ \t]*(?=\r?$)/gmi)];
  if(blocks.length!==1)throw Error("Der Tagesplan ist unvollständig oder ungültig. Bitte den vollständigen JSON-Code aus Chat 00 kopieren. Fordere genau einen JSON-Codeblock ohne Bericht an.");
  try{plan=JSON.parse(blocks[0][1].trim());}catch{throw Error("Der Tagesplan ist unvollständig oder ungültig. Bitte vollständigen JSON-Code aus Chat 00 kopieren.");}
 }
 return validatePlan(plan,date);
}
export function taskStatus(t,now=Date.now()){if(t.done)return "Erledigt";if(t.waitUntil)return Number(t.waitUntil)<=now?"Kontrolle fällig":"Wartend";return "Offen";}
export function waitUntil(minutes,now=Date.now()){const n=Number(minutes);if(!Number.isInteger(n)||n<1||n>10080)throw Error("Wartezeit: 1–10080 ganze Minuten.");return now+n*60000;}
const TASK_GUIDES=[
{purpose:"Eine konkrete Strategie mit Budget erhalten.",steps:["Prüfe, ob deine Kontostände in Finanzen aktuell sind.","Kopiere den Aufgabenprompt in Chat 00.","Lies die nächste konkrete Entscheidung. Speichere eine geänderte Strategie unter Heute.","Übernimm nur dann einen neuen Tagesplan, wenn Chat 00 ausdrücklich einen neuen vollständigen Plan erstellt."],finish:"Strategie und nächste Handlung sind klar; neue Budgetregeln sind gespeichert."},
{purpose:"AH-Kapital freisetzen oder freigegebene Handelschancen prüfen.",steps:["Öffne in Minecraft das Auction House und kontrolliere Manage Auctions.","Notiere verkaufte, abgelaufene und noch offene Angebote samt Preis und Menge.","Sende den Aufgabenprompt mit den fehlenden Angaben in Chat 01.","Führe nur die freigegebene Handlung aus; erfasse neue bzw. geänderte Positionen unter Handel und bestätigte Verkäufe unter Finanzen."],finish:"Angebote wurden geprüft; offene Verkäufe bleiben offen, abgeschlossene Verkäufe sind erfasst."},
{purpose:"Bazaar-Orders wirtschaftlich prüfen und abschließen.",steps:["Öffne im Bazaar Manage Orders und prüfe gefüllte und offene Mengen sowie Preise.","Sende den Aufgabenprompt mit den fehlenden Orderdaten in Chat 02.","Setze nur die Empfehlung innerhalb des Budgets um. Wenn eine Order warten muss, nutze Warten.","Speichere das tatsächliche Ergebnis; buche einen abgeschlossenen Verkauf einmalig unter Finanzen."],finish:"Die verlangte Prüfung ist erledigt; laufende Tests bleiben wartend, bis das Ergebnis vorliegt."},
{purpose:"Forge, Minions und weitere passive Einnahmen prüfen.",steps:["Sende den Aufgabenprompt in Chat 03.","Prüfe nur die angeforderten Daten ingame, etwa freie Forge-Slots und fertige Produkte.","Führe die freigegebene Verwertung aus; starte keine gesperrte Produktion.","Speichere wichtige Änderungen und gegebenenfalls die nächste Kontrollzeit."],finish:"Die angeforderte Prüfung oder Verwertung ist abgeschlossen; laufende Produktion bleibt eine offene Position."},
{purpose:"Eine aktive Methode anhand tatsächlicher Erträge bewerten.",steps:["Sende den Aufgabenprompt in Chat 04.","Kläre die Methode und benötigte Ausrüstung ohne unfreigegebene Käufe.","Miss die aktive Spielzeit und die tatsächlich erzielten Erlöse und Kosten.","Speichere die Messwerte; erfasse realisierte Einnahmen unter Finanzen."],finish:"Der angeforderte Test ist abgeschlossen und die Messwerte sind erfasst; nicht durchgeführte Tests bleiben offen."},
{purpose:"Investmentchancen und Risiken ohne unnötige Kapitalbindung prüfen.",steps:["Sende den Aufgabenprompt in Chat 05.","Lies die Marktanalyse und notiere relevante Risiken oder Chancen.","Kaufe nur mit ausdrücklicher Budgetfreigabe; bei einer Sperre ausschließlich beobachten."],finish:"Eine nachvollziehbare Marktbeobachtung oder freigegebene Entscheidung liegt vor."},
{purpose:"Kontostände, offene Positionen und tatsächlich realisierte Gewinne abgleichen.",steps:["Prüfe Purse, Bank und gebundenes Kapital ingame bzw. anhand deiner Positionen.","Aktualisiere Finanzen, wenn sich die Werte geändert haben.","Buche neue bestätigte Verkäufe, Einnahmen und Ausgaben genau einmal.","Sende bei Bedarf den Aufgabenprompt in Chat 06 und kläre verbleibende Differenzen."],finish:"Die aktuell verfügbaren Werte sind abgeglichen; fehlende Werte bleiben unbekannt."}
];
export function taskExplanation(t){const base=TASK_GUIDES[t.chat]||{purpose:"Auftrag prüfen",steps:["Lies den konkreten Auftrag.","Sende den Prompt im zuständigen Fachchat.","Erfasse das tatsächliche Ergebnis."],finish:"Auftrag abgeschlossen."};return {purpose:t.purpose||base.purpose,steps:t.steps?.length?t.steps:base.steps,finish:t.finish||base.finish,minutes:t.minutes??null,isFallback:!t.steps?.length};}
export function stepProgress(t,step,checked){const steps=taskExplanation(t).steps;if(!steps.includes(step))throw Error("Der Schritt wurde geändert. Bitte öffne die Aufgabe erneut.");const done=new Set((Array.isArray(t.checkedSteps)?t.checkedSteps:[]).filter(s=>steps.includes(s)));if(checked)done.add(step);else done.delete(step);return [...done];}
export function visibleTasks(tasks,date){return tasks.filter(t=>!t.archived&&(t.date===date||(t.date<date&&!t.done&&Number(t.waitUntil)>0))).sort((a,b)=>Number(b.date<date)-Number(a.date<date)||(a.order??0)-(b.order??0));}
function optionalText(v,max){return typeof v==="string"?v.trim().slice(0,max):"";}
export function validatePlan(p,date){if(!p||p.date!==date||!Array.isArray(p.tasks)||p.tasks.length<1||p.tasks.length>30)throw Error("Der Plan muss das gewählte Datum und 1–30 Aufgaben enthalten.");const ids=new Set();return p.tasks.map(t=>{if(typeof t.id!=="string"||!/^[a-zA-Z0-9_-]{1,60}$/.test(t.id)||ids.has(t.id)||!Number.isInteger(t.chat)||t.chat<0||t.chat>6||typeof t.title!=="string"||!t.title.trim()||t.title.length>200||typeof t.prompt!=="string"||!t.prompt.trim()||t.prompt.length>10000)throw Error("Ungültige oder doppelte Aufgabe.");ids.add(t.id);return {id:t.id,title:t.title.trim(),chat:t.chat,prompt:t.prompt.trim(),date,purpose:optionalText(t.purpose,1000),steps:Array.isArray(t.steps)?t.steps.filter(x=>typeof x==="string"&&x.trim()).slice(0,8).map(x=>x.trim().slice(0,800)):[],finish:optionalText(t.finish,1000),minutes:Number.isInteger(t.minutes)&&t.minutes>=1&&t.minutes<=1440?t.minutes:null};});}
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
   if(exact&&exact.waitUntil&&!exact.done&&taskKey(exact)!==k)throw Error("Eine wartende Aufgaben-ID darf nicht für eine andere Aufgabe verwendet werden.");
   if(exact&&exact.done){if(taskKey(exact)!==k)throw Error("Eine erledigte Aufgaben-ID wurde für eine andere Aufgabe wiederverwendet. Bitte Chat 00 um einen korrigierten Plan bitten.");return;}
   if(seen.has(k))return;
   const candidates=active.filter(x=>!x.done&&!used.has(x.id)&&taskKey(x)===k);
   const candidate=candidates.find(x=>x.waitUntil)||candidates[0];
   const target=candidate?.id||key;
   if(used.has(target))throw Error("Aufgaben-ID kollidiert mit einer bestehenden Aufgabe.");
   const old=existing.find(x=>x.id===target);
   if(old?.done&&taskKey(old)!==k)throw Error("Aufgaben-ID gehört zu einer bereits erledigten anderen Aufgabe.");
   const {id,...rest}=t;
   writes.set(target,{...rest,archived:false,done:old?.done===true,order:i});
   used.add(target);seen.add(k);
 });
 for(const t of active)if(!t.done&&!used.has(t.id)&&(!t.waitUntil||seen.has(taskKey(t))))writes.set(t.id,{archived:true});
 return [...writes].map(([id,value])=>({id,value}));
}
export function prompt(chat,context,task="",date=day()){return "ROAD TO 50B | "+date+" | Chat "+String(chat).padStart(2,"0")+" – "+CHATS[chat]+"\nAccount: Its_Burak55 | Profil: Apple | Ziel: 50B liquide Coins\n"+context+"\nAuftrag: "+(task||REQUESTS[chat])+"\nPrüfe aktuelle Quellen, unterscheide bestätigte Daten und Schätzungen. Keine fehlenden Werte als null interpretieren. Berücksichtige offene Positionen und Kapitalbindung. Gib eine konkrete Empfehlung, bei Bedarf genau einen nächsten Schritt. Keine Screenshots verlangen, wenn schriftliche Daten ausreichen. Für Aufgaben: Erkläre Zweck und Abschlusskriterium. Bei fehlendem Budget keine Käufe freigeben."+(chat===0&&!task?"\nWICHTIG: Antworte auf diesen Tagesplan-Auftrag ausschließlich mit einem vollständigen JSON-Tagesplan als einzelnem JSON-Codeblock, ohne Einleitung, Strategiebericht oder Text davor/danach. Die App importiert keine Fließtext-Antworten. Format "+JSON.stringify({date,tasks:[{id:"marktcheck",chat:1,title:"Beispielaufgabe",prompt:"Konkreter Auftrag",purpose:"Warum?",steps:["Erste konkrete Handlung","Nächste Handlung"],finish:"Messbares Abschlusskriterium",minutes:10}]})+". Liefere einen vollständigen Ersatzplan für die noch offenen Aufgaben, keine Ergänzungsliste. Verwende vorhandene stabile IDs für unveränderte Aufgaben (ohne Datumspräfix), wiederverwende erledigte IDs niemals für andere Aufgaben, vermeide inhaltliche Wiederholungen und plane erledigte Aufgaben nicht erneut ein. Wartende Aufgaben bleiben erhalten; beschreibe jede neue Aufgabe in einfacher Sprache mit Zweck, einer übersichtlichen To-do-Liste aus 3–6 konkreten, einzeln ausführbaren Schritten (inklusive App-Bereich, Chatnummer oder Ingame-Menü), Abschlusskriterium und Minuten. Keine vagen Schritte wie 'Wirtschaftlichkeit prüfen' ohne Erklärung. Unterscheide reine Prüfung, Warten und abgeschlossenen Verkauf. Ersetze die Beispielaufgabe durch echte Aufgaben, Chatnummern 0–6.": "");}
export function validChatLink(s){if(!s)return "";const u=new URL(s);if(u.protocol!=="https:"||!["chatgpt.com","chat.openai.com"].includes(u.hostname)||!/^\/(?:c\/|g\/)/.test(u.pathname))throw Error("Bitte einen direkten ChatGPT-Chatlink verwenden.");return u.href;}

export function marketCandidates(payload,query="",feePct=null,now=Date.now()){
 if(!payload?.success||!Number.isFinite(payload.lastUpdated)||payload.lastUpdated<=0||!payload.products)throw Error("Ungültige Bazaar-Daten.");
 if(feePct!==null&&(!Number.isFinite(feePct)||feePct<0||feePct>=100))throw Error("Gebühr muss zwischen 0 und unter 100 Prozent liegen.");
 const q=query.trim().toUpperCase().replace(/ /g,"_"),stale=now-payload.lastUpdated>300000||payload.lastUpdated-now>60000;
 const book=x=>Array.isArray(x)?x.filter(o=>Number.isFinite(o.pricePerUnit)&&o.pricePerUnit>0&&Number.isFinite(o.amount)&&o.amount>0):[];
 return Object.entries(payload.products).filter(([id])=>!q||id.includes(q)).flatMap(([id,p])=>{
  const bids=book(p.sell_summary),asks=book(p.buy_summary);if(!bids.length||!asks.length)return [];
  const bid=Math.max(...bids.map(o=>o.pricePerUnit)),ask=Math.min(...asks.map(o=>o.pricePerUnit));
  if(ask<=bid)return [];
  const buy=bid+0.1,sell=ask-0.1,spread=sell-buy,week=p.quick_status;
  const volume=Number.isFinite(week?.buyMovingWeek)&&Number.isFinite(week?.sellMovingWeek)?Math.min(week.buyMovingWeek,week.sellMovingWeek):null;
  const profit=feePct===null||stale?null:sell*(1-feePct/100)-buy;
  return [{id,bid,ask,buy,sell,spread,volume,profit,roi:profit===null?null:profit/buy*100,stale}];
 }).filter(x=>x.spread>0).sort((a,b)=>(b.volume??-1)-(a.volume??-1)).slice(0,25);
}
export function electionSummary(payload){
 if(!payload?.success||typeof payload.mayor?.name!=="string"||!Number.isFinite(payload.lastUpdated)||payload.lastUpdated<=0)throw Error("Ungültige Mayor-Daten.");
 const mayor=payload.mayor;
 return {name:mayor.name,perks:Array.isArray(mayor.perks)?mayor.perks.filter(p=>typeof p?.name==="string").map(p=>({name:p.name,description:typeof p.description==="string"?p.description:""})):null,asOf:payload.lastUpdated};
}
export function accountFields(v){
 const keys=["level","magicalPower","minionSlots","hotm","hotf","garden","catacombs","farming","mining","foraging","fishing","hunting","combat","enchanting","alchemy","taming","carpentry","zombie","spider","wolf","enderman","blaze","vampire","mithrilPowder","gemstonePowder","glacitePowder"];
 return Object.fromEntries(keys.map(k=>[k,amount(v[k])]));
}

export const CAPITAL_BUCKETS=["auction","bazaar","craft","passive","active","investment"];
export function capitalPlan(v,liquid){
 const reserve=amount(v.reserve),budgets=Object.fromEntries(CAPITAL_BUCKETS.map(k=>[k,amount(v[k])]));
 const allocated=Object.values(budgets).reduce((a,b)=>a+(b??0),0),complete=reserve!==null&&Object.values(budgets).every(x=>x!==null);
 const remaining=liquid==null||!complete?null:liquid-reserve-allocated;
 return {reserve,budgets,allocated,complete,remaining,overallocated:remaining!==null&&remaining<0};
}
export function tradeModel(v){
 const quantity=amount(v.quantity),unitCost=Number(v.unitCost),unitSale=Number(v.unitSale),fee=Number(v.fee),extra=amount(v.extra),hours=Number(v.hours);
 if(!quantity||[v.unitCost,v.unitSale,v.fee,v.extra,v.hours].some(x=>x==null||x==="")||![unitCost,unitSale,fee,hours].every(Number.isFinite)||unitCost<=0||unitSale<0||fee<0||fee>=100||extra===null||hours<=0)throw Error("Menge, Preise, Gebühr, Zusatzkosten und Stunden vollständig und gültig eingeben.");
 const cost=quantity*unitCost+extra,revenue=quantity*unitSale,fees=revenue*fee/100,profit=revenue-fees-cost;
 if(![cost,revenue,fees,profit].every(Number.isFinite)||cost>Number.MAX_SAFE_INTEGER||revenue>Number.MAX_SAFE_INTEGER)throw Error("Beträge zu groß.");
 return {cost,revenue,fees,profit,roi:profit/cost*100,perHour:profit/hours};
}

export function flipFinder(payload,v,now=Date.now()){
 const budget=amount(v.budget),perItem=amount(v.perItem),fee=v.fee===""||v.fee==null?null:Number(v.fee),volumeShare=Number(v.volumeShare);
 if(!budget||!perItem||perItem>budget||fee===null||!Number.isFinite(fee)||fee<0||fee>=100||v.volumeShare===""||!Number.isFinite(volumeShare)||volumeShare<=0||volumeShare>100)throw Error("Budget, Positionslimit, Gebühr und Volumenlimit gültig eingeben.");
 if(!payload?.success||!Number.isFinite(payload.lastUpdated)||payload.lastUpdated<=0||now-payload.lastUpdated>300000||payload.lastUpdated-now>60000||!payload.products)throw Error("Aktuelle Bazaar-Daten erforderlich.");
 const q=String(v.query||"").trim().toUpperCase().replace(/ /g,"_");
 return Object.entries(payload.products).flatMap(([id,p])=>{
  if(q&&!id.includes(q))return [];
  const candidate=marketCandidates({success:true,lastUpdated:payload.lastUpdated,products:{[id]:p}},"",fee,now)[0];
  if(!candidate||candidate.profit<=0||candidate.volume==null||candidate.volume<=0)return [];
  const qty=Math.min(Math.floor(perItem/candidate.buy),Math.floor(candidate.volume/7*volumeShare/100));
  if(qty<1)return [];
  return [{...candidate,qty,cost:qty*candidate.buy,modeledNet:qty*candidate.profit}];
 }).sort((a,b)=>b.modeledNet-a.modeledNet).slice(0,20);
}
export function newPosition(v,date){
 const title=String(v.title||"").trim(),cost=amount(v.cost),quantity=amount(v.quantity),market=String(v.market||"other");
 if(!title||title.length>200||cost===null||!quantity||!["auction","bazaar","craft","investment","other"].includes(market))throw Error("Item, Menge, Markt und tatsächliche Gesamtkosten angeben.");
 return {title,cost,quantity,remainingQuantity:quantity,remainingCost:cost,market,status:"open",date};
}
export function positionSale(p,v,date){
 if(p.status!=="open"||!Number.isSafeInteger(p.remainingQuantity)||p.remainingQuantity<1||!Number.isSafeInteger(p.remainingCost)||p.remainingCost<0)throw Error("Keine offene mengenbasierte Position. Altpositionen separat abrechnen.");
 const qty=amount(v.quantity),revenue=amount(v.revenue),fees=amount(v.fees);
 if(!qty||qty>p.remainingQuantity||revenue===null||fees===null)throw Error("Verkaufte Menge, Bruttoerlös und Gebühren prüfen.");
 const cost=qty===p.remainingQuantity?p.remainingCost:Number(BigInt(p.remainingCost)*BigInt(qty)/BigInt(p.remainingQuantity));
 const remainingQuantity=p.remainingQuantity-qty,remainingCost=p.remainingCost-cost;
 return {position:{remainingQuantity,remainingCost,status:remainingQuantity===0?"closed":"open"},ledger:{kind:"trade",title:p.title+" · "+qty+" Stk.",cost,revenue,fees,status:"confirmed",date,category:p.market||"other",positionId:p.id,quantity:qty}};
}
export function incomeStats(ledger,sessions,from,to){
 const valid=x=>typeof x.date==="string"&&x.date>=from&&x.date<=to;
 const entries=ledger.filter(x=>x.status==="confirmed"&&valid(x)),minutes=sessions.filter(valid).reduce((a,s)=>a+(Number.isFinite(s.minutes)&&s.minutes>0?s.minutes:0),0);
 const profit=total(entries),categories={};
 for(const e of entries){const k=e.category||"unclassified";categories[k]=(categories[k]||0)+net(e);}
 return {profit,minutes,perHour:minutes>0?profit*60/minutes:null,categories,entries:entries.length};
}

export function localPlan(input,date){
 const minutes=amount(input.minutes);if(!minutes||minutes>1440)throw Error("Spielzeit zwischen 1 und 1440 Minuten angeben.");
 const tasks=[],existing=Array.isArray(input.tasks)?input.tasks:[],balance=input.balance||{},positions=Array.isArray(input.positions)?input.positions:[],cap=capitalPlan({reserve:input.capital?.reserve,...input.capital?.budgets},balance.purse!=null&&balance.bank!=null?balance.purse+balance.bank:null);
 let left=minutes;
 function add(id,chat,title,prompt,purpose,steps,finish,desired){
  if(left<desired||existing.some(t=>t.date===date&&(t.id===id||t.id===date+"_"+id)))return;
  left-=desired;tasks.push({id,chat,title,prompt,purpose,steps,finish,minutes:desired});
 }
 if(balance.purse==null||balance.bank==null||balance.bound==null||!balance.asOf||day(new Date(balance.asOf))!==date)add("local_balance",6,"Kontostände bestätigen","Prüfe bestätigte Liquidität und gebundenes Kapital; keine Gewinne aus Transfers ableiten.","Aktuelle Grundlage für alle Entscheidungen.",["In Minecraft Purse, Bank und offene gebundene Beträge prüfen.","Unter Finanzen tatsächliche Werte speichern."],"Bestätigte Werte erfasst oder fehlende Angaben ausdrücklich vermerkt.",5);
 for(const [market,chat,label] of [["auction",1,"AH"],["bazaar",2,"Bazaar"],["other",0,"Sonstige"]]){
  const open=positions.filter(p=>p.status==="open"&&(market==="other"?!["auction","bazaar"].includes(p.market):p.market===market));
  if(open.length)add("local_open_"+market,chat,label+"-Positionen prüfen","Prüfe offene Positionen und Kapitalbindung, keine neuen Käufe ohne bestätigtes Budget.","Gebundenes Kapital und tatsächliche Verkäufe kontrollieren.",["Ingame offene Positionen prüfen.","Nur bestätigte Verkäufe unter Handel buchen; offene Positionen nicht als Gewinn zählen."],"Positionen abgeglichen; offene Fälle bleiben offen.",10);
 }
 if(!cap.complete||cap.overallocated||cap.remaining===null)add("local_budget",0,"Kapitalplan überprüfen","Bestimme eine Reserve und konsistente Budgets auf Basis bestätigter Daten.","Überinvestition vermeiden.",["Finanzen öffnen und bestätigte Kontostände prüfen.","Chat 00 konsultieren; nur bestätigte Budgets speichern."],"Kapitalplan gültig oder Kaufentscheidung ausgesetzt.",10);
 if(!input.account?.asOf)add("local_account",0,"Accountdaten ergänzen","Prüfe fehlende, strategisch wichtige Accountvoraussetzungen.","Ungeeignete Methoden vermeiden.",["Account öffnen und bekannte Werte ergänzen.","Fehlende Daten unbekannt lassen."],"Relevante bekannte Daten gespeichert.",5);
 if(cap.complete&&!cap.overallocated&&cap.remaining!==null&&cap.budgets.bazaar>0)add("local_market",2,"Bazaar-Kandidaten prüfen","Bewerte aktuelle Kandidaten anhand realer Marktdaten, Gebühren, Kapitalbindung und Risiko.","Handelschancen prüfen, nicht automatisch kaufen.",["Handel öffnen und Bazaar-Daten abrufen.","Flip-Finder mit tatsächlich verfügbarem Budget, Gebühr und Positionslimit berechnen.","Kandidaten mit Chat 02 prüfen; ohne bestätigte Empfehlung keine Käufe."],"Wirtschaftlichkeit geprüft; Kauf nur nach Freigabe.",15);
 add("local_strategy",0,"Strategieentscheidung einholen","Vergleiche aktuelle Methoden und liefere den nächsten sinnvollen Schritt.","Regelbasierte Planung ersetzt keine KI- oder Live-Marktanalyse.",["Aktuellen Tagesprompt kopieren und in Chat 00 öffnen.","Empfehlung prüfen und tatsächliche Entscheidung als Ergebnis speichern."],"Nächster Schritt bestätigt.",10);
 return {date,tasks,remainingMinutes:left};
}

export function methodScenario(v){
 const title=String(v.title||"").trim(),type=String(v.type||""),capital=amount(v.capital),recoverable=amount(v.recoverable),revenue=amount(v.revenue),cost=amount(v.cost),fees=amount(v.fees),hours=Number(v.hours),activeMinutes=amount(v.activeMinutes);
 if(!title||title.length>160||!["minion","forge","active","other"].includes(type)||[capital,recoverable,revenue,cost,fees,activeMinutes].some(x=>x===null)||recoverable>capital||v.hours===""||!Number.isFinite(hours)||hours<=0||hours>87600||activeMinutes>hours*60)throw Error("Methode, Kapital, Restwert, Erlös, Kosten, Gebühren und Zeiten vollständig prüfen.");
 const profit=revenue-cost-fees,netPerDay=profit/hours*24,netPerActiveHour=activeMinutes?profit*60/activeMinutes:null,atRisk=capital-recoverable;
 return {title,type,capital,recoverable,revenue,cost,fees,hours,activeMinutes,profit,netPerDay,netPerActiveHour,roi:capital?profit/capital*100:null,paybackDays:netPerDay>0?capital/netPerDay:null,lossRecoveryDays:netPerDay>0?atRisk/netPerDay:null};
}
export function investmentScenario(v){
 const title=String(v.title||"").trim(),quantity=amount(v.quantity),cost=amount(v.cost),target=amount(v.target),fees=amount(v.fees),days=Number(v.days),thesis=String(v.thesis||"").trim(),exit=String(v.exit||"").trim();
 if(!title||title.length>160||!quantity||!cost||target===null||fees===null||v.days===""||!Number.isFinite(days)||days<=0||days>3650||!thesis||!exit||thesis.length>2000||exit.length>2000)throw Error("Investmentdaten, Begründung und Ausstiegsplan vollständig angeben.");
 const profit=target-cost-fees;return {title,quantity,cost,target,fees,days,thesis,exit,profit,roi:profit/cost*100,perDay:profit/days};
}
export function productionJob(v,now=Date.now()){
 const title=String(v.title||"").trim(),slots=amount(v.slots),cost=amount(v.cost),hours=Number(v.hours);
 if(!title||title.length>160||!slots||cost===null||v.hours===""||!Number.isFinite(hours)||hours<=0||hours>8760)throw Error("Produkt, belegte Slots, Kosten und Reststunden prüfen.");
 return {title,slots,cost,hours,readyAt:now+Math.round(hours*3600000),status:"running"};
}

export function setupPlan(v){
 const title=String(v.title||"").trim(),requirements=String(v.requirements||"").trim(),equipment=String(v.equipment||"").trim(),status=String(v.status||""),capital=amount(v.capital),recoverable=amount(v.recoverable),prep=Number(v.prep),baseline=amount(v.baseline),target=amount(v.target),budget=amount(v.budget);
 if(!title||title.length>160||!requirements||!equipment||requirements.length>4000||equipment.length>8000||!["unknown","missing","ready"].includes(status)||[capital,recoverable,baseline,target,budget].some(x=>x===null)||recoverable>capital||v.prep===""||!Number.isFinite(prep)||prep<0||prep>87600)throw Error("Setup, Voraussetzungen, Kosten, Budget und Nettoraten vollständig angeben.");
 const delta=target-baseline,loss=capital-recoverable,opportunityCost=prep*baseline,breakEven=delta>0?(loss+opportunityCost)/delta:null;
 return {title,requirements,equipment,status,capital,recoverable,prep,baseline,target,budget,delta,loss,opportunityCost,breakEven,withinBudget:capital<=budget};
}
export function dueChecks(tasks,settings,now=Date.now()){
 const out=[];
 for(const t of tasks)if(!t.done&&!t.archived&&Number.isFinite(t.waitUntil)&&t.waitUntil>0&&t.waitUntil<=now)out.push({kind:"task",id:t.id,title:t.title,at:t.waitUntil});
 for(const x of settings)if(!x.archived&&x.kind==="production"&&x.status==="running"&&Number.isFinite(x.readyAt)&&x.readyAt<=now)out.push({kind:"production",id:x.id,title:x.title,at:x.readyAt});
 return out.sort((a,b)=>a.at-b.at);
}

export function balanceSnapshot(v,now=Date.now()){
 const purse=amount(v.purse),bank=amount(v.bank),bound=amount(v.bound),networth=amount(v.networth);
 if(purse!==null&&bank!==null&&!Number.isSafeInteger(purse+bank))throw Error("Liquidität zu groß.");
 return {purse,bank,bound,networth,asOf:new Date(now).toISOString()};
}
export function balanceHistory(settings){
 return settings.filter(x=>x.kind==="balanceSnapshot"&&typeof x.asOf==="string"&&Number.isFinite(Date.parse(x.asOf))).sort((a,b)=>Date.parse(b.asOf)-Date.parse(a.asOf)).map(x=>({...x,liquid:Number.isSafeInteger(x.purse)&&x.purse>=0&&Number.isSafeInteger(x.bank)&&x.bank>=0&&Number.isSafeInteger(x.purse+x.bank)?x.purse+x.bank:null}));
}
export function inspectBackup(payload){
 const keys=["tasks","ledger","settings","positions"];
 if(!payload||payload.format!=="road-to-50b-v1"||!Number.isFinite(Date.parse(payload.exportedAt))||!payload.data||typeof payload.data!=="object")throw Error("Kein gültiges ROAD TO 50B Backup.");
 const counts={};
 for(const k of keys){const a=payload.data[k];if(!Array.isArray(a))throw Error("Sammlung fehlt: "+k);const seen=new Set();for(const x of a){if(!x||typeof x.id!=="string"||!x.id||seen.has(x.id))throw Error("Fehlende oder doppelte ID in "+k);seen.add(x.id);}counts[k]=a.length;}
 return {exportedAt:payload.exportedAt,counts,cache:payload.syncState==="cache",pending:payload.syncState==="pending"};
}
export function upcomingChecks(tasks,settings,now=Date.now()){
 const out=[];
 for(const t of tasks)if(!t.done&&!t.archived&&Number.isFinite(t.waitUntil)&&t.waitUntil>now)out.push({kind:"task",id:t.id,title:t.title,at:t.waitUntil});
 for(const x of settings)if(!x.archived&&x.kind==="production"&&x.status==="running"&&Number.isFinite(x.readyAt)&&x.readyAt>now)out.push({kind:"production",id:x.id,title:x.title,at:x.readyAt});
 return out.sort((a,b)=>a.at-b.at);
}

export function auctionSample(payload,query,now=Date.now()){
 const q=String(query||"").trim().toLowerCase();
 if(!q||q.length>100)throw Error("Itemname eingeben (1–100 Zeichen).");
 if(!payload?.success||!Number.isSafeInteger(payload.page)||payload.page<0||!Number.isSafeInteger(payload.totalPages)||payload.totalPages<=payload.page||!Number.isFinite(payload.lastUpdated)||payload.lastUpdated<=0||!Array.isArray(payload.auctions))throw Error("Ungültige AH-Antwort.");
 const entries=payload.auctions.filter(a=>a.bin===true&&a.claimed!==true&&Number.isFinite(a.end)&&a.end>now&&typeof a.item_name==="string"&&a.item_name.toLowerCase().includes(q)&&Number.isSafeInteger(a.starting_bid)&&a.starting_bid>0).map(a=>({name:a.item_name,tier:typeof a.tier==="string"?a.tier:"unbekannt",lore:typeof a.item_lore==="string"?a.item_lore.slice(0,2500):"",price:a.starting_bid,end:a.end})).sort((a,b)=>a.price-b.price);
 return {page:payload.page,totalPages:payload.totalPages,asOf:payload.lastUpdated,stale:now-payload.lastUpdated>300000||payload.lastUpdated-now>60000,matches:entries.length,entries:entries.slice(0,30)};
}
export function bazaarObservation(payload,id,now=Date.now()){
 const key=String(id||"").trim().toUpperCase();
 if(!/^[A-Z0-9_:-]{1,160}$/.test(key)||!payload?.success||!Number.isFinite(payload.lastUpdated)||payload.lastUpdated<=0||now-payload.lastUpdated>300000||payload.lastUpdated-now>60000)throw Error("Exakte Item-ID und aktuelle Bazaar-Daten erforderlich.");
 const p=Object.hasOwn(payload.products||{},key)?payload.products[key]:null,x=p?.quick_status;
 if(!x||![x.buyPrice,x.sellPrice,x.buyMovingWeek,x.sellMovingWeek].every(Number.isFinite)||x.buyPrice<=0||x.sellPrice<=0||x.buyMovingWeek<0||x.sellMovingWeek<0)throw Error("Keine vollständigen Daten für diese Item-ID.");
 return {kind:"marketObservation",item:key,asOf:payload.lastUpdated,instantBuy:x.buyPrice,instantSell:x.sellPrice,buyWeek:x.buyMovingWeek,sellWeek:x.sellMovingWeek};
}
export function observationSeries(settings,id){
 return settings.filter(x=>x.kind==="marketObservation"&&x.item===id&&Number.isFinite(x.asOf)&&Number.isFinite(x.instantBuy)&&x.instantBuy>0&&Number.isFinite(x.instantSell)&&x.instantSell>0).sort((a,b)=>b.asOf-a.asOf);
}
export function ledgerReversal(entry,date){
 if(!entry||entry.status!=="confirmed"||entry.positionId||entry.reverses||entry.reversedBy||!["trade","income","expense"].includes(entry.kind)||!entry.id||!Number.isSafeInteger(net(entry)))throw Error("Buchung kann nicht separat storniert werden.");
 const delta=-net(entry);
 return {kind:delta>=0?"income":"expense",title:"Storno: "+String(entry.title).slice(0,190),date,cost:delta<0?-delta:0,revenue:delta>=0?delta:0,fees:0,status:"confirmed",category:entry.category||"unclassified",reverses:entry.id};
}

export const PROFILE_SECTIONS={gear:"Armor, Weapons, Equipment, Pets",access:"Collections, Rezepte, Freischaltungen",progress:"Garden, Hunting, Attributes, sonstiger Fortschritt"};
export function accountDetails(v){return Object.fromEntries(Object.keys(PROFILE_SECTIONS).map(k=>[k,optionalText(v[k],8000)]));}
export function recoveryPlan(payload,current,uid){
 const report=inspectBackup(payload),keys=["tasks","ledger","settings","positions"],entries=[];
 if(!uid||payload.ownerUid!==uid)throw Error("Wiederherstellung nur mit einem Backup desselben Kontos (ab V1.0 RC).");
 if(payload.syncState!=="synced")throw Error("Nur vollständig synchronisierte Backups sind wiederherstellbar.");
 if(keys.some(k=>!Array.isArray(current[k])||current[k].length))throw Error("Wiederherstellung nur in einen vollständig leeren Datenbestand. Bestehende Daten bleiben geschützt.");
 const fail=()=>{throw Error("Backup enthält ungültige oder nicht unterstützte Datensätze.");};
 const isDate=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x));
 const isTime=x=>typeof x==="string"&&Number.isFinite(Date.parse(x));
 const str=(v,max=200)=>typeof v==="string"&&v.length<=max;
 const nonneg=x=>Number.isSafeInteger(x)&&x>=0;
 const optCoin=x=>x==null||nonneg(x);
 const obj=x=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
 function safe(v,depth=0){
  if(depth>12)fail();
  if(v===null||typeof v==="boolean"||typeof v==="string"&&v.length<=50000||typeof v==="number"&&Number.isFinite(v))return;
  if(Array.isArray(v)){if(v.length>1000)fail();v.forEach(x=>safe(x,depth+1));return;}
  if(!obj(v)||Object.keys(v).length>150)fail();
  for(const [k,x] of Object.entries(v)){if(!/^[a-zA-Z0-9_:-]{1,160}$/.test(k)||["__proto__","constructor","prototype"].includes(k)||/^__.*__$/.test(k))fail();safe(x,depth+1);}
 }
 const categories=["auction","bazaar","craft","passive","active","investment","other","unclassified"];
 for(const c of keys)for(const record of payload.data[c]){
  if(!obj(record)||!/^[a-zA-Z0-9_:-]{1,240}$/.test(record.id)||/^__.*__$/.test(record.id)||JSON.stringify(record).length>50000)fail();
  safe(record);const {id,updatedAt,...v}=record;
  if(c==="tasks"){if(!isDate(v.date)||!str(v.title)||!v.title.trim()||!str(v.prompt,10000)||!Number.isInteger(v.chat)||v.chat<0||v.chat>6||v.steps!=null&&(!Array.isArray(v.steps)||v.steps.some(x=>!str(x,800)))||v.checkedSteps!=null&&(!Array.isArray(v.checkedSteps)||v.checkedSteps.some(x=>!str(x,800))))fail();}
  if(c==="ledger"){if(!isDate(v.date)||v.status!=="confirmed"||!["trade","income","expense"].includes(v.kind)||!str(v.title,300)||![v.cost,v.revenue,v.fees].every(nonneg)||!Number.isSafeInteger(net(v))||v.category!=null&&!categories.includes(v.category))fail();}
  if(c==="positions"){if(!str(v.title)||!isDate(v.date)||!["open","closed"].includes(v.status)||!nonneg(v.cost))fail();if(v.remainingQuantity!=null&&(!nonneg(v.quantity)||v.quantity===0||!nonneg(v.remainingQuantity)||v.remainingQuantity>v.quantity||!nonneg(v.remainingCost)||v.remainingCost>v.cost||((v.remainingQuantity===0)!==(v.status==="closed"))||v.remainingQuantity===0&&v.remainingCost!==0))fail();}
  if(c==="settings"){
   if(id==="balance"||v.kind==="balanceSnapshot"){if(!isTime(v.asOf)||![v.purse,v.bank,v.bound,v.networth].every(optCoin))fail();balanceSnapshot(v);}
   else if(id==="account"){
    const allowed=Object.keys(accountFields({}));
    if(!obj(v.metrics)||Object.entries(v.metrics).some(([k,x])=>!allowed.includes(k)||!optCoin(x))||!str(v.notes??"",50000)||v.asOf!=null&&!isTime(v.asOf)||v.details!=null&&(!obj(v.details)||Object.values(v.details).some(x=>!str(x,8000))))fail();
    if(v.metricSources!=null&&(!obj(v.metricSources)||Object.entries(v.metricSources).some(([k,x])=>!allowed.includes(k)||x!==null&&(!obj(x)||!["manuell","Ingame","SkyCrypt","Hypixel"].includes(x.source)||x.asOf!==null&&!isTime(x.asOf)))))fail();
    if(!isTime(v.asOf)&&!Object.entries(v.metrics).some(([k,x])=>x!=null&&isTime(v.metricSources?.[k]?.asOf)))fail();
   }
   else if(id==="capital"){if(!obj(v.budgets)||!optCoin(v.reserve)||Object.values(v.budgets).some(x=>!optCoin(x)))fail();}
   else if(id==="strategy"){if(!str(v.notes??"",50000)||!(str(v.hours??"",30)||nonneg(v.hours)))fail();}
   else if(id==="links"){for(let i=0;i<7;i++)validChatLink(v["chat"+i]);}
   else if(v.kind==="note"){if(!id.startsWith("note_")||!str(v.title,120)||!str(v.body,20000))fail();}
   else if(v.kind==="session"){if(!isDate(v.date)||!nonneg(v.minutes)||v.minutes<1||v.minutes>1440||!categories.includes(v.category))fail();}
   else if(v.kind==="method"){Object.assign(v,methodScenario(v));}
   else if(v.kind==="investmentScenario"){Object.assign(v,investmentScenario(v));}
   else if(v.kind==="setup"){Object.assign(v,setupPlan(v));}
   else if(v.kind==="production"){if(!["running","collected"].includes(v.status)||!Number.isFinite(v.readyAt))fail();productionJob(v);}
   else if(v.kind==="marketObservation"){if(!str(v.item,160)||!Number.isFinite(v.asOf)||![v.instantBuy,v.instantSell].every(x=>Number.isFinite(x)&&x>0))fail();}
   else fail();
  }
  entries.push({collection:c,id,value:v});
 }
 if(!entries.length||entries.length>200||JSON.stringify(entries).length>2000000)throw Error("Wiederherstellung unterstützt 1–200 Datensätze und maximal 2 MB pro Vorgang.");
 const ledger=new Map(payload.data.ledger.map(x=>[x.id,x])),positions=new Map(payload.data.positions.map(x=>[x.id,x]));
 for(const x of ledger.values()){if(x.positionId&&!positions.has(x.positionId))fail();if(x.reverses&&ledger.get(x.reverses)?.reversedBy!==x.id)fail();if(x.reversedBy&&ledger.get(x.reversedBy)?.reverses!==x.id)fail();}
 return {entries,counts:report.counts,exportedAt:report.exportedAt};
}

export function itemTag(input){
 const tag=String(input||"").trim().toUpperCase().replace(/\s+/g,"_");
 if(!/^[A-Z0-9_:-]{1,160}$/.test(tag))throw Error("Bitte einen Itemnamen oder exakten Item-Tag eingeben.");
 return tag;
}
export function coflBins(payload,tag,now=Date.now()){
 if(!Array.isArray(payload))throw Error("Unerwartete SkyCofl-Antwort.");
 const entries=payload.filter(a=>a&&a.tag===tag&&a.bin===true&&typeof a.uuid==="string"&&/^[a-f0-9-]{32,36}$/i.test(a.uuid)&&Number.isSafeInteger(a.startingBid)&&a.startingBid>0&&Number.isSafeInteger(a.count)&&a.count>0&&typeof a.end==="string"&&Date.parse(a.end)>now&&typeof a.itemName==="string").map(a=>({uuid:a.uuid,name:a.itemName,price:a.startingBid,count:a.count,tier:typeof a.tier==="string"?a.tier:"unbekannt",reforge:typeof a.reforge==="string"?a.reforge:"unbekannt",end:a.end})).sort((a,b)=>a.price-b.price).slice(0,10);
 return {tag,receivedAt:now,entries};
}

export function coflSold(payload,tag,now=Date.now()){
 if(!Array.isArray(payload))throw Error("Unerwartete SkyCofl-Antwort.");
 const seen=new Set(),entries=[];
 for(const a of payload){
  if(!a||a.tag!==tag||a.bin!==true||typeof a.uuid!=="string"||!/^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(a.uuid)||!Number.isSafeInteger(a.highestBidAmount)||a.highestBidAmount<=0||!Number.isSafeInteger(a.count)||a.count<=0||typeof a.itemName!=="string"||typeof a.end!=="string"||!Number.isFinite(Date.parse(a.end))||Date.parse(a.end)>now)continue;
  const key=a.uuid.replace(/-/g,"").toLowerCase();if(seen.has(key))continue;seen.add(key);
  const end=Date.parse(a.end),start=typeof a.start==="string"?Date.parse(a.start):NaN;
  entries.push({uuid:a.uuid,name:a.itemName,price:a.highestBidAmount,count:a.count,tier:typeof a.tier==="string"?a.tier:"unbekannt",end,duration:Number.isFinite(start)&&start<=end?(end-start)/60000:null});
 }
 entries.sort((a,b)=>b.end-a.end);
 return {tag,receivedAt:now,returned:payload.length,entries:entries.slice(0,10)};
}
export function saleSampleStats(entries,count=1){
 const rows=entries.filter(a=>a.count===count&&Number.isSafeInteger(a.price)&&a.price>0&&Number.isFinite(a.end)).sort((a,b)=>b.end-a.end),prices=rows.map(a=>a.price).sort((a,b)=>a-b),n=prices.length;
 const median=xs=>xs.length?(xs.length%2?xs[(xs.length-1)/2]:(xs[xs.length/2-1]+xs[xs.length/2])/2):null;
 const span=n>1?(rows[0].end-rows[n-1].end)/60000:null,durations=rows.map(a=>a.duration).filter(a=>Number.isFinite(a)&&a>=0).sort((a,b)=>a-b);
 return {n,mean:n?prices.reduce((s,p)=>s+p/n,0):null,median:median(prices),min:n?prices[0]:null,max:n?prices[n-1]:null,spanMinutes:span,gapMinutes:n>1?span/(n-1):null,medianDuration:median(durations),durationCount:durations.length};
}
export function ahProfit(v){
 const buy=amount(v.buy),sell=amount(v.sell),extra=amount(v.extra),fee=v.fee===""||v.fee==null?NaN:Number(v.fee);
 if(!buy||sell===null||extra===null||!Number.isFinite(fee)||fee<0||fee>=100||!Number.isSafeInteger(buy+extra))throw Error("Einkauf, Verkauf, Zusatzkosten und tatsächlichen Gebührensatz prüfen.");
 const fees=Math.ceil(sell*fee/100),net=sell-buy-extra-fees;
 if(!Number.isSafeInteger(net))throw Error("Betrag zu groß.");
 return {fees,net,roi:net/(buy+extra)*100};
}

export function sessionRoutine(value){
 const minutes=amount(value);if(!minutes||minutes>1440)throw Error("Spielzeit zwischen 1 und 1440 Minuten.");
 const start=Math.min(10,Math.max(1,Math.floor(minutes*.12))),end=minutes>=2?Math.min(10,Math.max(1,Math.floor(minutes*.10))):0;
 const rest=minutes-start-end,plan=minutes>=30?Math.min(10,Math.floor(rest*.12)):0;
 return {minutes,start,plan,work:rest-plan,end,mode:minutes<15?"Kontrollsession":minutes<45?"Kurzsession":minutes<120?"Fokussession":"Lange Session"};
}

export function profileImport(payload,current={},now=Date.now()){
 const obj=v=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
 if(!obj(payload)||payload.format!=="road50b-profile-v1"||payload.player!=="Its_Burak55"||payload.profile!=="Apple"||!["Ingame","SkyCrypt","Hypixel"].includes(payload.source)||typeof payload.observedAt!=="string"||!Number.isFinite(Date.parse(payload.observedAt))||Date.parse(payload.observedAt)>now||!obj(payload.metrics))throw Error("Account, Profil, Quelle, Datenstand oder Format ungültig.");
 const allowed=Object.keys(accountFields({})),changes=[],metrics={...current.metrics},metricSources={...current.metricSources};
 const observedAt=new Date(payload.observedAt).toISOString();
 for(const [k,v] of Object.entries(payload.metrics)){
  if(!allowed.includes(k))throw Error("Unbekanntes Accountfeld: "+k);
  if(v===null)continue;
  if(!Number.isSafeInteger(v)||v<0)throw Error("Ungültiger Accountwert: "+k);
  const old=metrics[k]??null,oldAt=metricSources[k]?.asOf||current.asOf;
  if(old!==null&&(!Number.isFinite(Date.parse(oldAt))||Date.parse(oldAt)>Date.parse(observedAt)))throw Error("Vorhandener Wert ist neuer oder undatiert: "+k+". Nicht überschrieben.");
  changes.push({key:k,before:old,after:v});
  metrics[k]=v;metricSources[k]={source:payload.source,asOf:observedAt};
 }
 if(!changes.length)throw Error("Keine bestätigten Werte vorhanden.");
 // Preserve old timestamps for unaffected values; do not make a whole profile look fresh.
 for(const k of allowed)if(metrics[k]!=null&&!metricSources[k])metricSources[k]={source:"manuell",asOf:current.asOf||null};
 return {changes,metrics,metricSources,source:payload.source,observedAt};
}
export function calendarChecks(tasks,settings,now=Date.now()){
 const rows=upcomingChecks(tasks,settings,now).filter(x=>Number.isSafeInteger(x.at)&&x.at<=now+366*86400000&&typeof x.id==="string"&&x.id.length<=240&&typeof x.title==="string").slice(0,100);
 if(!rows.length)throw Error("Keine kommenden Kontrollen innerhalb der nächsten 366 Tage.");
 const stamp=t=>new Date(t).toISOString().replace(/[-:]|\.\d{3}/g,"");
 const escape=s=>String(s).replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/[\x00-\x1f\x7f]/g," ");
 const fold=line=>{const enc=new TextEncoder();let out="",bytes=0;for(const c of line){const n=enc.encode(c).length;if(bytes+n>75){out+="\r\n ";bytes=1;}out+=c;bytes+=n;}return out;};
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//ROAD TO 50B//Kontrollen//DE","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
 for(const x of rows){const uid=encodeURIComponent(x.kind+"-"+x.id+"-"+x.at)+"@road50b.local";lines.push("BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+stamp(now),"DTSTART:"+stamp(x.at),"DTEND:"+stamp(x.at+300000),"SUMMARY:"+escape("ROAD TO 50B: "+x.title.slice(0,150)),"DESCRIPTION:"+escape("Manuelle Kontrolle. Termin ist eine Momentaufnahme. Änderungen in der App werden nicht automatisch übertragen."),"BEGIN:VALARM","TRIGGER:PT0M","ACTION:DISPLAY","DESCRIPTION:ROAD TO 50B Kontrolle","END:VALARM","END:VEVENT");}
 lines.push("END:VCALENDAR");return {count:rows.length,text:lines.map(fold).join("\r\n")+"\r\n"};
}

export const SESSION_STEPS=[
 {title:"Profil und Zeit prüfen",page:"Heute",fold:"strategy",instructions:["Minecraft → Hypixel SkyBlock → Profil Apple auswählen. Bei anderem Profil nicht handeln.","In ROAD TO 50B oben Sync-Status prüfen. Bei Cache oder Sync-Fehler keine alten Zahlen als aktuell verwenden.","Verfügbare Zeit in Minuten festlegen; die Vorschau unten hilft. Heute → Tagesstrategie → Spielzeit in Stunden eintragen (z. B. 30 min = 0,5 h; falls Stundenfeld nur ganze Stunden akzeptiert, exakte Minuten im Strategietext notieren). Speichern; vorhandene Strategie nicht löschen."],check:"Richtiges Profil, Zeitbudget und Sync-Status geprüft."},
 {title:"Offene Geschäfte zuerst kontrollieren",page:"Heute",fold:"",instructions:["Heute → Fällige Kontrollen und Kommende Kontrollen lesen.","Ingame Bazaar → Manage Orders: gefüllte Menge, offene Reservierung, verkaufte Menge und abholbare Coins prüfen. Auction House → Manage Auctions: verkaufte, aktive und abgelaufene Angebote prüfen.","Erträge → Forge: fällige Produktion prüfen; Minions nur bei Bedarf leeren. Falls nichts offen ist, ausdrücklich bestätigen, dass nichts zu erledigen war.","Tatsächliche Verkäufe/Abholungen notieren; offene Orders nicht als Gewinn werten."],check:"Fällige Geschäfte kontrolliert oder keine vorhanden; Änderungen bekannt."},
 {title:"Verkäufe und Kosten abrechnen",page:"Handel",fold:"positions",instructions:["Bei bereits erfasster Position: Handel → Handelspositionen → betroffene Position → Verkauf / Teilverkauf buchen. Verkaufte Menge, gesamten Bruttoerlös und tatsächliche Gebühren eingeben → Verkauf bestätigen.","Ohne verknüpfte Position: Finanzen → Neue Buchung → Typ, Kategorie, Beschreibung, Kosten, Erlös und Gebühren → Speichern. Dieselben Kosten/Erlöse nicht zweimal buchen.","Kein Verkauf oder nur Rückerstattung/Transfer? Keine Gewinnbuchung. Bei unklarer Abrechnung Chat 06 nutzen; bis zur Klärung nicht schätzen."],check:"Alle bekannten abgeschlossenen Vorgänge genau einmal erfasst oder es gab keine."},
 {title:"Kontostand bestätigen",page:"Finanzen",fold:"balance",instructions:["Ingame Purse und Bank ablesen. Gebundenes Kapital = reservierte Order-Coins + Anschaffungskosten noch gehaltener Handelsware; nicht ihren erhofften Verkaufspreis.","Finanzen → Bestätigte Kontostände → Coins als ganze Zahlen eingeben (800M = 800000000); unbekannt leer, bestätigter Nullwert 0. Networth nur optional.","Speichern. Dashboard: Purse + Bank = Liquidität. Gebundenes Kapital nicht nochmals addieren oder abziehen."],check:"Aktuelle Kontostände gespeichert oder fehlende Werte ausdrücklich als unbekannt belassen."},
 {title:"Tagesplan und Budget entscheiden",page:"Heute",fold:"strategy",instructions:["Heute: offene und wartende Aufgaben ansehen. Bei unveränderter Lage und gültigem Plan weiterarbeiten. Bei fehlendem Plan, neuer Marktlage oder geänderter Zeit: Tagesstrategie → Tagesprompt kopieren → Chat öffnen (00) → einfügen und senden.","Chat 00 soll konkrete Aufgaben, Kapitalreserve, Limits und Ausstiegsregeln für deine Zeit liefern. Nur den vollständigen JSON-Codeblock über dessen Kopierknopf kopieren (nicht den Strategiebericht) → Heute → Tagesplan importieren → einfügen → Tagesplan importieren → Vorschau prüfen und bestätigen, falls angezeigt. Achtung: Import kann offene Aufgaben desselben Tages ersetzen; Ergebnisse vorher sichern.","Finanzen → Kapitalplanung: nur bestätigte Budgets und Reserve speichern, Summe darf Liquidität nicht übersteigen. Kein neues Risiko ohne bestätigte Strategie. Bei sehr kurzer Zeit ist reine Kontrolle ohne neuen Plan zulässig."],check:"Gültigen Plan und Budget geprüft oder bewusst nur Kontrollsession ohne neue Käufe."},
 {title:"Nächste Aufgabe bearbeiten",page:"Heute",fold:"",instructions:["Heute → erste sinnvolle offene Aufgabe → Was muss ich machen? öffnen. Zweck, Schritte und Fertig-wenn lesen.","Prompt kopieren → Chat öffnen → einfügen und senden. Antwort prüfen: konkreter Kauf/Verkauf, Kosten, Voraussetzungen, Gebühren, Risiko und Ausstieg. Ohne eindeutige Empfehlung nicht handeln.","Bei AH: Handel → Item-Suche UND Verkaufshistorie getrennt abrufen; Varianten und Upgrades vergleichen. Bei Bazaar: aktuelle Marktdaten, Volumen und Gebühren prüfen. Rechner nur mit realistischen Werten nutzen.","Bei Active/Passive/Investments: Erträge → passendes Modell, Aufwand, Restwert und Kapitalbindung prüfen. Nur die beste bestätigte Chance umsetzen. Bei Zeitnot keine neue Position eröffnen."],check:"Auftrag und Voraussetzungen verstanden; ausgeführt oder ausdrücklich keine neue Handlung vorgenommen."},
 {title:"Ausführung richtig dokumentieren",page:"Handel",fold:"positions",instructions:["Nur tatsächlich gekaufte Ware einmal unter Handelspositionen erfassen: Item, gekaufte Menge, Gesamtkosten, Kategorie → Speichern. Offene Buy Order ohne Füllung nur als Reservierung im gebundenen Kapital und Ergebnis notieren.","Verkauf oder Teilverkauf über dieselbe Position buchen; nicht zusätzlich in Finanzen. Für andere echte Einnahmen/Ausgaben Finanzen → Neue Buchung nutzen.","Forge: Erträge → gestartete Produktion eintragen, Abholung getrennt bestätigen. Kontoänderungen bei Bedarf unter Account aktualisieren. Kein Kauf erfolgt? Keine Position erfinden."],check:"Tatsächliche Aktionen dokumentiert; keine Doppelbuchung."},
 {title:"Aufgabenstatus und Wiederholung",page:"Heute",fold:"",instructions:["Aufgabe → Ergebnis / Übergabe öffnen → bestätigte Fakten, offene Menge, Kosten und nächsten Schritt kurz notieren → Ergebnis speichern.","Zwischenschritte abhaken. Erledigt erst bei erfülltem Abschlusskriterium. Bei laufender Order/Forge: Warten → Minuten bis zur nächsten Kontrolle; bei fälliger Kontrolle Weiterarbeiten.","Solange Zeit übrig ist: weitere sinnvolle Aufgaben mit demselben Ablauf aus den letzten beiden Schritten erledigen. Wenn du aufhörst, keine weiteren Käufe beginnen. Offene Aufgaben bleiben offen."],check:"Ergebnisse und Status stimmen; weitere Aufgaben nur bei verbleibender Zeit."},
 {title:"Abschlusskontrolle und Kontostand",page:"Finanzen",fold:"balance",instructions:["Ingame letzte fällige Bazaar-/AH-/Forge-Kontrollen durchführen. Nicht zwanghaft alles verkaufen. Neue Verkäufe nach Schritt 3 abrechnen.","Finanzen → Bestätigte Kontostände → Purse, Bank und gebundenes Kapital erneut abgleichen; bei Änderungen speichern. Transfers sind kein Gewinn.","Heute: offene Aufgaben, Wartezeiten und nächste Kontrolle überprüfen. Bei Unklarheit Chat 06 oder 00 nutzen, keine Zahlen erfinden."],check:"Schlussbestand und offene Verpflichtungen geprüft."},
 {title:"Spielzeit, Synchronisierung und Logout",page:"Erträge",fold:"sessions",instructions:["Erträge → Spielzeit erfassen → Datum, tatsächlich aktive Minuten und Kategorie → Speichern. Bei mehreren Methoden Zeit getrennt erfassen, nie doppelt.","Sync-Status oben prüfen. Bei ausstehenden Änderungen nicht doppelt speichern und nicht abmelden, bevor synchronisiert; bei Offline/Fehler später online öffnen.","Optional: Heute → kommende Kontrollen als Kalenderdatei exportieren, Kalender importieren. Backup gelegentlich unter Einstellungen; niemals vorhandene Daten zur Probe löschen.","Session erst abschließen, wenn die vorherigen Kontrollen erledigt oder bewusst ohne anwendbare Vorgänge geprüft wurden. Spiel beenden."],check:"Spielzeit erfasst, Sync-Status geprüft und nächste Kontrolle bekannt."}
];
export function guidedProgress(value){
 return Number.isInteger(value)&&value>=0&&value<=SESSION_STEPS.length?value:0;
}
