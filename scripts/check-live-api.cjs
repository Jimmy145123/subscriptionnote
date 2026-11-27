#!/usr/bin/env node
'use strict';
/** Read-only end-to-end check of a deployed Google Apps Script backend.
 *   node scripts/check-live-api.cjs https://script.google.com/macros/s/.../exec
 * Never writes to a spreadsheet, never reads private subscription records.
 */
const {pathToFileURL} = require('node:url');
const endpoint = (process.argv[2] || process.env.SUBSCRIPTION_API_URL || '').trim();
function validateUrl(value) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(value)) {
    throw Error('Apps Script Web App /exec 주소를 전달하세요.');
  }
  return value;
}
function parsePayload(text, callback) {
  const raw = String(text || '').trim();
  if (raw.startsWith('{')) return JSON.parse(raw);
  const prefix = callback+'(';
  if (raw.startsWith(prefix) && raw.endsWith(');')) return JSON.parse(raw.slice(prefix.length, -2));
  if (raw.startsWith(prefix) && raw.endsWith(')')) return JSON.parse(raw.slice(prefix.length, -1));
  throw Error('API 응답을 JSON/JSONP로 해석할 수 없습니다. 배포 URL·공개 범위를 확인하세요.');
}
async function request(url, query) {
  const callback = 'sn_api_check';
  const secret=String(process.env.SUBSCRIPTION_PROXY_SECRET||'').trim();
  const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...query,...(secret?{proxySecret:secret}:{})}),signal:AbortSignal.timeout(18000),redirect:'follow'});
  if(!response.ok)throw Error('API HTTP '+response.status+' 응답');
  const body=await response.text();
  const result=parsePayload(body,callback);
  if(!result || result.success !== true)throw Error('API 반환 실패: '+String(result?.error||'unknown'));
  return result;
}
async function main() {
  validateUrl(endpoint);
  const ping=await request(endpoint,{action:'ping'});
  console.log('PASS: Apps Script ping (version='+String(ping.version||'unknown')+')');
  const offers=await request(endpoint,{action:'read',table:'discount_offers'});
  if(!Array.isArray(offers.data))throw Error('discount_offers 응답 data가 배열이 아닙니다.');
  const unsafe=offers.data.filter(x=>x.isDemo || x.status==='needs_review' || x.status==='archived_demo');
  if(unsafe.length)throw Error('공개 API에 미승인 또는 가상 혜택이 섞여 있습니다.');
  console.log('PASS: 공개 할인 API 응답 ('+offers.data.length+'개; 수동 확인일 30일 경과 시 0개 가능)');
  if(!offers.data.length)console.log('NOTE: 현재 공개 혜택이 없습니다. verifiedAt, status, validUntil을 확인하세요.');
  console.log('NEXT: 브라우저에서 구독 등록/조회 후 같은 내용이 Google Sheets subscriptions에 저장되는지 확인하세요.');
}
if (require.main === module) main().catch(e=>{console.error('FAIL: '+String(e.message||e));process.exitCode=1;});
module.exports={parsePayload,validateUrl};
