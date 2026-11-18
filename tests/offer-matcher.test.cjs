/* No runtime deps: node tests/offer-matcher.test.cjs */
'use strict';
const assert = require('node:assert/strict');
const m = require('../js/offer-matcher.js');

assert.equal(m.normalizedService('YouTube Premium'), 'youtube-premium');
assert.equal(m.normalizedService('유튜브 프리미엄'), 'youtube-premium');
assert.equal(m.normalizedService('ChatGPT Plus'), 'chatgpt');
assert.equal(m.normalizedService('멜론'), 'melon');
assert.equal(m.matches({name:'유튜브 프리미엄'}, {serviceName:'YouTube Premium'}), true);
assert.equal(m.matches({name:'YouTube Music'}, {serviceName:'유튜브 프리미엄'}), false);
assert.equal(m.matches({name:'Netflix'}, {serviceName:'Spotify'}), false);
assert.equal(m.matches({name:'AB'}, {serviceName:'AB plus'}), false);
assert.equal(m.matches({name:'Watermelon'}, {serviceName:'Melon'}), false);
assert.equal(m.matches({name:'Notion'}, {serviceName:'노션'}), true);
const subs = [
  {name:'멜론',amount:12000,cycle:'monthly'},
  {name:'유튜브 프리미엄',amount:144000,cycle:'yearly'},
  {name:'넷플릭스',amount:5000,cycle:'monthly'}
];
const offers = [
  {serviceName:'Melon'},
  {serviceName:'YouTube Music'},
  {serviceName:'YouTube Premium'},
  {serviceName:'ChatGPT'}
];
assert.equal(m.matchingOffers(subs,offers).length, 2);
assert.equal(m.coveredSubscriptions(subs,offers).length, 2);
assert.equal(m.monthlySpend(subs), 29000);
assert.equal(m.monthlySpend([{name:'a',amount:-1},{name:'b',amount:'oops'}]), 0);
console.log('PASS: offer matching aliases, false positives, and monthly cost.');
