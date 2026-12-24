// Maintainer-run regression preparation for the current five-game UI.
// NOT executed by the agent during the UX update: agent browser actions use CUA.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
let pw;
try{pw=await import('playwright');}catch{pw=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE??path.join(process.env.USERPROFILE??'','.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs')).href);}
const baseURL=process.env.QA_BASE_URL??'http://127.0.0.1:5173';
const browser=await pw.chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const results=[];await fs.mkdir('.scratch',{recursive:true});
async function saved(page){
 await page.locator('.save-badge').filter({hasText:'Đã lưu trên thiết bị'}).waitFor();
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const open=indexedDB.open('little-english-workspace',1);open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{const db=open.result,tx=db.transaction('workspaces','readonly'),read=tx.objectStore('workspaces').get('active');let value;read.onsuccess=()=>{value=read.result;};tx.oncomplete=()=>{db.close();resolve(value?.workspace);};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error);};};
 }));
}
async function scenario(name,run){
 const context=await browser.newContext({viewport:{width:1366,height:900}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await page.goto(baseURL,{waitUntil:'networkidle'});await page.getByRole('button',{name:/Lật thẻ khám phá/}).waitFor();await saved(page);await run(page);assert.deepEqual(errors,[]);results.push({name,status:'passed'});}
 catch(error){results.push({name,status:'failed',error:error.message});await page.screenshot({path:'.scratch/qa-game-failed-'+results.length+'.png',fullPage:true}).catch(()=>{});}
 finally{console.log(JSON.stringify(results.at(-1)));await context.close();}
}
async function start(page,title,configure){
 await page.getByRole('button',{name:new RegExp(title)}).click();await page.locator('.game-setup').waitFor();
 if(configure)await configure();
 await page.getByRole('button',{name:/Bắt đầu chơi/}).click();await page.locator('.kid-game').waitFor();
}
await scenario('flashcard keyboard flip and self-report',async page=>{
 await start(page,'Lật thẻ khám phá');const card=page.getByRole('button',{name:'Lật thẻ',exact:true});
 await card.focus();await page.keyboard.press('Enter');assert.equal(await card.getAttribute('aria-pressed'),'true');
 await page.locator('.pronunciation summary').click();assert.match(await page.locator('.pronunciation').innerText(),/UK.*US/s);
 await page.getByRole('button',{name:/Đã nhớ.*Tiếp/}).click();const w=await saved(page);
 assert.equal(w.progress.attempts.length,1);assert.equal(w.progress.attempts[0].responseMode,'self-report');assert.equal(w.progress.attempts[0].assisted,true);
});
await scenario('spelling feedback and double-submit guard',async page=>{
 const before=await saved(page);await start(page,'Nhìn hình, viết chữ',()=>page.getByLabel('Mức độ khó',{exact:true}).selectOption('5'));
 const src=await page.locator('.spelling-image').getAttribute('src'),item=before.items.find(i=>i.image===src);assert.ok(item);
 await page.getByLabel('Đáp án',{exact:true}).fill('incorrect-word');await page.getByRole('button',{name:/Kiểm tra/}).click();
 assert.match(await page.locator('.game-feedback').innerText(),/Thử lại/);
 await page.getByRole('button',{name:/Gợi ý/}).click();await page.getByLabel('Đáp án',{exact:true}).fill(item.term);
 await page.getByRole('button',{name:/Kiểm tra/}).dblclick();const w=await saved(page),a=w.progress.attempts;
 assert.equal(a.length,2);assert.equal(a.filter(e=>e.correct).length,1);assert.equal(a[1].firstTry,false);
 await page.getByLabel('Chọn hồ sơ',{exact:true}).selectOption(before.learners[1].id);
 assert.equal((await saved(page)).progress.attempts.filter(e=>e.learnerId===before.learners[1].id).length,0);
});
await scenario('matching retry evidence',async page=>{
 const before=await saved(page);await start(page,'Tìm đúng bạn');const term=(await page.locator('.target-word').innerText()).trim();
 const item=before.items.find(i=>i.term===term),buttons=page.locator('.picture-choices button');assert.ok(item);
 const sources=await buttons.locator('img').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('src')));
 const good=sources.indexOf(item.image),bad=sources.findIndex(s=>s!==item.image);assert.ok(good>=0&&bad>=0);
 await buttons.nth(bad).click();await buttons.nth(good).click();const a=(await saved(page)).progress.attempts;
 assert.equal(a.length,2);assert.equal(a[0].correct,false);assert.equal(a[1].correct,true);assert.equal(a[1].firstTry,false);
});
await scenario('arrangement repeated tokens and durable one-time reward',async page=>{
 const before=await saved(page);await start(page,'Xếp chữ thành từ');
 const src=await page.locator('.question-picture').getAttribute('src'),item=before.items.find(i=>i.image===src);assert.ok(item);
 const tokens=/\s/.test(item.term)?item.term.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu):item.term.match(/[\p{L}\p{N}]/gu);
 for(const token of tokens)await page.locator('.token-bank button:enabled').filter({hasText:new RegExp('^'+token.replace(/[.*+?^$()|[\]\\]/g,'\\$&')+'$')}).first().click();
 await page.getByRole('button',{name:/Kiểm tra/}).dblclick();await page.getByRole('button',{name:/Tiếp nào/}).click();
 for(let i=0;i<4;i++)await page.getByRole('button',{name:/Ôn lại sau/}).click();
 await page.locator('.game-finished').waitFor();let w=await saved(page);
 assert.deepEqual(w.progress.states,before.progress.states);assert.equal(w.progress.attempts.length-before.progress.attempts.length,5);assert.equal(w.progress.completedSessions.length,1);
 await page.reload();w=await saved(page);assert.equal(w.progress.completedSessions.length,1);assert.deepEqual(w.progress.states,before.progress.states);
});
await scenario('memory same-card guard and mismatch lock',async page=>{
 const before=await saved(page);await start(page,'Lật cặp bí mật');const cards=page.locator('.memory-card');assert.equal(await cards.count(),6);
 await cards.first().dblclick();assert.equal(await page.locator('.memory-card.is-open').count(),1);
 await cards.nth(1).click();
 if(await page.getByRole('button',{name:/Đã xem xong/}).count()){
  for(let i=0;i<6;i++)assert.equal(await cards.nth(i).isDisabled(),true);
  await page.getByRole('button',{name:/Đã xem xong/}).click();assert.equal(await page.locator('.memory-card.is-open').count(),0);
 }else assert.match(await page.locator('.memory-count').innerText(),/1\s*\/\s*3/);
 assert.deepEqual((await saved(page)).progress.states,before.progress.states);
});
await scenario('custom vocabulary archive persists',async page=>{
 await page.getByRole('button',{name:'Bộ từ vựng',exact:true}).click();await page.getByRole('button',{name:/Thêm từ mới/}).click();
 await page.locator('input[name=term]').fill('qa-test-word');await page.locator('input[name=meaningVi]').fill('nghĩa kiểm thử');
 await page.getByRole('button',{name:/Lưu từ vựng/}).click();await page.locator('.vocab-card').filter({hasText:'qa-test-word'}).getByRole('button',{name:'Ẩn từ',exact:true}).click();
 await saved(page);await page.reload();assert.equal((await saved(page)).items.find(i=>i.term==='qa-test-word').archived,true);
});
await scenario('responsive board retains an open card',async page=>{
 await start(page,'Lật cặp bí mật');await page.locator('.memory-card').first().click();
 for(const width of [360,768,1366]){
  await page.setViewportSize({width,height:900});
  const b=await page.evaluate(()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(b.scroll<=b.client,JSON.stringify(b));assert.equal(await page.locator('.memory-card.is-open').count(),1);
 }
});
await browser.close();
console.log(JSON.stringify({baseURL,results,passed:results.filter(r=>r.status==='passed').length,failed:results.filter(r=>r.status==='failed').length},null,2));
process.exitCode=results.some(r=>r.status==='failed')?1:0;

