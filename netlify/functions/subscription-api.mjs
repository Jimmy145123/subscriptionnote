/**
 * Netlify same-origin bridge to the existing public Apps Script web app.
 * No cookies are forwarded. The Google web-app URL is read from Netlify
 * environment variables, not from the browser's Google account session.
 *
 * POST keeps personal fields out of request URLs. Optional proxy secret blocks direct legacy data GET.
 * Browser owner keys are still bearer capabilities, not user account authentication.
 */
const URL_PATTERN = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
const CALLBACK_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]{0,100}$/;
const ALLOWED_PARAMETERS = new Set([
  'action', 'table', 'ownerKey', 'id', 'data', 'email', 'consent', 'code'
]);
const ALLOWED_ACTIONS = new Set([
  'ping', 'read', 'insert', 'update', 'delete',
  'readReminderSettings', 'readReminderHistory', 'disableReminder', 'sendReminderCode', 'verifyReminderCode'
]);
const ALLOWED_TABLES = new Set([
  'subscriptions', 'visitors', 'tab_final', 'reminder_settings',
  'discount_offers', 'discount_reports'
]);

function reply(payload, callback, status = 200, upstreamMs) {
  const json = JSON.stringify(payload).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const isJsonp = !!callback && CALLBACK_PATTERN.test(callback);
  return new Response(isJsonp ? `${callback}(${json});` : json, {
    status,
    headers: {
      'content-type': isJsonp ? 'application/javascript; charset=utf-8' : 'application/json; charset=utf-8',
      'cache-control': 'no-store, max-age=0',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      ...(Number.isFinite(upstreamMs)?{'server-timing':`apps_script;dur=${Math.max(0,upstreamMs).toFixed(1)}`}:{}),
    }
  });
}

export default async function handler(request) {
  const url = new URL(request.url);
  const callback = url.searchParams.get('callback') || '';
  if (callback && !CALLBACK_PATTERN.test(callback)) {
    return reply({success:false,error:'Invalid callback'},'',400);
  }
  const error = (message, code=200) => reply({success:false,error:message},callback,code);
  if (!['GET','POST'].includes(request.method)) return error('지원하지 않는 요청 방식입니다.',405);
  const isPost=request.method==='POST';
  const secret=String(process.env.SUBSCRIPTION_PROXY_SECRET||'').trim();
  if (secret && !isPost && url.searchParams.get('action')!=='ping') return error('POST 요청이 필요합니다.',405);
  let params=url.searchParams;
  if (isPost) {
    if (url.search || !/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||'')) return error('JSON 본문이 필요합니다.',400);
    const origin=request.headers.get('origin');
    if (origin && origin!==url.origin) return error('다른 사이트의 요청은 허용하지 않습니다.',403);
    try {
      const raw=await request.text();
      if(raw.length>10000)return error('요청이 너무 깁니다.',413);
      const body=JSON.parse(raw);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!ALLOWED_PARAMETERS.has(k)||typeof body[k]!=='string'))return error('잘못된 요청 데이터입니다.',400);
      params=new URLSearchParams(body);
    }catch(e){return error('잘못된 JSON입니다.',400);}
  }
  if (url.search.length > 7500) return error('요청이 너무 깁니다.',413);
  const configured = String(process.env.SUBSCRIPTION_API_URL || '').trim();
  if (!URL_PATTERN.test(configured)) return error('Apps Script 백엔드 URL 설정이 없습니다.',503);
  const action = params.get('action') || '';
  const table = params.get('table') || '';
  if (!ALLOWED_ACTIONS.has(action)) return error('지원하지 않는 요청입니다.',400);
  if (action !== 'ping' && !ALLOWED_TABLES.has(table)) return error('지원하지 않는 테이블입니다.',400);
  if (action === 'ping' && table && !ALLOWED_TABLES.has(table)) return error('지원하지 않는 테이블입니다.',400);
  if (params.get('data')?.length > 5000) return error('요청 데이터가 너무 깁니다.',413);

  const upstreamUrl = new URL(configured);
  const body=Object.fromEntries([...params].filter(([key])=>ALLOWED_PARAMETERS.has(key)));
  if (isPost && secret) body.proxySecret=secret;
  if (!isPost) for(const [key,value] of Object.entries(body)) upstreamUrl.searchParams.append(key,value);
  // Server-side HTTP fetch avoids Google multi-login redirects in the user's browser.
  // A request with callback is deliberately forwarded as JSON, then rewrapped safely.
  let result;
  const upstreamStart=performance.now();
  try {
    const response = await fetch(upstreamUrl, {
      method:isPost?'POST':'GET',
      ...(isPost?{body:JSON.stringify(body)}:{}),
      redirect:'follow',
      signal:AbortSignal.timeout(19000),
      headers:{accept:'application/json',...(isPost?{'content-type':'application/json'}:{})}
    });
    if (!response.ok) return error('Google Apps Script 서버에서 HTTP '+response.status+' 오류가 발생했습니다.',502);
    const finalUrl = new URL(response.url || upstreamUrl.href);
    if (!['script.google.com','script.googleusercontent.com'].includes(finalUrl.hostname)) {
      return error('Google 계정 로그인 또는 웹 앱 접근 권한을 확인하세요.',502);
    }
    const raw = await response.text();
    if (raw.length > 1000000) return error('서버 응답이 허용된 크기를 초과했습니다.',502);
    result = JSON.parse(raw);
    if (!result || typeof result !== 'object' || Array.isArray(result) || typeof result.success !== 'boolean') {
      return error('Apps Script에서 예상하지 못한 응답을 받았습니다.',502);
    }
  } catch (e) {
    return error('Apps Script 서버에 연결할 수 없습니다. 배포 및 접근 권한을 확인하세요.',502);
  }
  return reply(result,callback,200,performance.now()-upstreamStart);
}
