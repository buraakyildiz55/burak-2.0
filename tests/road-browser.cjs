const {chromium,webkit}=require("playwright");const assert=require("node:assert/strict");const http=require("node:http"),fs=require("node:fs"),path=require("node:path");const root=path.resolve(__dirname,"..");
async function signedInSmoke(browser,url){
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});
 const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await page.route("https://www.gstatic.com/firebasejs/**",async route=>{
 const name=new URL(route.request().url()).pathname.split("/").pop();
 let body="";
 if(name==="firebase-app.js")body="export const initializeApp=x=>x;";
 else if(name==="firebase-auth.js")body="export const getAuth=()=>({});export const onAuthStateChanged=(a,cb)=>queueMicrotask(()=>cb({uid:'test-only'}));export const signInWithEmailAndPassword=async()=>{};export const signOut=async()=>{};";
 else if(name==="firebase-firestore.js")body=`
 const state={tasks:[{id:"sample",date:new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()),title:"Bazaar-Test",chat:2,prompt:"Prüfe die Order",purpose:"Kapital prüfen",steps:["Order prüfen","Preis prüfen"],finish:"Ergebnis erfasst",minutes:10}],ledger:[],settings:[],positions:[]};
 const watchers={};
 export const initializeFirestore=()=>({}),persistentLocalCache=()=>({}),persistentMultipleTabManager=()=>({});
 export const collection=(db,...p)=>p.at(-1),doc=(db,...p)=>({c:p.at(-2),id:p.at(-1)}),serverTimestamp=()=>Date.now();
 function notify(c){watchers[c]?.({docs:state[c].map(x=>({id:x.id,data:()=>x})),metadata:{fromCache:false,hasPendingWrites:false}});}
 export function onSnapshot(c,o,fn){watchers[c]=fn;queueMicrotask(()=>notify(c));return ()=>{};}
 export async function setDoc(r,v){const a=state[r.c],i=a.findIndex(x=>x.id===r.id);if(i<0)a.push({id:r.id,...v});else a[i]={...a[i],...v};queueMicrotask(()=>notify(r.c));}
 export async function runTransaction(db,fn){const ops=[];const tx={get:async r=>{const x=state[r.c].find(a=>a.id===r.id);return {exists:()=>!!x,data:()=>x};},set:(r,v)=>ops.push([r,v])};await fn(tx);for(const [r,v] of ops)await setDoc(r,v);}
 export const writeBatch=()=>{const ops=[];return{set:(r,v)=>ops.push([r,v]),commit:async()=>{for(const [r,v] of ops)await setDoc(r,v);}};};
 `;
 else return route.abort();
 await route.fulfill({contentType:"application/javascript",body});
 });
 await page.goto(url);await page.getByText("Bazaar-Test",{exact:true}).waitFor();
 await page.getByText(/Was muss ich machen\?/ ).click();
 await page.getByText("Kapital prüfen",{exact:false}).waitFor();const checks=page.locator("[data-step-task]");const summary=page.locator("[data-task-help] > summary");await checks.nth(0).focus();await checks.nth(0).check();await page.waitForFunction(()=>document.querySelector("[data-task-help] > summary").textContent.includes("1/2 Schritte"));assert.equal(await checks.nth(0).isChecked(),true);assert.equal(await page.locator("[data-task-help]").getAttribute("open"),"");await checks.nth(1).check();await page.waitForFunction(()=>document.querySelector("[data-task-help] > summary").textContent.includes("2/2 Schritte"));await checks.nth(0).uncheck();await page.waitForFunction(()=>document.querySelector("[data-task-help] > summary").textContent.includes("1/2 Schritte"));assert.equal(await checks.nth(1).isChecked(),true);
 await page.getByText("Ergebnis / Übergabe",{exact:true}).click();
 await page.getByRole("textbox",{name:"Nur tatsächliche Ergebnisse oder offene Fragen"}).fill("550 gekauft");
 await page.getByRole("button",{name:"Ergebnis speichern"}).click();
 await page.getByText("Ergebnis / Übergabe · gespeichert",{exact:true}).waitFor();
 page.once("dialog",d=>d.accept("60"));
 await page.getByRole("button",{name:"Warten",exact:true}).click();
 await page.getByText("Wartend",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Weiterarbeiten",exact:true}).click();
 await page.getByText("Offen",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Notizen",exact:true}).click();
 await page.getByRole("textbox",{name:"Titel",exact:true}).fill("Marktidee");
 await page.getByRole("textbox",{name:"Notiz",exact:true}).fill("Preis später prüfen <Test>");
 await page.getByRole("button",{name:"Speichern",exact:true}).click();
 await page.getByRole("heading",{name:"Marktidee",exact:true}).waitFor();
 await page.getByText("Preis später prüfen <Test>",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Bearbeiten",exact:true}).click();
 await page.getByRole("textbox",{name:"Notiz",exact:true}).fill("Überarbeitet");
 await page.getByRole("button",{name:"Speichern",exact:true}).click();
 await page.getByText("Überarbeitet",{exact:true}).waitFor();
 page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Archivieren",exact:true}).click();
 await page.getByText("Archivierte Notizen",{exact:true}).click();
 await page.getByRole("button",{name:"Wiederherstellen",exact:true}).click();
 await page.getByRole("button",{name:"Bearbeiten",exact:true}).waitFor();
 await page.getByRole("button",{name:"Heute",exact:true}).click();
 await page.getByRole("button",{name:"Notizen",exact:true}).click();
 await page.getByText("Überarbeitet",{exact:true}).waitFor();
 await page.route("https://api.hypixel.net/v2/resources/skyblock/election",route=>route.fulfill({json:{success:true,lastUpdated:Date.now(),mayor:{name:"Test Mayor",perks:[{name:"Test Perk",description:"Test description"}]}}}));
 await page.getByRole("button",{name:"Handel",exact:true}).click();await page.getByText("Mayor & Perks",{exact:true}).click();await page.getByRole("button",{name:"Mayor abrufen",exact:true}).click();await page.getByText("Test Mayor",{exact:true}).waitFor();await page.getByText("Test Perk",{exact:true}).waitFor();
 await page.route("https://api.hypixel.net/v2/skyblock/bazaar",route=>route.fulfill({json:{success:true,lastUpdated:Date.now(),products:{TEST:{sell_summary:[{pricePerUnit:100,amount:50}],buy_summary:[{pricePerUnit:120,amount:50}],quick_status:{buyPrice:120,sellPrice:100,buyMovingWeek:500,sellMovingWeek:600}}}}}));
 await page.getByText("Bazaar – aktueller Markt",{exact:true}).click();await page.getByRole("button",{name:"Marktdaten abrufen",exact:true}).click();await page.getByText("Modell-Einkauf: 100,1",{exact:false}).waitFor();await page.getByRole("spinbutton",{name:"Verkaufsgebühr (%)"}).fill("1");await page.getByRole("button",{name:"Modell berechnen"}).click();await page.getByText("Netto/Stk.: 18,6",{exact:false}).waitFor();
 await page.getByText("Bazaar – aktueller Markt",{exact:true}).click();assert.equal(await page.locator('[data-fold="bazaar"]').getAttribute("open"),null);await page.getByText("Flip- und Craft-Rechner",{exact:true}).click();for(const [name,value] of Object.entries({quantity:"10",unitCost:"100",unitSale:"150",fee:"2",extra:"20",hours:"2"}))await page.locator('#tradecalc [name="'+name+'"]').fill(value);await page.getByRole("button",{name:"Berechnen",exact:true}).click();await page.getByText("Modellierter Nettogewinn: 450",{exact:false}).waitFor();
 await page.getByRole("button",{name:"Finanzen",exact:true}).click();await page.getByText("Kapitalplanung",{exact:true}).click();
 await page.getByRole("button",{name:"Account",exact:true}).click();await page.getByText("Grunddaten",{exact:true}).click();await page.getByRole("spinbutton",{name:"SkyBlock Level",exact:true}).fill("281");await page.getByRole("button",{name:"Speichern",exact:true}).click();await page.getByRole("button",{name:"Heute",exact:true}).click();await page.getByRole("button",{name:"Account",exact:true}).click();assert.equal(await page.getByRole("spinbutton",{name:"SkyBlock Level",exact:true}).inputValue(),"281");
 await page.getByRole("button",{name:"Handel",exact:true}).click();
 await page.getByText("Handelspositionen",{exact:true}).click();await page.locator('#position [name="title"]').fill("Testposition");await page.locator('#position [name="quantity"]').fill("3");await page.locator('#position [name="cost"]').fill("100");page.once("dialog",d=>d.accept());await page.locator('#position button').click();
 await page.getByText("Testposition",{exact:true}).waitFor();await page.getByText("Verkauf / Teilverkauf buchen",{exact:true}).click();const sale=page.locator('form[data-kind="positionsale"]');await sale.locator('[name="quantity"]').fill("1");await sale.locator('[name="revenue"]').fill("50");await sale.locator('[name="fees"]').fill("1");page.once("dialog",d=>d.accept());await sale.locator("button").click();await page.getByText("2 Stk. offen",{exact:false}).waitFor();
 await page.getByRole("button",{name:"Finanzen",exact:true}).click();await page.getByText(/Buchungsverlauf · /).click();await page.getByText("Testposition · 1 Stk.",{exact:false}).waitFor();
 await page.getByRole("button",{name:"Erträge",exact:true}).click();await page.getByText("Spielzeit erfassen",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Heute",exact:true}).click();await page.locator('#localplan [name="minutes"]').fill("15");await page.getByRole("button",{name:"Planvorschau erstellen",exact:true}).click();await page.getByRole("button",{name:"Aufgaben ergänzen",exact:true}).waitFor();page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Aufgaben ergänzen",exact:true}).click();await page.getByText("Kontostände bestätigen",{exact:true}).waitFor();await page.getByText("Bazaar-Test",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Erträge",exact:true}).click();await page.getByText("Methodenvergleich · Minions / Forge / Active",{exact:true}).click();
 for(const [name,value] of Object.entries({title:"Testmethode",capital:"1000",recoverable:"600",revenue:"200",cost:"30",fees:"10",hours:"24",activeMinutes:"15"}))await page.locator('#method [name="'+name+'"]').fill(value);
 await page.locator("#method button").click();await page.getByText("Testmethode",{exact:true}).waitFor();await page.getByText("Netto/Tag: 160",{exact:false}).waitFor();
 await page.getByText("Forge · laufende Produktionen",{exact:true}).click();for(const [name,value] of Object.entries({title:"Testforge",slots:"1",cost:"500",hours:"1"}))await page.locator('#production [name="'+name+'"]').fill(value);page.once("dialog",d=>d.accept());await page.locator("#production button").click();await page.getByText("Testforge",{exact:true}).waitFor();
 await page.getByText("Investment-Watchlist",{exact:true}).click();for(const [name,value] of Object.entries({title:"Testinvestment",quantity:"1",cost:"1000",target:"1300",fees:"50",days:"10",thesis:"Test",exit:"Exit"}))await page.locator('#investmentScenario [name="'+name+'"]').fill(value);await page.locator("#investmentScenario button").click();await page.getByText("Testinvestment",{exact:true}).waitFor();
 await page.getByText("Active Money Making · Setup-Planung",{exact:true}).click();
 for(const [name,value] of Object.entries({title:"Testsetup",requirements:"Test",equipment:"Test",capital:"1000",recoverable:"600",budget:"900",prep:"2",baseline:"100",target:"200"}))await page.locator('#setup [name="'+name+'"]').fill(value);
 await page.locator("#setup button").click();await page.getByText("Testsetup",{exact:true}).waitFor();await page.getByText("Budget überschritten",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Heute",exact:true}).click();await page.getByRole("heading",{name:"Fällige Kontrollen",exact:true}).waitFor();
 await page.getByRole("button",{name:"Finanzen",exact:true}).click();await page.getByText("Bestätigte Kontostände",{exact:true}).click();for(const [name,value] of Object.entries({purse:"100",bank:"200",bound:"50",networth:"800"}))await page.locator('#balance [name="'+name+'"]').fill(value);await page.locator("#balance button").click();await page.getByText("Kapitalverlauf",{exact:true}).click();await page.getByText("Liquidität: 300 · Purse: 100 · Bank: 200",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Einstellungen",exact:true}).click();await page.locator("#backupcheck").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({format:"road-to-50b-v1",exportedAt:new Date().toISOString(),data:{tasks:[],ledger:[],settings:[],positions:[]}}))});await page.getByText("Strukturprüfung bestanden",{exact:false}).waitFor();
 await page.route("https://sky.coflnet.com/api/auctions/tag/HYPERION/active/bin",route=>route.fulfill({json:[{uuid:"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",tag:"HYPERION",bin:true,itemName:"Hyperion",startingBid:1000,count:1,end:new Date(Date.now()+60000).toISOString()}]}));
 await page.getByRole("button",{name:"Handel",exact:true}).click();await page.getByText("Auction House · Item-Suche",{exact:true}).click();await page.locator('#coflsearch [name="item"]').fill("hyperion");await page.getByRole("button",{name:"BIN-Angebote suchen"}).click();await page.getByText("1. Hyperion · 1.000",{exact:true}).waitFor();await page.getByText("1. Hyperion · 1.000",{exact:true}).click();await page.getByText("Vollständige Auktion / Upgrades prüfen",{exact:true}).waitFor();
 await page.route("https://api.hypixel.net/v2/skyblock/auctions?page=0",route=>route.fulfill({json:{success:true,page:0,totalPages:2,lastUpdated:Date.now(),auctions:[{bin:true,item_name:"Sample Sword",starting_bid:500,end:Date.now()+60000,tier:"RARE",item_lore:"Sample lore"}]}}));
 await page.getByRole("button",{name:"Handel",exact:true}).click();await page.getByText("Auction House · BIN-Stichprobe",{exact:true}).click();await page.locator('#ahsample [name="query"]').fill("Sword");await page.getByRole("button",{name:"AH-Stichprobe abrufen"}).click();await page.getByText("Sample Sword",{exact:true}).waitFor();
 await page.getByText("Bazaar · gespeicherte Beobachtungen",{exact:true}).click();await page.locator('#observation [name="item"]').fill("TEST");await page.locator("#observation button").click();page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Aktuelle Beobachtung speichern"}).click();await page.getByText("Gespeicherte Stichproben: 1",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Finanzen",exact:true}).click();await page.getByText("Neue Buchung",{exact:true}).click();await page.locator('#ledger [name="kind"]').selectOption("income");await page.locator('#ledger [name="title"]').fill("Fehlbuchung-Test");await page.locator('#ledger [name="revenue"]').fill("100");page.once("dialog",d=>d.accept());await page.locator("#ledger button").click();await page.getByText("Fehlbuchung-Test",{exact:false}).waitFor();page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Stornieren",exact:true}).click();await page.getByText("Storno: Fehlbuchung-Test",{exact:false}).waitFor();
 await page.getByRole("button",{name:"Account",exact:true}).click();await page.getByText("Skills",{exact:true}).click();await page.getByText("Ausrüstung und Freischaltungen",{exact:true}).click();await page.locator('#account [name="combat"]').fill("50");await page.locator('#account [name="gear"]').fill("Test Gear");await page.locator("#account button").click();
 await page.getByRole("button",{name:"Chats",exact:true}).click();await page.locator('#chatpreview [name="chatIndex"]').selectOption("1");await page.locator('#chatpreview [name="request"]').fill("Testauftrag");await page.getByRole("button",{name:"Prompt-Vorschau erstellen"}).click();const preview=await page.locator("textarea[readonly]").inputValue();assert.ok(preview.includes("Testauftrag"));assert.ok(preview.includes("Combat: 50"));assert.ok(preview.includes("Test Gear"));
 await page.getByRole("button",{name:"Einstellungen",exact:true}).click();await page.locator("#backupcheck").setInputFiles({name:"own.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({format:"road-to-50b-v1",ownerUid:"test-only",syncState:"synced",exportedAt:new Date().toISOString(),data:{tasks:[],ledger:[],settings:[{id:"note_recovered",kind:"note",title:"Restore Test",body:"Notiz"}],positions:[]}}))});await page.getByRole("button",{name:"Wiederherstellung prüfen und bestätigen"}).click();await page.getByText("Wiederherstellung nur in einen vollständig leeren Datenbestand.",{exact:false}).waitFor();
 await page.getByRole("button",{name:"Anleitung",exact:true}).click();
 await page.getByRole("heading",{name:"Anleitung · nur lesbar"}).waitFor();
 assert.equal(await page.locator("main input, main textarea, main button").count(),0);assert.equal(await page.locator("main figure.gamepic img").count(),2);await page.getByRole("heading",{name:"07 · Synchronisierung und Backup"}).waitFor();
 assert.deepEqual(errors,[]);await page.close();
}

(async()=>{const server=http.createServer((req,res)=>{const pathname=new URL(req.url,"http://localhost").pathname;const f=path.join(root,pathname==="/"?"index.html":pathname);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}const ext=path.extname(f);res.setHeader("Content-Type",{".html":"text/html",".js":"application/javascript",".mjs":"application/javascript",".css":"text/css",".webmanifest":"application/manifest+json",".png":"image/png"}[ext]||"text/plain");fs.createReadStream(f).pipe(res);});await new Promise(r=>server.listen(0,"127.0.0.1",r));try{for(const type of [chromium,webkit]){const browser=await type.launch();try{const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});const errors=[];page.on("pageerror",e=>errors.push(String(e)));await page.goto("http://127.0.0.1:"+server.address().port+"/");await page.getByRole("heading",{name:"Anmeldung"}).waitFor({timeout:45000});assert.equal(await page.locator("input[type=password]").count(),1);assert.deepEqual(errors,[]);console.log(type.name()+": real Firebase SDK and login screen passed");await page.close();await signedInSmoke(browser,"http://127.0.0.1:"+server.address().port+"/");console.log(type.name()+": signed-in UI passed with isolated mock data");}finally{await browser.close();}}}finally{server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});