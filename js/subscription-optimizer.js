/* Core A: exact minimum-cost set partition over a conservative, curated catalog.
   Integer annual KRW avoids rounding errors for yearly subscriptions. */
(function(root,factory){
  if(typeof module==='object'&&module.exports) module.exports=factory(require('./offer-matcher.js'),require('./offer-health.js'));
  else root.SubscriptionNoteOptimizer=factory(root.SubscriptionNoteMatching,root.SubscriptionNoteOfferHealth);
})(typeof window!=='undefined'?window:globalThis,function(Matcher,Health){
  'use strict';
  const PROFILES={
    spotify:[['offline','음악 및 오프라인 다운로드 필수'],['online','온라인 음악 감상만 필요 (다운로드 불필요)']],
    netflix:[['ads','광고형 허용 (콘텐츠·기기 제한 수용)'],['standard','스탠다드 이상 (무광고·FHD·동시 2대)'],['premium','프리미엄 필수 (4K·동시 4대)']],
    'youtube-premium':[['lite','Lite의 영상 범위만 필요 (음악·Shorts 등 제한 수용)'],['full','Premium 전체 기능 유지, 결제 경로 변경 허용']],
    disney:[['standard','유독 가입·연동 가능 / 스탠다드 기능이면 충분'],['premium','유독 가입·연동 가능 / 프리미엄 기능 필수'],['annual-standard','스탠다드 기능 충족 / 공식 연간 결제 전환 가능'],['annual-premium','프리미엄 기능 유지 / 공식 연간 결제 전환 가능']],
    nintendoonline:[['annual-personal','기본 개인 플랜(추가팩 제외) 연간 전환 가능']],
    pcgamepass:[['pc','PC Game Pass 이용권이면 충분']],
    naverplus:[['membership','네이버플러스 멤버십 유지']]
  };
  // Explicit per-product confirmations, not a blanket student flag.
  const EDUCATION={notion:'catalog-v42-notion-education',figma:'catalog-v42-figma-edu',githubcopilot:'catalog-v42-copilot-student',jetbrains:'catalog-v42-jetbrains-edu',autodesk:'catalog-v42-autodesk-edu',github:'catalog-v43-github-pro-edu',termius:'catalog-v43-termius-edu',unity:'catalog-v43-unity-edu'};
  Object.keys(EDUCATION).forEach(k=>{PROFILES[k]=[['edu','공식 교육 플랜 자격·기능·사용 목적 및 12개월 무료 유지 가능 확인']];});
  // Only catalog promotions with a known full duration and explicit account-level consent.
  const PROMOTIONS={frontendmasters:{id:'catalog-v43-frontendmasters-edu',months:6}};
  Object.keys(PROMOTIONS).forEach(k=>{PROFILES[k]=[['promo','학생 무료 기간 적용 가능 · 종료 후 월간 구독 유지']];});
  function promotion(name){const key=Matcher.normalizedService(name);return Object.prototype.hasOwnProperty.call(PROMOTIONS,key)?PROMOTIONS[key]:null;}
  const CARDS=[
    {key:'kb',id:'catalog-v43-kb-need-pay',name:'KB NEED Pay',rate:30,perCharge:3000,cap:5000,services:['netflix','youtube-premium','disney','tving','wavve','spotify','naverplus','kurly','baeminclub']},
    {key:'shinhan',id:'catalog-v43-shinhan-subscribe',name:'신한 구독 좋아요',rate:100,perCharge:Infinity,cap:20000,services:['netflix','youtube-premium','disney','tving','watcha','wavve','melon','genie','millie','ridiselect','coupangwow','naverplus','yogipass','tworld','laundry']}
  ];
  const DIRECT_SWITCHES=new Set(['verified-spotify-student','verified-spotify-basic','verified-netflix-ads']);
  function cardSupported(name,cardKey){return CARDS.some(c=>(!cardKey||c.key===cardKey)&&c.services.includes(Matcher.normalizedService(name)));}
  const KEEP='keep';
  const MAX_ROWS=30;
  function profiles(name){const k=Matcher.normalizedService(name);return Object.prototype.hasOwnProperty.call(PROFILES,k)?PROFILES[k]:[];}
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
    function add(indices,annual,title,sources,detail,kind,extra={}){
      if(!Number.isSafeInteger(annual)||annual<0)return;
      const replaced=indices.reduce((n,i)=>n+costs[i],0);
      if(kind!=='keep'&&annual>=replaced)return false; // nonnegative independent costs: no reason to replace at equal/higher price
      const upfront=sources.some(o=>['annual_exact','annual_prepaid'].includes(o.priceModel))?annual:0;
      options.push({indices,annual,title,sources,detail,kind,upfront,...extra,mask:indices.reduce((m,i)=>m|bit(i),0n)});return true;
    }
    rows.forEach((r,i)=>add([i],costs[i],r.name+' 유지',[], '등록한 결제액 유지','keep',{billing:r.cycle}));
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
      if(Object.prototype.hasOwnProperty.call(EDUCATION,keys[i])){
        const id=EDUCATION[keys[i]],o=approved.get(id);
        if(!selected(i,['edu']))diagnose(i,id,'교육 플랜의 사용 목적·기능·자격 및 12개월 무료 유지 미확인');
        else if(!o||o.validUntil)diagnose(i,id,unavailable(id));
        else if(!add([i],0,o.title,[o],o.conditions+' · 자격 및 무료 이용이 12개월 유지된다고 확인한 경우','switch'))diagnose(i,id,'현재 비용보다 저렴하지 않음');
      }
      const promo=promotion(r.name);
      if(promo){
        const o=approved.get(promo.id), renewal=cfg.promoRenewals&&cfg.promoRenewals[i];
        if(!selected(i,['promo'])||r.cycle!=='monthly'||!Number.isSafeInteger(renewal)||renewal<=0||renewal>100000000)diagnose(i,promo.id,'월간 구독·계정 자격·무료 기간 및 종료 후 실제 원화 월 요금 미확인');
        else if(!o||o.validUntil)diagnose(i,promo.id,unavailable(promo.id));
        else {
          const monthlyCosts=Array.from({length:12},(_,m)=>m<promo.months?0:renewal);
          if(!add([i],monthlyCosts.reduce((a,b)=>a+b,0),o.title,[o],o.conditions+' · 본인 계정에서 전체 무료 기간·기존 결제 종료·동일 기능 확인. 종료 후 월 '+renewal+'원으로 다시 가입하는 가정','switch',{monthlyCosts,promotionMonths:promo.months,billing:'monthly'}))diagnose(i,promo.id,'무료 기간 종료 후 비용까지 포함하면 현재보다 저렴하지 않음');
        }
      }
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
      const variants=[{annual:costs[naver],sources:[],label:'기존 멤버십 유지',billing:rows[naver].cycle}];
      const annual=priced('verified-naverplus-annual','annual_prepaid');
      if(annual&&cfg.annualConfirmed===true&&selected(naver,['membership'])) variants.push({annual:annual.offerMonthlyKRW*12,sources:[annual],label:'연간 멤버십 전환',billing:'yearly'});
      let added=false;
      for(const v of variants) if(add([naver,i],v.annual,'네이버플러스 + '+o.title.split('에서 ').pop(),[o,...v.sources],v.label+' · 콘텐츠 1종 선택 · '+o.conditions,'bundle',{billing:v.billing}))added=true;
      if(!added)diagnose(i,b[0],'현재 결제액보다 저렴하지 않음');
    });
    // Contract is a separate consent from annual prepayment. Never combine partner billing with card discounts.
    const yt=keys.indexOf('youtube-premium'), nf=keys.indexOf('netflix'), doubleId='catalog-v43-uplus-double';
    if(yt>=0&&nf>=0&&count['youtube-premium']===1&&count.netflix===1){
      const o=approved.get(doubleId), prices={ads:18900,standard:24400,premium:26900};
      const price=Object.prototype.hasOwnProperty.call(prices,modes[nf])?prices[modes[nf]]:null;
      if(cfg.contractConfirmed===true&&selected(yt,['lite','full'])&&price&&o&&!o.validUntil){
        add([yt,nf],price*12,'유독 Netflix + YouTube Premium',[o],o.conditions+' · 12개월 약정, 매월 결제 · Netflix '+modes[nf]+' · 공식 옵션 가격 확인','bundle',{contract:true});
      }else diagnose(nf,doubleId,!o?unavailable(doubleId):'12개월 약정·계정 연결·두 서비스 기능 조건 미확인');
    }
    // Card limits are the user's available monthly allowance AFTER other charges.
    // No automatic new card issuance, annual bills, partner bills or duplicate service charges.
    const caps=CARDS.map(c=>{const n=cfg.cardLimits&&cfg.cardLimits[c.key];return Number.isSafeInteger(n)&&n>0&&n<=(c.key==='shinhan'?(cfg.shinhanTier===20000?20000:12000):c.cap)&&approved.has(c.id)&&!approved.get(c.id).validUntil?n:0;});
    const direct=cfg.directRows||{};
    for(const o of options.slice()){
      if(o.indices.length!==1||o.upfront||o.contract||o.annual%12!==0)continue;
      const i=o.indices[0];
      if(direct[i]!==true||count[keys[i]]!==1||rows[i].cycle!=='monthly')continue;
      if(o.kind!=='keep'&&!(o.kind==='switch'&&o.sources.length===1&&DIRECT_SWITCHES.has(o.sources[0].id)))continue;
      CARDS.forEach((c,k)=>{
        if(!caps[k]||!c.services.includes(keys[i]))return;
        const potential=Math.min(c.perCharge,Math.floor(o.annual/12*c.rate/100));
        if(potential<=0)return;
        options.push({...o,kind:o.kind==='keep'?'payment':o.kind,title:o.title+' · '+c.name+' 결제',sources:[...o.sources,approved.get(c.id)],detail:o.detail+' · 직접 월 정기결제, 카드 적용 가능 및 기존 할인 미반영 확인',cardIndex:k,cardName:c.name,potential});
      });
    }
    CARDS.forEach((c,k)=>{if(cfg.cardLimits&&cfg.cardLimits[c.key]>0&&!caps[k])notes.push(c.name+': 공식 출처 또는 입력 한도 확인 필요 (자동 계산 제외)');});
    const budget=cfg.prepayBudget==null?baseline:cfg.prepayBudget;
    if(!Number.isSafeInteger(budget)||budget<0)return {status:'invalid_budget'};
    const primary=searchConstrained(rows.length,options,baseline,caps,budget);
    const frontier=cfg.recommendations===true?searchFrontier(rows.length,options,baseline,caps,budget,primary):null;
    const {best,visited,pruned,complete}=primary;
    // Among equal-cost solutions, prefer the one affecting fewer registrations if discovered.
    const chosen=frontier?frontier.points.find(p=>p.best===best).chosen:primary.chosen;
    const supported=new Set(options.flatMap(o=>o.sources.map(s=>s.id)));
    const cardSavings=chosen.reduce((sum,o)=>sum+(o.cardAppliedAnnual||0),0);
    const upfront=chosen.reduce((sum,o)=>sum+(o.upfront||0),0);
    return {status:'ok',baselineAnnual:baseline,optimizedAnnual:best,savingsAnnual:baseline-best,
      selected:chosen.map(({mask,...rest})=>rest),changedRows:changedCount(chosen),cashflow:cashflow(chosen),baselineCashflow:cashflow(options.filter(o=>o.kind==='keep'&&o.cardIndex===undefined)),frontier:frontier?{complete:frontier.complete,visited:frontier.visited,points:frontier.points.map(p=>({annual:p.best,changes:changedCount(p.chosen),upfront:p.chosen.reduce((a,o)=>a+(o.upfront||0),0),selected:p.chosen.map(({mask,...rest})=>rest)}))}:null,candidateCount:options.length,visited,pruned,complete,cardSavings,upfront,supportedOfferCount:supported.size,notes,diagnostics,
      alternatives:options.filter(o=>o.kind!=='keep'&&o.cardIndex===undefined&&!chosen.some(x=>x.mask===o.mask&&x.title===o.title)).map(({mask,...rest})=>rest)};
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
  // Exact constrained set partition. Each monthly recurring card transaction consumes
  // a shared remaining cap once; no two cards can pay the same candidate.
  // All net incremental costs are nonnegative. Relaxing caps/budget gives a valid lower bound.
  function searchConstrained(rowCount,options,baseline,caps=[],budget=baseline,limit=150000,maxChanges=rowCount){
    const full=(1n<<BigInt(rowCount))-1n,bit=i=>1n<<BigInt(i);
    const optimistic=o=>o.annual-12*Math.min(o.potential||0,caps[o.cardIndex]||0);
    const byRow=Array.from({length:rowCount},(_,i)=>options.filter(o=>o.indices.includes(i)).sort((a,b)=>optimistic(a)-optimistic(b)||b.indices.length-a.indices.length));
    const lower=byRow.map(opts=>Math.min(...opts.map(o=>Math.floor(optimistic(o)/o.indices.length))));
    let best=baseline,chosen=options.filter(o=>o.kind==='keep'&&o.cardIndex===undefined),visited=0,pruned=0,complete=true;
    const memo=new Map();
    function dfs(mask,cost,remaining,used,changes,path){
      if(!complete)return;
      if(visited>=limit){complete=false;return;}
      visited++;
      if(cost>=best){pruned++;return;}
      if(mask===full){best=cost;chosen=path.slice();return;}
      let bound=cost,i=-1;
      for(let j=0;j<rowCount;j++)if(!(mask&bit(j))){if(i<0)i=j;bound+=lower[j];}
      if(bound>=best){pruned++;return;}
      const key=mask.toString()+'|'+remaining.join(',')+'|'+used+(maxChanges<rowCount?'|'+changes:'');
      if(memo.has(key)&&memo.get(key)<=cost){pruned++;return;}
      memo.set(key,cost);
      for(const o of byRow[i]){
        const nextUsed=used+(o.upfront||0);
        const nextChanges=changes+optionChanges(o);
        if((mask&o.mask)||nextUsed>budget||nextChanges>maxChanges){pruned++;continue;}
        const next=remaining.slice();let discount=0;
        if(o.cardIndex!==undefined){discount=Math.min(next[o.cardIndex],o.potential||0);if(!discount)continue;next[o.cardIndex]-=discount;}
        const applied=12*discount;
        path.push({...o,grossAnnual:o.annual,annual:o.annual-applied,cardAppliedAnnual:applied});
        dfs(mask|o.mask,cost+o.annual-applied,next,nextUsed,nextChanges,path);path.pop();
        if(!complete)break;
      }
    }
    dfs(0n,0,caps.slice(),0,0,[]);
    return {best,chosen,visited,pruned,complete};
  }
  // Count affected registrations, including payment changes and all members of a bundle.
  function optionChanges(o){return o.kind==='keep'&&o.cardIndex===undefined?0:o.indices.length;}
  function changedCount(chosen){return chosen.reduce((n,o)=>n+optionChanges(o),0);}
  // Epsilon-constraint method: repeatedly solve with strictly fewer affected rows.
  // Equal-cost points with more affected rows are dominated. A shared extra node
  // budget avoids blocking the browser for 30 separate unrestricted searches.
  function searchFrontier(n,options,baseline,caps,budget,primary,limit=100000){
    let visited=0,complete=primary.complete;
    const points=[primary,{best:baseline,chosen:options.filter(o=>o.kind==='keep'&&o.cardIndex===undefined)}];
    let max=changedCount(primary.chosen)-1;
    while(complete&&max>0){
      if(visited>=limit){complete=false;break;}
      const p=searchConstrained(n,options,baseline,caps,budget,limit-visited,max);
      visited+=p.visited;points.push(p);
      if(!p.complete){complete=false;break;}
      max=changedCount(p.chosen)-1;
    }
    const sorted=points.sort((a,b)=>changedCount(a.chosen)-changedCount(b.chosen)||a.best-b.best);
    let lowest=Infinity;
    return {complete,visited,points:sorted.filter(p=>{if(p.best>=lowest)return false;lowest=p.best;return true;})};
  }
  // 12 billing periods aligned to the hypothetical transition, not calendar dates.
  // Existing annual renewals are placed in period 1 too; no extra prepay budget used.
  function cashflow(chosen){
    const result=Array(12).fill(0);
    for(const o of chosen){
      const gross=o.grossAnnual??o.annual;
      const discount=(o.cardAppliedAnnual||0)/12;
      const monthly=o.monthlyCosts||Array.from({length:12},(_,m)=>o.upfront||o.billing==='yearly'?(m===0?gross:0):gross/12);
      monthly.forEach((v,m)=>result[m]+=v-discount);
    }
    return result;
  }
  return {solve,profiles,promotion,annualCost,KEEP,MAX_ROWS,searchExactCover,searchConstrained,searchFrontier,changedCount,cashflow,cardSupported};
});
