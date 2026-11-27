'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const client=fs.readFileSync('js/api-client.js','utf8'),app=fs.readFileSync('js/app.js','utf8');
const OWNER='a'.repeat(32),OTHER='b'.repeat(32),endpoint='/.netlify/functions/subscription-api';
const row={id:'sub-test12345',name:'Spotify',category:'음악',amount:11900,cycle:'monthly',nextDate:'2026-11-30',source:'user',memo:'private note',reminder:'yes'};
const flush=()=>new Promise(r=>setImmediate(r));
function storage(){const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),data};}
function context({page='subscriptions',local=storage(),session=storage(),offline=false}={}){
  if(!local.getItem('subscription-notebook-owner-v1'))local.setItem('subscription-notebook-owner-v1',OWNER);
  const calls=[],pending=[],elements={};let now=Date.parse('2026-11-27T04:00:00Z');
  class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
  function element(){return {textContent:'',innerHTML:'',value:'',hidden:false,disabled:false,classList:{toggle(){},add(){},remove(){}},addEventListener(){}};}
  for(const id of ['subscription-rows','search-input','list-count','migration-tools','import-local','monthly-spend','active-count','due-count','hero-next-date','hero-next-name','hero-next-detail','upcoming-list','dashboard-subscription-rows'])elements[id]=element();
  const span=element(),button=element(),banner=element();banner.querySelector=x=>x==='span'?span:button;elements['connection-progress']=banner;
  const ctx=vm.createContext({Date:Clock,Intl,AbortSignal,localStorage:local,sessionStorage:session,location:{reload(){}},document:{body:{getAttribute:()=>page},getElementById:id=>elements[id]||null,querySelectorAll:()=>[]},console:{error(){}},fetch:async(u,o)=>new Promise((resolve,reject)=>{calls.push(JSON.parse(o.body));pending.push({resolve,reject});})});ctx.window=ctx;ctx.SUBSCRIPTION_API_URL=offline?'':endpoint;
  vm.runInContext(client,ctx);return {ctx,calls,pending,local,session,span,banner,e:id=>elements[id],advance:n=>{now+=n;},start:()=>vm.runInContext(app,ctx),reply:(data={success:true,data:[row]})=>pending.shift().resolve({ok:true,json:async()=>data}),fail:()=>pending.shift().reject(Error('offline'))};
}
(async()=>{
  // Fresh navigation: exactly one read, no misleading zero, no legacy local preview.
  const a=context();a.local.setItem('subscription-notebook-v1',JSON.stringify([{...row,name:'LEGACY'}]));a.start();
  assert.deepEqual(a.calls.map(x=>x.action),['read']);assert.equal(a.e('list-count').textContent,'—');assert.doesNotMatch(a.e('subscription-rows').innerHTML,/LEGACY/);assert.equal(a.banner.hidden,false);
  a.reply();await flush();assert.match(a.e('subscription-rows').innerHTML,/Spotify/);assert.match(a.e('subscription-rows').innerHTML,/data-delete/);assert.equal(a.banner.hidden,true);
  const cached=a.ctx.SubscriptionNoteCache.read(OWNER);assert.equal(cached.data.length,1);assert.equal(cached.data[0].memo,undefined);assert.equal(cached.data[0].reminder,undefined);assert.equal(a.ctx.SubscriptionNoteCache.read(OTHER),null);
  // Same tab navigation shows marked, read-only snapshot immediately, then reconciles.
  const b=context({local:a.local,session:a.session});b.start();assert.match(b.e('subscription-rows').innerHTML,/Spotify/);assert.match(b.e('subscription-rows').innerHTML,/조회 전용/);assert.doesNotMatch(b.e('subscription-rows').innerHTML,/data-delete|edit-product/);assert.match(b.span.textContent,/최근 조회/);assert.equal(b.calls.length,1);
  b.reply({success:true,data:[]});await flush();assert.equal(b.e('list-count').textContent,'0개 서비스');assert.equal(b.banner.hidden,true);
  // Cache does not imply a healthy connection when the real read fails.
  const c=context({local:a.local,session:a.session});c.start();c.fail();await flush();assert.equal(c.banner.hidden,false);assert.match(c.span.textContent,/연결 실패/);assert.doesNotMatch(c.e('subscription-rows').innerHTML,/data-delete/);
  c.advance(120001);assert.equal(c.ctx.SubscriptionNoteCache.read(OWNER),null);
  c.local.setItem('subscription-notebook-owner-v1',OTHER);assert.equal(c.ctx.SubscriptionNoteCache.read(OWNER),null);
  const d=context({local:c.local,session:c.session});d.start();assert.equal(d.e('list-count').textContent,'—');d.reply();await flush();assert.equal(d.calls[0].ownerKey,OTHER);
  // Invalidation before mutation, including uncertain result, and no late read repopulation.
  const e=context();const request=(action,extra={})=>e.ctx.SubscriptionNoteRequest(endpoint,{action,table:'subscriptions',ownerKey:OWNER,...extra});
  const first=request('read');e.reply();await first;assert.ok(e.ctx.SubscriptionNoteCache.read(OWNER));
  const oldRead=request('read');const write=request('delete',{id:row.id});assert.equal(e.ctx.SubscriptionNoteCache.read(OWNER),null);e.reply();await oldRead;assert.equal(e.ctx.SubscriptionNoteCache.read(OWNER),null);e.fail();await assert.rejects(write);assert.equal(e.ctx.SubscriptionNoteCache.read(OWNER),null);
  // Browser storage restrictions do not block a successful API response.
  const f=context();f.ctx.sessionStorage={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');},removeItem(){throw Error('blocked');}};const blocked=f.ctx.SubscriptionNoteRequest(endpoint,{action:'read',table:'subscriptions',ownerKey:OWNER});f.reply();assert.equal((await blocked).success,true);assert.equal(f.ctx.SubscriptionNoteCache.read(OWNER),null);
  const g=context({page:'dashboard'});g.start();assert.equal(g.e('monthly-spend').textContent,'—');g.reply();await flush();assert.equal(g.e('monthly-spend').textContent,'₩11,900');
  console.log('PASS: single initial read, loading/empty distinction, same-tab read-only preview, cache TTL and owner isolation, mutation invalidation including late reads, storage failures, fresh dashboard totals.');
})().catch(e=>{console.error(e);process.exitCode=1;});
