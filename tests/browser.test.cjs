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
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'de-DE'});
  const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  // One persistent dialog handler avoids multiple listeners racing to accept a prompt.
  const dialogs=[];let expectedDialog=null;
  p.on('dialog',async d=>{
   const expected=expectedDialog;expectedDialog=null;
   const message=d.message();dialogs.push(message);
   try{
    if(!expected||!message.includes(expected.text)){errors.push('Unexpected dialog: '+message);await d.dismiss();return;}
    if(expected.accept)await d.accept();else await d.dismiss();
   }catch(e){errors.push('Dialog handling: '+e.message);}
  });
  const expectDialog=(text,accept=true)=>{assert.equal(expectedDialog,null);expectedDialog={text,accept};};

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
  // The pinned V0.2 legacy app installs updates without a confirmation dialog.
  await p.locator('#apply-update').click();
  await p.locator('.p-today-screen').waitFor({timeout:20000});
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
  // v0.4.0: only unfinished tasks cause the overlap warning.
  await p.locator('.p-add').click();await p.locator('[name=title]').fill('Konflikttest');
  await p.locator('[name=time]').fill('09:05');await p.locator('#fields summary').click();await p.locator('[name=duration]').fill('15');
  await p.getByRole('button',{name:'Speichern',exact:true}).click();
  const conflict=p.locator('.p-task').filter({has:p.getByText('Konflikttest',{exact:true})});
  await conflict.waitFor();await p.locator('.p-conflict').waitFor();assert.equal(await p.locator('.p-task-conflict').count(),2);assert.match(await p.locator('.p-conflict').innerText(),/09:05 – 09:20/);
  await conflict.getByRole('button',{name:'Erledigen',exact:true}).click();await p.locator('.p-conflict').waitFor({state:'detached'});assert.equal(await p.locator('.p-task-conflict').count(),0);
  await conflict.getByRole('button',{name:'Als offen markieren',exact:true}).click();await p.locator('.p-conflict').waitFor();
  // Drag the task to the completed 08:00 task block and verify preview + saved time.
  const destination=p.locator('.p-task').filter({has:p.getByText('Alte Aufgabe',{exact:true})});
  // Keep the real mobile viewport and ensure the drag starts on the actual handle.
  const dragHandle=conflict.locator('.p-drag');
  await dragHandle.scrollIntoViewIfNeeded();
  await dragHandle.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
  await dragHandle.click({trial:true});
  const handle=await dragHandle.boundingBox();assert.ok(handle);
  const sx=handle.x+handle.width/2,sy=handle.y+handle.height/2;
  assert.equal(await dragHandle.evaluate((el,{x,y})=>el.contains(document.elementFromPoint(x,y)),{x:sx,y:sy}),true,'drag start must hit the handle');
  await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(sx-20,sy,{steps:4});
  await p.locator('.p-drag-preview').waitFor();
  // Scroll without releasing the pointer, then measure the target at its actual position.
  await destination.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
  const target=await destination.boundingBox();assert.ok(target);
  const tx=target.x+12,ty=target.y+2;
  assert.equal(await destination.evaluate((el,{x,y})=>el.contains(document.elementFromPoint(x,y)),{x:tx,y:ty}),true,'drop must hit the target');
  await p.mouse.move(tx,ty,{steps:10});
  await p.locator('.p-drag-preview').waitFor();
  assert.match(await p.locator('.p-drag-preview').innerText(),/08:00/);
  await p.mouse.up();await p.locator('.p-drag-preview').waitFor({state:'detached'});
  await conflict.locator('.p-time').getByText('08:00',{exact:false}).first().waitFor();
  await p.locator('.p-conflict').waitFor({state:'detached'});
  // Batch shift one task; fixed and completed tasks remain unchanged. Then undo.
  await p.locator('.p-today-screen [data-p=replan]').click();
  const rp=p.locator('.p-replan-row');assert.equal(await rp.count(),2);
  await rp.filter({hasText:'Konflikttest'}).locator('[name=rp-pick]').uncheck();
  await p.locator('#p-shift-apply').click();await p.locator('#p-preview-plan').click();
  assert.match(await p.locator('#p-plan-preview').innerText(),/09:30/);
  await p.getByRole('button',{name:'Speichern',exact:true}).click();
  const newTask=p.locator('.p-task').filter({has:p.getByText('Neue Aufgabe',{exact:true})});
  await newTask.locator('.p-time').getByText('09:30',{exact:false}).first().waitFor();
  await conflict.locator('.p-time').getByText('08:00',{exact:false}).first().waitFor();
  expectDialog('Letzte Umplanung rückgängig');await p.locator('[data-p=undo-plan]').click();
  await newTask.locator('.p-time').getByText('09:00',{exact:false}).first().waitFor();
  // Save-and-export uses the saved data. Dismiss native launch prompt in Chromium.
  await p.locator('.p-add').click();await p.locator('[name=title]').fill('Apple Test');
  await p.locator('[name=time]').fill('12:00');
  expectDialog('Kurzbefehle öffnen',false);
  await p.locator('#p-save-apple').click();await waitText('Apple Test');assert.ok(dialogs.some(message=>message.includes('Kurzbefehle öffnen')));assert.equal(expectedDialog,null);
  await p.locator('nav button[data-page=goals]').click();
  await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:url});
  await p.locator('[data-action=copy-note]').click();await p.getByText('Notiz kopiert',{exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'Notizinhalt');
  await p.locator('nav button[data-page=today]').click();
  await p.locator('nav button[data-page=plan]').click();await p.locator('.p-plan-screen .p-menu').waitFor();assert.equal(await p.locator('.p-month-grid button').count(),42);
  await p.locator('.p-menu [data-p=inbox]').click();await p.locator('.p-add').click();await p.locator('[name=title]').fill('Ungeplant');
  await p.getByRole('button',{name:'Speichern',exact:true}).click();await waitText('Ungeplant');
  await p.locator('nav button[data-page=today]').click();
  await p.locator('#settings').click();await p.getByText('0.5.0-dev.9',{exact:true}).waitFor();
  const backup=await p.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('burak2',1);req.onsuccess=()=>{const db=req.result;const get=db.transaction('app').objectStore('app').get('state');get.onsuccess=()=>{resolve(get.result);db.close();};get.onerror=()=>reject(get.error);};req.onerror=()=>reject(req.error);}));
  assert.equal(backup.version,2);assert.equal(backup.tasks.find(t=>t.title==='Alte Aufgabe').done,true);
  assert.equal(backup.notes[0].body,'Notizinhalt');assert.equal(backup.tasks.find(t=>t.title==='Ungeplant').date,null);
  await context.setOffline(true);await p.reload();await p.locator('.p-today-screen').waitFor();await waitText('Alte Aufgabe');await waitText('Neue Aufgabe');
  await p.locator('.p-add').click();await p.locator('[name=title]').fill('Offline Aufgabe');await p.getByRole('button',{name:'Speichern',exact:true}).click();await waitText('Offline Aufgabe');
  await p.reload();await waitText('Offline Aufgabe');assert.deepEqual(errors,[]);

  // Real browser file catalog, offline persistence and cross-exam deduplication.
  await p.locator('nav button[data-page=work]').click();
  async function createExam(title){
   await p.locator('[data-work=new]').click();
   await p.locator('#fields [name=title]').fill(title);
   await p.locator('#fields [name=subject]').fill('Metalltechnik');
   await p.locator('#fields [name=date]').fill('2027-01-15');
   await p.getByRole('button',{name:'Speichern',exact:true}).click();
   await p.locator('[data-work=materials]').click();await p.locator('#work-upload').waitFor();
  }
  const fixture={name:'Arbeitsblatt.txt',mimeType:'text/plain',buffer:Buffer.from('abc')};
  const imageFixture={name:'Foto.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')};
  await createExam('Dateiprüfung A');
  await p.locator('#work-upload').setInputFiles([fixture,imageFixture]);
  await p.locator('#work-files-panel').getByRole('heading',{name:'Arbeitsblatt.txt',exact:true}).waitFor();
  await p.locator('#work-files-panel').getByRole('heading',{name:'Foto.png',exact:true}).waitFor();
  await p.locator('#work-upload').setInputFiles(fixture);
  await p.getByText('0 neu, 0 verknüpft, 1 Duplikate.',{exact:true}).waitFor();
  await p.locator('[data-work=exam]').click();await p.locator('[data-work=home]').click();await createExam('Dateiprüfung B');
  await p.locator('#work-upload').setInputFiles(fixture);
  await p.locator('#work-files-panel').getByText('Auch in anderer Prüfung verwendet',{exact:false}).waitFor();
  const catalog=()=>p.evaluate(async()=>{const snap=await WorkFiles.snapshot(db);return snap.rows.map(r=>({hash:r.hash,size:r.blob.size,refs:r.refs.length}));});
  let rows=await catalog();assert.equal(rows.length,2);assert.equal(rows.find(r=>r.size===3).refs,2);
  expectDialog('Datei aus dieser Prüfung entfernen');await p.locator('[data-work=file-delete]').click();
  await p.locator('#work-files-panel').getByText('Keine Originaldateien.',{exact:true}).waitFor();
  rows=await catalog();assert.equal(rows.length,2);assert.equal(rows.find(r=>r.size===3).refs,1);
  await p.locator('[data-work=exam]').click();await p.locator('[data-work=home]').click();await p.locator('.card').filter({has:p.getByRole('heading',{name:'Dateiprüfung A',exact:true})}).locator('[data-work=open]').click();await p.locator('[data-work=materials]').click();
  await p.locator('#work-files-panel').getByRole('heading',{name:'Arbeitsblatt.txt',exact:true}).waitFor();
  await p.locator('[data-work=file-clean]').click();await p.locator('#fields [name=remove]').first().check();expectDialog('Ausgewählte Originaldateien endgültig');await p.getByRole('button',{name:'Speichern',exact:true}).click();
  await p.locator('#work-files-panel').getByRole('heading',{name:'Arbeitsblatt.txt',exact:true}).waitFor({state:'detached'});assert.equal((await catalog()).length,1);
  await p.reload();await p.locator('nav button[data-page=work]').click();await p.locator('.card').filter({has:p.getByRole('heading',{name:'Dateiprüfung A',exact:true})}).locator('[data-work=open]').click();await p.locator('[data-work=materials]').click();await p.locator('#work-files-panel').getByRole('heading',{name:'Foto.png',exact:true}).waitFor();
  assert.equal((await catalog()).length,1);assert.deepEqual(errors,[]);
  console.log('File import, cross-exam deduplication, cleanup and offline persistence passed.');

  // Import a local learning package; prove objective feedback and resume from a persisted draft.
  await p.locator('[data-work=exam]').click();await p.locator('[data-work=advanced]').click();await p.locator('[data-work=package]').click();
  const pack={format:'burak-learning-v1',topics:['Rechnen'],items:[{kind:'choice',title:'Auswahltest',answer:'Zwei ist richtig',options:['Eins','Zwei'],keys:[1],topic:'Rechnen'},{kind:'numeric',title:'Rechentest',answer:'1,5',number:1.5,tolerance:0,topic:'Rechnen'}]};
  await p.locator('#fields [name=json]').fill(JSON.stringify(pack));
  await p.getByRole('button',{name:'Speichern',exact:true}).click();
  await p.getByRole('heading',{name:'Auswahltest',exact:true}).waitFor();
  await p.locator('#work-phase').selectOption('learn');
  await p.locator('[data-work=start]').click();
  await p.locator('[name=work-choice][value="1"]').check();await p.locator('[data-work=submit-objective]').click();
  await p.getByRole('heading',{name:'Richtig beantwortet',exact:true}).waitFor();
  await p.locator('[data-work=next-feedback]').click();
  await p.locator('#work-answer').fill('1,5');
  await p.evaluate(()=>queue);
  await p.reload();await p.locator('nav button[data-page=work]').click();
  await p.locator('.card').filter({has:p.getByRole('heading',{name:'Dateiprüfung A',exact:true})}).locator('[data-work=open]').click();
  await p.locator('[data-work=resume]').click();
  assert.equal(await p.locator('#work-answer').inputValue(),'1,5');
  await p.locator('[data-work=submit-objective]').click();await p.getByRole('heading',{name:'Richtig beantwortet',exact:true}).waitFor();
  await p.locator('[data-work=next-feedback]').click();await p.getByRole('heading',{name:'Auswertung',exact:true}).waitFor();
  assert.match(await p.locator('#main').innerText(),/2 von 2 richtig/);assert.deepEqual(errors,[]);
  console.log('Learning package, answer grading and persisted draft passed.');

  await p.locator('[data-work=exam]').click();await p.locator('[data-work=advanced]').click();await p.locator('[data-work=exam-ai]').click();
  await p.getByRole('heading',{name:'BURAK AI',exact:true}).waitFor();
  assert.match(await p.locator('#ai-status').innerText(),/Offline|nicht eingerichtet/);
  await p.locator('#ai-prompt').fill('Testfrage ohne Einrichtung');
  await p.locator('[data-ai=send]').click();await p.getByText('KI zuerst einrichten',{exact:true}).first().waitFor();
  await p.locator('[data-work=exam]').click();await p.locator('[data-work=home]').click();await p.getByText('Bibliothek und Verwaltung',{exact:true}).click();await p.locator('[data-work=ai]').click();
  await p.getByText('Allgemeiner Lernchat',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Disconnected AI interface and general/exam scope passed.');



  console.log('Browser upgrade, persisted data, notes, theme, task editor, calendar, inbox, offline reload and offline save passed.');
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));}
})().then(()=>require('./work-upgrade.test.cjs')()).catch(e=>{console.error(e);process.exitCode=1;});
