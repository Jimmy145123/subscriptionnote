/* Same-origin POST transport. Never retry a mutation automatically. */
(function(root){
  'use strict';
  // Short-lived, same-tab display snapshot only. Never authorizes writes or calculations.
  const CACHE_KEY='sn-subscription-display-v4.1';
  const TTL=120000;
  let generation=0;
  const validOwner=owner=>/^[a-f0-9]{32}$/.test(owner||'');
  const fields=['id','name','category','amount','cycle','nextDate','source'];
  function snapshot(rows){
    if(!Array.isArray(rows)||rows.length>500||rows.some(r=>!r||typeof r.id!=='string'||typeof r.name!=='string'||typeof r.category!=='string'||typeof r.amount!=='number'||!Number.isFinite(r.amount)||!['monthly','yearly'].includes(r.cycle)||typeof r.nextDate!=='string'))return null;
    return rows.map(r=>Object.fromEntries(fields.map(k=>[k,r[k]])));
  }
  root.SubscriptionNoteCache={
    read(owner){
      try{
        if(!validOwner(owner)||root.localStorage.getItem('subscription-notebook-owner-v1')!==owner)return null;
        const cached=JSON.parse(root.sessionStorage.getItem(CACHE_KEY)||'null');
        const age=cached?Date.now()-cached.savedAt:Infinity;
        if(!cached||cached.owner!==owner||!Number.isFinite(age)||age<0||age>TTL)return null;
        const data=snapshot(cached.data);
        return data===null?null:{data,savedAt:cached.savedAt};
      }catch(e){return null;}
    },
    invalidate(){generation++;try{root.sessionStorage.removeItem(CACHE_KEY);}catch(e){}}
  };
  function store(owner,rows,requestGeneration){
    if(generation!==requestGeneration||!validOwner(owner))return;
    try{
      if(root.localStorage.getItem('subscription-notebook-owner-v1')!==owner)return;
      const data=snapshot(rows);
      if(data===null){root.SubscriptionNoteCache.invalidate();return;}
      root.sessionStorage.setItem(CACHE_KEY,JSON.stringify({owner,savedAt:Date.now(),data}));
    }catch(e){} // Storage unavailable is never a network failure.
  }
  root.SubscriptionNoteRequest=async function(endpoint,params){
    if(endpoint!=='/.netlify/functions/subscription-api')throw new Error('Netlify 동일 출처 API 설정이 필요합니다.');
    const isSubscription=params.table==='subscriptions';
    const isRead=isSubscription&&params.action==='read';
    if(isSubscription&&['insert','update','delete'].includes(params.action))root.SubscriptionNoteCache.invalidate();
    const requestGeneration=generation;
    const body=Object.fromEntries(Object.entries(params).map(([k,v])=>[k,String(v)]));
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});
    let result;try{result=await response.json();}catch(e){throw new Error('서버 응답 형식을 확인해 주세요.');}
    if(!response.ok||!result||!result.success)throw new Error(result&&result.error||'서버 요청 실패');
    if(isRead)store(params.ownerKey,result.data,requestGeneration);
    return result;
  };
})(typeof window!=='undefined'?window:globalThis);
