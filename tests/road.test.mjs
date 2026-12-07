import assert from "node:assert/strict";
import {START,TARGET,day,amount,net,total,validatePlan,prompt,validChatLink,ledgerRow,bazaarRows,parsePlan,reconcilePlan,taskStatus,waitUntil,taskExplanation,stepProgress,visibleTasks,marketCandidates,electionSummary,accountFields,CAPITAL_BUCKETS,capitalPlan,tradeModel,flipFinder,newPosition,positionSale,incomeStats,localPlan,methodScenario,investmentScenario,productionJob,setupPlan,dueChecks,balanceSnapshot,balanceHistory,inspectBackup,upcomingChecks,auctionSample,bazaarObservation,observationSeries,ledgerReversal,accountDetails,recoveryPlan,itemTag,coflBins,coflSold,saleSampleStats,ahProfit,sessionRoutine,profileImport,calendarChecks,SESSION_STEPS,guidedProgress} from "../road-core.mjs";
assert.equal(START,800e6);assert.equal(TARGET,50e9);
assert.equal(day(new Date("2026-12-07T23:30:00Z")),"2026-12-08");
assert.equal(amount(""),null);assert.equal(amount("0"),0);assert.throws(()=>amount("-1"));assert.throws(()=>amount("1.2"));
assert.equal(net({kind:"trade",cost:100,revenue:120,fees:3}),17);
assert.equal(total([{kind:"income",revenue:10,fees:1,status:"confirmed"},{kind:"trade",cost:100,revenue:120,fees:3,status:"open"}]),9);
const p={date:"2026-12-07",tasks:[{id:"one",chat:1,title:"AH",prompt:"check"}]};
assert.equal(validatePlan(p,p.date)[0].chat,1);assert.throws(()=>validatePlan({...p,tasks:[...p.tasks,...p.tasks]},p.date));assert.throws(()=>validatePlan(p,"2026-12-08"));
assert.match(prompt(0,"Purse unbekannt","","2026-12-07"),/JSON-Tagesplan/);
assert.throws(()=>validChatLink("javascript:alert(1)"));assert.equal(validChatLink("https://chatgpt.com/c/abc"),"https://chatgpt.com/c/abc");
assert.throws(()=>ledgerRow({kind:"trade",title:"A",cost:"",revenue:"20"},"2026-12-07"));
assert.equal(net(ledgerRow({kind:"trade",title:"A",cost:"100",revenue:"130",fees:"5"},"2026-12-07")),25);
assert.throws(()=>ledgerRow({kind:"income",title:"A",cost:"1",revenue:"20"},"2026-12-07"));
assert.equal(bazaarRows({success:true,lastUpdated:1,products:{TEST:{quick_status:{buyPrice:10,sellPrice:8,buyMovingWeek:3,sellMovingWeek:4}}}},"test")[0].buy,10);
assert.throws(()=>bazaarRows({success:false}));
assert.deepEqual(parsePlan(JSON.stringify(p),p.date),validatePlan(p,p.date));
assert.deepEqual(parsePlan('```json\n'+JSON.stringify(p)+'\n```',p.date),validatePlan(p,p.date));
assert.throws(()=>parsePlan("   ",p.date),/Bitte zuerst/);
assert.throws(()=>parsePlan('{"date":',p.date),/unvollständig/);
const d=p.date, old=[{id:d+"_finished",date:d,chat:6,title:"Kontostand",done:true},{id:d+"_old",date:d,chat:1,title:"Alter Marktcheck",done:false},{id:d+"_reuse",date:d,chat:2,title:"Bazaar prüfen",done:false},{id:"other",date:"2026-12-06",chat:1,title:"Alt",done:false}];
const newTasks=[{id:"again",date:d,chat:6,title:"  KONTOSTAND ",prompt:"check"},{id:"bz",date:d,chat:2,title:"Bazaar prüfen",prompt:"new"},{id:"bz2",date:d,chat:2,title:"bazaar prüfen",prompt:"duplicate"},{id:"new",date:d,chat:4,title:"Farming",prompt:"go"}];
const patch=new Map(reconcilePlan(newTasks,old,d).map(x=>[x.id,x.value]));
assert.equal(patch.get(d+"_old").archived,true);assert.equal(patch.get(d+"_reuse").prompt,"new");assert.equal(patch.has(d+"_again"),false);assert.equal(patch.has(d+"_bz2"),false);assert.equal(patch.has(d+"_finished"),false);assert.equal(patch.has("other"),false);assert.equal(patch.get(d+"_new").done,false);
assert.throws(()=>reconcilePlan([{id:"finished",date:d,chat:1,title:"Different",prompt:"x"}],old,d),/erledigte Aufgaben-ID/);
assert.equal(taskStatus({waitUntil:2000},1000),"Wartend");assert.equal(taskStatus({waitUntil:2000},2000),"Kontrolle fällig");assert.equal(taskStatus({done:true,waitUntil:2000},1000),"Erledigt");assert.equal(waitUntil("60",1000),3601000);assert.throws(()=>waitUntil("0"));assert.throws(()=>waitUntil("1.2"));assert.equal(taskExplanation({chat:2}).steps.length,4);assert.equal(validatePlan({...p,tasks:[{...p.tasks[0],purpose:"Zweck",steps:["A","B"],finish:"Ergebnis",minutes:10}]},p.date)[0].minutes,10);
assert.doesNotMatch(prompt(0,"Kontext","Nur nächste Handlung",d),/JSON-Tagesplan/);
assert.match(prompt(0,"Kontext","",d),/JSON-Tagesplan/);
const waiting={id:d+"_waiting",date:d,chat:2,title:"Warte auf Order",waitUntil:2000};
assert.equal(reconcilePlan(newTasks,[waiting],d).some(x=>x.id===waiting.id),false);
assert.throws(()=>reconcilePlan([{id:"waiting",date:d,chat:1,title:"Other",prompt:"x"}],[waiting],d),/wartende Aufgaben-ID/);
const stepTask={chat:2,steps:["A","B"]};assert.deepEqual(stepProgress(stepTask,"A",true),["A"]);assert.deepEqual(stepProgress({...stepTask,checkedSteps:["A","old"]},"B",true),["A","B"]);assert.deepEqual(stepProgress({...stepTask,checkedSteps:["A"]},"A",false),[]);assert.throws(()=>stepProgress(stepTask,"other",true));assert.deepEqual(visibleTasks([{id:"a",date:"2026-12-06",waitUntil:123},{id:"b",date:"2026-12-06",done:true,waitUntil:123},{id:"c",date:"2026-12-07"},{id:"d",date:"2026-12-08",waitUntil:123}],"2026-12-07").map(x=>x.id),["a","c"]);
console.log("Road core tests passed");
const marketNow=1700000000000;
const market={success:true,lastUpdated:marketNow,products:{TEST:{sell_summary:[{pricePerUnit:100,amount:50}],buy_summary:[{pricePerUnit:120,amount:50}],quick_status:{buyMovingWeek:500,sellMovingWeek:600}},MISSING:{}}};
const candidate=marketCandidates(market,"TEST",1,marketNow)[0];assert.equal(candidate.volume,500);assert.ok(Math.abs(candidate.profit-18.601)<0.00001);
assert.equal(marketCandidates(market,"",null,marketNow)[0].profit,null);assert.equal(marketCandidates(market,"",1,marketNow+300001)[0].profit,null);assert.throws(()=>marketCandidates(market,"",100,marketNow));
assert.deepEqual(electionSummary({success:true,lastUpdated:marketNow,mayor:{name:"Test",perks:[{name:"Perk",description:"Desc"}]}}),{name:"Test",perks:[{name:"Perk",description:"Desc"}],asOf:marketNow});
assert.throws(()=>electionSummary({success:false}));assert.equal(accountFields({level:"281",minionSlots:"0"}).level,281);assert.equal(accountFields({level:"281",minionSlots:"0"}).minionSlots,0);assert.equal(accountFields({}).level,null);

