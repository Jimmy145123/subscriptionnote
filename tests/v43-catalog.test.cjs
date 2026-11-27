'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const m=require('../js/offer-matcher.js'),O=require('../js/subscription-optimizer.js'),H=require('../js/offer-health.js');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../js/verified-offers.js'),'utf8'),ctx);
const offers=ctx.window.SubscriptionNoteOfficialOffers, added=offers.filter(o=>o.id.startsWith('catalog-v43-')), old=offers.filter(o=>!o.id.startsWith('catalog-v43-'));
assert.equal(offers.length,121);assert.equal(added.length,48);assert.equal(added.filter(o=>o.status==='approved').length,31);assert.equal(added.filter(o=>o.status==='needs_review').length,17);
assert.equal(new Set(offers.map(o=>o.id)).size,offers.length);assert.equal(m.services.length,94);
for(const o of added){assert.ok(m.identify(o.serviceName));assert.ok(o.sourceUrl.startsWith('https://'));assert.equal(o.verifiedAt,'2026-11-27');assert.ok(o.title.length<=100&&o.benefit.length<=200&&o.conditions.length<=500&&o.sourceUrl.length<=450&&o.serviceName.length<=80);assert.equal(o.priceModel,'info_only');assert.equal(o.offerMonthlyKRW,null);assert.equal(o.regularMonthlyKRW,null);for(const k of o.relatedServiceKeys)assert.ok(m.services.some(s=>s.key===k));}
const kb=added.find(o=>o.id==='catalog-v43-kb-need-pay');
for(const name of ['유튜브','넷플릭스','Spotify','배민클럽','컬리 멤버스','웨이브','디즈니+'])assert.ok(m.matches({name},kb));
for(const name of ['YouTube Music','PC Game Pass','Notion','유튜브 채널'])assert.ok(!m.matches({name},kb));
assert.equal(m.matchingOffers([{name:'유튜브'},{name:'넷플릭스'},{name:'Spotify'}],[kb]).length,1);
for(const [name,key] of [['요기패스 X','yogipass'],['데이터캠프','datacamp'],['울프럼알파','wolfram'],['유니티','unity']])assert.equal(m.normalizedService(name),key);
assert.equal(H.filter(added,null,'2026-11-27').length,31);assert.equal(H.filter(added,null,'2026-12-28').length,0);
assert.equal(H.filter([kb],{sources:{[kb.sourceUrl]:{state:'needs_review'}}},'2026-11-27').length,0);
const rows=[{name:'Spotify',amount:11900,cycle:'monthly'},{name:'Netflix',amount:13500,cycle:'monthly'},{name:'네이버플러스',amount:4900,cycle:'monthly'},{name:'유튜브',amount:14900,cycle:'monthly'}];
for(const annualConfirmed of [true,false])for(const studentConfirmed of [true,false])for(const naverConfirmed of [true,false]){
 const cfg={modes:{0:'offline',1:'ads',2:'membership',3:'full'},annualConfirmed,studentConfirmed,naverConfirmed};
 assert.equal(O.solve(rows,old,cfg,null,'2026-11-27').optimizedAnnual,O.solve(rows,offers,cfg,null,'2026-11-27').optimizedAnnual);
}
const headers=['id','serviceName','title','benefit','conditions','sourceUrl','validUntil','verifiedAt','status'];
let grid=[headers.slice(),...old.map(o=>headers.map(k=>o[k]))],writes=0;const before=JSON.stringify(grid);
const sheet={getLastRow:()=>grid.length,getMaxRows:()=>200,getRange:(r,c,n,k)=>({getValues:()=>grid.slice(r-1,r-1+n).map(a=>a.slice(c-1,c-1+k)),setValues:v=>{writes++;v.forEach((a,i)=>grid[r-1+i]=Array.from(a));}})};
const c={SUB_NOTE_SHEET_URL:'mock',LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},SpreadsheetApp:{openByUrl:()=>({getSheetByName:()=>sheet}),flush(){}},checkHeaders_:(_s,h)=>assert.deepEqual(Array.from(h),headers),snDiscountDate_:x=>String(x||'').slice(0,10),Logger:{log(){}}};
vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../backend/DiscountCatalogV43.gs'),'utf8'),c);
c.appendDiscountCatalogV43();assert.equal(writes,1);assert.equal(grid.length,122);assert.equal(JSON.stringify(grid.slice(0,74)),before);
for(let i=0;i<added.length;i++)assert.deepEqual(grid[74+i],headers.map(k=>added[i][k]));
c.appendDiscountCatalogV43();assert.equal(writes,1);grid[74][8]='needs_review';assert.throws(()=>c.appendDiscountCatalogV43(),/refusing overwrite/);assert.equal(writes,1);
console.log('PASS: 48 v4.3 rows, 31 approved, shared card matching, optimizer unchanged, safe append and freshness.');
