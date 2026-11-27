/* Same-origin POST transport. Never retry a mutation automatically. */
(function(root){
  'use strict';
  root.SubscriptionNoteRequest=async function(endpoint,params){
    if(endpoint!=='/.netlify/functions/subscription-api')throw new Error('Netlify 동일 출처 API 설정이 필요합니다.');
    const body=Object.fromEntries(Object.entries(params).map(([k,v])=>[k,String(v)]));
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});
    let result;try{result=await response.json();}catch(e){throw new Error('서버 응답 형식을 확인해 주세요.');}
    if(!response.ok||!result||!result.success)throw new Error(result&&result.error||'서버 요청 실패');
    return result;
  };
})(typeof window!=='undefined'?window:globalThis);
