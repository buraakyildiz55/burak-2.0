'use strict';
const assert=require('node:assert/strict'),R=require('../work-research.js');
(async()=>{
 const fixture={query:{pages:[{pageid:123,lastrevid:456,title:'Begriff',extract:'Text',touched:'2026-12-01T10:00:00Z',index:1},{pageid:5,title:'Leer',extract:''}]}};
 const rows=R.parse(fixture,'2026-12-01');assert.equal(rows.length,1);assert.equal(rows[0].url,'https://de.wikipedia.org/w/index.php?oldid=456');
 const result=await R.search('Arbeitsrecht',async(url,options)=>{const u=new URL(url);assert.equal(u.origin,'https://de.wikipedia.org');assert.equal(u.searchParams.get('gsrsearch'),'Arbeitsrecht');assert.equal(options.credentials,'omit');return {ok:true,json:async()=>fixture};});assert.equal(result[0].title,'Begriff');
 await assert.rejects(R.search('',async()=>{}),/Suchbegriff/);await assert.rejects(R.search('Test',async()=>({ok:false})),/nicht verfügbar/);
 console.log('Research adapter: source/version links, privacy and error handling passed (mocked network).');
})().catch(err=>{console.error(err);process.exitCode=1;});
