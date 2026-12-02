'use strict';
// Execute the actual browser controller against a lightweight DOM + API mock.
// This tests event wiring and asynchronous state, not pixel rendering or live Sheets.
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const html=fs.readFileSync('discounts.html','utf8');
const src=f=>fs.readFileSync('js/'+f,'utf8');
const current='2026-11-27T03:00:00Z';
const flush=()=>new Promise(r=>setImmediate(r));
function makePage({online=false,fail=false,hold=false,holdMonitor=false,customRows=null,monitor=null,now=current}={}){
  class TestDate extends Date {constructor(...a){super(...(a.length?a:[now]));}static now(){return Date.parse(now);}}
  let profiles=[],cardRows=[],promoRows=[],ctx,pending=[],calls=0,finishMonitor;
  const elements={};
  function element(id){
    let text='',markup='';const events={};
    return {id,value:'',checked:false,hidden:false,disabled:false,dataset:{},classList:{toggle(){},remove(){},add(){}},setAttribute(){},
      addEventListener(type,cb){(events[type]||=[]).push(cb);},fire(type){for(const cb of events[type]||[])cb.call(this,{target:this,preventDefault(){}});},click(){if(!this.disabled)this.fire('click');},
      get textContent(){return text||markup;},set textContent(v){text=String(v);markup='';},get innerHTML(){return markup;},set innerHTML(v){markup=String(v);text='';if(id==='optimizer-profiles')profiles=Array.from(markup.matchAll(/<select data-optimizer-row="(\d+)"[^>]*>(.*?)<\/select>/g),m=>{const e=element('row'+m[1]);e.dataset.optimizerRow=m[1];e.value='keep';return e;});if(id==='optimizer-promo-rows')promoRows=Array.from(markup.matchAll(/data-promo-renewal="(\d+)"/g),m=>{const e=element('promo'+m[1]);e.dataset.promoRenewal=m[1];elements['sn-promo-'+m[1]]=element('sn-promo-'+m[1]);return e;});if(id==='optimizer-card-rows')cardRows=Array.from(markup.matchAll(/data-card-row="(\d+)"/g),m=>{const e=element('card'+m[1]);e.dataset.cardRow=m[1];return e;});}};
  }
  for(const m of html.matchAll(/\bid="([^"]+)"/g))elements[m[1]]=element(m[1]);
  const storage=new Map([['subscription-notebook-owner-v1','a'.repeat(32)],['subscription-note-discount-conditions-v1',JSON.stringify({student:'yes',naverPlus:'yes',uplusVIP:'no'})]]);
  const rows=customRows||[{id:'a',name:'Spotify',amount:11990,cycle:'monthly'},{id:'b',name:'넷플릭스',amount:13500,cycle:'monthly'},{id:'c',name:'네이버플러스',amount:4900,cycle:'monthly'}];
  const head={appendChild(script){calls++;script.parentNode=head;const u=new URL(script.src,'https://example.test');const callback=u.searchParams.get('callback'),table=u.searchParams.get('table');const complete=()=>ctx[callback](fail?{success:false,error:'mock failure'}:{success:true,data:table==='subscriptions'?rows:ctx.SubscriptionNoteOfficialOffers.filter(o=>o.status==='approved')});if(hold)pending.push(complete);else queueMicrotask(complete);},removeChild(){}};
  const document={getElementById:id=>elements[id]||null,querySelectorAll:q=>q==='[data-optimizer-row]'?profiles:q==='[data-card-row]'?cardRows:q==='[data-promo-renewal]'?promoRows:[],createElement:()=>({}),head};
  ctx=vm.createContext({document,Date:TestDate,URL,URLSearchParams,Intl,AbortSignal,crypto:crypto.webcrypto,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},fetch:async()=>{if(holdMonitor)await new Promise(resolve=>finishMonitor=resolve);return {ok:true,json:async()=>(monitor||{schemaVersion:1,checkedAt:'2026-11-25',sources:{}})};},setTimeout,clearTimeout,Math,console});ctx.window=ctx;ctx.SUBSCRIPTION_API_URL=online?'/mock':'';
  ctx.SubscriptionNoteRequest=(_endpoint,{table})=>new Promise((resolve,reject)=>{calls++;const complete=()=>fail?reject(Error('mock failure')):resolve({success:true,data:table==='subscriptions'?rows:ctx.SubscriptionNoteOfficialOffers.filter(o=>o.status==='approved')});if(hold)pending.push(complete);else queueMicrotask(complete);});
  for(const f of ['offer-matcher.js','service-icons.js','verified-offers.js','offer-health.js','subscription-optimizer.js','discounts.js'])vm.runInContext(src(f),ctx,{filename:f});
  return {e:id=>elements[id],profiles:()=>profiles,cardRows:()=>cardRows,promoRows:()=>promoRows,storage,finishMonitor(){finishMonitor();},finish(){hold=false;fail=false;pending.splice(0).forEach(f=>f());},allow(){fail=false;},calls:()=>calls};
}
function result(p,expected){assert.match(p.e('optimizer-result').innerHTML,new RegExp(expected+'원'));}
(async()=>{
 // Historical demo must be independent of live date, failed official sources, and actual rows.
 const freshBlocked=makePage({online:true,now:'2026-12-02T03:00:00Z',monitor:{schemaVersion:1,checkedAt:'2026-12-02',sources:{'https://www.disneyplus.com/ko-kr?cid=DSS-Search-Google-15163668928-':{state:'needs_review'},'https://www.nintendo.co.kr/support/switch/nintendo_switch_online/03.html':{state:'unreachable'}}},customRows:[{id:'d',name:'Disney+',amount:9900,cycle:'monthly'},{id:'n',name:'Nintendo Switch Online',amount:5900,cycle:'monthly'}]});await flush();freshBlocked.profiles()[0].value='annual-standard';freshBlocked.profiles()[1].value='annual-personal';freshBlocked.e('optimizer-annual').checked=true;freshBlocked.e('optimizer-run').click();result(freshBlocked,'15,800');freshBlocked.e('optimizer-demo').click();freshBlocked.e('sn-demo-scenario').value='annual';freshBlocked.e('sn-demo-scenario').fire('change');result(freshBlocked,'10,325');
 const blocked=makePage({online:true,now:'2027-01-10T03:00:00Z',monitor:JSON.parse(fs.readFileSync('data/source-monitor.json')),customRows:[{id:'d',name:'Disney+',amount:9900,cycle:'monthly'},{id:'n',name:'Nintendo Switch Online',amount:5900,cycle:'monthly'}]});await flush();
 blocked.profiles()[0].value='annual-standard';blocked.profiles()[1].value='annual-personal';blocked.e('optimizer-annual').checked=true;blocked.e('optimizer-run').click();result(blocked,'15,800');
 blocked.e('optimizer-demo').click();assert.equal(blocked.e('sn-demo-banner').hidden,false);assert.equal(blocked.e('discount-submit').disabled,true);assert.match(blocked.e('optimizer-result').innerHTML,/실제 할인 추천 아님/);result(blocked,'10,500');
 blocked.e('sn-demo-scenario').value='annual';blocked.e('sn-demo-scenario').fire('change');result(blocked,'10,325');assert.match(blocked.e('optimizer-result').innerHTML,/65,700원/);const visual=blocked.e('optimizer-result').innerHTML;assert.equal((visual.match(/class="sn-flow-group"/g)||[]).length,12);assert.equal((visual.match(/class="sn-frontier-point(?: sn-frontier-best)?"/g)||[]).length,3);assert.match(visual,/<th scope="row">1개월차<\/th><td>15,800원<\/td><td>123,900원<\/td>/);assert.match(visual,/<th scope="row">12개월차<\/th><td>15,800원<\/td><td>0원<\/td>/);assert.match(visual,/<th scope="row">합계<\/th><td>189,600원<\/td><td>123,900원<\/td>/);
 blocked.e('optimizer-budget').value='30000';blocked.e('optimizer-run').click();result(blocked,'11,975');assert.match(blocked.e('optimizer-result').innerHTML,/34,800원/);
 blocked.e('sn-demo-scenario').value='cards';blocked.e('sn-demo-scenario').fire('change');result(blocked,'28,400');blocked.e('optimizer-contract').checked=true;blocked.e('optimizer-run').click();result(blocked,'24,400');blocked.e('optimizer-kb').checked=true;blocked.e('optimizer-advanced').fire('change');blocked.cardRows().forEach(x=>x.checked=true);blocked.e('optimizer-run').click();result(blocked,'23,400');
 blocked.e('sn-demo-scenario').value='promo';blocked.e('sn-demo-scenario').fire('change');result(blocked,'20,000');
 blocked.e('optimizer-demo').click();assert.equal(blocked.e('sn-demo-banner').hidden,true);assert.equal(blocked.e('discount-submit').disabled,false);assert.equal(blocked.profiles().length,2);assert.ok(blocked.profiles().every(x=>x.value==='keep'));blocked.e('optimizer-run').click();result(blocked,'15,800');assert.doesNotMatch(blocked.e('optimizer-result').innerHTML,/실제 할인 추천 아님/);assert.equal(blocked.calls(),2);
 console.log('PASS: historical evaluation isolated from live date, source monitor, user subscriptions and API writes; 4 scenarios and return to real mode.');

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
 p.e('optimizer-kb').checked=true;p.cardRows().forEach(x=>x.checked=true);p.e('optimizer-run').click();result(p,'25,390');assert.match(p.e('optimizer-result').innerHTML,/카드 할인 월<\/span><strong>5,000원<\/strong>/);
 p.e('optimizer-kb-limit').value='5001';p.e('optimizer-run').click();assert.match(p.e('optimizer-result').textContent,/올바른 정수/);
 p.e('optimizer-reset').click();assert.equal(p.e('optimizer-kb').checked,false);assert.ok(p.cardRows().every(x=>!x.checked));
 const q=makePage({online:true,fail:true});await flush();assert.equal(q.e('optimizer-retry').hidden,false);assert.equal(q.e('optimizer-run').disabled,true);q.e('optimizer-demo').click();result(q,'10,500');q.e('optimizer-demo').click();q.allow();q.e('optimizer-retry').click();await flush();assert.equal(q.e('optimizer-retry').hidden,true);assert.equal(q.profiles().length,3);
 // v4.5 actual controller: relevant conditions, no hidden-budget effect, filters and tabs.
 const annual=makePage({online:true,customRows:[{id:'d',name:'Disney+',amount:9900,cycle:'monthly'},{id:'n',name:'Nintendo Switch Online',amount:5900,cycle:'monthly'}]});await flush();
 assert.equal(annual.e('sn-budget-fields').hidden,true);assert.equal(annual.e('sn-student-option').hidden,true);assert.equal(annual.e('sn-contract-option').hidden,true);
 annual.profiles()[0].value='annual-standard';annual.profiles()[1].value='annual-personal';annual.e('optimizer-profiles').fire('change');assert.equal(annual.e('sn-mode-hint').hidden,false);
 annual.e('optimizer-annual').checked=true;annual.e('optimizer-annual').fire('change');assert.equal(annual.e('sn-budget-fields').hidden,false);assert.equal(annual.e('sn-mode-hint').hidden,true);
 for(const [value,cost] of [['','10,325'],['99000','11,975'],['30000','11,975'],['0','15,800']]){annual.e('optimizer-budget').value=value;annual.e('optimizer-budget').fire('input');annual.e('optimizer-run').click();result(annual,cost);}
 annual.e('optimizer-budget').value='-1';annual.e('optimizer-run').click();assert.match(annual.e('optimizer-result').textContent,/올바른 정수/);
 annual.e('optimizer-annual').checked=false;annual.e('optimizer-annual').fire('change');assert.equal(annual.e('sn-budget-fields').hidden,true);annual.e('optimizer-run').click();result(annual,'15,800');
 annual.e('sn-tab-benefits').click();assert.equal(annual.e('cost-optimizer').hidden,true);assert.equal(annual.e('discount-finder').hidden,false);
 annual.e('sn-offer-type').value='annual';annual.e('sn-offer-type').fire('change');annual.e('discount-search-input').value='Nintendo';annual.e('discount-search-input').fire('input');assert.match(annual.e('discount-card-grid').innerHTML,/Nintendo Switch Online 개인 연간 이용권/);assert.doesNotMatch(annual.e('discount-card-grid').innerHTML,/패밀리 이용권/);
 annual.e('sn-offer-auto').checked=true;annual.e('sn-offer-auto').fire('change');assert.match(annual.e('discount-card-grid').innerHTML,/자동 계산 지원/);assert.match(annual.e('sn-offer-summary').textContent,/혜택 1건/);annual.e('sn-go-optimize').click();assert.equal(annual.e('cost-optimizer').hidden,false);assert.equal(annual.e('discount-finder').hidden,true);result(annual,'15,800');
 const pair=makePage({online:true,customRows:[{id:'nf',name:'Netflix',amount:13500,cycle:'monthly'},{id:'yt',name:'유튜브',amount:14900,cycle:'monthly'}]});await flush();pair.profiles()[0].value='standard';pair.profiles()[1].value='full';pair.e('optimizer-run').click();result(pair,'28,400');
 pair.e('optimizer-contract').checked=true;pair.e('optimizer-advanced').fire('change');pair.e('optimizer-run').click();result(pair,'24,400');
 assert.equal(pair.e('sn-kb-fields').hidden,true);pair.e('optimizer-kb').checked=true;pair.e('optimizer-advanced').fire('change');assert.equal(pair.e('sn-kb-fields').hidden,false);pair.cardRows().forEach(x=>x.checked=true);pair.e('optimizer-run').click();result(pair,'23,400');
 pair.e('optimizer-shinhan').checked=true;pair.e('optimizer-advanced').fire('change');assert.equal(pair.e('sn-shinhan-fields').hidden,false);pair.e('optimizer-run').click();result(pair,'13,400');
 pair.e('optimizer-shinhan').checked=false;pair.e('optimizer-advanced').fire('change');pair.cardRows().forEach(x=>x.checked=false);pair.e('optimizer-run').click();result(pair,'24,400');
 pair.e('optimizer-kb-limit').value='6000';pair.e('optimizer-run').click();assert.match(pair.e('optimizer-result').textContent,/올바른 정수/);
 const edu=makePage({online:true,customRows:[{id:'edu',name:'노션',amount:12000,cycle:'monthly'}]});await flush();assert.equal(edu.e('optimizer-advanced').hidden,true);edu.e('optimizer-run').click();result(edu,'12,000');edu.profiles()[0].value='edu';edu.e('optimizer-run').click();result(edu,'0');
 const promo=makePage({online:true,customRows:[{id:'fm',name:'Frontend Masters',amount:40000,cycle:'monthly'}]});await flush();assert.equal(promo.e('sn-promo-0').hidden,true);promo.profiles()[0].value='promo';promo.e('optimizer-profiles').fire('change');assert.equal(promo.e('sn-promo-0').hidden,false);promo.e('optimizer-run').click();assert.match(promo.e('optimizer-result').textContent,/무료 기간 종료 후 실제 월 요금/);promo.promoRows()[0].value='40000';promo.e('optimizer-run').click();result(promo,'20,000');assert.match(promo.e('optimizer-result').innerHTML,/12개월 예상 지출 비교/);assert.match(promo.e('optimizer-result').innerHTML,/변경 부담과 절약액 비교/);promo.profiles()[0].value='keep';promo.e('optimizer-profiles').fire('change');assert.equal(promo.promoRows()[0].value,'');assert.equal(promo.e('sn-promo-0').hidden,true);promo.e('optimizer-run').click();result(promo,'40,000');
 console.log('PASS: v4.6 promotion input guard, reset, normalized cashflow and frontier display.');
 console.log('PASS: v4.5 conditional controls, 5 payment/bundle cases, 4 annual budget cases, education, invalid values, tabs and filters.');
 console.log('PASS: unified eligibility, prefilled demo, no demo consent persistence, pending API response isolation, search result retention, real-mode safe defaults, error/retry.');
})().catch(e=>{console.error(e);process.exitCode=1;});
