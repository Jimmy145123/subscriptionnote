'use strict';
const assert=require('node:assert/strict');
const {solve,searchConstrained,searchFrontier,changedCount}=require('../js/subscription-optimizer');
global.window={};require('../js/verified-offers');const catalog=window.SubscriptionNoteOfficialOffers;
const day='2026-11-27', monitor={schemaVersion:1,checkedAt:day,sources:{}};
const row=(name,amount,cycle='monthly')=>({name,amount,cycle});
const run=(rows,cfg={},offers=catalog,m=monitor,d=day)=>solve(rows,offers,{...cfg,recommendations:true},m,d,catalog);
const sum=a=>a.reduce((x,y)=>x+y,0);
const checkFlow=r=>{assert.equal(r.cashflow.length,12);assert.equal(sum(r.cashflow),r.optimizedAnnual);assert.equal(sum(r.baselineCashflow),r.baselineAnnual);assert.ok(r.cashflow.every(x=>Number.isSafeInteger(x)&&x>=0));};
const annual=[row('Disney+',9900),row('Nintendo Switch Online',5900)];
const a={modes:{0:'annual-standard',1:'annual-personal'},annualConfirmed:true};
const r=run(annual,a);checkFlow(r);assert.deepEqual(r.cashflow,[123900,...Array(11).fill(0)]);assert.deepEqual(r.frontier.points.map(p=>[p.changes,p.annual]),[[0,189600],[1,143700],[2,123900]]);assert.ok(r.frontier.complete);
const r2=run(annual,{...a,prepayBudget:30000});checkFlow(r2);assert.deepEqual(r2.cashflow,[34800,...Array(11).fill(9900)]);assert.deepEqual(r2.frontier.points.map(p=>[p.changes,p.annual]),[[0,189600],[1,143700]]);
const old=run([row('네이버플러스',46800,'yearly'),row('Netflix',7000)],{modes:{0:'keep',1:'ads'},naverConfirmed:true,eligibility:{naverPlus:'yes'}});checkFlow(old);assert.equal(old.optimizedAnnual,46800);assert.equal(old.upfront,0);assert.deepEqual(old.cashflow,[46800,...Array(11).fill(0)]);
const yearly=run([row('Custom',12345,'yearly')]);checkFlow(yearly);assert.deepEqual(yearly.cashflow,[12345,...Array(11).fill(0)]);
const fm=[row('Frontend Masters',40000)];
const p=run(fm,{modes:{0:'promo'},promoRenewals:{0:40000}});checkFlow(p);assert.equal(p.optimizedAnnual,240000);assert.deepEqual(p.cashflow,[...Array(6).fill(0),...Array(6).fill(40000)]);assert.equal(p.selected[0].promotionMonths,6);
for(const cfg of [{modes:{0:'promo'}},{modes:{0:'keep'},promoRenewals:{0:40000}},{modes:{0:'promo'},promoRenewals:{0:0}},{modes:{0:'promo'},promoRenewals:{0:80000}},{modes:{0:'promo'},promoRenewals:{0:100000}}])assert.equal(run(fm,cfg).optimizedAnnual,480000);
assert.equal(run(fm,{modes:{0:'promo'},promoRenewals:{0:40000}},catalog.filter(o=>o.id!=='catalog-v43-frontendmasters-edu')).optimizedAnnual,480000);
const promo=catalog.find(o=>o.id==='catalog-v43-frontendmasters-edu');assert.equal(run(fm,{modes:{0:'promo'},promoRenewals:{0:40000}},catalog,{...monitor,sources:{[promo.sourceUrl]:{state:'needs_review'}}}).optimizedAnnual,480000);
assert.equal(run([row('DataCamp',40000)],{modes:{0:'promo'},promoRenewals:{0:40000}}).optimizedAnnual,480000);
const both=run([row('Netflix',13500),row('유튜브',14900)],{modes:{0:'standard',1:'full'},contractConfirmed:true,directRows:{0:true,1:true},cardLimits:{kb:5000,shinhan:12000}});checkFlow(both);assert.deepEqual(both.cashflow,Array(12).fill(13400));assert.equal(both.changedRows,2);
// Independent oracle: all set partitions, leaf-only shared cap calculation and
// minimum annual cost for each count; then remove dominated cost/change pairs.
let seed=67123;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n;};
function instance(n){const opts=[],costs=Array.from({length:n},()=>1+rand(15));const add=(indices,annual,extra={})=>opts.push({indices,annual,kind:'switch',mask:indices.reduce((m,i)=>m|(1n<<BigInt(i)),0n),...extra});for(let i=0;i<n;i++){add([i],costs[i]*12,{kind:'keep'});add([i],rand(costs[i]+1)*12,{upfront:rand(2)?rand(15)*12:0});for(let k=0;k<2;k++)add([i],costs[i]*12,{cardIndex:k,potential:1+rand(costs[i]),kind:'payment'});if(i+1<n)add([i,i+1],rand(costs[i]+costs[i+1]+1)*12);}
return {opts,baseline:sum(costs)*12,caps:[rand(12),rand(12)],budget:rand(40)*12};}
function oracle(n,{opts,caps,budget}){const vals=Array(n+1).fill(Infinity);let nodes=0;function rec(used,path){nodes++;if(used.size===n){if(sum(path.map(o=>o.upfront||0))>budget)return;const gross=sum(path.map(o=>o.annual)),discount=sum(caps.map((cap,k)=>Math.min(cap,sum(path.filter(o=>o.cardIndex===k).map(o=>o.potential))))),changes=sum(path.map(o=>o.kind==='keep'&&o.cardIndex===undefined?0:o.indices.length));vals[changes]=Math.min(vals[changes],gross-discount*12);return;}const i=Array.from({length:n},(_,j)=>j).find(j=>!used.has(j));for(const o of opts.filter(o=>o.indices.includes(i)&&o.indices.every(j=>!used.has(j))))rec(new Set([...used,...o.indices]),[...path,o]);}rec(new Set(),[]);let best=Infinity;return {nodes,points:vals.flatMap((v,i)=>{if(v>=best)return [];best=v;return [[i,v]];})};}
let nodes=0,visits=0;for(let t=0;t<300;t++){const n=2+rand(5),x=instance(n),expected=oracle(n,x),primary=searchConstrained(n,x.opts,x.baseline,x.caps,x.budget),front=searchFrontier(n,x.opts,x.baseline,x.caps,x.budget,primary);assert.equal(front.complete,true,`completion ${t}`);assert.deepEqual(front.points.map(p=>[changedCount(p.chosen),p.best]),expected.points,`frontier ${t}`);for(const p of front.points){assert.equal(sum(p.chosen.map(o=>o.annual)),p.best);assert.equal(new Set(p.chosen.flatMap(o=>o.indices)).size,n);assert.equal(p.chosen.flatMap(o=>o.indices).length,n);assert.ok(sum(p.chosen.map(o=>o.upfront||0))<=x.budget);}nodes+=expected.nodes;visits+=primary.visited+front.visited;}
const x=instance(6);const incomplete=searchConstrained(6,x.opts,x.baseline,x.caps,x.budget,0);assert.equal(searchFrontier(6,x.opts,x.baseline,x.caps,x.budget,incomplete).complete,false);
const fixedOpts=[{indices:[0],kind:'keep',annual:120,mask:1n},{indices:[1],kind:'keep',annual:120,mask:2n},{indices:[0],kind:'switch',annual:60,mask:1n},{indices:[1],kind:'switch',annual:60,mask:2n}];const fixed=searchConstrained(2,fixedOpts,240,[],240);assert.equal(searchFrontier(2,fixedOpts,240,[],240,fixed,0).complete,false);
console.log(`PASS: 300 independent exhaustive cost/change frontier scenarios; oracle ${nodes} nodes, primary+frontier ${visits} nodes; promotion renewal, cashflow, freshness, budget and incomplete search.`);
