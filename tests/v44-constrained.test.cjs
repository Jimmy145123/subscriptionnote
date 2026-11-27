'use strict';
const assert=require('node:assert/strict');const {solve,searchConstrained}=require('../js/subscription-optimizer.js');
global.window={};require('../js/verified-offers.js');const offers=window.SubscriptionNoteOfficialOffers;
const day='2026-11-27',monitor={schemaVersion:1,checkedAt:day,sources:{}};
const row=(name,amount,cycle='monthly')=>({name,amount,cycle});
const run=(rows,cfg={},catalog=offers,m=monitor,d=day)=>solve(rows,catalog,cfg,m,d,offers);
const dual=[row('Netflix',13500),row('유튜브',14900)];
const cfg={modes:{0:'standard',1:'full'},contractConfirmed:true,directRows:{0:true,1:true}};
assert.equal(run(dual,cfg).optimizedAnnual,24400*12);
assert.equal(run(dual,{...cfg,contractConfirmed:false}).optimizedAnnual,28400*12);
const kb=run(dual,{...cfg,cardLimits:{kb:5000}});
assert.equal(kb.optimizedAnnual,23400*12,'globally choose direct bills instead of cheaper gross bundle');
assert.equal(kb.cardSavings,60000);assert.equal(kb.selected.filter(x=>x.cardAppliedAnnual).length,2);
assert.ok(kb.selected.every(x=>(x.cardAppliedAnnual||0)<=36000));
const both=run(dual,{...cfg,cardLimits:{kb:5000,shinhan:12000}});
assert.equal(both.optimizedAnnual,13400*12);assert.equal(both.cardSavings,180000);
assert.equal(new Set(both.selected.flatMap(x=>x.indices)).size,2);
assert.equal(run(dual,{...cfg,directRows:{},cardLimits:{kb:5000}}).optimizedAnnual,24400*12);
assert.equal(run(dual,{...cfg,cardLimits:{kb:6000}}).optimizedAnnual,24400*12);
assert.equal(run(dual,{...cfg,cardLimits:{shinhan:20000}}).optimizedAnnual,24400*12);
assert.equal(run(dual,{...cfg,cardLimits:{shinhan:20000},shinhanTier:20000}).optimizedAnnual,8400*12);
assert.equal(run(dual,{...cfg,cardLimits:{kb:5000}},offers.filter(o=>o.id!=='catalog-v43-kb-need-pay')).optimizedAnnual,24400*12);
const kbOffer=offers.find(o=>o.id==='catalog-v43-kb-need-pay');
assert.equal(run(dual,{...cfg,cardLimits:{kb:5000}},offers,{...monitor,sources:{[kbOffer.sourceUrl]:{state:'needs_review'}}}).optimizedAnnual,24400*12);
assert.equal(run(dual,{...cfg,cardLimits:{kb:5000}},offers,monitor,'2027-01-01').optimizedAnnual,28400*12);
const educ=['Notion','Figma','GitHub Copilot','JetBrains','Autodesk','GitHub','Termius','Unity'].map(name=>row(name,12000));
assert.equal(run(educ,{modes:Object.fromEntries(educ.map((_,i)=>[i,'edu']))}).optimizedAnnual,0);
assert.equal(run(educ,{}).optimizedAnnual,educ.length*144000);
const eduMissing=run([educ[0]],{modes:{0:'edu'}},offers.filter(o=>o.id!=='catalog-v42-notion-education'));
assert.equal(eduMissing.optimizedAnnual,144000);
assert.equal(run([educ[0],educ[0]],{modes:{0:'edu',1:'edu'}}).optimizedAnnual,288000);
const annual=[row('Disney+',9900),row('Nintendo Switch Online',5900)];
const a={modes:{0:'annual-standard',1:'annual-personal'},annualConfirmed:true};
assert.equal(run(annual,a).optimizedAnnual,123900);
assert.equal(run(annual,{...a,prepayBudget:30000}).optimizedAnnual,143700);
assert.equal(run(annual,{...a,prepayBudget:0}).optimizedAnnual,189600);
assert.equal(run(annual,{...a,prepayBudget:-1}).status,'invalid_budget');
assert.equal(run([row('Netflix',135000,'yearly')],{cardLimits:{kb:5000},directRows:{0:true}}).optimizedAnnual,135000);
assert.equal(run([row('Netflix',13500),row('Netflix',13500)],{cardLimits:{kb:5000},directRows:{0:true,1:true}}).optimizedAnnual,324000);
assert.equal(run([row('Spotify',11990)],{modes:{0:'offline'},eligibility:{student:'yes'},studentConfirmed:true,cardLimits:{kb:5000},directRows:{0:true}}).optimizedAnnual,(6600-1980)*12);
// Independent brute-force oracle: enumerate complete partitions by sets, then compute
// monthly card caps only at the leaf (different from solver's incremental accounting).
let seed=481516;const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n;};
function instance(n){const opts=[],costs=Array.from({length:n},()=>1+rnd(15));const add=(indices,annual,extra={})=>opts.push({indices,annual,kind:'switch',mask:indices.reduce((m,i)=>m|(1n<<BigInt(i)),0n),...extra});for(let i=0;i<n;i++){add([i],costs[i]*12,{kind:'keep'});add([i],rnd(costs[i]+1)*12,{upfront:rnd(2)?rnd(15)*12:0});for(let k=0;k<2;k++)add([i],costs[i]*12,{cardIndex:k,potential:1+rnd(costs[i])});if(i+1<n)add([i,i+1],rnd(costs[i]+costs[i+1]+1)*12);}
return {opts,baseline:costs.reduce((s,x)=>s+x*12,0),caps:[rnd(12),rnd(12)],budget:rnd(40)*12};}
function oracle(n,{opts,baseline,caps,budget}){let best=baseline,leaves=0,nodes=0;function rec(used,path){nodes++;if(used.size===n){leaves++;if(path.reduce((a,o)=>a+(o.upfront||0),0)>budget)return;const gross=path.reduce((a,o)=>a+o.annual,0),disc=caps.reduce((a,cap,k)=>a+Math.min(cap,path.filter(o=>o.cardIndex===k).reduce((b,o)=>b+o.potential,0)),0);best=Math.min(best,gross-disc*12);return;}const i=Array.from({length:n},(_,j)=>j).find(j=>!used.has(j));for(const o of opts.filter(o=>o.indices.includes(i)&&o.indices.every(j=>!used.has(j))))rec(new Set([...used,...o.indices]),[...path,o]);}rec(new Set(),[]);return {best,leaves,nodes};}
let visits=0,leaves=0,nodes=0;for(let t=0;t<250;t++){const n=2+rnd(5),x=instance(n),o=oracle(n,x),r=searchConstrained(n,x.opts,x.baseline,x.caps,x.budget);assert.equal(r.complete,true);assert.equal(r.best,o.best,`seed case ${t}`);assert.equal(r.chosen.reduce((a,o)=>a+o.annual,0),r.best);assert.equal(new Set(r.chosen.flatMap(o=>o.indices)).size,n);assert.equal(r.chosen.flatMap(o=>o.indices).length,n);assert.ok(r.chosen.reduce((a,o)=>a+(o.upfront||0),0)<=x.budget);for(let k=0;k<2;k++)assert.ok(r.chosen.filter(o=>o.cardIndex===k).reduce((a,o)=>a+(o.cardAppliedAnnual||0),0)<=x.caps[k]*12);visits+=r.visited;leaves+=o.leaves;nodes+=o.nodes;}
const limited=instance(6);assert.equal(searchConstrained(6,limited.opts,limited.baseline,limited.caps,limited.budget,0).complete,false);
console.log(`PASS: 250 independent randomized constrained-oracle scenarios; search visited ${visits} nodes; oracle visited ${nodes} nodes (${leaves} complete partitions). Card caps, separate contracts, education, prepay, freshness, consent and search limit.`);
