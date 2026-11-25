/* Core A: exact minimum-cost set partition over a conservative, curated catalog.
   Integer annual KRW avoids rounding errors for yearly subscriptions. */
(function(root,factory){
  if(typeof module==='object'&&module.exports) module.exports=factory(require('./offer-matcher.js'),require('./offer-health.js'));
  else root.SubscriptionNoteOptimizer=factory(root.SubscriptionNoteMatching,root.SubscriptionNoteOfferHealth);
})(typeof window!=='undefined'?window:globalThis,function(Matcher,Health){
  'use strict';
  const PROFILES={
    spotify:[['offline','음악 및 오프라인 다운로드 필수'],['online','온라인 음악 감상만 필요 (다운로드 불필요)']],
    netflix:[['ads','광고형 허용 (콘텐츠·기기 제한 수용)']],
    'youtube-premium':[['lite','Lite의 영상 범위만 필요 (음악·Shorts 등 제한 수용)']],
    pcgamepass:[['pc','PC Game Pass 이용권이면 충분']],
    naverplus:[['membership','네이버플러스 멤버십 유지']]
  };
  const KEEP='keep';
  const MAX_ROWS=30;
  function profiles(name){return PROFILES[Matcher.normalizedService(name)]||[];}
  function annualCost(row){
    if(!row||!(typeof row.amount==='number'||(typeof row.amount==='string'&&row.amount.trim()!==''))||!['monthly','yearly'].includes(row.cycle)) return null;
    const n=Number(row.amount);
    return Number.isSafeInteger(n)&&n>=0&&n<=100000000?n*(row.cycle==='monthly'?12:1):null;
  }
  function solve(subscriptions,offers,settings,monitor,today){
    const rows=Array.isArray(subscriptions)?subscriptions:[];
    const cfg=settings||{}, modes=cfg.modes||{}, eligible=cfg.eligibility||{};
    if(!rows.length) return {status:'empty'};
    if(rows.length>MAX_ROWS) return {status:'too_many',limit:MAX_ROWS};
    const costs=rows.map(annualCost);
    if(costs.some(x=>x===null)) return {status:'invalid_cost'};
    const keys=rows.map(r=>Matcher.normalizedService(r.name));
    const count=Object.create(null); keys.forEach(k=>{count[k]=(count[k]||0)+1;});
    const approved=new Map(Health.filter(offers,monitor,today).map(o=>[o.id,o]));
    const baseline=costs.reduce((a,b)=>a+b,0), options=[];
    const bit=i=>1n<<BigInt(i);
    const notes=[];
    function add(indices,annual,title,sources,detail,kind){
      if(!Number.isSafeInteger(annual)||annual<0)return;
      const replaced=indices.reduce((n,i)=>n+costs[i],0);
      if(kind!=='keep'&&annual>=replaced)return; // nonnegative independent costs: no reason to replace at equal/higher price
      options.push({indices,annual,title,sources,detail,kind,mask:indices.reduce((m,i)=>m|bit(i),0n)});
    }
    rows.forEach((r,i)=>add([i],costs[i],r.name+' 유지',[], '등록한 결제액 유지','keep'));
    const selected=(i,allowed)=>count[keys[i]]===1&&allowed.includes(modes[i]);
    const offer=(id,model)=>{
      const o=approved.get(id);
      if(!o||o.priceModel!==model||!Array.isArray(o.requires)||!o.requires.every(k=>eligible[k]==='yes'))return null;
      return o;
    };
    const priced=(id,model)=>{const o=offer(id,model);return o&&Number.isSafeInteger(o.offerMonthlyKRW)&&o.offerMonthlyKRW>0?o:null;};
    function standalone(i,id,model,allowed,extra){
      if(!selected(i,allowed))return;
      const o=priced(id,model); if(!o)return;
      add([i],o.offerMonthlyKRW*12,o.title,[o],extra||o.conditions,'switch');
    }
    rows.forEach((r,i)=>{
      if(count[keys[i]]>1){notes.push(r.name+': 동일 서비스 복수 등록은 각각 유지합니다.');return;}
      if(keys[i]==='spotify'){
        if(cfg.studentConfirmed===true) standalone(i,'verified-spotify-student','plan_switch',['online','offline']);
        standalone(i,'verified-spotify-basic','plan_switch',['online']);
      }
      if(keys[i]==='youtube-premium') standalone(i,'verified-youtube-lite','plan_switch',['lite']);
      if(keys[i]==='netflix') standalone(i,'verified-netflix-ads','plan_switch',['ads']);
      if(keys[i]==='naverplus'&&cfg.annualConfirmed===true) standalone(i,'verified-naverplus-annual','annual_prepaid',['membership'],'연간 선결제 및 해지·환불 조건을 확인한 경우');
    });
    // Naver Plus has exactly one content slot. A bundle replaces BOTH the membership
    // and one content subscription; disjoint masks forbid using that slot twice.
    const naver=keys.indexOf('naverplus');
    if(cfg.naverConfirmed===true&&eligible.naverPlus==='yes'&&naver>=0&&count.naverplus===1){
      const variants=[{annual:costs[naver],sources:[],label:'기존 멤버십 유지'}];
      const annual=priced('verified-naverplus-annual','annual_prepaid');
      if(annual&&cfg.annualConfirmed===true&&selected(naver,['membership'])) variants.push({annual:annual.offerMonthlyKRW*12,sources:[annual],label:'연간 멤버십 전환'});
      const bundles={spotify:['verified-naverplus-spotify','online'],netflix:['verified-naverplus-netflix','ads'],pcgamepass:['verified-naverplus-gamepass','pc']};
      rows.forEach((r,i)=>{
        const b=bundles[keys[i]];if(!b||!selected(i,[b[1]]))return;
        const o=offer(b[0],'existing_membership');if(!o)return;
        for(const v of variants) add([naver,i],v.annual,'네이버플러스 + '+o.title.split('에서 ').pop(),[o,...v.sources],v.label+' · 콘텐츠 1종 선택 · '+o.conditions,'bundle');
      });
    }
    if(cfg.naverConfirmed&&naver<0)notes.push('네이버플러스 비용이 등록되어 있지 않아 결합 상품은 제외합니다.');
    const byRow=rows.map((_,i)=>options.filter(o=>o.indices.includes(i)).sort((a,b)=>a.annual-b.annual||b.indices.length-a.indices.length));
    const full=(1n<<BigInt(rows.length))-1n;
    let best=baseline, chosen=options.filter(o=>o.kind==='keep'), visited=0,pruned=0;
    const memo=new Map();
    function dfs(mask,cost,path){
      visited++;
      if(cost>=best){pruned++;return;}
      if(mask===full){best=cost;chosen=path.slice();return;}
      if(memo.has(mask)&&memo.get(mask)<=cost){pruned++;return;}
      memo.set(mask,cost);
      let i=0;while(mask&bit(i))i++;
      for(const o of byRow[i]){
        if(mask&o.mask){pruned++;continue;}
        path.push(o);dfs(mask|o.mask,cost+o.annual,path);path.pop();
      }
    }
    dfs(0n,0,[]);
    return {status:'ok',baselineAnnual:baseline,optimizedAnnual:best,savingsAnnual:baseline-best,
      selected:chosen.map(({mask,...rest})=>rest),candidateCount:options.length,visited,pruned,notes};
  }
  return {solve,profiles,annualCost,KEEP,MAX_ROWS};
});