const budget={reserve:"100",auction:"200",bazaar:"300",craft:"0",passive:"0",active:"0",investment:"0"};
assert.equal(capitalPlan(budget,1000).remaining,400);assert.equal(capitalPlan(budget,500).overallocated,true);assert.equal(capitalPlan(budget,null).remaining,null);assert.equal(capitalPlan({...budget,auction:""},1000).remaining,null);
const modeled=tradeModel({quantity:"10",unitCost:"100",unitSale:"150",fee:"2",extra:"20",hours:"2"});assert.equal(modeled.profit,450);assert.equal(modeled.perHour,225);assert.throws(()=>tradeModel({quantity:"1",unitCost:"10",unitSale:"20",fee:"",extra:"0",hours:"1"}));

const flip=flipFinder(market,{budget:"10000",perItem:"1000",fee:"1",volumeShare:"10"},marketNow)[0];assert.equal(flip.qty,7);assert.throws(()=>flipFinder(market,{budget:"10000",perItem:"1000",fee:"1",volumeShare:"10"},marketNow+300001));
const p0={...newPosition({title:"Test",cost:"100",quantity:"3",market:"bazaar"},"2026-12-07"),id:"p"};
const s1=positionSale(p0,{quantity:"1",revenue:"50",fees:"1"},"2026-12-07");assert.equal(s1.ledger.cost,33);assert.equal(s1.position.remainingCost,67);
const s2=positionSale({...p0,...s1.position},{quantity:"2",revenue:"100",fees:"2"},"2026-12-07");assert.equal(s2.ledger.cost,67);assert.equal(s2.position.remainingCost,0);assert.equal(s2.position.status,"closed");assert.throws(()=>positionSale({...p0,...s2.position},{quantity:"1",revenue:"50",fees:"0"},"2026-12-07"));
const st=incomeStats([s1.ledger,s2.ledger],[{date:"2026-12-07",minutes:60}],"2026-12-01","2026-12-31");assert.equal(st.profit,47);assert.equal(st.perHour,47);

