'use strict';
// Browser regression: node tests/browser.test.cjs (Playwright installed, Chromium available).
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const base='760895ad90296b7ad05f5eb6621e4f3a5fd56814';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
(async()=>{
 let release='old',browser,server;
 const legacy=new Map();
 for(const file of ['index.html','app.js','style.css','sw.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png']){
  legacy.set(file,execFileSync('git',['show',base+':'+file],{cwd:root}));
 }
 try{
  server=http.createServer((req,res)=>{
   const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
   if(!/^[a-zA-Z0-9_./-]+$/.test(file)||file.includes('..')){res.writeHead(404).end();return;}
   try{const data=release==='old'?legacy.get(file):fs.readFileSync(path.join(root,file));if(!data)throw Error('missing');res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}
   catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'de-DE'});
  const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const waitText=async text=>p.locator('#main').getByText(text,{exact:true}).first().waitFor();
  await p.goto(url);await waitText('Mein Tag');
  await p.getByRole('button',{name:'+ Aufgabe',exact:true}).click();
  await p.locator('[name=title]').fill('Alte Aufgabe');
  await p.locator('[name=time]').fill('08:00');
  await p.locator('[name=duration]').fill('45');
  await p.getByRole('button',{name:'Speichern',exact:true}).click();
  await p.locator('.task-name').filter({hasText:'Alte Aufgabe'}).waitFor();
  await p.getByRole('button',{name:'Erledigen',exact:true}).click();await p.locator('.task.done').waitFor();
  await p.locator('nav button[data-page=goals]').click();
  await p.getByRole('button',{name:'+ Notiz',exact:true}).click();
  await p.locator('[name=title]').fill('Alte Notiz');await p.locator('[name=body]').fill('Notizinhalt');
  await p.getByRole('button',{name:'Speichern',exact:true}).click();await p.getByRole('heading',{name:'Alte Notiz',exact:true}).waitFor();
  await p.locator('#settings').click();await p.locator('#theme').selectOption('light');
  await p.waitForFunction(()=>document.documentElement.dataset.theme==='light');
  await p.evaluate(()=>navigator.serviceWorker.ready);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  release='new';
  await p.locator('#check-update').click();
  await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,{},{timeout:20000});
  await p.locator('#apply-update').waitFor();
  p.once('dialog',d=>d.accept());
  await p.locator('#apply-update').click();
  await p.locator('.p-week-grid').waitFor({timeout:20000});
  await waitText('Alte Aufgabe');assert.equal(await p.locator('.p-done').count(),1);
  assert.equal(await p.locator('html').getAttribute('data-theme'),'light');
  await p.locator('nav button[data-page=goals]').click();await waitText('Notizinhalt');
  await p.locator('nav button[data-page=today]').click();
  await p.locator('.p-add').click();await p.locator('[name=title]').fill('Neue Aufgabe');
  await p.locator('[name=time]').fill('09:00');
  await p.locator('#fields summary').click();await p.locator('[name=duration]').fill('30');
  await p.locator('[name=categoryId]').selectOption('study');
  await p.locator('[name=subtasks]').fill('Teil 1\nTeil 2');await p.locator('[name=reminders]').fill('10');
  await p.getByRole('button',{name:'Speichern',exact:true}).click();await waitText('Neue Aufgabe');
  await p.locator('.p-task-text').filter({has:p.getByText('Neue Aufgabe',{exact:true})}).click();await p.locator('[name=subdone]').first().check();
  await p.getByRole('button',{name:'Speichern',exact:true}).click();await p.locator('.p-task-text').filter({has:p.getByText('Neue Aufgabe',{exact:true})}).getByText(/1\/2/).waitFor();
  await p.locator('.p-tools [data-p=month]').click();assert.equal(await p.locator('.p-month-grid button').count(),42);
  await p.locator('.p-tools [data-p=inbox]').click();await p.locator('.p-add').click();await p.locator('[name=title]').fill('Ungeplant');
  await p.getByRole('button',{name:'Speichern',exact:true}).click();await waitText('Ungeplant');
  await p.locator('nav button[data-page=today]').click();
  await p.locator('#settings').click();await p.getByText('0.3.0',{exact:true}).waitFor();
  const backup=await p.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('burak2',1);req.onsuccess=()=>{const db=req.result;const get=db.transaction('app').objectStore('app').get('state');get.onsuccess=()=>{resolve(get.result);db.close();};get.onerror=()=>reject(get.error);};req.onerror=()=>reject(req.error);}));
  assert.equal(backup.version,2);assert.equal(backup.tasks.find(t=>t.title==='Alte Aufgabe').done,true);
  assert.equal(backup.notes[0].body,'Notizinhalt');assert.equal(backup.tasks.find(t=>t.title==='Ungeplant').date,null);
  await context.setOffline(true);await p.reload();await p.locator('.p-week-grid').waitFor();await waitText('Alte Aufgabe');await waitText('Neue Aufgabe');
  await p.locator('.p-add').click();await p.locator('[name=title]').fill('Offline Aufgabe');await p.getByRole('button',{name:'Speichern',exact:true}).click();await waitText('Offline Aufgabe');
  await p.reload();await waitText('Offline Aufgabe');assert.deepEqual(errors,[]);
  console.log('Browser upgrade, persisted data, notes, theme, task editor, calendar, inbox, offline reload and offline save passed.');
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
