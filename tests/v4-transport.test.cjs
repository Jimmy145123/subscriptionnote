'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
(async()=>{
 const handler=(await import('../netlify/functions/subscription-api.mjs')).default;
 const origin='https://test.netlify.app', endpoint=origin+'/.netlify/functions/subscription-api';
 const oldFetch=global.fetch,oldUrl=process.env.SUBSCRIPTION_API_URL,oldSecret=process.env.SUBSCRIPTION_PROXY_SECRET;
 process.env.SUBSCRIPTION_API_URL='https://script.google.com/macros/s/TEST_DEPLOYMENT/exec';process.env.SUBSCRIPTION_PROXY_SECRET='test-only-secret';
 const calls=[];global.fetch=async(url,init)=>{calls.push({url:String(url),init});return Response.json({success:true,data:[]});};
 const body={action:'verifyReminderCode',table:'reminder_settings',ownerKey:'a'.repeat(32),code:'123456'};
 const post=(v,headers={})=>new Request(endpoint,{method:'POST',headers:{'content-type':'application/json',origin,...headers},body:JSON.stringify(v)});
 try{
  const timed=await handler(post(body));assert.equal(timed.status,200);assert.match(timed.headers.get('server-timing'),/^apps_script;dur=\d+\.\d$/);assert.equal(calls[0].init.method,'POST');assert.equal(calls[0].url,process.env.SUBSCRIPTION_API_URL);assert.equal(JSON.parse(calls[0].init.body).proxySecret,'test-only-secret');assert.equal(JSON.parse(calls[0].init.body).code,'123456');
  assert.equal((await handler(new Request(endpoint+'?action=read&table=subscriptions'))).status,405);
  assert.equal((await handler(post(body,{origin:'https://other.test'}))).status,403);
  assert.equal((await handler(post({...body,proxySecret:'bad'}))).status,400);
  assert.equal((await handler(post({...body,code:123456}))).status,400);
  assert.equal(calls.length,1);
  const props={getProperty:k=>k==='SUB_NOTE_PROXY_SECRET'?'test-only-secret':''};
  const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>props}});
  vm.runInContext(fs.readFileSync('backend/Code.gs','utf8'),ctx);
  ctx.apiResponse_=p=>p;ctx.routeRequest_=p=>({success:true,keys:Object.keys(p)});
  assert.equal(ctx.doGet({parameter:{action:'read'}}).success,false);
  assert.equal(ctx.doGet({parameter:{action:'ping'}}).success,true);
  assert.equal(ctx.doPost({postData:{contents:JSON.stringify(body)}}).success,false);
  const ok=ctx.doPost({postData:{contents:JSON.stringify({...body,proxySecret:'test-only-secret',callback:'bad'})}});
  assert.equal(ok.success,true);assert.ok(!ok.keys.includes('proxySecret')&&!ok.keys.includes('callback'));
  assert.equal(ctx.doPost({postData:{contents:'{bad'}}).success,false);
  const clientCalls=[];const client=vm.createContext({AbortSignal,fetch:async(u,o)=>{clientCalls.push({u,o});return {ok:true,json:async()=>({success:true})}}});client.window=client;
  vm.runInContext(fs.readFileSync('js/api-client.js','utf8'),client);
  await client.SubscriptionNoteRequest('/.netlify/functions/subscription-api',body);
  assert.equal(clientCalls[0].o.method,'POST');assert.equal(JSON.parse(clientCalls[0].o.body).code,'123456');assert.ok(!clientCalls[0].u.includes('123456'));
  await assert.rejects(client.SubscriptionNoteRequest('https://untrusted.test',body));assert.equal(clientCalls.length,1);
  console.log('PASS: client POST, proxy POST, secret enforcement, no sensitive query, cross-origin and malformed input rejection.');
 }finally{global.fetch=oldFetch;if(oldUrl===undefined)delete process.env.SUBSCRIPTION_API_URL;else process.env.SUBSCRIPTION_API_URL=oldUrl;if(oldSecret===undefined)delete process.env.SUBSCRIPTION_PROXY_SECRET;else process.env.SUBSCRIPTION_PROXY_SECRET=oldSecret;}
})().catch(e=>{console.error(e);process.exitCode=1});
