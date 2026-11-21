/* No real network calls or emails. Tests the Netlify same-origin JSONP bridge. */
'use strict';
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
(async () => {
  const pathUrl = pathToFileURL(path.resolve(__dirname,'../netlify/functions/subscription-api.mjs'));
  const handler = (await import(pathUrl.href)).default;
  const previousFetch = global.fetch;
  const previousUrl = process.env.SUBSCRIPTION_API_URL;
  process.env.SUBSCRIPTION_API_URL='https://script.google.com/macros/s/FAKE_TEST_DEPLOYMENT_123/exec';
  let calls=[];
  global.fetch = async (url,init) => {
    calls.push({url:String(url),init});
    return new Response(JSON.stringify({success:true,version:'subscription-v1',data:[{serviceName:'Spotify'}]}),{
      status:200,
      headers:{'content-type':'application/json'}
    });
  };
  // Mocks do not populate response.url: our handler defaults to the configured Google URL.
  const request=(query)=>new Request('https://test-subscriptionnote.netlify.app/.netlify/functions/subscription-api?'+query);
  try {
    let response=await handler(request('action=ping&callback=sncb_safe'));
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-type'),/javascript/);
    assert.equal(await response.text(),'sncb_safe({"success":true,"version":"subscription-v1","data":[{"serviceName":"Spotify"}]});');
    assert.ok(!calls[0].url.includes('callback='));
    assert.ok(calls[0].url.startsWith(process.env.SUBSCRIPTION_API_URL));
    assert.equal(calls[0].init.headers.accept,'application/json');
    response=await handler(request('action=read&table=discount_offers&callback=sncb_test&ownerKey=0123456789abcdef0123456789abcdef'));
    assert.equal(response.status,200);
    assert.match(calls[1].url,/table=discount_offers/);
    assert.match(calls[1].url,/ownerKey=/);
    assert.match(await response.text(),/^sncb_test\(/);
    const before=calls.length;
    response=await handler(request('action=ping&callback=alert(1)'));
    assert.equal(response.status,400);
    assert.equal(calls.length,before);
    response=await handler(request('action=read&table=nonexistent&callback=sncb_test'));
    assert.match(await response.text(),/지원하지 않는 테이블/);
    assert.equal(calls.length,before);
    global.fetch=async ()=>new Response('<html>Sign in to Google</html>',{status:200});
    response=await handler(request('action=ping&callback=sncb_test'));
    assert.match(await response.text(),/Apps Script 서버에 연결할 수 없습니다/);
    assert.equal(response.headers.get('cache-control'),'no-store, max-age=0');
    delete process.env.SUBSCRIPTION_API_URL;
    response=await handler(request('action=ping&callback=sncb_test'));
    assert.match(await response.text(),/URL 설정이 없습니다/);
    console.log('PASS: same-origin Netlify proxy, public JSONP, allowed API routes, invalid callback and backend errors.');
  } finally {
    global.fetch=previousFetch;
    if(previousUrl===undefined) delete process.env.SUBSCRIPTION_API_URL;
    else process.env.SUBSCRIPTION_API_URL=previousUrl;
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
