/* 방문 통계: 동의한 사용자만 기록합니다. 구독 조회용 ownerKey 원문은 전송하지 않습니다. */
(function(){
'use strict';
var CONSENT_KEY='subscription-notebook-analytics-consent';
var OWNER_STORAGE_KEY='subscription-notebook-owner-v1';
var ENDPOINT=window.SUBSCRIPTION_API_URL||'';
var banner=document.getElementById('privacy-consent');
if(!banner)return;
// A static deployment without a backend should not request an IP address or show a tracking consent.
if(!ENDPOINT){banner.classList.add('hidden');return;}
function padValue(value){return value<10?'0'+value:value;}
function getTimeStamp(){var d=new Date();return d.getFullYear()+'-'+padValue(d.getMonth()+1)+'-'+padValue(d.getDate())+' '+padValue(d.getHours())+':'+padValue(d.getMinutes())+':'+padValue(d.getSeconds());}
// app.js가 생성하는 ownerKey에서 분석용 ID를 단방향 해시로 파생합니다.
// 방문 기록에는 ownerKey 원문이 저장되지 않습니다.
function getVisitorId(){
  var key='';
  try{key=localStorage.getItem(OWNER_STORAGE_KEY)||'';}catch(e){}
  if(!/^[a-f0-9]{32}$/.test(key))return Promise.reject(new Error('No subscription browser key'));
  if(!window.crypto||!window.crypto.subtle||!window.TextEncoder)return Promise.reject(new Error('Web Crypto unavailable'));
  return window.crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)).then(function(buffer){
    return Array.from(new Uint8Array(buffer)).map(function(b){return b.toString(16).padStart(2,'0');}).join('').slice(0,32);
  });
}
function sendVisit(ip){
  if(!ENDPOINT){console.warn('방문 로그 전송 생략: API 설정 필요');return;}
  getVisitorId().then(function(id){
    var data=JSON.stringify({id:id,landingUrl:location.href,ip:ip||'unknown',referer:document.referrer,time_stamp:getTimeStamp(),utm:new URLSearchParams(location.search).get('utm')||'',device:/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)?'mobile':'desktop'});
    return window.SubscriptionNoteRequest(ENDPOINT,{action:'insert',table:'visitors',data:data});
  }).catch(function(err){console.warn('Visitor tracking skipped:',err.message);});
}
async function record(){
  let ip='unknown';
  try{const r=await fetch('https://jsonip.com',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(3500)});if(r.ok){const d=await r.json();if(typeof d.ip==='string')ip=d.ip;}}catch(e){}
  sendVisit(ip);
}
var choice=null;try{choice=localStorage.getItem(CONSENT_KEY);}catch(e){}
if(choice==='yes'){record();}else if(choice===null){banner.classList.remove('hidden');}
document.getElementById('consent-accept').addEventListener('click',function(){try{localStorage.setItem(CONSENT_KEY,'yes');}catch(e){}banner.classList.add('hidden');record();});
document.getElementById('consent-reject').addEventListener('click',function(){try{localStorage.setItem(CONSENT_KEY,'no');}catch(e){}banner.classList.add('hidden');});
})();