const lp=localPlan({minutes:"15",balance:{},positions:[],tasks:[]},"2026-12-07");assert.equal(lp.tasks[0].id,"local_balance");assert.ok(lp.tasks.reduce((n,t)=>n+t.minutes,0)<=15);assert.doesNotThrow(()=>validatePlan(lp,"2026-12-07"));assert.throws(()=>localPlan({minutes:"0"},"2026-12-07"));
const lp2=localPlan({minutes:"15",tasks:[{id:"2026-12-07_local_balance",date:"2026-12-07",done:true}]},"2026-12-07");assert.ok(!lp2.tasks.some(t=>t.id==="local_balance"));

const ms=methodScenario({title:"Test",type:"minion",capital:"1000",recoverable:"600",revenue:"200",cost:"30",fees:"10",hours:"24",activeMinutes:"15"});
assert.equal(ms.profit,160);assert.equal(ms.netPerDay,160);assert.equal(ms.netPerActiveHour,640);assert.equal(ms.paybackDays,6.25);assert.equal(ms.lossRecoveryDays,2.5);
assert.throws(()=>methodScenario({...ms,activeMinutes:1441}));assert.equal(methodScenario({...ms,revenue:0}).paybackDays,null);
const inv=investmentScenario({title:"Test",quantity:"2",cost:"1000",target:"1250",fees:"50",days:"10",thesis:"Test",exit:"Exit"});assert.equal(inv.profit,200);assert.equal(inv.perDay,20);assert.throws(()=>investmentScenario({...inv,exit:""}));
assert.equal(productionJob({title:"Test",slots:"2",cost:"100",hours:"1.5"},0).readyAt,5400000);

const setup=setupPlan({title:"Test",requirements:"Test",equipment:"Test",status:"missing",capital:"1000",recoverable:"600",budget:"900",prep:"2",baseline:"100",target:"200"});
assert.equal(setup.delta,100);assert.equal(setup.breakEven,6);assert.equal(setup.withinBudget,false);assert.equal(setupPlan({...setup,target:100}).breakEven,null);assert.throws(()=>setupPlan({...setup,recoverable:1100}));
assert.deepEqual(dueChecks([{id:"a",title:"A",waitUntil:100},{id:"b",title:"B",waitUntil:90,done:true}],[{id:"f",title:"Forge",kind:"production",status:"running",readyAt:50}],100).map(x=>x.id),["f","a"]);

