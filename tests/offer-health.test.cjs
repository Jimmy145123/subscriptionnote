'use strict';
const assert = require('node:assert/strict');
const Health = require('../js/offer-health.js');
const offer = {id:'o1',status:'approved',isDemo:false,verifiedAt:'2026-11-21',validUntil:'',sourceUrl:'https://www.spotify.com/kr-ko/premium/'};
const checked = {schemaVersion:1,sources:{[offer.sourceUrl]:{state:'ok'}}};
assert.equal(Health.evaluate(offer,checked,'2026-11-21'),'ok');
assert.equal(Health.evaluate(offer,checked,'2026-12-21'),'ok');
assert.equal(Health.evaluate(offer,checked,'2026-12-22'),'stale');
assert.equal(Health.evaluate({...offer,verifiedAt:'not-a-date'},checked,'2026-11-21'),'not_verified');
assert.equal(Health.evaluate({...offer,verifiedAt:'2026-11-22'},checked,'2026-11-21'),'not_verified');
assert.equal(Health.evaluate({...offer,validUntil:'2026-11-20'},checked,'2026-11-21'),'expired');
assert.equal(Health.evaluate({...offer,status:'needs_review'},checked,'2026-11-21'),'not_approved');
assert.equal(Health.evaluate({...offer,isDemo:true},checked,'2026-11-21'),'not_approved');
assert.equal(Health.evaluate(offer,{sources:{[offer.sourceUrl]:{state:'needs_review'}}},'2026-11-21'),'source_changed');
assert.equal(Health.evaluate(offer,{sources:{[offer.sourceUrl]:{state:'unreachable'}}},'2026-11-21'),'source_changed');
assert.equal(Health.filter([offer,{...offer,id:'o2',status:'needs_review'}],checked,'2026-11-21').length,1);
assert.equal(Health.monitorSummary(null,'2026-11-21').kind,'missing');
assert.equal(Health.monitorSummary({schemaVersion:1,checkedAt:null,sources:{}},'2026-11-21').kind,'uninitialized');
const monitor={schemaVersion:1,checkedAt:'2026-11-21',sources:{
  a:{state:'ok',failures:0},b:{state:'ok',failures:1},c:{state:'needs_review',failures:0},d:{state:'unreachable',failures:3}
}};
assert.deepEqual(Health.monitorSummary(monitor,'2026-11-21'),{kind:'ok',total:4,changed:1,unreachable:1,retrying:1,checkedAt:'2026-11-21'});
assert.equal(Health.monitorSummary(monitor,'2026-11-29').kind,'old');
console.log('PASS: 30-day freshness, expired/invalid dates, page change, repeated access failure, and approved-only display.');
