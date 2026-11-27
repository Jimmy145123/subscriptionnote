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
    disney:[['standard','유독 가입·연동 가능 / 스탠다드 기능이면 충분'],['premium','유독 가입·연동 가능 / 프리미엄 기능 필수'],['annual-standard','스탠다드 기능 충족 / 공식 연간 결제 전환 가능'],['annual-premium','프리미엄 기능 유지 / 공식 연간 결제 전환 가능']],
    nintendoonline:[['annual-personal','기본 개인 플랜(추가팩 제외) 연간 전환 가능']],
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
  function solve(subscriptions,offers,settings,monitor,today,catalog){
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
    const notes=[], diagnostics=[];
    const reference=new Map((Array.isArray(catalog)?catalog:(offers||[])).map(o=>[o.id,o]));
    const healthReason={not_approved:'공식 가격·조건 검토 중',bad_source:'공식 출처 확인 불가',not_verified:'검증일 확인 불가',stale:'수동 검증일 30일 초과',expired:'혜택 유효기간 종료',source_changed:'공식 페이지 변경 또는 접근 장애로 재검토 필요'};
    function diagnose(i,id,reason){
      const ref=reference.get(id);
      diagnostics.push({index:i,id,title:ref?ref.title:id,reason});
    }
    function unavailable(id){
      const ref=reference.get(id);
      if(!ref)return '지원 데이터 없음';
      const status=Health.evaluate(ref,monitor,today);
      return status==='ok'?'현재 혜택 목록과 검증 스냅샷 불일치 또는 미등록':healthReason[status]||'공식 데이터 확인 필요';
    }
    function add(indices,annual,title,sources,detail,kind){
      if(!Number.isSafeInteger(annual)||annual<0)return;
      const replaced=indices.reduce((n,i)=>n+costs[i],0);
      if(kind!=='keep'&&annual>=replaced)return false; // nonnegative independent costs: no reason to replace at equal/higher price
      options.push({indices,annual,title,sources,detail,kind,mask:indices.reduce((m,i)=>m|bit(i),0n)});return true;
    }
    rows.forEach((r,i)=>add([i],costs[i],r.name+' 유지',[], '등록한 결제액 유지','keep'));
    const selected=(i,allowed)=>count[keys[i]]===1&&allowed.includes(modes[i]);
    const offer=(id,model)=>{
      const o=approved.get(id);
      if(!o||o.priceModel!==model||!Array.isArray(o.requires)||!o.requires.every(k=>eligible[k]==='yes'))return null;
      return o;
    };
    const priced=(id,model)=>{const o=offer(id,model);return o&&Number.isSafeInteger(o.offerMonthlyKRW)&&o.offerMonthlyKRW>0?o:null;};
    function standalone(i,id,model,allowed,extra,confirmation){
      if(!selected(i,allowed)){diagnose(i,id,'선택한 필수 기능과 맞지 않거나 요금제 유지 설정');return;}
      if(confirmation===false){diagnose(i,id,'추가 적용 조건 미확인');return;}
      if(!approved.has(id)){diagnose(i,id,unavailable(id));return;}
      const o=priced(id,model); if(!o){diagnose(i,id,'할인 자격 또는 가격 조건 미충족');return;}
      if(!add([i],o.offerMonthlyKRW*12,o.title,[o],extra||o.conditions,'switch'))diagnose(i,id,'현재 결제액보다 저렴하지 않음');
    }
    function annualExact(i,id,mode){
      if(!selected(i,[mode])||cfg.annualConfirmed!==true){diagnose(i,id,'동일 기능 및 연간 선결제 조건 미확인');return;}
      if(!approved.has(id)){diagnose(i,id,unavailable(id));return;}
      const o=offer(id,'annual_exact');
      if(!o||!Number.isSafeInteger(o.offerAnnualKRW)||o.offerAnnualKRW<=0){diagnose(i,id,'연간 가격 확인 불가');return;}
      if(!add([i],o.offerAnnualKRW,o.title,[o],o.conditions,'switch'))diagnose(i,id,'현재 결제액보다 저렴하지 않음');
    }
    rows.forEach((r,i)=>{
      if(count[keys[i]]>1){notes.push(r.name+': 동일 서비스 복수 등록은 각각 유지합니다.');return;}
      if(!profiles(r.name).length){notes.push(r.name+': 현재 최적화 지원 범위 밖이므로 기존 결제액을 유지합니다.');return;}
      if(keys[i]==='spotify'){
        standalone(i,'verified-spotify-student','plan_switch',['online','offline'],null,cfg.studentConfirmed===true);
        standalone(i,'verified-spotify-basic','plan_switch',['online']);
      }
      if(keys[i]==='youtube-premium') standalone(i,'verified-youtube-lite','plan_switch',['lite']);
      if(keys[i]==='nintendoonline') annualExact(i,'catalog-v42-nintendo-year','annual-personal');
      if(keys[i]==='disney'){
        if(modes[i]==='annual-standard') annualExact(i,'catalog-v42-disney-standard-year','annual-standard');
        if(modes[i]==='annual-premium') annualExact(i,'catalog-v42-disney-premium-year','annual-premium');
        standalone(i,'verified-uplus-disney-standard','plan_switch',['standard']);
        standalone(i,'verified-uplus-disney-premium','plan_switch',['standard','premium']);
      }
      if(keys[i]==='netflix') standalone(i,'verified-netflix-ads','plan_switch',['ads']);
      if(keys[i]==='naverplus') standalone(i,'verified-naverplus-annual','annual_prepaid',['membership'],'연간 선결제 및 해지·환불 조건을 확인한 경우',cfg.annualConfirmed===true);
    });
    // A Naver content slot covers both rows; two bundles cannot share the membership.
    const naver=keys.indexOf('naverplus');
    const bundles={spotify:['verified-naverplus-spotify','online'],netflix:['verified-naverplus-netflix','ads'],pcgamepass:['verified-naverplus-gamepass','pc']};
    rows.forEach((r,i)=>{
      const b=bundles[keys[i]];if(!b||count[keys[i]]!==1)return;
      if(!selected(i,[b[1]])){diagnose(i,b[0],'선택한 필수 기능과 결합 상품 기능이 맞지 않음');return;}
      if(naver<0||count.naverplus!==1){diagnose(i,b[0],'네이버플러스 구독이 정확히 1건 등록되어 있어야 함');return;}
      if(cfg.naverConfirmed!==true||eligible.naverPlus!=='yes'){diagnose(i,b[0],'멤버십 가입 및 콘텐츠 변경 조건 미확인');return;}
      if(!approved.has(b[0])){diagnose(i,b[0],unavailable(b[0]));return;}
      const o=offer(b[0],'existing_membership');if(!o){diagnose(i,b[0],'결합 상품 적용 조건 미충족');return;}
      const variants=[{annual:costs[naver],sources:[],label:'기존 멤버십 유지'}];
      const annual=priced('verified-naverplus-annual','annual_prepaid');
      if(annual&&cfg.annualConfirmed===true&&selected(naver,['membership'])) variants.push({annual:annual.offerMonthlyKRW*12,sources:[annual],label:'연간 멤버십 전환'});
      let added=false;
      for(const v of variants) if(add([naver,i],v.annual,'네이버플러스 + '+o.title.split('에서 ').pop(),[o,...v.sources],v.label+' · 콘텐츠 1종 선택 · '+o.conditions,'bundle'))added=true;
      if(!added)diagnose(i,b[0],'현재 결제액보다 저렴하지 않음');
    });
    const {best,chosen,visited,pruned}=searchExactCover(rows.length,options,baseline,true);
    return {status:'ok',baselineAnnual:baseline,optimizedAnnual:best,savingsAnnual:baseline-best,
      selected:chosen.map(({mask,...rest})=>rest),candidateCount:options.length,visited,pruned,notes,diagnostics,
      alternatives:options.filter(o=>o.kind!=='keep'&&!chosen.includes(o)).map(({mask,...rest})=>rest)};
  }
  // Same search kernel for real optimizer and bounded synthetic benchmark.
  function searchExactCover(rowCount,options,baseline,optimize=true,limit=2000000){
    const bit=i=>1n<<BigInt(i);
    const byRow=Array.from({length:rowCount},(_,i)=>options.filter(o=>o.indices.includes(i)).sort((a,b)=>a.annual-b.annual||b.indices.length-a.indices.length));
    const full=(1n<<BigInt(rowCount))-1n;
    let best=baseline, chosen=options.filter(o=>o.kind==='keep'), visited=0,pruned=0;
    const memo=new Map();
    function dfs(mask,cost,path){
      visited++;
      if(visited>limit)throw new Error("Benchmark node limit");
      if(optimize&&cost>=best){pruned++;return;}
      if(mask===full){if(cost<best){best=cost;chosen=path.slice();}return;}
      if(optimize&&memo.has(mask)&&memo.get(mask)<=cost){pruned++;return;}
      if(optimize)memo.set(mask,cost);
      let i=0;while(mask&bit(i))i++;
      for(const o of byRow[i]){
        if(mask&o.mask){pruned++;continue;}
        path.push(o);dfs(mask|o.mask,cost+o.annual,path);path.pop();
      }
    }
    dfs(0n,0,[]);
    return {best,chosen,visited,pruned};
  }
  return {solve,profiles,annualCost,KEEP,MAX_ROWS,searchExactCover};
});
