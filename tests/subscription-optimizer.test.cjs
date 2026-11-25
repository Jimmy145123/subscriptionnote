'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {solve,annualCost}=require('../js/subscription-optimizer.js');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../js/verified-offers.js'),'utf8'),ctx);
const offers=ctx.window.SubscriptionNoteOfficialOffers, monitor=require('../data/source-monitor.json'), today='2026-11-25';
const rows=[{name:'Spotify',amount:11990,cycle:'monthly'},{name:'넷플릭스',amount:13500,cycle:'monthly'},{name:'네이버플러스',amount:4900,cycle:'monthly'}];
const config={modes:{0:'online',1:'ads',2:'membership'},eligibility:{student:'yes',naverPlus:'yes'},studentConfirmed:true,annualConfirmed:true,naverConfirmed:true};
const run=(r=rows,c=config,o=offers,m=monitor,d=today)=>solve(r,o,c,m,d);
const full=run();
assert.equal(full.baselineAnnual,364680);assert.equal(full.optimizedAnnual,126000);assert.equal(full.savingsAnnual,238680);
assert.equal(full.selected.filter(x=>x.kind==='bundle').length,1);
assert.deepEqual(full.selected.flatMap(x=>x.indices).sort(),[0,1,2]);
assert.ok(full.selected.some(x=>x.sources.some(s=>s.id==='verified-naverplus-netflix')));
assert.equal(run(rows,{...config,naverConfirmed:false}).optimizedAnnual,(6600+13500+3900)*12);
assert.equal(run(rows,{...config,modes:{0:'offline',1:'keep',2:'keep'},annualConfirmed:false}).optimizedAnnual,(6600+13500+4900)*12);
assert.equal(run(rows,{...config,modes:{}}).savingsAnnual,0);
assert.equal(run(rows,{...config,eligibility:{student:'unknown',naverPlus:'no'},annualConfirmed:false}).savingsAnnual,0);
assert.equal(run(rows,{...config,annualConfirmed:false}).optimizedAnnual,(6600+4900)*12);
assert.equal(run(rows,config,offers,monitor,'2026-12-23').savingsAnnual,0);
assert.equal(run(rows,config,offers.filter(o=>o.id!=='verified-naverplus-netflix')).optimizedAnnual,(13500+3900)*12);
assert.equal(run(rows.slice(0,2)).selected.filter(x=>x.kind==='bundle').length,0);
assert.equal(run([...rows,{name:'Spotify',amount:9000,cycle:'monthly'}]).selected.filter(x=>x.indices.includes(0)||x.indices.includes(3)).every(x=>x.kind==='keep'),true);
assert.equal(run([{name:'unknown',amount:1001,cycle:'yearly'}]).optimizedAnnual,1001);
assert.equal(annualCost({amount:1001,cycle:'yearly'}),1001);
assert.equal(run([{name:'unknown',amount:null,cycle:'monthly'}]).status,'invalid_cost');
assert.equal(run(Array.from({length:31},()=>rows[0])).status,'too_many');
assert.equal(run([]).status,'empty');
for(const amount of [' ',true,false,null,undefined,[]]) assert.equal(annualCost({amount,cycle:'monthly'}),null);
assert.equal(annualCost({amount:0,cycle:'monthly'}),0);
// Independent brute-force enumeration of scenario choices across varied prices.
for(const spotify of [5000,9000,11990,20000])for(const netflix of [3000,7000,13500,22000])for(const naver of [3000,4900,6000]){
  const testRows=rows.map((r,i)=>({...r,amount:[spotify,netflix,naver][i]}));
  const baseN=Math.min(naver,3900), s=Math.min(spotify,6600);
  const oracle=Math.min(s+netflix+baseN,netflix+baseN,s+baseN)*12;
  assert.equal(run(testRows).optimizedAnnual,oracle,`${spotify}/${netflix}/${naver}`);
}
console.log('PASS: optimizer global optimum against 48 independent price scenarios, exclusive bundles, feature/eligibility/freshness constraints, annual costs and unchanged fallback.');
