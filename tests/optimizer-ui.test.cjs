'use strict';
// Execute the actual browser controller against a lightweight DOM + API mock.
// This tests event wiring and asynchronous state, not pixel rendering or live Sheets.
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const html=fs.readFileSync('discounts.html','utf8');
const src=f=>fs.readFileSync('js/'+f,'utf8');
const current='2026-11-27T03:00:00Z';
class FixedDate extends Date {constructor(...a){super(...(a.length?a:[current]));}static now(){return Date.parse(current);}}
const flush=()=>new Promise(r=>setImmediate(r));
function makePage({online=false,fail=false,hold=false,holdMonitor=false}={}){
  let profiles=[],cardRows=[],ctx,pending=[],calls=0,finishMonitor;
  const elements={};
  function element(id){
    let text='',markup='';const events={};
    return {id,value:'',checked:false,hidden:false,disabled:false,dataset:{},classList:{toggle(){},remove(){},add(){}},setAttribute(){},
      addEventListener(type,cb){(events[type]||=[]).push(cb);},fire(type){for(const cb of events[type]||[])cb.call(this,{target:this,preventDefault(){}});},click(){if(!this.disabled)this.fire('click');},
      get textContent(){return text||markup;},set textContent(v){text=String(v);markup='';},get innerHTML(){return markup;},set innerHTML(v){markup=String(v);text='';if(id==='optimizer-profiles')profiles=Array.from(markup.matchAll(/<select data-optimizer-row="(\d+)"[^>]*>(.*?)<\/select>/g),m=>{const e=element('row'+m[1]);e.dataset.optimizerRow=m[1];e.value='keep';return e;});if(id==='optimizer-card-rows')cardRows=Array.from(markup.matchAll(/data-card-row="(\d+)"/g),m=>{const e=element('card'+m[1]);e.dataset.cardRow=m[1];return e;});}};
  }
  for(const m of html.matchAll(/\bid="([^"]+)"/g))elements[m[1]]=element(m[1]);
  const storage=new Map([['subscription-notebook-owner-v1','a'.repeat(32)],['subscription-note-discount-conditions-v1',JSON.stringify({student:'yes',naverPlus:'yes',uplusVIP:'no'})]]);
  const rows=[{id:'a',name:'Spotify',amount:11990,cycle:'monthly'},{id:'b',name:'넷플릭스',amount:13500,cycle:'monthly'},{id:'c',name:'네이버플러스',amount:4900,cycle:'monthly'}];
  const head={appendChild(script){calls++;script.parentNode=head;const u=new URL(script.src,'https://example.test');const callback=u.searchParams.get('callback'),table=u.searchParams.get('table');const complete=()=>ctx[callback](fail?{success:false,error:'mock failure'}:{success:true,data:table==='subscriptions'?rows:ctx.SubscriptionNoteOfficialOffers.filter(o=>o.status==='approved')});if(hold)pending.push(complete);else queueMicrotask(complete);},removeChild(){}};
  const document={getElementById:id=>elements[id]||null,querySelectorAll:q=>q==='[data-optimizer-row]'?profiles:q==='[data-card-row]'?cardRows:[],createElement:()=>({}),head};
  ctx=vm.createContext({document,Date:FixedDate,URL,URLSearchParams,Intl,AbortSignal,crypto:crypto.webcrypto,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},fetch:async()=>{if(holdMonitor)await new Promise(resolve=>finishMonitor=resolve);return {ok:true,json:async()=>({schemaVersion:1,checkedAt:'2026-11-25',sources:{}})};},setTimeout,clearTimeout,Math,console});ctx.window=ctx;ctx.SUBSCRIPTION_API_URL=online?'/mock':'';
  ctx.SubscriptionNoteRequest=(_endpoint,{table})=>new Promise((resolve,reject)=>{calls++;const complete=()=>fail?reject(Error('mock failure')):resolve({success:true,data:table==='subscriptions'?rows:ctx.SubscriptionNoteOfficialOffers.filter(o=>o.status==='approved')});if(hold)pending.push(complete);else queueMicrotask(complete);});
  for(const f of ['offer-matcher.js','verified-offers.js','offer-health.js','subscription-optimizer.js','discounts.js'])vm.runInContext(src(f),ctx,{filename:f});
  return {e:id=>elements[id],profiles:()=>profiles,cardRows:()=>cardRows,storage,finishMonitor(){finishMonitor();},finish(){hold=false;fail=false;pending.splice(0).forEach(f=>f());},allow(){fail=false;},calls:()=>calls};
}
function result(p,expected){assert.match(p.e('optimizer-result').innerHTML,new RegExp(expected+'원'));}
(async()=>{
 const concurrent=makePage({online:true,holdMonitor:true});await flush();assert.equal(concurrent.calls(),2,'DB reads must start before monitor finishes');assert.equal(concurrent.e('optimizer-run').disabled,true);concurrent.finishMonitor();await flush();assert.equal(concurrent.profiles().length,3);
 const p=makePage({online:true,hold:true});await flush();
 p.e('optimizer-demo').click();result(p,'10,500');assert.equal(p.profiles()[0].value,'offline');
 p.e('optimizer-naver').checked=false;p.e('optimizer-naver').fire('change');p.e('optimizer-run').click();result(p,'24,000');
 p.e('discount-search-input').value='Spotify';p.e('discount-search-input').fire('input');result(p,'24,000');
 p.e('discount-elig-uplusVIP').value='yes';p.e('discount-elig-uplusVIP').fire('change');assert.equal(JSON.parse(p.storage.get('subscription-note-discount-conditions-v1')).uplusVIP,'no');
 p.finish();await flush();result(p,'24,000');assert.equal(p.e('optimizer-naver').checked,false);
 p.e('optimizer-demo').click();assert.equal(p.e('optimizer-student').checked,false);assert.equal(p.e('optimizer-naver').checked,false);assert.equal(p.profiles()[0].value,'keep');assert.equal(p.e('discount-elig-uplusVIP').value,'no');
 p.profiles().forEach((x,i)=>x.value=['offline','ads','membership'][i]);for(const k of ['student','annual','naver']){p.e('optimizer-'+k).checked=true;p.e('optimizer-'+k).fire('change');}p.e('optimizer-run').click();result(p,'10,500');assert.match(p.e('optimizer-result').innerHTML,/다른 혜택이 선택되지 않은 이유/);assert.match(p.e('optimizer-result').innerHTML,/신규 연간 선결제 제외/);
 p.e('optimizer-reset').click();p.e('optimizer-run').click();result(p,'30,390');assert.match(p.e('optimizer-result').innerHTML,/선택한 필수 기능/);
 // Real-mode mock: explicit card consent and cap, not saved across reset.
 p.e('optimizer-kb').checked=true;p.cardRows().forEach(x=>x.checked=true);p.e('optimizer-run').click();result(p,'25,390');assert.match(p.e('optimizer-result').innerHTML,/카드 할인 월 5,000원/);
 p.e('optimizer-kb-limit').value='5001';p.e('optimizer-run').click();assert.match(p.e('optimizer-result').textContent,/올바른 정수/);
 p.e('optimizer-reset').click();assert.equal(p.e('optimizer-kb').checked,false);assert.ok(p.cardRows().every(x=>!x.checked));
 const q=makePage({online:true,fail:true});await flush();assert.equal(q.e('optimizer-retry').hidden,false);assert.equal(q.e('optimizer-run').disabled,true);q.e('optimizer-demo').click();result(q,'10,500');q.e('optimizer-demo').click();q.allow();q.e('optimizer-retry').click();await flush();assert.equal(q.e('optimizer-retry').hidden,true);assert.equal(q.profiles().length,3);
 console.log('PASS: unified eligibility, prefilled demo, no demo consent persistence, pending API response isolation, search result retention, real-mode safe defaults, error/retry.');
})().catch(e=>{console.error(e);process.exitCode=1;});
