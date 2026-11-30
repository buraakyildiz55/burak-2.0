// Isolated browser smoke test. Never touches the installed production app.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root=path.resolve(__dirname,'..');
const old=process.env.LEGACY_DIR;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
(async()=>{
 if(!old)throw Error('LEGACY_DIR required');
 for(const engine of [chromium,webkit]){
  let dir=old, browser, networkBlocked=false;
  const server=http.createServer((req,res)=>{
   if(networkBlocked){req.socket.destroy();return;}
   const pathname=new URL(req.url,'http://localhost').pathname;
   const file=path.resolve(dir,'.'+(pathname==='/'?'/index.html':pathname));
   if(!file.startsWith(path.resolve(dir)+path.sep)){res.writeHead(403).end();return;}
   fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);});
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
   browser=await engine.launch({headless:true});
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:engine===webkit,hasTouch:true,acceptDownloads:true});
   const page=await context.newPage();
   page.on('dialog',d=>d.accept());
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const url='http://127.0.0.1:'+server.address().port+'/';
   await page.goto(url);
   await page.locator('[data-action=add-task]').click();
   await page.locator('#title').fill('QA Altaufgabe');
   await page.locator('#time').fill('07:00');
   await page.locator('#duration').fill('45');
   await page.locator('#editor button[type=submit]').click();
   await page.locator('.task-name').filter({hasText:'QA Altaufgabe'}).waitFor();
   await page.locator('[data-action=toggle]').click();
   await page.locator('[data-page=goals]').click();
   await page.locator('[data-action=add-note]').click();
   await page.locator('#title').fill('QA Altnotiz');
   await page.locator('#body').fill('Daten bleiben erhalten');
   await page.locator('#editor button[type=submit]').click();
   await page.getByText('Daten bleiben erhalten',{exact:true}).waitFor();
   await page.locator('#settings').click();
   await page.locator('#theme').selectOption('light');
   await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
   await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   dir=root;
   await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
   await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,{},{timeout:30000});
   await page.locator('#apply-update').click();
   await page.locator('.p-week-grid').waitFor({timeout:30000});
   await page.getByText('QA Altaufgabe',{exact:true}).waitFor();
   assert.equal(await page.locator('.p-task.p-done').count(),1);
   assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
   await page.locator('[data-page=goals]').click();
   await page.getByText('Daten bleiben erhalten',{exact:true}).waitFor();
   await page.locator('[data-page=today]').click();
   await page.locator('[data-p=add]').click();
   await page.locator('[name=title]').fill('QA Neue Aufgabe');
   await page.locator('[name=time]').fill('08:00');
   await page.locator('#editor button[type=submit]').click();
   await page.locator('#main').getByText('QA Neue Aufgabe',{exact:true}).waitFor();
   await page.locator('#settings').click();
   await page.locator('[data-action=export-legacy]').click();
   // Verify the exact old data snapshot was saved by the migration.
   const backup=await page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('burak2',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result;const get=db.transaction('app').objectStore('app').get('pre-v0.3.0');get.onsuccess=()=>{db.close();resolve(get.result);};get.onerror=()=>reject(get.error);};}));
   assert.equal(backup.version,1);assert.equal(backup.notes[0].body,'Daten bleiben erhalten');assert.equal(backup.tasks[0].done,true);
   // Verify cached navigation with an unreachable origin; Chromium also uses offline emulation.
   // WebKit's offline emulation previously failed with an internal navigation error.
   const cacheState=await page.evaluate(async()=>({controlled:!!navigator.serviceWorker.controller,keys:await caches.keys()}));
   assert(cacheState.controlled);assert(cacheState.keys.includes('burak2-shell-v0.3.0'));
   networkBlocked=true;
   if(engine===chromium)await context.setOffline(true);
   assert.equal(await page.evaluate(async()=>{try{await fetch('./qa-uncached-probe?nonce='+Date.now(),{cache:'no-store'});return false;}catch{return true;}}),true);
   console.log(engine.name()+': network probe failed as required; testing cached navigation');
   await page.reload();
   await page.locator('#main').getByText('QA Neue Aufgabe',{exact:true}).waitFor();
   await page.getByText('QA Altaufgabe',{exact:true}).waitFor();
   await page.locator('[data-p=add]').click();
   await page.locator('[name=title]').fill('QA Offline');
   await page.locator('#editor button[type=submit]').click();
   await page.locator('#main').getByText('QA Offline',{exact:true}).waitFor();
   await page.reload();
   await page.locator('#main').getByText('QA Offline',{exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   console.log(engine.name()+': migration, update, persistence, offline and UI smoke passed');
  }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
