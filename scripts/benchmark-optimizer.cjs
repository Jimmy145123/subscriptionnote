'use strict';
// Synthetic, non-commercial candidate graph: 2 single-row choices + adjacent pair options.
// Both searches use the actual production kernel. No claim about real catalog scale.
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {searchExactCover}=require('../js/subscription-optimizer.js');
function graph(n){const choices=[];function add(indices,annual,kind){choices.push({indices,annual,kind,mask:indices.reduce((m,i)=>m|(1n<<BigInt(i)),0n)});}for(let i=0;i<n;i++){add([i],120000,'keep');add([i],60000+i*100,'switch');if(i+1<n)add([i,i+1],90000+i*100,'bundle');}return choices;}
function measure(n,optimize){const options=graph(n),t=performance.now(),r=searchExactCover(n,options,120000*n,optimize);return {...r,ms:performance.now()-t};}
console.log('rows,candidates,exhaustive_nodes,pruned_nodes,exhaustive_ms,pruned_ms,optimal_annual');
for(const n of [4,8,12,14]){const full=measure(n,false),fast=measure(n,true);assert.equal(full.best,fast.best);assert.ok(fast.visited<=full.visited);console.log([n,graph(n).length,full.visited,fast.visited,full.ms.toFixed(3),fast.ms.toFixed(3),fast.best].join(','));}