const bs=balanceSnapshot({purse:"100",bank:"200",bound:"50",networth:"800"},0);assert.equal(bs.networth,800);
const hist=balanceHistory([{...bs,id:"a",kind:"balanceSnapshot"},{...bs,id:"b",kind:"balanceSnapshot",purse:null,asOf:"2026-12-07T00:00:00Z"}]);assert.equal(hist[0].liquid,null);assert.equal(hist[1].liquid,300);
assert.equal(inspectBackup({format:"road-to-50b-v1",exportedAt:"2026-12-07T00:00:00Z",data:{tasks:[],ledger:[],settings:[{id:"a"}],positions:[]}}).counts.settings,1);
assert.throws(()=>inspectBackup({format:"road-to-50b-v1",exportedAt:"2026-12-07T00:00:00Z",data:{tasks:[],ledger:[],settings:[{id:"a"},{id:"a"}],positions:[]}}));
assert.deepEqual(upcomingChecks([{id:"a",title:"A",waitUntil:200},{id:"b",title:"B",waitUntil:90}],[{id:"f",title:"Forge",kind:"production",status:"running",readyAt:150}],100).map(x=>x.id),["f","a"]);

const ah=auctionSample({success:true,page:0,totalPages:2,lastUpdated:1000,auctions:[{bin:true,item_name:"Test",starting_bid:100,end:2000,tier:"RARE"},{bin:false,item_name:"Test",starting_bid:10,end:2000},{bin:true,item_name:"Test",starting_bid:50,end:500}]}, "test", 1000);assert.equal(ah.matches,1);assert.equal(ah.entries[0].price,100);assert.equal(ah.stale,false);
const ob=bazaarObservation({success:true,lastUpdated:1000,products:{TEST:{quick_status:{buyPrice:120,sellPrice:100,buyMovingWeek:500,sellMovingWeek:600}}}},"test",1000);assert.equal(ob.item,"TEST");assert.equal(observationSeries([ob],"TEST").length,1);assert.throws(()=>bazaarObservation({success:true,lastUpdated:1000,products:{}},"test",1000));
const wrong={id:"wrong",kind:"trade",title:"Test",cost:100,revenue:150,fees:5,status:"confirmed",date:"2026-12-07"};const rev=ledgerReversal(wrong,wrong.date);assert.equal(net(wrong)+net(rev),0);assert.throws(()=>ledgerReversal({...wrong,positionId:"p"},wrong.date));assert.throws(()=>ledgerReversal({...wrong,reversedBy:"r"},wrong.date));

assert.equal(accountFields({combat:"50",mithrilPowder:"2000"}).combat,50);assert.equal(accountFields({}).mithrilPowder,null);assert.equal(accountDetails({gear:" Test "}).gear,"Test");
const empty={tasks:[],ledger:[],settings:[],positions:[]};
const recovery={format:"road-to-50b-v1",ownerUid:"test-only",syncState:"synced",exportedAt:"2026-12-07T00:00:00Z",data:{...empty,settings:[{id:"note_1",kind:"note",title:"Test",body:"Notiz",archived:false}]}};
assert.equal(recoveryPlan(recovery,empty,"test-only").entries.length,1);
assert.throws(()=>recoveryPlan(recovery,empty,"wrong"));assert.throws(()=>recoveryPlan({...recovery,syncState:"cache"},empty,"test-only"));assert.throws(()=>recoveryPlan(recovery,{...empty,settings:[{id:"x"}]},"test-only"));assert.throws(()=>recoveryPlan({...recovery,data:{...empty,settings:[{id:"../bad",kind:"note",title:"a",body:"b"}] }},empty,"test-only"));

assert.equal(itemTag("hyperion"),"HYPERION");assert.equal(itemTag("Aspect of the End"),"ASPECT_OF_THE_END");assert.throws(()=>itemTag("../x"));
const bin={uuid:"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",tag:"HYPERION",bin:true,itemName:"Hyperion",startingBid:1000,count:1,end:"2026-12-08T00:00:00Z"};
const bins=coflBins([bin,{...bin,tag:"OTHER"},{...bin,startingBid:500},{...bin,bin:false},{...bin,end:"2026-12-06T00:00:00Z"}],"HYPERION",Date.parse("2026-12-07T00:00:00Z"));assert.equal(bins.entries.length,2);assert.equal(bins.entries[0].price,500);assert.throws(()=>coflBins({},"HYPERION"));

