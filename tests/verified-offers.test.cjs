const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const matcher = require('../js/offer-matcher.js');
const script = fs.readFileSync(require('node:path').join(__dirname,'..','js','verified-offers.js'),'utf8');
const ctx = {window:{}}; vm.runInNewContext(script,ctx);
const all=ctx.window.SubscriptionNoteOfficialOffers;
const legacy=all.filter(x=>!x.id.startsWith('catalog-v42-'));
const good=legacy.filter(x=>x.status==='approved' && !x.isDemo);
const pending=legacy.filter(x=>x.status==='needs_review');
assert.equal(legacy.length,21); assert.equal(good.length,13); assert.equal(pending.length,8);
for(const offer of good){ assert.ok(/^https:\/\//.test(offer.sourceUrl)); assert.equal(offer.verifiedAt,'2026-11-21');}
assert.equal(matcher.matchingOffers([{name:'유튜브 프리미엄'}],good).length,1);
assert.ok(matcher.matchingOffers([{name:'Spotify'}],good).length>=3);
assert.equal(matcher.matchingOffers([{name:'넷플릭스'}],good).length,1);
assert.ok(matcher.matchingOffers([{name:'네이버플러스'}],good).length>=1);
assert.ok(matcher.matchingOffers([{name:'Apple Music'}],good).length>=2);
assert.equal(matcher.monthlySpend([{name:'Spotify',amount:11990,cycle:'monthly'}]),11990);
console.log('PASS: 13 approved official-source offers, 8 under review, matching and spending.');
