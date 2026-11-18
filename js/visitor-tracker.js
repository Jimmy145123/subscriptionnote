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
    var callback='cbVisit'+Math.random().toString(36).slice(2);
    var script=document.createElement('script');var finished=false;
    function cleanup(){if(finished)return;finished=true;try{delete window[callback];}catch(e){window[callback]=undefined;}if(script.parentNode)script.parentNode.removeChild(script);}
    window[callback]=function(result){console.log('Visitor event logged',result&&result.success);cleanup();};
    script.onerror=cleanup;
    script.src=ENDPOINT+'?action=insert&table=visitors&data='+encodeURIComponent(data)+'&callback='+encodeURIComponent(callback);
    document.head.appendChild(script);
  }).catch(function(err){console.warn('Visitor tracking skipped:',err.message);});
}
function record(){
  var jsonip=document.createElement('script');var callback='cbIp'+Math.random().toString(36).slice(2);var sent=false;
  function finish(ip){if(sent)return;sent=true;try{delete window[callback];}catch(e){window[callback]=undefined;}if(jsonip.parentNode)jsonip.parentNode.removeChild(jsonip);sendVisit(ip);}
  window[callback]=function(data){finish(data&&data.ip?data.ip:'unknown');};
  jsonip.onerror=function(){finish('unknown');};
  jsonip.src='https://jsonip.com?format=jsonp&callback='+encodeURIComponent(callback);
  document.head.appendChild(jsonip);
  setTimeout(function(){finish('unknown');},3500);
}
var choice=null;try{choice=localStorage.getItem(CONSENT_KEY);}catch(e){}
if(choice==='yes'){record();}else if(choice===null){banner.classList.remove('hidden');}
document.getElementById('consent-accept').addEventListener('click',function(){try{localStorage.setItem(CONSENT_KEY,'yes');}catch(e){}banner.classList.add('hidden');record();});
document.getElementById('consent-reject').addEventListener('click',function(){try{localStorage.setItem(CONSENT_KEY,'no');}catch(e){}banner.classList.add('hidden');});
})();
