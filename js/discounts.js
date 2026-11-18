/* 구독노트 할인 안내 · 데모데이 구현
   검증된 할인만 실혜택으로 게시하고, 미검증 제보는 검토 대기 상태로 저장합니다. */
(function () {
  'use strict';

  const API_URL = window.SUBSCRIPTION_API_URL || '';
  const Matcher = window.SubscriptionNoteMatching;
  const OWNER_STORAGE_KEY = 'subscription-notebook-owner-v1';
  const OLD_LOCAL_KEY = 'subscription-notebook-v1';
  const DEFAULT_DEMO_OFFERS = [
    {id:'demo-melon',serviceName:'멜론',title:'음악 구독 결제수단 할인 예시',benefit:'월 2,000원 할인 (가상)',conditions:'특정 결제수단을 사용하면 할인이 적용된다고 가정한 시연 데이터',validUntil:'',verifiedAt:'',isDemo:true,sourceUrl:''},
    {id:'demo-youtube',serviceName:'유튜브 프리미엄',title:'영상 구독 요금제 변경 예시',benefit:'월 1,500원 절약 (가상)',conditions:'요금제를 변경해 절약할 수 있다고 가정한 시연 데이터',validUntil:'',verifiedAt:'',isDemo:true,sourceUrl:''},
    {id:'demo-chatgpt',serviceName:'ChatGPT',title:'생산성 구독 프로모션 예시',benefit:'월 10% 할인 (가상)',conditions:'한시적으로 할인 프로모션이 진행된다고 가정한 시연 데이터',validUntil:'',verifiedAt:'',isDemo:true,sourceUrl:''}
  ];
  const DEMO_SUBSCRIPTIONS = [{name:'멜론'}, {name:'유튜브 프리미엄'}, {name:'ChatGPT'}];
  const state = {offers:DEFAULT_DEMO_OFFERS.slice(), subscriptions:[], view:'all', search:'', live:false, simulated:false};
  let ownerKey = '';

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
  function offerHTML(offer) {
    const demo = !!offer.isDemo;
    const matched = isMine(offer);
    const external = !demo ? safeUrl(offer.sourceUrl) : '';
    const badges = (matched ? '<span class="discount-tag match">내 구독 관련</span>' : '') +
      '<span class="discount-tag ' + (demo ? 'demo' : '') + '">' + (demo ? '가상 예시' : '출처 확인') + '</span>';
    let dateLabel = demo ? '시연용 가상 데이터 · 실제 할인 아님' : '확인일 ' + escapeHTML(offer.verifiedAt || '미상');
    if (offer.validUntil && !demo) dateLabel += ' · 종료 예정 ' + escapeHTML(offer.validUntil);
    return '<article class="discount-card ' + (matched ? 'is-match' : '') + '">' +
      '<div class="discount-card-top"><span class="discount-service-name">' + escapeHTML(offer.serviceName) + '</span><div class="discount-card-badges">' + badges + '</div></div>' +
      '<h3>' + escapeHTML(offer.title) + '</h3>' +
      '<div class="discount-benefit">' + escapeHTML(offer.benefit) + '</div>' +
      '<div class="discount-conditions">' + escapeHTML(offer.conditions || '세부 조건 없음') + '</div>' +
      '<div class="discount-card-footer"><span>' + dateLabel + '</span>' +
      (external ? '<a href="' + escapeHTML(external) + '" target="_blank" rel="noopener noreferrer">출처 확인 <i class="fas fa-external-link-alt"></i></a>' : '<span>' + (demo ? '실제 혜택 신청 불가' : '출처 미등록') + '</span>') +
      '</div></article>';
  }
  function render() {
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
      ? '예시 구독 3개로 매칭을 체험 중입니다. 실제 구독 데이터는 변경하지 않습니다.'
      : state.subscriptions.length
        ? '내 구독 ' + state.subscriptions.length + '개와 관련된 할인 정보를 우선 확인할 수 있습니다.'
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
  async function load() {
    state.subscriptions = previewSubscriptions();
    render();
    try {
      ownerKey = ownerToken();
    } catch (error) {
      setNotice('보안 키를 생성할 수 없어 서버 연동 기능을 사용할 수 없습니다. HTTPS로 열어 주세요.', true);
      setConnection('로컬 예시 화면', false);
      return;
    }
    // Existing subscriptions read works even before deploying the new discount API.
    const results = await Promise.allSettled([
      api('read','discount_offers'),
      api('read','subscriptions',{ownerKey:ownerKey})
    ]);
    if (results[0].status === 'fulfilled' && Array.isArray(results[0].value.data)) {
      state.live = true;
      state.offers = results[0].value.data;
      setConnection('Google Sheets 할인 정보 연동', true);
      if (state.offers.some(o => o.isDemo)) {
        setNotice('가상 예시 혜택이 포함되어 있습니다. 가상 예시는 실제로 진행 중인 할인이 아닙니다.', true);
      } else {
        setNotice('표시된 할인 정보는 관리자가 출처와 확인일을 등록하고 공개 승인한 항목입니다. 적용 전 공식 안내를 다시 확인해 주세요.', false);
      }
    } else {
      setConnection('가상 예시로 미리보기', false);
      setNotice('할인 기능의 서버 배포 전입니다. 아래 항목은 모두 가상 시연 데이터이며, 실제 할인 정보가 아닙니다.', true);
    }
    if (results[1].status === 'fulfilled' && Array.isArray(results[1].value.data) && !state.simulated) {
      state.subscriptions = results[1].value.data;
      if (state.subscriptions.length) state.view = 'mine';
    } else if (!API_URL && state.subscriptions.length) {
      state.view = 'mine';
    }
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
    state.simulated = !state.simulated;
    state.subscriptions = state.simulated ? DEMO_SUBSCRIPTIONS : previewSubscriptions();
    this.textContent = state.simulated ? '예시 구독 체험 끝내기' : '예시 구독으로 매칭 체험';
    if (!state.simulated && ownerKey) {
      api('read','subscriptions',{ownerKey:ownerKey}).then(r => { if (!state.simulated && Array.isArray(r.data)) { state.subscriptions = r.data; render(); } }).catch(() => {});
    }
    state.view = 'mine';
    render();
  });
  el('discount-report-form').addEventListener('submit', submitReport);
  const menu = el('mobile-menu');
  if (menu) menu.addEventListener('click', () => el('side-nav').classList.toggle('open'));
  load();
})();
