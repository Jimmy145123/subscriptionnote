/* 구독노트 할인 안내 · 데모데이 구현
   검증된 할인만 실혜택으로 게시하고, 미검증 제보는 검토 대기 상태로 저장합니다. */
(function () {
  'use strict';

  const API_URL = window.SUBSCRIPTION_API_URL || '';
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
  let eligibility = {student:'unknown',naverPlus:'unknown',uplusVIP:'unknown',newCustomer:'unknown'};
  const DEMO_SUBSCRIPTIONS = [{id:'demo-spotify',name:'Spotify',amount:11990,cycle:'monthly'}, {id:'demo-netflix',name:'넷플릭스',amount:13500,cycle:'monthly'}, {id:'demo-naver',name:'네이버플러스',amount:4900,cycle:'monthly'}];
  const state = {offers:OFFICIAL_OFFERS.slice(), subscriptions:[], view:'all', search:'', live:false, simulated:false};
  let ownerKey = '';
  const Optimizer = window.SubscriptionNoteOptimizer;
  let optimizerSignature = '';
  let subscriptionsReady = false;
  let offerDataReady = false;
  let initialized = false;
  let subscriptionReadGeneration = 0;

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
    return new Promise((resolve, reject) => {
      if (!API_URL) { reject(new Error('Google Apps Script 주소가 없습니다.')); return; }
      const cb = 'sndc_' + Math.random().toString(36).slice(2) + '_' + Date.now();
      const script = document.createElement('script');
      const query = new URLSearchParams(Object.assign({action:action,table:table,callback:cb,_:String(Date.now())},params || {}));
      let done = false;
      let timer;
      function finish() {
        if (done) return false;
        done = true;
        clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        return true;
      }
      window[cb] = function (r) {
        if (!finish()) return;
        if (r && r.success) resolve(r);
        else reject(new Error(r && r.error || '서버 오류가 발생했습니다.'));
      };
      script.onerror = function () { if (finish()) reject(new Error('서버 요청에 실패했습니다.')); };
      timer = setTimeout(function () { if (finish()) reject(new Error('서버 응답이 지연되고 있습니다.')); }, 15000);
      script.src = API_URL + (API_URL.indexOf('?') >= 0 ? '&' : '?') + query.toString();
      document.head.appendChild(script);
    });
  }

  function isMine(offer) {
    return state.subscriptions.some(sub => Matcher.matches(sub, offer));
  }
  function setNotice(text, warning) {
    const box = el('discount-notice');
    box.textContent = text;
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
  function offerEligibility(offer) {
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
    const target = Number(offer.offerMonthlyKRW);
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
    const special = offer.offerType === 'trial' ? '신규 가입 조건' :
      offer.offerType === 'bundle' ? '묶음·멤버십' :
      offer.offerType === 'student' ? '학생 요금제' :
      offer.offerType === 'family' ? '공유 요금제' :
      offer.offerType === 'annual' ? '연간 결제' : '요금제·제휴';
    const badges = (matched ? '<span class="discount-tag match">내 구독 관련</span>' : '') +
      '<span class="discount-tag">'+escapeHTML(special)+'</span>' +
      '<span class="discount-tag elig-'+qualifying.kind+'">'+escapeHTML(qualifying.label)+'</span>';
    let dateLabel = '공식 출처 확인일 ' + escapeHTML(offer.verifiedAt || '미상');
    if (offer.validUntil) dateLabel += ' · 안내 종료일 ' + escapeHTML(offer.validUntil);
    const warning = offer.featureChange ? '<p class="discount-feature-warning">요금이 저렴해져도 포함된 기능은 달라질 수 있습니다.</p>' : '';
    return '<article class="discount-card ' + (matched ? 'is-match' : '') + '">' +
      '<div class="discount-card-top"><span class="discount-service-name">' + escapeHTML(offer.serviceName) + '</span><div class="discount-card-badges">' + badges + '</div></div>' +
      '<h3>' + escapeHTML(offer.title) + '</h3>' +
      '<div class="discount-benefit">' + escapeHTML(offer.benefit) + '</div>' +
      '<div class="discount-conditions">' + escapeHTML(offer.conditions || '세부 조건은 공식 페이지를 확인해 주세요.') + '</div>' +
      warning + monthlyDifference(offer) +
      '<div class="discount-card-footer"><span>' + dateLabel + '</span>' +
      (external ? '<a href="' + escapeHTML(external) + '" target="_blank" rel="noopener noreferrer">공식 출처 확인 <i class="fas fa-external-link-alt"></i></a>' : '<span>출처 확인 불가</span>') +
      '</div></article>';
  }
  function won(n) { return new Intl.NumberFormat('ko-KR').format(Math.round(n))+'원'; }
  function resetOptimizerResult() {el('optimizer-result').textContent='조건을 확인한 뒤 계산 버튼을 눌러 주세요.';}
  function renderOptimizer() {
    const signature=JSON.stringify([state.simulated,state.subscriptions.map(s=>[s.id,s.name,s.amount,s.cycle])]);
    if(signature!==optimizerSignature){
      optimizerSignature=signature;
      el('optimizer-profiles').innerHTML=state.subscriptions.map((s,i)=>{
        const choices=Optimizer.profiles(s.name);
        const annual=Optimizer.annualCost(s);
        return '<label class="optimizer-row"><span>'+escapeHTML(s.name)+'<small>'+(annual===null?'결제액 확인 필요':'월 환산 '+won(annual/12))+'</small></span><select data-optimizer-row="'+i+'" aria-label="'+escapeHTML(s.name)+' 필수 기능"><option value="keep">현재 요금제 유지 (변경하지 않음)</option>'+choices.map(c=>'<option value="'+escapeHTML(c[0])+'">'+escapeHTML(c[1])+'</option>').join('')+'</select></label>';
      }).join('');
      ['student','annual','naver'].forEach(k=>el('optimizer-'+k).checked=false);
    }
    el('optimizer-mode').textContent=state.simulated?'예시 구독 모드 · 실제 구독 정보는 변경되지 않습니다.':subscriptionsReady?(offerDataReady?'내 구독 데이터 기준':'공식 혜택 DB 연결 실패 · 실제 구독 최적화 제한'):'구독 목록 확인 중 또는 연결 실패 · 결과 계산을 제한합니다.';
    el('optimizer-demo').disabled = !initialized;
    el('discount-demo-subs').disabled = !initialized;
    el('optimizer-run').disabled=!initialized||(!state.simulated&&!subscriptionsReady)||(!offerDataReady&&!state.simulated)||!state.subscriptions.length;
    el('optimizer-demo').textContent=state.simulated?'예시 체험 종료':'예시 구독으로 최적화 체험';
    resetOptimizerResult();
  }
  function runOptimizer(){
    if(el('optimizer-run').disabled)return;
    const modes={};document.querySelectorAll('[data-optimizer-row]').forEach(x=>modes[x.dataset.optimizerRow]=x.value);
    // Only curated metadata that still matches the displayed approved snapshot is used.
    // A server edit must be reviewed and synchronized before it becomes a priced candidate.
    const allowed=state.offers.filter(o=>{
      const curated=OFFICIAL_BY_ID[o.id];
      return curated&&['serviceName','sourceUrl','title','benefit','conditions','verifiedAt','validUntil'].every(k=>String(o[k]||'')===String(curated[k]||''));
    }).map(o=>OFFICIAL_BY_ID[o.id]);
    const r=Optimizer.solve(state.subscriptions,allowed,{modes,eligibility,
      studentConfirmed:el('optimizer-student').checked,annualConfirmed:el('optimizer-annual').checked,naverConfirmed:el('optimizer-naver').checked},sourceMonitor);
    const out=el('optimizer-result');
    if(r.status!=='ok'){out.textContent=r.status==='too_many'?'한 번에 최대 '+r.limit+'개 구독을 계산합니다.':r.status==='invalid_cost'?'모든 구독의 결제 금액과 주기를 확인해 주세요.':'등록된 구독이 없습니다.';return;}
    const total=(label,n)=>'<div class="optimizer-total"><span>'+label+'</span><strong>'+won(n/12)+'</strong><small>연 환산 '+won(n)+'</small></div>';
    const cards=r.selected.map(o=>'<article class="optimizer-choice"><h3>'+escapeHTML(o.title)+' · '+won(o.annual/12)+'/월 환산</h3><p>대상: '+o.indices.map(i=>escapeHTML(state.subscriptions[i].name)).join(', ')+'</p><p>'+escapeHTML(o.detail)+'</p>'+o.sources.map(s=>'<a href="'+escapeHTML(safeUrl(s.sourceUrl))+'" target="_blank" rel="noopener noreferrer">공식 출처 ('+escapeHTML(s.verifiedAt)+')</a>').join('')+'</article>').join('');
    out.innerHTML='<div class="optimizer-totals">'+total('현재 비용',r.baselineAnnual)+total('최소 비용',r.optimizedAnnual)+total('예상 절감액',r.savingsAnnual)+'</div><p>'+ (r.savingsAnnual?'입력 조건을 충족하는 최소 비용 조합입니다.':'지원 범위와 현재 선택 조건에서 비용을 줄이는 조합이 없습니다. 조건을 다시 확인하세요.')+'</p>'+cards+'<p class="optimizer-note">후보 '+r.candidateCount+'개 · 탐색 노드 '+r.visited+'개 · 가지치기 '+r.pruned+'회. 월 환산 표시는 반올림하며 계산은 연간 정수 비용으로 수행합니다.</p>'+r.notes.map(n=>'<p class="optimizer-note">'+escapeHTML(n)+'</p>').join('');
  }
  function render() {
    renderOptimizer();
    const all = state.offers;
    const mine = Matcher.matchingOffers(state.subscriptions, all);
    const covered = Matcher.coveredSubscriptions(state.subscriptions, all);
    const currency = new Intl.NumberFormat('ko-KR');
    el('discount-subs-count').textContent = String(state.subscriptions.length);
    el('discount-covered-count').textContent = String(covered.length);
    el('discount-monthly-spend').textContent = state.simulated || !state.subscriptions.length
      ? '—' : '₩' + currency.format(Math.round(Matcher.monthlySpend(state.subscriptions)));
    el('discount-covered-summary').textContent = state.subscriptions.length
      ? ('등록된 구독 ' + state.subscriptions.length + '개 중 ' + covered.length + '개에 관련 혜택이 있습니다. 일치 기준은 서비스명이며, 실제 할인 적용 가능성은 조건 확인이 필요합니다.')
      : '구독을 등록하면 관련 혜택이 자동으로 필터링됩니다.';
    el('discount-unmatched').textContent = state.subscriptions.length && !state.simulated
      ? state.subscriptions.filter(s => !covered.includes(s)).map(s => s.name).join(', ').slice(0,200)
      : '';
    el('discount-unmatched-wrap').hidden = !el('discount-unmatched').textContent;
    el('discount-offer-count').textContent = String(all.length);
    el('discount-all-count').textContent = String(all.length);
    el('discount-mine-count').textContent = String(mine.length);
    el('discount-subscription-hint').textContent = state.simulated
      ? '예시 구독 3개로 매칭과 비용 최적화를 체험 중입니다. 실제 구독 데이터는 변경하지 않습니다.'
      : state.subscriptions.length
        ? '내 구독 ' + state.subscriptions.length + '개와 관련된 공식 혜택을 우선 확인할 수 있습니다. 적용 자격은 따로 판단합니다.'
        : '등록된 구독이 없어 관련 혜택이 표시되지 않습니다. 구독을 등록하거나 예시로 체험해 보세요.';
    const q = state.search.trim().toLowerCase();
    const items = (state.view === 'mine' ? mine : all).filter(x =>
      [x.serviceName,x.title,x.benefit,x.conditions].some(v => String(v || '').toLowerCase().includes(q))
    );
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
      const response = await fetch('data/source-monitor.json?ts=' + Date.now(), {cache:'no-store'});
      if (!response.ok) return null;
      const parsed = await response.json();
      return parsed && parsed.schemaVersion === 1 && parsed.sources && typeof parsed.sources === 'object' ? parsed : null;
    } catch (error) { return null; }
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

  async function load() {
    sourceMonitor = await readSourceMonitor();
    setMonitorStatus();
    state.offers = selectedOffers(OFFICIAL_ALL);
    state.subscriptions = previewSubscriptions();
    subscriptionsReady = !API_URL;
    offerDataReady = !API_URL;
    render();
    try {
      ownerKey = ownerToken();
    } catch (error) {
      setNotice('보안 키를 생성할 수 없어 서버 연동 기능을 사용할 수 없습니다. HTTPS로 열어 주세요.', true);
      setConnection('수동 검증 할인 목록', false);
      initialized = true;
      render();
      return;
    }
    // Existing subscriptions read works even before deploying the new discount API.
    const results = await Promise.allSettled([
      api('read','discount_offers'),
      api('read','subscriptions',{ownerKey:ownerKey})
    ]);
    offerDataReady = results[0].status === 'fulfilled' && Array.isArray(results[0].value.data) || !API_URL;
    if (results[0].status === 'fulfilled' && Array.isArray(results[0].value.data)) {
      state.live = true;
      state.offers = selectedOffers(results[0].value.data.map(o => Object.assign(
        {}, OFFICIAL_BY_ID[o.id] || {}, o, {status: o.status || (OFFICIAL_BY_ID[o.id] || {}).status || 'approved'}
      )));
      setConnection('Google Sheets 공식 혜택 연동', true);
      setNotice('공식 출처가 등록된 혜택 중 최근 30일 이내 검증·유효기간·자동 변경 감지 조건을 통과한 항목만 표시합니다. 신청 전 공식 조건을 재확인하세요.', false);
    } else {
      setConnection('공식 출처 수동 확인 목록', false);
      setNotice('수동 검증한 공식 출처 목록입니다. 확인일이 30일을 넘거나 공식 페이지 변경이 감지된 항목은 자동 제외합니다. 데이터는 실시간 가격 API가 아닙니다.', true);
    }
    if (results[1].status === 'fulfilled' && Array.isArray(results[1].value.data) && !state.simulated) {
      subscriptionsReady = true;
      state.subscriptions = results[1].value.data;
      if (state.subscriptions.length) state.view = 'mine';
    } else if (!API_URL && state.subscriptions.length) {
      state.view = 'mine';
    }
    initialized = true;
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
    if (!state.live) {
      out.classList.add('error');
      out.textContent = '할인 기능의 Apps Script를 먼저 배포한 뒤 실제 제보를 제출할 수 있습니다.';
      return;
    }
    btn.disabled = true;
    out.textContent = '제보를 저장하고 있습니다...';
    try {
      const result = await api('insert','discount_reports',{ownerKey:ownerKey,data:JSON.stringify(data)});
      out.textContent = result.alreadyExists
        ? '이미 접수된 동일한 제보입니다. 검토가 끝난 뒤 공개될 수 있습니다.'
        : '제보가 접수되었습니다. Google Sheets의 discount_reports 탭에 검토 대기 상태로 저장했습니다.';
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
    if (!initialized) return;
    const generation = ++subscriptionReadGeneration;
    state.simulated = !state.simulated;
    state.subscriptions = state.simulated ? DEMO_SUBSCRIPTIONS : previewSubscriptions();
    if(!state.simulated) subscriptionsReady = !API_URL;
    this.textContent = state.simulated ? '예시 구독 확인 끝내기' : '예시 구독으로 검색 체험';
    if (!state.simulated && ownerKey && API_URL) {
      api('read','subscriptions',{ownerKey:ownerKey}).then(r => { if (generation === subscriptionReadGeneration && !state.simulated && Array.isArray(r.data)) { state.subscriptions = r.data; subscriptionsReady = true; render(); } }).catch(() => {});
    }
    state.view = 'mine';
    render();
  });
  el('optimizer-demo').addEventListener('click',()=>el('discount-demo-subs').click());
  el('optimizer-run').addEventListener('click',runOptimizer);
  el('optimizer-profiles').addEventListener('change',resetOptimizerResult);
  ['student','annual','naver'].forEach(k=>el('optimizer-'+k).addEventListener('change',resetOptimizerResult));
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
      eligibility[k] = select.value;
      try { localStorage.setItem(PROFILE_KEY, JSON.stringify(eligibility)); } catch(e) {}
      render();
    });
  }
  load();
})();