const soldBase={uuid:"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",tag:"HYPERION",bin:true,itemName:"Hyperion",highestBidAmount:1000,count:1,end:"2026-12-07T01:00:00Z",start:"2026-12-07T00:00:00Z"};
const soldNow=Date.parse("2026-12-07T02:00:00Z");
const sold=coflSold([soldBase,{...soldBase,uuid:"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",highestBidAmount:2000,end:"2026-12-07T01:30:00Z"},{...soldBase,uuid:"cccccccccccccccccccccccccccccccc",highestBidAmount:0},{...soldBase,uuid:"dddddddddddddddddddddddddddddddd",bin:false},soldBase],"HYPERION",soldNow);
assert.equal(sold.entries.length,2);assert.equal(sold.entries[0].price,2000);const ss=saleSampleStats(sold.entries);assert.equal(ss.median,1500);assert.equal(ss.gapMinutes,30);assert.equal(ss.medianDuration,75);assert.equal(saleSampleStats([]).mean,null);assert.equal(saleSampleStats([{...sold.entries[0],count:2}]).n,0);
assert.deepEqual(ahProfit({buy:"100",sell:"150",fee:"2",extra:"5"}),{fees:3,net:42,roi:40});assert.throws(()=>ahProfit({buy:"100",sell:"150",fee:"",extra:"5"}));

for(const minutes of [1,2,5,15,30,60,120,240,1440]){const r=sessionRoutine(minutes);assert.equal(r.start+r.plan+r.work+r.end,minutes);assert.ok(r.work>=0);}assert.throws(()=>sessionRoutine(0));

const profileExample={format:"road50b-profile-v1",player:"Its_Burak55",profile:"Apple",source:"Ingame",observedAt:"2026-12-07T10:00:00Z",metrics:{combat:51,mining:null}};
const existingProfile={metrics:{combat:50,mining:40},asOf:"2026-12-06T10:00:00Z"};
const imported=profileImport(profileExample,existingProfile,Date.parse("2026-12-07T11:00:00Z"));assert.equal(imported.metrics.combat,51);assert.equal(imported.metrics.mining,40);assert.equal(imported.metricSources.mining.asOf,existingProfile.asOf);assert.equal(imported.changes.length,1);assert.throws(()=>profileImport(profileExample,{...existingProfile,asOf:"2026-12-07T10:30:00Z"},Date.parse("2026-12-07T11:00:00Z")));assert.throws(()=>profileImport({...profileExample,profile:"Other"},existingProfile,Date.parse("2026-12-07T11:00:00Z")));
const nowIcs=Date.parse("2026-12-07T10:00:00Z");const ics=calendarChecks([{id:"a",title:"Test, Forge; Kontrolle\nBEGIN:VEVENT",waitUntil:nowIcs+60000}],[],nowIcs);assert.equal(ics.count,1);assert.ok(ics.text.includes("DTSTART:20261207T100100Z"));assert.ok(ics.text.includes("Test\\, Forge\\; Kontrolle\\nBEGIN:VEVENT"));assert.ok(ics.text.includes("BEGIN:VALARM"));assert.throws(()=>calendarChecks([],[],nowIcs));

const onlyImported=profileImport(profileExample,{},Date.parse("2026-12-07T11:00:00Z"));
const importedAccountBackup={...recovery,data:{...empty,settings:[{id:"account",metrics:onlyImported.metrics,metricSources:onlyImported.metricSources}]}};
assert.equal(recoveryPlan(importedAccountBackup,empty,"test-only").entries.length,1);
assert.throws(()=>recoveryPlan({...importedAccountBackup,data:{...empty,settings:[{id:"account",metrics:onlyImported.metrics}]}},empty,"test-only"));
assert.throws(()=>recoveryPlan({...importedAccountBackup,data:{...empty,settings:[{id:"account",metrics:onlyImported.metrics,metricSources:{combat:{source:"unknown",asOf:"bad"}}}]}},empty,"test-only"));

assert.equal(SESSION_STEPS.length,10);assert.ok(SESSION_STEPS.every(s=>s.instructions.length>=3&&s.check&&s.page));assert.equal(guidedProgress(10),10);assert.equal(guidedProgress(11),0);assert.equal(guidedProgress(-1),0);

assert.deepEqual(parsePlan("Strategiebericht\n\n"+'\x60\x60\x60json\n'+JSON.stringify(p)+'\n\x60\x60\x60\nEnde',p.date),validatePlan(p,p.date));
assert.throws(()=>parsePlan("Nur ein Bericht ohne JSON",p.date),/unvollständig/);
assert.throws(()=>parsePlan(('\x60\x60\x60json\n'+JSON.stringify(p)+'\n\x60\x60\x60\n').repeat(2),p.date));
assert.match(prompt(0,"Kontext","",d),/ausschließlich/);
