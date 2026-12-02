/* 구독노트 할인 안내 · 데모데이 구현
   검증된 할인만 실혜택으로 게시하고, 미검증 제보는 검토 대기 상태로 저장합니다. */
(function () {
  'use strict';

  const API_URL = window.SUBSCRIPTION_API_URL || '';
  const evaluationEnabled = typeof location !== 'undefined' && new URLSearchParams(location.search || '').get('examples') === '1';
  const Matcher = window.SubscriptionNoteMatching;
  const Health = window.SubscriptionNoteOfferHealth;
  const OWNER_STORAGE_KEY = 'subscription-notebook-owner-v1';
  const OLD_LOCAL_KEY = 'subscription-notebook-v1';
  // These are manually verified snapshots from official Korean provider pages.
  // They are not real-time APIs, and their validity must be rechecked.
  const OFFICIAL_ALL = Array.isArray(window.SubscriptionNoteOfficialOffers)
    ? window.SubscriptionNoteOfficialOffers : [];
  const OFFICIAL_BY_ID = Object.fromEntries(OFFICIAL_ALL.map(o => [o.id,o]));
  let sourceMonitor = null;
  const OFFICIAL_OFFERS = Health.filter(OFFICIAL_ALL, sourceMonitor);
  const PROFILE_KEY = 'subscription-note-discount-conditions-v1';
  let eligibility = {uplusVIP:'unknown',newCustomer:'unknown'};
  const demoEligibility = {uplusVIP:'unknown',newCustomer:'unknown'};
  let actualSubscriptions = [], actualOffers = [], loading = false, monitorLoading = true;
  // Reproducible historical evaluation, never used with real subscriptions.
  const DEMO_DAY = '2026-11-27';
  const demoRow=(id,name,amount)=>({id:'demo-'+id,name,amount,cycle:'monthly'});
  const DEMOS={
    basic:{rows:[demoRow('spotify','Spotify',11990),demoRow('netflix','넷플릭스',13500),demoRow('naver','네이버플러스',4900)],modes:['offline','ads','membership'],flags:['student','annual','naver']},
    cards:{rows:[demoRow('netflix','Netflix',13500),demoRow('youtube','유튜브',14900)],modes:['standard','full'],flags:[]},
    annual:{rows:[demoRow('disney','Disney+',9900),demoRow('nintendo','Nintendo Switch Online',5900)],modes:['annual-standard','annual-personal'],flags:['annual']},
    promo:{rows:[demoRow('frontend','Frontend Masters',40000)],modes:['promo'],flags:[],renewal:'40000'}
  };
  let demoKey='basic';
  const demo=()=>DEMOS[demoKey];
  const state = {offers:OFFICIAL_OFFERS.slice(), subscriptions:[], view:'all', search:'', live:false, simulated:false};
  let ownerKey = '';
  const Optimizer = window.SubscriptionNoteOptimizer;
  const Icons=window.SubscriptionNoteIcons;
  const mark=(name,category)=>Icons?Icons.html(name,category):'';
  let offerType='all',offerSort='relevance',autoOnly=false;
  const AUTO_IDS=new Set(['verified-spotify-student','verified-spotify-basic','verified-youtube-lite','verified-netflix-ads','verified-naverplus-annual','verified-naverplus-spotify','verified-naverplus-netflix','verified-naverplus-gamepass','verified-uplus-disney-standard','verified-uplus-disney-premium','catalog-v42-nintendo-year','catalog-v42-disney-standard-year','catalog-v42-disney-premium-year','catalog-v43-uplus-double','catalog-v43-kb-need-pay','catalog-v43-shinhan-subscribe','catalog-v42-notion-education','catalog-v42-figma-edu','catalog-v42-copilot-student','catalog-v42-jetbrains-edu','catalog-v42-autodesk-edu','catalog-v43-github-pro-edu','catalog-v43-termius-edu','catalog-v43-unity-edu','catalog-v43-frontendmasters-edu']);
  const autoSupported=o=>AUTO_IDS.has(o.id)&&matchesCurated(o);
  const typeOf=o=>o.offerType==='partner'?'bundle':['student','annual','bundle','card','family','trial'].includes(o.offerType)?o.offerType:'other';
  let optimizerSignature = '';
  let subscriptionsReady = false;
  let offerDataReady = false;


  function el(id) { return document.getElementById(id); }
  function escapeHTML(input) {
    return String(input == null ? '' : input).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function safeUrl(raw) {
    try {
      const url = new URL(String(raw || '').trim());
      return url.protocol === 'https:' && url.hostname && !url.username && !url.password && url.href.length <= 450 ? url.href : '';
    } catch (e) { return ''; }
  }
  function ownerToken() {
    const old = localStorage.getItem(OWNER_STORAGE_KEY);
    if (/^[a-f0-9]{32}$/.test(old || '')) return old;
    if (!window.crypto || !window.crypto.getRandomValues) throw new Error('이 브라우저에서 보안 난수를 사용할 수 없습니다. HTTPS 사이트를 이용해 주세요.');
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    const token = Array.from(bytes).map(b => b.toString(16).padStart(2,'0')).join('');
    localStorage.setItem(OWNER_STORAGE_KEY, token);
    return token;
  }
  function api(action, table, params) {
    return window.SubscriptionNoteRequest(API_URL,Object.assign({action,table},params||{}));
  }

  function isMine(offer) {
    return state.subscriptions.some(sub => Matcher.matches(sub, offer));
  }
  function setNotice(text, warning) {
    const box = el('discount-notice');
    box.textContent = text;
    box.hidden = !warning;
    box.classList.toggle('warn', !!warning);
  }
  function setConnection(text, live) {
    el('discount-connection').textContent = text;
    document.querySelectorAll('.demo-tag').forEach(function (n) {
      n.textContent = live ? '할인 DB 연결됨' : '로컬 시연 모드';
      n.classList.toggle('backend-connected', !!live);
      n.classList.toggle('backend-disconnected', !live);
    });
  }
  function currentEligibility() {
    return Object.assign({}, state.simulated?demoEligibility:eligibility, {
      student:el('optimizer-student').checked?'yes':'unknown',
      naverPlus:el('optimizer-naver').checked?'yes':'unknown'
    });
  }
  function offerEligibility(offer) {
    const eligibility=currentEligibility();
    const needed = Array.isArray(offer.requires) ? offer.requires : [];
    if (!needed.length) return {kind:'open',label:'공식 조건 확인'};
    let unknown = false;
    for (const req of needed) {
      if (!Object.prototype.hasOwnProperty.call(eligibility, req)) {unknown = true;continue;}
      if (eligibility[req] === 'no') return {kind:'not-qualified',label:'입력 조건상 미해당'};
      if (eligibility[req] !== 'yes') unknown = true;
    }
    return unknown ? {kind:'unconfirmed',label:'추가 조건 확인 필요'} : {kind:'possible',label:'입력 조건상 해당 가능'};
  }
  function monthlyDifference(offer) {
    if (offerEligibility(offer).kind === 'not-qualified' || offerEligibility(offer).kind === 'unconfirmed') return '';
    if (offer.priceModel !== 'plan_switch' && offer.priceModel !== 'annual_prepaid') return '';
    if (!Number.isSafeInteger(offer.offerMonthlyKRW) || offer.offerMonthlyKRW <= 0) return '';
    const target = offer.offerMonthlyKRW;
    if (!Number.isFinite(target) || target < 0) return '';
    const sub = state.subscriptions.find(s=>Matcher.matches(s,offer));
    if (!sub || state.simulated) return '';
    const amount = Number(sub.amount);
    if (!Number.isFinite(amount) || amount <= 0) return '';
    const monthly = amount / (sub.cycle === 'yearly' ? 12 : 1);
    const diff = Math.round(monthly-target);
    if (diff <= 0) return '';
    const money = new Intl.NumberFormat('ko-KR').format(diff);
    const warning = offer.featureChange ? ' · 기능 차이 있음' : offer.priceModel === 'annual_prepaid' ? ' · 연간 선결제' : '';
    return '<p class="discount-savings">등록한 결제액과 비교: 월 환산 '+money+'원 차이'+warning+'</p>';
  }
  function offerHTML(offer) {
    const matched = isMine(offer);
    const external = safeUrl(offer.sourceUrl);
    const qualifying = offerEligibility(offer);
    const special = offer.offerType === 'card' ? '카드 할인·통합 한도' :
      offer.offerType === 'trial' ? '신규 가입 조건' :
      offer.offerType === 'bundle' ? '묶음·멤버십' :
      offer.offerType === 'student' ? '학생 요금제' :
      offer.offerType === 'family' ? '공유 요금제' :
      offer.offerType === 'annual' ? '연간 결제' : '요금제·제휴';
    const badges = (state.simulated?'<span class="discount-tag">평가용 과거 자료</span>':'') + (matched ? '<span class="discount-tag match">내 구독 관련</span>' : '') +
      '<span class="discount-tag">'+escapeHTML(special)+'</span>' +
      '<span class="discount-tag elig-'+qualifying.kind+'">'+escapeHTML(qualifying.label)+'</span>';
    let dateLabel = (state.simulated?'평가 스냅샷의 기록된 출처 확인일 ':'공식 출처 확인일 ') + escapeHTML(offer.verifiedAt || '미상');
    if (offer.validUntil) dateLabel += ' · 안내 종료일 ' + escapeHTML(offer.validUntil);
    const provider=offer.offerType==='card'?'카드 결제 혜택':offer.serviceName;
    const cardNote=offer.id==='catalog-v43-kb-need-pay'?'<p class="discount-feature-warning">건당 3,000원 한도 및 월 통합 5,000원 한도 적용.</p>':offer.id==='catalog-v43-shinhan-subscribe'?'<p class="discount-feature-warning">신규 발급 및 유효기간 연장 중단. 기존 유효 카드만 적용.</p>':'';
    const warning = offer.featureChange ? '<p class="discount-feature-warning">요금이 저렴해져도 포함된 기능은 달라질 수 있습니다.</p>' : '';
    return '<article class="discount-card '+(matched?'is-match':'')+'">'+
      '<div class="sn-offer-main">'+mark(offer.offerType==='card'?'카드':offer.serviceName)+'<div class="sn-offer-text"><span class="discount-service-name">'+escapeHTML(provider)+'</span><h3>'+escapeHTML(offer.title)+'</h3></div><div class="discount-benefit">'+escapeHTML(offer.benefit)+'</div></div>'+
      '<div class="sn-offer-meta"><div class="discount-card-badges">'+badges+'</div><span class="sn-support">'+(autoSupported(offer)?'자동 계산 지원 · 조건 확인 필요':'혜택 안내 전용')+'</span></div>'+(offer.featureChange?'<p class="sn-condition-note">기존 요금제와 기능이 다를 수 있습니다.</p>':'')+monthlyDifference(offer)+
      '<details class="sn-offer-details"><summary>적용 조건 및 공식 출처</summary><div class="discount-conditions">'+escapeHTML(offer.conditions||'세부 조건은 공식 페이지를 확인해 주세요.')+'</div>'+warning+cardNote+'<div class="discount-card-footer"><span>'+dateLabel+'</span>'+(external?'<a href="'+escapeHTML(external)+'" target="_blank" rel="noopener noreferrer">공식 출처 확인 <i class="fas fa-external-link-alt"></i></a>':'<span>출처 확인 불가</span>')+'</div></details></article>';
  }
  function won(n) { return new Intl.NumberFormat('ko-KR').format(Math.round(n))+'원'; }
  function resetOptimizerResult() {el('optimizer-result').textContent='조건을 확인한 뒤 계산 버튼을 눌러 주세요.';}
  function syncConditionalFields(){
    const keys=new Set(state.subscriptions.map(s=>Matcher.normalizedService(s.name)));
    const visible=(id,yes)=>{el(id).hidden=!yes;};
    const relevant=(key,yes)=>{visible('sn-'+key+'-option',yes);if(!yes)el('optimizer-'+key).checked=false;};
    relevant('student',keys.has('spotify'));
    relevant('annual',['disney','nintendoonline','naverplus'].some(k=>keys.has(k)));
    relevant('naver',keys.has('naverplus')&&['netflix','spotify','pcgamepass'].some(k=>keys.has(k)));
    relevant('contract',keys.has('netflix')&&keys.has('youtube-premium'));
    const eligibleFor=card=>state.subscriptions.some(s=>s.cycle==='monthly'&&Optimizer.cardSupported(s.name,card));
    const cardEligible=eligibleFor('kb')||eligibleFor('shinhan');
    relevant('kb',eligibleFor('kb'));relevant('shinhan',eligibleFor('shinhan'));
    const kb=el('optimizer-kb').checked,sh=el('optimizer-shinhan').checked;
    visible('sn-kb-fields',kb);visible('sn-shinhan-fields',sh);visible('sn-card-direct-fields',kb||sh);
    visible('sn-budget-fields',el('optimizer-annual').checked);
    el('optimizer-budget').disabled=!el('optimizer-annual').checked;
    el('optimizer-kb-limit').disabled=!kb;el('optimizer-shinhan-limit').disabled=!sh;el('optimizer-shinhan-tier').disabled=!sh;
    document.querySelectorAll('[data-card-row]').forEach(x=>{const sub=state.subscriptions[Number(x.dataset.cardRow)];const applies=sub&&((kb&&Optimizer.cardSupported(sub.name,'kb'))||(sh&&Optimizer.cardSupported(sub.name,'shinhan')));x.disabled=!applies;if(!applies)x.checked=false;});
    const modeRows=Array.from(document.querySelectorAll('[data-optimizer-row]'));
    document.querySelectorAll('[data-promo-renewal]').forEach(x=>{
      const active=modeRows.some(m=>m.dataset.optimizerRow===x.dataset.promoRenewal&&m.value==='promo');
      const parent=el('sn-promo-'+x.dataset.promoRenewal);if(parent)parent.hidden=!active;
      x.disabled=!active;if(!active)x.value='';
    });
    const annualMode=modeRows.some(x=>x.value.startsWith('annual-'));
    el('sn-mode-hint').hidden=!annualMode||el('optimizer-annual').checked;
    el('sn-mode-hint').textContent='연간 이용권을 비교하려면 아래에서 연간 선결제 허용을 체크하세요.';
    visible('optimizer-advanced',cardEligible||keys.has('netflix')&&keys.has('youtube-premium'));
  }
  function showWorkspace(which,updateHash=false){
    const browse=which==='benefits';
    el('cost-optimizer').hidden=browse;el('discount-finder').hidden=!browse;el('discount-report').hidden=!browse;
    el('sn-tab-optimize').setAttribute('aria-pressed',String(!browse));el('sn-tab-benefits').setAttribute('aria-pressed',String(browse));
    if(updateHash&&typeof history!=='undefined'&&typeof location!=='undefined')history.replaceState(null,'',location.pathname+location.search+(browse?'#benefits':'#cost-optimizer'));
  }
  function syncExtraConditions(){
    for(const k of Object.keys(eligibility)) el('discount-elig-'+k).value=(state.simulated?demoEligibility:eligibility)[k];
  }
  function setOptimizerDefaults(useDemo){
    const exampleModes=demo().modes;
    document.querySelectorAll('[data-optimizer-row]').forEach(x=>{x.value=useDemo?exampleModes[Number(x.dataset.optimizerRow)]||'keep':'keep';if(!x.value)x.value='keep';});
    ['student','annual','naver'].forEach(k=>el('optimizer-'+k).checked=useDemo&&demo().flags.includes(k));
    ['contract','kb','shinhan'].forEach(k=>el('optimizer-'+k).checked=false);
    el('optimizer-kb-limit').value='5000';el('optimizer-shinhan-limit').value='12000';el('optimizer-shinhan-tier').value='12000';el('optimizer-budget').value='';
    document.querySelectorAll('[data-card-row]').forEach(x=>x.checked=false);
    document.querySelectorAll('[data-promo-renewal]').forEach(x=>x.value=useDemo?(demo().renewal||''):'');
    syncConditionalFields();resetOptimizerResult();
  }
  function renderOptimizer() {
    const signature=JSON.stringify([state.simulated,state.simulated?demoKey:'',state.subscriptions.map(s=>[s.id,s.name,s.amount,s.cycle])]);
    if(signature!==optimizerSignature){
      optimizerSignature=signature;
      el('optimizer-profiles').innerHTML=state.subscriptions.map((s,i)=>{
        const choices=Optimizer.profiles(s.name).filter(c=>c[0]!=='promo'||s.cycle==='monthly');
        const annual=Optimizer.annualCost(s);
        return '<label class="optimizer-row"><span>'+escapeHTML(s.name)+'<small>'+(annual===null?'결제액 확인 필요':'월 환산 '+won(annual/12))+'</small></span><select data-optimizer-row="'+i+'" aria-label="'+escapeHTML(s.name)+' 필수 기능"><option value="keep">현재 요금제 유지 (변경하지 않음)</option>'+choices.map(c=>'<option value="'+escapeHTML(c[0])+'">'+escapeHTML(c[1])+'</option>').join('')+'</select></label>';
      }).join('');
      el('optimizer-promo-rows').innerHTML=state.subscriptions.map((s,i)=>Optimizer.promotion(s.name)&&s.cycle==='monthly'?'<div class="sn-conditional" id="sn-promo-'+i+'" hidden><label for="promo-renewal-'+i+'">'+escapeHTML(s.name)+' 무료 종료 후 월 요금 (원)</label><input type="number" id="promo-renewal-'+i+'" data-promo-renewal="'+i+'" min="1" max="100000000" step="1" placeholder="실제 원화 결제액" disabled><small>본인 계정에서 학생 자격 및 6개월 무료 이용 전체가 적용되고, 필요한 기능 유지와 기존 결제 종료가 가능한 경우만 입력하세요. 무료 종료 후 동일 기능 월간 요금으로 가입한다고 가정합니다. 외화 결제라면 원화 비용을 확인하지 않은 상태에서 입력하지 마세요.</small></div>':'').join('');
      el('optimizer-card-rows').innerHTML=state.subscriptions.map((s,i)=>Optimizer.cardSupported(s.name)&&s.cycle==='monthly'?'<label><input type="checkbox" data-card-row="'+i+'"><span><strong>'+escapeHTML(s.name)+'</strong><small>대상 직접 정기결제 및 할인 미반영 확인</small></span></label>':'').join('');
      setOptimizerDefaults(state.simulated);
    }
    syncConditionalFields();
    el('optimizer-mode').textContent=state.simulated?'평가용 예시 구독 · 2026-11-27 고정 스냅샷 · 현재 가입 가능 여부와 무관':loading?'구독 정보를 불러오는 중입니다.':!subscriptionsReady?'구독을 불러오지 못했습니다. 다시 시도해 주세요.':!offerDataReady?'할인 혜택을 불러오지 못했습니다. 다시 시도해 주세요.':!state.subscriptions.length?'구독을 먼저 등록해 주세요.':API_URL?'':'이 기기에 저장한 구독만 계산합니다.';
    el('optimizer-retry').hidden=state.simulated||loading||!API_URL||(subscriptionsReady&&offerDataReady);
    el('optimizer-add').hidden=state.simulated||loading||!subscriptionsReady||!!state.subscriptions.length;
    el('optimizer-demo').hidden = !evaluationEnabled;
    el('optimizer-demo').disabled = !evaluationEnabled;
    el('discount-demo-subs').hidden = !evaluationEnabled;
    el('discount-demo-subs').disabled = !evaluationEnabled;
    el('optimizer-mode').hidden = !el('optimizer-mode').textContent || (!state.simulated && !loading && subscriptionsReady && offerDataReady && !!state.subscriptions.length && !!API_URL);
    el('optimizer-run').disabled=(!state.simulated&&(monitorLoading||loading||!subscriptionsReady||!offerDataReady))||!state.subscriptions.length;
    el('sn-demo-banner').hidden=!state.simulated;
    el('sn-demo-scenario-wrap').hidden=!state.simulated;
    el('discount-submit').disabled=state.simulated;
    el('optimizer-demo').textContent=state.simulated?'평가용 예시 종료':'평가용 예시 체험';
  }
  function runOptimizer(){
    if(el('optimizer-run').disabled)return;
    const modes={};document.querySelectorAll('[data-optimizer-row]').forEach(x=>modes[x.dataset.optimizerRow]=x.value);
    // Only curated metadata that still matches the displayed approved snapshot is used.
    // A server edit must be reviewed and synchronized before it becomes a priced candidate.
    const allowed=state.offers.filter(matchesCurated).map(o=>OFFICIAL_BY_ID[o.id]);
    const directRows={};document.querySelectorAll('[data-card-row]').forEach(x=>directRows[x.dataset.cardRow]=x.checked&&(el('optimizer-kb').checked||el('optimizer-shinhan').checked));
    const numeric=id=>{const v=el(id).value.trim();return v===''?null:Number(v);};
    const kb=el('optimizer-kb').checked?numeric('optimizer-kb-limit'):0,shinhan=el('optimizer-shinhan').checked?numeric('optimizer-shinhan-limit'):0,budget=el('optimizer-annual').checked?numeric('optimizer-budget'):null;
    const shinhanTier=Number(el('optimizer-shinhan-tier').value);
    if(!Number.isSafeInteger(kb)||kb<0||kb>5000||!Number.isSafeInteger(shinhan)||shinhan<0||shinhan>shinhanTier||(budget!==null&&(!Number.isSafeInteger(budget)||budget<0))){el('optimizer-result').textContent='카드 남은 한도와 선결제 예산을 올바른 정수 금액으로 입력해 주세요.';return;}
    const promoRenewals={};
    for(const x of document.querySelectorAll('[data-promo-renewal]')){
      const i=x.dataset.promoRenewal;if(modes[i]!=='promo')continue;
      const v=x.value.trim(),n=Number(v);
      if(!v||!Number.isSafeInteger(n)||n<=0||n>100000000){el('optimizer-result').textContent='무료 기간 종료 후 실제 월 요금을 양의 정수(원)로 입력해 주세요.';return;}
      promoRenewals[i]=n;
    }
    const cfg={modes,promoRenewals,eligibility:currentEligibility(),studentConfirmed:el('optimizer-student').checked,annualConfirmed:el('optimizer-annual').checked,naverConfirmed:el('optimizer-naver').checked,contractConfirmed:el('optimizer-contract').checked,cardLimits:{kb,shinhan},shinhanTier,directRows,prepayBudget:budget};
    const solve=c=>Optimizer.solve(state.subscriptions,allowed,c,state.simulated?null:sourceMonitor,state.simulated?DEMO_DAY:undefined,OFFICIAL_ALL);
    const r=solve({...cfg,recommendations:true});
    const out=el('optimizer-result');
    if(r.status!=='ok'){out.textContent=r.status==='too_many'?'한 번에 최대 '+r.limit+'개 구독을 계산합니다.':r.status==='invalid_cost'?'모든 구독의 결제 금액과 주기를 확인해 주세요.':'등록된 구독이 없습니다.';return;}
    const cards=r.selected.map(o=>{
      const old=o.indices.reduce((sum,i)=>sum+Optimizer.annualCost(state.subscriptions[i]),0);
      const diff=old-o.annual;
      return '<article class="optimizer-choice"><div class="optimizer-choice-head">'+mark(state.subscriptions[o.indices[0]].name)+'<div class="sn-choice-title"><span class="optimizer-kind">'+({keep:'유지',switch:'전환',bundle:'결합',payment:'결제 변경'}[o.kind])+'</span><h3>'+escapeHTML(o.title)+'</h3></div><div class="optimizer-choice-price"><strong>'+won(o.annual/12)+'/월 환산</strong><small>'+(diff>0?'월 '+won(diff/12)+' 절감':diff<0?'월 '+won(-diff/12)+' 증가':'비용 유지')+'</small></div></div><details class="sn-choice-detail"><summary>변경 조건 및 계산 근거</summary><p>기존 월 환산 '+won(old/12)+' → 추천 '+won(o.annual/12)+'</p><p>대상: '+o.indices.map(i=>escapeHTML(state.subscriptions[i].name)).join(', ')+'</p><p>'+escapeHTML(o.detail)+'</p>'+(o.cardAppliedAnnual?'<p>카드 할인 전 월 '+won(o.grossAnnual/12)+' · 배정 할인 '+won(o.cardAppliedAnnual/12)+'/월 (실제 결제 순서에 따라 항목별 배분 변동)</p>':'')+(o.upfront?'<p>새 선결제 '+won(o.upfront)+'</p>':'')+o.sources.map(s=>'<a href="'+escapeHTML(safeUrl(s.sourceUrl))+'" target="_blank" rel="noopener noreferrer">공식 출처 ('+escapeHTML(s.verifiedAt)+')</a>').join('')+'</details></article>';
    }).join('');
    const excluded=r.diagnostics.map(d=>'<li><strong>'+escapeHTML(d.title)+'</strong><span>'+escapeHTML(d.reason)+'</span></li>').join('');
    const alternatives=r.alternatives.map(o=>'<li><strong>'+escapeHTML(o.title)+'</strong><span>'+won(o.annual/12)+'/월 · 전체 최소 비용 조합에는 선택되지 않음 (중복 또는 다른 조합 우선)</span></li>').join('');
    const scenarios=[['현재 선택 조건',r]];
    if(cfg.annualConfirmed)scenarios.push(['신규 연간 선결제 제외',solve({...cfg,annualConfirmed:false})]);
    if(cfg.naverConfirmed||cfg.contractConfirmed)scenarios.push(['새 결합 상품 전환 제외',solve({...cfg,naverConfirmed:false,contractConfirmed:false})]);
    if(kb||shinhan)scenarios.push(['카드 할인 제외',solve({...cfg,cardLimits:{}})]);
    const comparable=scenarios.filter(([label,x],i)=>i===0||x.optimizedAnnual!==r.optimizedAnnual||x.complete!==r.complete);
    const same=scenarios.filter(([label,x],i)=>i>0&&x.optimizedAnnual===r.optimizedAnnual&&x.complete===r.complete).map(([label])=>label);
    const compare='<details class="optimizer-comparison"><summary>조건별 비용 비교</summary><p>필수 기능은 유지하고 선택 조건만 좁혀 다시 계산한 결과입니다. 이미 연간 결제 중인 상품은 유지할 수 있습니다.</p>'+comparable.map(([label,x])=>'<div class="optimizer-compare-row"><span>'+label+'</span><strong>'+won(x.optimizedAnnual/12)+'/월'+(x.complete?'':' (탐색 제한)')+'</strong><div class="optimizer-compare-track"><span style="width:'+(r.baselineAnnual?Math.min(100,100*x.optimizedAnnual/r.baselineAnnual):0)+'%"></span></div></div>').join('')+(same.length?'<p class="sn-same-cost">동일 비용: '+same.map(escapeHTML).join(' · ')+'</p>':'')+'</details>';
    const maxPeriod=Math.max(1,...r.cashflow,...r.baselineCashflow);
    // Presentation only: use the engine's exact monthly cashflows, no recalculation.
    const flowRows=r.cashflow.map((v,i)=>'<tr><th scope="row">'+(i+1)+'개월차</th><td>'+won(r.baselineCashflow[i])+'</td><td>'+won(v)+'</td></tr>').join('');
    const flowBars=r.cashflow.map((v,i)=>'<div class="sn-flow-group" title="'+(i+1)+'개월차: 기존 '+won(r.baselineCashflow[i])+' / 추천 '+won(v)+'"><div class="sn-flow-pair"><span class="sn-flow-old" style="height:'+(100*r.baselineCashflow[i]/maxPeriod)+'%"></span><span class="sn-flow-new" style="height:'+(100*v/maxPeriod)+'%"></span></div><span class="sn-flow-month">'+(i+1)+'개월</span></div>').join('');
    const cash='<details class="optimizer-comparison sn-periods"><summary>12개월 예상 지출 비교</summary><p>전환 시점을 1개월차로 맞춘 지출입니다. 연간 결제는 첫 달에, 카드 할인은 해당 월에 반영합니다. 실제 결제일·잔여기간·환불액은 반영하지 않습니다.</p><div class="sn-flow-totals"><div><span>첫 달 추천 지출</span><strong>'+won(r.cashflow[0])+'</strong></div><div><span>12개월 추천 지출</span><strong>'+won(r.optimizedAnnual)+'</strong></div></div><div class="sn-flow-legend"><span><i class="sn-flow-old"></i>기존 비용</span><span><i class="sn-flow-new"></i>추천 비용</span><small>최대 '+won(maxPeriod)+'</small></div><div class="sn-flow-chart" aria-hidden="true">'+flowBars+'</div><details class="sn-data-detail"><summary>월별 금액 보기</summary><table class="sn-flow-table"><thead><tr><th scope="col">기간</th><th scope="col">기존 비용</th><th scope="col">추천 비용</th></tr></thead><tbody>'+flowRows+'</tbody><tfoot><tr><th scope="row">합계</th><td>'+won(r.baselineAnnual)+'</td><td>'+won(r.optimizedAnnual)+'</td></tr></tfoot></table></details></details>';
    const points=r.frontier?r.frontier.points:[];
    const balanced=points.find(p=>p.annual<=r.baselineAnnual-Math.ceil(r.savingsAnnual/2));
    const frontier=points.length>1?'<details class="optimizer-comparison sn-frontier"><summary>변경 부담과 절약액 비교</summary><p>영향받는 구독 수(요금제·결제수단 변경 및 결합 대상 전체)와 12개월 비용을 비교합니다. '+(r.frontier.complete?'생성된 후보 집합 내 비지배 조합입니다.':'탐색 한도에 도달하여 발견한 대안만 표시합니다. 모든 비지배 조합을 보장하지 않습니다.')+'</p><div class="sn-frontier-legend">12개월 예상 절감액</div><div class="sn-frontier-grid">'+points.map(p=>{const saving=r.baselineAnnual-p.annual;const best=p.annual===r.optimizedAnnual;const label=best?(r.complete?'최대 절약':'발견한 최소 비용'):p===balanced?'절충안':p.changes===0?'기존 유지':'';return '<article class="sn-frontier-point'+(best?' sn-frontier-best':'')+'"><div class="sn-frontier-top"><b>'+p.changes+'개 구독 영향</b>'+(label?'<span>'+label+'</span>':'')+'</div><strong class="sn-frontier-amount">'+won(saving)+'</strong><div class="sn-frontier-track" aria-hidden="true"><i style="width:'+(r.savingsAnnual?Math.max(0,Math.min(100,100*saving/r.savingsAnnual)):0)+'%"></i></div><div class="sn-frontier-meta"><span>월 환산 <b>'+won(p.annual/12)+'</b></span><span>새 선결제 <b>'+won(p.upfront)+'</b></span></div><details><summary>이 조합 보기</summary><ul>'+p.selected.map(o=>'<li>'+escapeHTML(o.title)+' · '+won(o.annual/12)+'/월 환산</li>').join('')+'</ul></details></article>';}).join('')+'</div>'+(balanced&&balanced.annual!==r.optimizedAnnual?'<p>절충안은 계산된 최대 절감액의 절반 이상을 확보하는 발견 조합 중 영향받는 구독 수가 가장 적은 조합입니다.</p>':'')+'</details>':'';
    const rate=r.baselineAnnual?(100*r.savingsAnnual/r.baselineAnnual).toFixed(1):'0.0';
    const budgetLabel=!cfg.annualConfirmed?'신규 연간 결제 미허용':budget===null?'예산 제한 없음':'예산 '+won(budget);
    out.innerHTML=(state.simulated?'<p class="sn-mode-hint">평가용 고정 스냅샷 계산 (2026-11-27) · 실제 할인 추천 아님</p>':'')+'<div class="optimizer-results-head"><h3><span>3</span> 추천 구독 조합</h3><span class="optimizer-rate">월 환산 '+rate+'% 절감</span></div>'+
      '<section class="sn-result-hero"><span>12개월 예상 절감액</span><strong>'+won(r.savingsAnnual)+'</strong><div class="sn-result-costs"><div><span>현재 월 비용</span><b>'+won(r.baselineAnnual/12)+'</b></div><span aria-hidden="true">→</span><div><span>'+(r.complete?'최소 월 환산 비용':'발견한 월 환산 비용')+'</span><b>'+won(r.optimizedAnnual/12)+'</b></div></div><small>월 예상 절감액 '+won(r.savingsAnnual/12)+'</small></section>'+
      '<p class="optimizer-result-summary">'+(!r.complete?'탐색 한도에 도달했습니다. 가능한 조합이며 최적해를 보장하지 않습니다.':r.savingsAnnual?'입력 조건 내에서 찾은 최소 비용 조합입니다.':'현재 조건에서 비용을 줄이는 조합이 없습니다. 유지할 기능과 적용 조건을 확인해 주세요.')+'</p>'+
      '<div class="sn-result-resources"><div><span>새 선결제 총액</span><strong>'+won(r.upfront)+'</strong><small>'+budgetLabel+'</small></div><div><span>카드 할인 월</span><strong>'+won(r.cardSavings/12)+'</strong><small>12개월간 자격·한도 유지 가정 · 실제 가입 조건 확인 필요</small></div></div>'+
      '<h3 class="sn-section-title">이렇게 변경하세요</h3><div class="optimizer-choices">'+cards+'</div>'+frontier+cash+compare+
      ((excluded||alternatives||r.notes.length)?'<details class="optimizer-exclusions" '+(!r.savingsAnnual?'open':'')+'><summary>다른 혜택이 선택되지 않은 이유</summary><ul>'+excluded+alternatives+r.notes.map(n=>'<li>'+escapeHTML(n)+'</li>').join('')+'</ul></details>':'')+
      '<details class="optimizer-scope"'+(evaluationEnabled?'':' hidden')+'><summary>알고리즘 계산 정보</summary><p>후보 '+r.candidateCount+'개 · 탐색 노드 '+r.visited+'개 · 가지치기 '+r.pruned+'회. '+(r.complete?'후보 집합 내 탐색 완료.':'탐색 제한 도달, 최적성 미보장.')+' 구독 충족 상태·카드별 남은 월 한도·선결제 예산을 상태로 사용하며, 완화 하한과 메모이제이션으로 탐색합니다. '+(r.frontier?'변경 수 제약 추가 탐색 '+r.frontier.visited+'개 노드 · '+(r.frontier.complete?'완료. ':'제한 도달. '):'')+' 월 환산은 반올림하며 계산은 연간 정수 비용으로 수행합니다.</p></details>';

  }
  function render() {
    renderOptimizer();
    const all = state.offers;
    const mine = Matcher.matchingOffers(state.subscriptions, all);
    const covered = Matcher.coveredSubscriptions(state.subscriptions, all);
    const currency = new Intl.NumberFormat('ko-KR');
    el('discount-subs-count').textContent = !state.simulated&&!subscriptionsReady?'—':String(state.subscriptions.length);
    el('discount-covered-count').textContent = !state.simulated&&!subscriptionsReady?'—':String(covered.length);
    el('discount-monthly-spend').textContent = (!state.simulated&&!subscriptionsReady) || !state.subscriptions.length
      ? '—' : '₩' + currency.format(Math.round(Matcher.monthlySpend(state.subscriptions)));
    el('discount-covered-summary').textContent = !state.simulated&&!subscriptionsReady?'구독 목록을 확인하지 못했습니다. 연결 상태를 확인해 주세요.':state.subscriptions.length
      ? ((state.simulated?'예시 구독 ':'등록된 구독 ') + state.subscriptions.length + '개 중 ' + covered.length + '개에 관련 혜택이 있습니다. 일치 기준은 서비스명이며, 실제 할인 적용 가능성은 조건 확인이 필요합니다.')
      : '구독을 등록하면 관련 혜택이 자동으로 필터링됩니다.';
    el('discount-unmatched').textContent = state.subscriptions.length && !state.simulated
      ? state.subscriptions.filter(s => !covered.includes(s)).map(s => s.name).join(', ').slice(0,200)
      : '';
    el('discount-unmatched-wrap').hidden = true;
    el('discount-offer-count').textContent = String(all.length);
    el('discount-all-count').textContent = String(all.length);
    el('discount-mine-count').textContent = String(mine.length);
    el('discount-subscription-hint').textContent = state.simulated
      ? '평가용 예시 구독 '+state.subscriptions.length+'개 · 과거 스냅샷 계산이며 실제 할인 추천이 아닙니다.'
      : !subscriptionsReady?'구독 목록을 확인하지 못했습니다.':state.subscriptions.length
        ? '내 구독 ' + state.subscriptions.length + '개와 관련된 혜택을 확인할 수 있어요.'
        : '구독을 등록하면 관련 혜택을 확인할 수 있어요.';
    const q = state.search.trim().toLowerCase();
    const searchKeys=new Set(q?Matcher.suggestions(q,100).map(service=>service.key):[]);
    const items = (state.view === 'mine' ? mine : all).filter(x =>
      (offerType==='all'||typeOf(x)===offerType)&&(!autoOnly||autoSupported(x))&&
      ([x.serviceName,x.title,x.benefit,x.conditions].some(v => String(v || '').toLowerCase().includes(q)) || searchKeys.has(Matcher.normalizedService(x.serviceName)) || (Array.isArray(x.relatedServiceKeys)&&x.relatedServiceKeys.some(key=>searchKeys.has(key))))
    );
    items.sort((a,b)=>offerSort==='recent'?String(b.verifiedAt||'').localeCompare(String(a.verifiedAt||'')):offerSort==='service'?String(a.serviceName).localeCompare(String(b.serviceName),'ko'):Number(isMine(b))-Number(isMine(a))||Number(autoSupported(b))-Number(autoSupported(a)));
    el('sn-offer-summary').textContent='혜택 '+items.length+'건 · 자동 계산 지원 '+items.filter(autoSupported).length+'건 (적용 조건 별도)';
    el('discount-card-grid').innerHTML = items.length ? items.map(offerHTML).join('') :
      '<div class="discount-empty">조건에 맞는 할인 정보가 없습니다.<br>서비스명을 다시 검색하거나 <a href="#discount-report">새 혜택을 제보해 주세요.</a></div>';
    document.querySelectorAll('[data-discount-view]').forEach(btn => {
      const active = btn.getAttribute('data-discount-view') === state.view;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }
  function previewSubscriptions() {
    try {
      const list = JSON.parse(localStorage.getItem(OLD_LOCAL_KEY) || '[]');
      return Array.isArray(list) ? list.filter(x => x && x.name && x.source === 'user') : [];
    } catch (e) { return []; }
  }
  async function readSourceMonitor() {
    try {
      const response = await fetch('data/source-monitor.json?ts=' + Date.now(), {cache:'no-store',signal:AbortSignal.timeout(6000)});
      if (!response.ok) return null;
      const parsed = await response.json();
      return parsed && parsed.schemaVersion === 1 && parsed.sources && typeof parsed.sources === 'object' ? parsed : null;
    } catch (error) { return null; }
  }
  // Do not ignore semantic drift in prices/conditions: use canonical structured snapshot only on full reviewed match.
  function matchesCurated(o){
    const curated=OFFICIAL_BY_ID[o.id];
    return !!curated&&o.status==='approved'&&['serviceName','sourceUrl','title','benefit','conditions','verifiedAt','validUntil'].every(k=>String(o[k]||'')===String(curated[k]||''));
  }
  function selectedOffers(data) {
    return Health.filter(data, sourceMonitor);
  }
  function setMonitorStatus() {
    const element = el('discount-monitor-status');
    if (!element) return;
    const info = Health.monitorSummary(sourceMonitor);
    let message;
    if (info.kind === 'missing') {
      message = '공식 출처 자동 점검 결과를 불러오지 못했습니다. 30일 내 수동 검증 데이터만 표시하지만, 최근 공식 페이지 변경 여부는 확인할 수 없습니다.';
    } else if (info.kind === 'uninitialized') {
      message = '공식 출처 점검을 아직 실행하지 않았습니다. GitHub Actions에서 최초 점검을 실행해 주세요.';
    } else {
      message = '공식 출처 자동 점검: ' + info.checkedAt + ' · URL ' + info.total + '개 · 변경 재검토 ' +
        info.changed + '개 · 접근불가 ' + info.unreachable + '개';
      if (info.retrying) message += ' · 일시 접근 실패 ' + info.retrying + '개(3회 연속 실패 전까지 차단하지 않음)';
      if (info.kind === 'old') message += ' · 점검 결과가 7일 이상 갱신되지 않았습니다';
      message += '. 이 점검은 할인 가격과 가입 자격을 인증하지 않습니다.';
    }
    element.textContent = message;
    element.classList.toggle('warn', info.kind !== 'ok' || info.changed > 0 || info.unreachable > 0 || info.retrying > 0);
  }

  function refreshActiveData(){
    state.subscriptions=state.simulated?demo().rows:actualSubscriptions;
    state.offers=state.simulated?Health.filter(OFFICIAL_ALL,null,DEMO_DAY):actualOffers;
  }
  async function load() {
    if(loading)return;
    loading=true;monitorLoading=true;
    actualSubscriptions=API_URL?[]:previewSubscriptions();
    subscriptionsReady=!API_URL;
    offerDataReady=!API_URL;
    state.live=false;
    actualOffers=selectedOffers(OFFICIAL_ALL);
    refreshActiveData();render();
    // Static monitor and two independent DB reads can run concurrently.
    const monitorRequest=readSourceMonitor();
    const dataRequest=API_URL?(async()=>{
      ownerKey=ownerToken();
      return Promise.allSettled([api('read','discount_offers'),api('read','subscriptions',{ownerKey})]);
    })().then(results=>({results}),error=>({error})):null;
    sourceMonitor=await monitorRequest;
    setMonitorStatus();
    actualOffers=selectedOffers(OFFICIAL_ALL);
    monitorLoading=false;
    refreshActiveData();render();
    if(state.simulated)runOptimizer();
    if(API_URL){
      try {
        const outcome=await dataRequest;
        if(outcome.error)throw outcome.error;
        const results=outcome.results;
        offerDataReady=results[0].status==='fulfilled'&&Array.isArray(results[0].value.data);
        subscriptionsReady=results[1].status==='fulfilled'&&Array.isArray(results[1].value.data);
        if(offerDataReady){
          state.live=true;
          actualOffers=selectedOffers(results[0].value.data.map(o=>matchesCurated(o)?Object.assign({},OFFICIAL_BY_ID[o.id],o):o));
          setConnection('Google Sheets 공식 혜택 연동',true);
        }else setConnection('공식 출처 수동 확인 목록',false);
        if(subscriptionsReady)actualSubscriptions=results[1].value.data;
        setNotice(offerDataReady&&subscriptionsReady?'공식 혜택과 내 구독을 불러왔습니다. 실제 신청 전 공식 조건을 확인하세요.':'일부 정보를 불러오지 못했습니다. 다시 연결해 주세요.',!(offerDataReady&&subscriptionsReady));
      }catch(error){setConnection('공식 출처 수동 확인 목록',false);setNotice('정보를 불러오지 못했습니다. 다시 시도해 주세요.',true);}
    }else{
      setConnection('로컬 시연 모드',false);
      setNotice('현재 오프라인 상태입니다. 구독은 이 기기에만 저장되며 이메일 알림은 발송되지 않습니다.',true);
    }
    loading=false;
    refreshActiveData();
    if(!state.simulated&&state.subscriptions.length)state.view='mine';
    if(!state.simulated)resetOptimizerResult();
    render();
  }
  async function submitReport(event) {
    event.preventDefault();
    const form = el('discount-report-form');
    const out = el('discount-report-message');
    const btn = el('discount-submit');
    const data = {
      serviceName: el('discount-service').value.trim(),
      title: el('discount-title').value.trim(),
      benefit: el('discount-benefit').value.trim(),
      conditions: el('discount-conditions').value.trim(),
      sourceUrl: el('discount-source').value.trim()
    };
    out.classList.remove('error');
    if (!form.checkValidity()) {
      out.classList.add('error');
      out.textContent = '필수 항목을 모두 입력하고 링크 형식을 확인해 주세요.';
      form.reportValidity(); return;
    }
    if (!safeUrl(data.sourceUrl)) {
      out.classList.add('error');
      out.textContent = '출처 링크는 HTTPS 주소여야 하며, 아이디·비밀번호가 포함되면 안 됩니다.';
      return;
    }
    if (state.simulated || !state.live) {
      out.classList.add('error');
      out.textContent = '현재 제보를 제출할 수 없습니다. 연결 상태를 확인해 주세요.';
      return;
    }
    btn.disabled = true;
    out.textContent = '제보를 저장하고 있습니다...';
    try {
      const result = await api('insert','discount_reports',{ownerKey:ownerKey,data:JSON.stringify(data)});
      out.textContent = result.alreadyExists
        ? '이미 접수된 동일한 제보입니다. 검토가 끝난 뒤 공개될 수 있습니다.'
        : '제보가 접수되었습니다. 검토 후 공개됩니다.';
      if (!result.alreadyExists) form.reset();
    } catch (error) {
      out.classList.add('error');
      out.textContent = '제보에 실패했습니다: ' + error.message;
    } finally {
      btn.disabled = false;
    }
  }
  document.querySelectorAll('[data-discount-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.view = btn.getAttribute('data-discount-view');
      render();
    });
  });
  el('discount-search-input').addEventListener('input', function (e) { state.search = e.target.value; render(); });
  el('discount-demo-subs').addEventListener('click', function () {
    if (!evaluationEnabled) return;
    state.simulated=!state.simulated;
    if(state.simulated){demoKey='basic';el('sn-demo-scenario').value=demoKey;}
    refreshActiveData();
    this.textContent=state.simulated?'예시 구독 확인 끝내기':'예시 구독으로 검색 체험';
    state.view=state.subscriptions.length?'mine':'all';
    syncExtraConditions();render();
    if(state.simulated)runOptimizer();
  });
  el('sn-demo-scenario').addEventListener('change',e=>{
    if(!state.simulated||!Object.prototype.hasOwnProperty.call(DEMOS,e.target.value))return;
    demoKey=e.target.value;refreshActiveData();render();runOptimizer();
  });
  el('optimizer-demo').addEventListener('click',()=>el('discount-demo-subs').click());
  el('optimizer-retry').addEventListener('click',load);
  el('optimizer-run').addEventListener('click',runOptimizer);
  el('optimizer-reset').addEventListener('click',()=>{setOptimizerDefaults(false);render();});
  el('optimizer-profiles').addEventListener('change',()=>{syncConditionalFields();resetOptimizerResult();});
  el('optimizer-budget').addEventListener('input',resetOptimizerResult);
  el('optimizer-promo-rows').addEventListener('input',resetOptimizerResult);
  el('sn-tab-optimize').addEventListener('click',()=>showWorkspace('optimize',true));
  el('sn-tab-benefits').addEventListener('click',()=>showWorkspace('benefits',true));
  el('sn-go-optimize').addEventListener('click',()=>{showWorkspace('optimize',true);if(el('cost-optimizer').scrollIntoView)el('cost-optimizer').scrollIntoView({block:'start'});});
  el('sn-offer-type').addEventListener('change',e=>{offerType=e.target.value;render();});
  el('sn-offer-sort').addEventListener('change',e=>{offerSort=e.target.value;render();});
  el('sn-offer-auto').addEventListener('change',e=>{autoOnly=e.target.checked;render();});
  const syncHash=()=>showWorkspace(typeof location!=='undefined'&&['#benefits','#discount-report','#discount-finder'].includes(location.hash)?'benefits':'optimize');
  if(window.addEventListener)window.addEventListener('hashchange',syncHash);
  syncHash();
  el('optimizer-advanced').addEventListener('change',()=>{syncConditionalFields();resetOptimizerResult();});
  el('optimizer-advanced').addEventListener('input',resetOptimizerResult);
  ['student','annual','naver'].forEach(k=>el('optimizer-'+k).addEventListener('change',()=>{resetOptimizerResult();render();}));
  el('discount-report-form').addEventListener('submit', submitReport);
  const menu = el('mobile-menu');
  if (menu) menu.addEventListener('click', () => el('side-nav').classList.toggle('open'));
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
    for (const k of Object.keys(eligibility)) if (['yes','no','unknown'].includes(saved[k])) eligibility[k] = saved[k];
  } catch(e) { /* Do not require storage access to browse public offers. */ }
  for (const k of Object.keys(eligibility)) {
    const select = el('discount-elig-' + k);
    if (!select) continue;
    select.value = eligibility[k];
    select.addEventListener('change', function() {
      if(state.simulated)demoEligibility[k]=select.value;
      else {eligibility[k]=select.value;try {localStorage.setItem(PROFILE_KEY,JSON.stringify(eligibility));}catch(e){}}
      render();
    });
  }
  if(window.addEventListener)window.addEventListener('pageshow',e=>{if(e.persisted&&API_URL)location.reload();});
  load();
})();
