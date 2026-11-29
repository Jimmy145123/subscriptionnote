/* 구독노트: 수업 발표용 Netlify ↔ Apps Script ↔ Google Sheets POST 연동.
   브라우저 키 방식은 정식 인증이 아닙니다. 시연 데이터만 사용하세요. */
(function () {
  'use strict';

  const API_URL = window.SUBSCRIPTION_API_URL || '';
  const OWNER_KEY = 'subscription-notebook-owner-v1';
  const LOCAL_KEY = 'subscription-notebook-v1';
  const SETTINGS_KEY = 'subscription-notebook-settings-v1';
  const CATEGORIES = ['영상', '음악', 'AI·생산성', '클라우드', '기타'];
  const COLORS = ['#6386e9', '#a68ee7', '#50c4a1', '#e9ae72', '#a6bacd'];
  const KRW = new Intl.NumberFormat('ko-KR');
  let ownerKey = '';
  let connected = false;
  // No API URL = local-only demo. When an API URL is configured, never silently
  // fall back to local writes if the remote server fails.
  const LOCAL_DEMO = !API_URL;
  let state = LOCAL_DEMO ? loadLocalPreview() : [];
  let loading = !LOCAL_DEMO;
  let cachedPreview = false;
  let chart = null;
  let reminderUi = null;

  function dateOnly(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function seoulToday() { return dateFromISO(new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())); }
  function asISO(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dateFromISO(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null;
    const p = s.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2] ? d : null;
  }
  function nextBill(s) {
    const base = dateFromISO(s.nextDate);
    if (!base) return null;
    const today = seoulToday();
    const year = base.getFullYear(), month = base.getMonth(), day = base.getDate();
    let n = s.cycle === 'yearly'
      ? Math.max(0, today.getFullYear() - year)
      : Math.max(0, (today.getFullYear() - year) * 12 + today.getMonth() - month);
    for (let i = 0; i < 4; i++, n++) {
      let y = year, m = month;
      if (s.cycle === 'yearly') y += n;
      else { y += Math.floor((month+n) / 12); m = (month+n) % 12; }
      const candidate = new Date(y, m, Math.min(day, new Date(y, m+1, 0).getDate()));
      if (candidate >= today) return candidate;
    }
    return null;
  }
  function diffDays(d) { return Math.round((dateOnly(d) - seoulToday()) / 86400000); }
  function money(value) { return '₩' + KRW.format(Math.round(Number(value) || 0)); }
  function fmt(date) { return date ? (date.getMonth() + 1) + '월 ' + date.getDate() + '일' : '미정'; }
  function cycleLabel(s) { return s.cycle === 'yearly' ? '연간' : '월간'; }
  function monthlyAmount(s) { return Number(s.amount) / (s.cycle === 'yearly' ? 12 : 1); }
  function catColor(category) { return COLORS[Math.max(0, CATEGORIES.indexOf(category))]; }
  function escapeHTML(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  }
  function serviceLogo(s, cls) {
    if(window.SubscriptionNoteIcons)return window.SubscriptionNoteIcons.html(s.name,s.category,cls);
    const color = catColor(s.category);
    return '<div class="' + cls + '" style="background:' + color + '1b;color:' + color + '">' + escapeHTML((s.name || '?').trim().charAt(0).toUpperCase()) + '</div>';
  }
  function notify(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 3000);
  }
  function emptyTable(cols) {
    return '<tr><td colspan="' + cols + '" class="empty-state">등록된 구독이 없습니다. 구독 등록 페이지에서 추가해 주세요.</td></tr>';
  }

  // 기존 버전에 직접 등록한 로컬 구독은 사용자 동의 없이 서버로 옮기지 않습니다.
  function loadLocalPreview() {
    try {
      const value = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (e) { return []; }
  }

  function saveLocalDemo() {
    // Local-only demo: no account, no cross-device sync, no email delivery.
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  }

  function ownerToken() {
    const saved = localStorage.getItem(OWNER_KEY);
    if (/^[a-f0-9]{32}$/.test(saved || '')) return saved;
    if (!window.crypto || !window.crypto.getRandomValues) throw new Error('브라우저에서 안전한 임시 키를 만들 수 없습니다. HTTPS 또는 Live Server를 사용하세요.');
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    const token = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(OWNER_KEY, token);
    return token;
  }

  function api(action, params) {
    return window.SubscriptionNoteRequest(API_URL,Object.assign({action,table:'subscriptions',ownerKey},params||{}));
  }

  function status(text, online) {
    const banner=document.getElementById('connection-progress');
    if(banner){
      banner.hidden=online||LOCAL_DEMO;
      banner.classList.toggle('connection-error',!loading);
      banner.querySelector('span').textContent=loading?(cachedPreview?'최근 조회 정보 표시 중 · 서버에서 최신 정보를 확인하고 있습니다.':'Google Sheets에서 구독 정보를 불러오는 중입니다.'):(cachedPreview?'연결 실패 · 최근 조회 정보입니다. 최신 정보 확인 및 변경은 연결 후 가능합니다.':'연결 실패 · 구독 정보를 확인할 수 없습니다.');
      banner.querySelector('button').hidden=loading;
    }
    const form=document.getElementById('subscription-form');
    if(form&&!LOCAL_DEMO){
      form.querySelector('[type="submit"]').disabled=!online;
      if(document.body.getAttribute('data-page')==='edit')form.classList.toggle('hidden',!online);
    }
    document.querySelectorAll('.demo-tag').forEach(el => {
      el.innerHTML = '<span class="status-dot"></span> ' + escapeHTML(text);
      el.title = online ? 'Google Sheets subscriptions 탭과 연결됨' : 'Google Sheets 연결 상태를 확인하세요';
      el.classList.toggle('backend-connected', !!online);
      el.classList.toggle('backend-disconnected', !online && !loading);
      el.classList.toggle('backend-loading', loading);
    });
    document.querySelectorAll('.db-notice').forEach(el => {
      el.textContent = online
        ? 'Google Sheets 연동됨: 이 브라우저 키로 저장한 구독만 표시합니다. 이메일 알림은 이메일 인증 후 일일 트리거로 발송합니다. 로그인 인증은 아직 구현되지 않았습니다.'
        : (LOCAL_DEMO
          ? '로컬 시연 모드: 이 브라우저에만 구독이 저장됩니다. Google Sheets 저장, 이메일 알림 및 다른 기기와의 동기화는 제공하지 않습니다.'
          : loading ? 'Google Sheets 최신 정보를 확인하고 있습니다.' : 'Google Sheets 연결 실패: 서버가 복구되기 전에는 변경할 수 없습니다.');
    });
  }

  function renderDashboard() {
    if(!LOCAL_DEMO&&!connected&&!cachedPreview){
      ['monthly-spend','active-count','due-count','hero-next-date'].forEach(id=>document.getElementById(id).textContent='—');
      document.getElementById('hero-next-name').textContent=loading?'결제 정보를 불러오는 중':'결제 정보를 확인할 수 없습니다.';
      document.getElementById('hero-next-detail').textContent='';
      const msg=loading?'구독 정보를 불러오는 중입니다.':'서버 연결 후 확인할 수 있습니다.';
      document.getElementById('upcoming-list').innerHTML='<div class="empty-state">'+msg+'</div>';
      document.getElementById('dashboard-subscription-rows').innerHTML='<tr><td colspan="5" class="empty-state">'+msg+'</td></tr>';
      if(chart){chart.destroy();chart=null;}
      return;
    }
    const spend = state.reduce((sum, s) => sum + monthlyAmount(s), 0);
    const upcoming = state.map(s => ({s, d: nextBill(s)})).filter(x => x.d).sort((a, b) => a.d - b.d);
    const due = upcoming.filter(x => diffDays(x.d) <= 7);
    document.getElementById('monthly-spend').textContent = money(spend);
    document.getElementById('active-count').innerHTML = state.length + '<span class="stat-unit">개</span>';
    document.getElementById('due-count').innerHTML = due.length + '<span class="stat-unit">건</span>';
    const hero = upcoming[0];
    document.getElementById('hero-next-date').textContent = hero ? fmt(hero.d) : '예정 없음';
    document.getElementById('hero-next-name').textContent = hero ? hero.s.name : '구독을 등록해 주세요';
    document.getElementById('hero-next-detail').textContent = hero ? money(hero.s.amount) + ' · ' + (diffDays(hero.d) === 0 ? '오늘 결제 예정' : diffDays(hero.d) + '일 후') : '';
    document.getElementById('upcoming-list').innerHTML = upcoming.length ? upcoming.slice(0, 4).map(x =>
      '<div class="bill-row">' + serviceLogo(x.s, 'bill-logo') + '<div class="bill-main"><strong>' + escapeHTML(x.s.name) + '</strong><small>' + fmt(x.d) + ' · ' + cycleLabel(x.s) + '</small></div><div class="bill-amount">' + money(x.s.amount) + '<small>' + (diffDays(x.d) === 0 ? '오늘' : diffDays(x.d) + '일 후') + '</small></div></div>'
    ).join('') : '<div class="empty-state">결제 일정이 없습니다.</div>';
    document.getElementById('dashboard-subscription-rows').innerHTML = state.length ? state.slice(0, 5).map(s =>
      '<tr><td><div class="service-cell">' + serviceLogo(s, 'service-icon') + '<div><span class="service-name">' + escapeHTML(s.name) + '</span><span class="service-sub">' + (s.source === 'demo' ? '시연 예시' : '직접 등록') + '</span></div></div></td><td>' + escapeHTML(s.category) + '</td><td>' + money(s.amount) + ' / ' + cycleLabel(s) + '</td><td>' + fmt(nextBill(s)) + '</td><td>' + (connected||LOCAL_DEMO?'<a class="table-link" href="edit-product.html?id=' + encodeURIComponent(s.id) + '">수정</a>':'조회 전용') + '</td></tr>'
    ).join('') : emptyTable(5);
    const values = CATEGORIES.map(c => Math.round(state.filter(s => s.category === c).reduce((sum, s) => sum + monthlyAmount(s), 0)));
    const el = document.getElementById('categoryChart');
    if (el && typeof Chart !== 'undefined') {
      if (chart) chart.destroy();
      const hasData = values.some(v => v > 0);
      chart = new Chart(el.getContext('2d'), {
        type: 'doughnut',
        data: {labels: CATEGORIES, datasets: [{data: hasData ? values : [1], backgroundColor: hasData ? COLORS : ['#e9eef6'], borderWidth: 0}]},
        options: {responsive: true, maintainAspectRatio: false, cutoutPercentage: 70, legend: {position: 'right', labels: {boxWidth: 12, fontColor: '#657894', fontSize: 11}}, tooltips: {callbacks: {label: function (i, data) {return ' ' + data.labels[i.index] + ': ' + money(data.datasets[i.datasetIndex].data[i.index]);}}}}
      });
    }
  }

  function renderList() {
    const tbody = document.getElementById('subscription-rows');
    if (!tbody) return;
    if(!LOCAL_DEMO&&!connected&&!cachedPreview){
      document.getElementById('list-count').textContent='—';
      tbody.innerHTML='<tr><td colspan="6" class="empty-state">'+(loading?'구독 정보를 불러오는 중입니다.':'서버 연결 후 확인할 수 있습니다.')+'</td></tr>';
      return;
    }
    const q = (document.getElementById('search-input').value || '').trim().toLowerCase();
    const list = state.filter(s => String(s.name).toLowerCase().includes(q));
    document.getElementById('list-count').textContent = list.length + '개 서비스';
    tbody.innerHTML = list.length ? list.map(s =>
      '<tr><td><div class="service-cell">' + serviceLogo(s, 'service-icon') + '<div><span class="service-name">' + escapeHTML(s.name) + '</span><span class="service-sub">' + (s.source === 'demo' ? '시연 예시' : '직접 등록') + '</span></div></div></td><td>' + escapeHTML(s.category) + '</td><td>' + cycleLabel(s) + '</td><td>' + money(s.amount) + '</td><td>' + fmt(nextBill(s)) + '</td><td>' + (connected||LOCAL_DEMO?'<a class="table-link" href="edit-product.html?id=' + encodeURIComponent(s.id) + '">수정</a><button class="table-link danger" data-delete="' + escapeHTML(s.id) + '" type="button" style="background:transparent;border:0;padding:0">삭제</button>':'조회 전용') + '</td></tr>'
    ).join('') : '<tr><td colspan="6" class="empty-state">구독 정보가 없습니다.</td></tr>';
  }

  function formMessage(value) { const el = document.getElementById('form-message'); if (el) el.textContent = value; }
  function populateForm(editing) {
    const form = document.getElementById('subscription-form');
    if (!form || !editing) return;
    form.querySelector('#service-name').value = editing.name;
    form.querySelector('#category').value = editing.category;
    form.querySelector('#amount').value = editing.amount;
    form.querySelector('#cycle').value = editing.cycle;
    const dateInput = form.querySelector('#next-date');
    const displayed = nextBill(editing) || dateFromISO(editing.nextDate);
    dateInput.value = displayed ? asISO(displayed) : '';
    dateInput.dataset.originalAnchor = editing.nextDate;
    dateInput.dataset.displayedDate = dateInput.value;
    dateInput.dataset.originalCycle = editing.cycle;
    form.querySelector('#reminder').checked = editing.reminder === 'yes';
    form.querySelector('#memo').value = editing.memo || '';
  }
  function createId() {
    if (!window.crypto || !window.crypto.getRandomValues) throw new Error('보안 난수를 사용할 수 없습니다.');
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    return 'sub-' + Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function setupServiceSuggestions(form) {
    const matcher=window.SubscriptionNoteMatching;
    const input=form.querySelector('#service-name');
    const list=form.querySelector('#service-suggestions');
    const hint=form.querySelector('#service-match-hint');
    if(!matcher||!input||!list||!hint)return;
    if(input.dataset.snSuggestionsBound)return;
    input.dataset.snSuggestionsBound='yes';
    const category=form.querySelector('#category');
    let candidates=[],active=-1;
    function close(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;}
    function hintText(){const found=matcher.identify(input.value);hint.textContent=found?'할인 정보 매칭: '+found.name+' · 목록 선택 시 정식 이름으로 등록됩니다.':input.value.trim()?'직접 입력할 수 있습니다. 일치하지 않는 이름은 자동 매칭하지 않습니다.':'한글·영문·별칭으로 검색하거나 직접 입력하세요.';}
    function choose(index){const service=candidates[index];if(service){input.value=service.name;if(category)category.value=service.category;}hintText();close();input.focus();close();}
    function highlight(index){active=index;Array.from(list.children).forEach((node,i)=>node.setAttribute('aria-selected',String(i===index)));const node=list.children[index];if(node){input.setAttribute('aria-activedescendant',node.id);node.scrollIntoView({block:'nearest'});}}
    function refresh(){
      hintText();candidates=matcher.suggestions(input.value,8);list.replaceChildren();active=-1;input.removeAttribute('aria-activedescendant');
      const add=(service,i)=>{const option=document.createElement('div');option.id='sn-service-option-'+i;option.className='sn-suggestion';option.setAttribute('role','option');option.setAttribute('aria-selected','false');
        if(service){option.innerHTML=(window.SubscriptionNoteIcons?window.SubscriptionNoteIcons.html(service.name,service.category):'')+'<span class="sn-suggestion-name"><strong>'+escapeHTML(service.name)+'</strong><small>'+escapeHTML(service.aliases.slice(0,2).join(' · '))+'</small></span><span class="sn-suggestion-category">'+escapeHTML(service.category)+'</span>';}
        else option.textContent='직접 입력한 이름 사용: '+input.value.trim();
        option.addEventListener('mousedown',e=>e.preventDefault());option.addEventListener('click',()=>choose(i));list.appendChild(option);};
      candidates.forEach(add);if(input.value.trim())add(null,candidates.length);
      list.hidden=!list.children.length;input.setAttribute('aria-expanded',String(!list.hidden));
    }
    input.addEventListener('focus',refresh);input.addEventListener('input',refresh);
    input.addEventListener('blur',()=>{close();hintText();});
    input.addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='Escape'){close();return;}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(list.hidden)refresh();const n=list.children.length;if(n)highlight(active<0?(e.key==='ArrowDown'?0:n-1):(active+(e.key==='ArrowDown'?1:-1)+n)%n);}else if(e.key==='Enter'&&!list.hidden&&active>=0){e.preventDefault();choose(active);}});
    hintText();close();
  }
  function setupForm(isEdit) {
    const form = document.getElementById('subscription-form');
    if (!form) return;
    const id = isEdit ? new URLSearchParams(location.search).get('id') : null;
    if (!isEdit) form.querySelector('#next-date').value = asISO(seoulToday());
    if (isEdit) {
      const editing = state.find(s => s.id === id);
      if (!editing) { if (connected) {form.classList.add('hidden'); document.getElementById('edit-not-found').classList.remove('hidden');} return; }
      populateForm(editing);
    }
    setupServiceSuggestions(form);
    if (!reminderUi) reminderUi = setupInlineReminder(form);
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      if (!connected && !LOCAL_DEMO) { formMessage('Google Sheets 연결에 실패했습니다. 서버 연결을 확인해 주세요.'); return; }
      const name = form.querySelector('#service-name').value.trim();
      const category = form.querySelector('#category').value;
      const rawAmount = form.querySelector('#amount').value;
      const amount = rawAmount.trim() === '' ? NaN : Number(rawAmount);
      const cycle = form.querySelector('#cycle').value;
      const dateInput = form.querySelector('#next-date');
      // Preserve a 31st/Feb 29 anchor when editing unrelated fields.
      const nextDate = isEdit && dateInput.value === dateInput.dataset.displayedDate && cycle === dateInput.dataset.originalCycle
        ? dateInput.dataset.originalAnchor : dateInput.value;
      const reminder = form.querySelector('#reminder').checked ? 'yes' : 'no';
      if (!LOCAL_DEMO && reminder === 'yes' && (!reminderUi || !reminderUi.isVerified())) {
        formMessage('결제 알림을 받으려면 아래에서 이메일 인증을 완료하거나 알림 체크를 해제해 주세요.');
        const section = document.getElementById('payment-reminder');
        if (section) section.scrollIntoView({behavior:'smooth',block:'center'});
        return;
      }
      const memo = form.querySelector('#memo').value.trim();
      if (!name || name.length > 60 || !CATEGORIES.includes(category) || !Number.isSafeInteger(amount) || amount < 0 || amount > 100000000 || !['monthly', 'yearly'].includes(cycle) || !dateFromISO(nextDate)) {
        formMessage('서비스 이름, 결제 금액, 결제일을 확인해 주세요.'); return;
      }
      const data = {id: isEdit ? id : createId(), name, category, amount, cycle, nextDate, reminder, memo, source: 'user'};
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      formMessage(LOCAL_DEMO ? '브라우저에 저장하고 있습니다...' : 'Google Sheets에 저장하고 있습니다...');
      try {
        if (LOCAL_DEMO) {
          if (isEdit) {
            const index = state.findIndex(s => s.id === id);
            if (index < 0) throw new Error('수정할 구독을 찾을 수 없습니다.');
            state[index] = data;
          } else {
            state.push(data);
          }
          saveLocalDemo();
        } else if (isEdit) {
          await api('update', {id: id, data: JSON.stringify(data)});
        } else {
          await api('insert', {data: JSON.stringify(data)});
        }
        window.location.href = 'products.html';
      } catch (e) {
        formMessage('저장에 실패했습니다: ' + e.message + ' (재시도 전 Google Sheets를 확인하세요)');
        button.disabled = false;
      }
    });
  }

  function renderMigrationButton() {
    const target = document.getElementById('migration-tools');
    if (!target || !connected) return;
    const legacy = loadLocalPreview().filter(s => s && s.source === 'user');
    if (!legacy.length) { target.innerHTML = ''; return; }
    target.innerHTML = '<button type="button" id="import-local" class="action muted">기존 로컬 구독 ' + legacy.length + '건 가져오기</button><span class="migration-help">이전 브라우저에 저장된 직접 등록 항목만 수동으로 옮깁니다.</span>';
    document.getElementById('import-local').addEventListener('click', async function () {
      if (!confirm('기존 로컬 구독 ' + legacy.length + '건을 Google Sheets로 가져올까요?')) return;
      this.disabled = true;
      try {
        for (const entry of legacy) {
          const input = Object.assign({}, entry, {id: /^sub-[A-Za-z0-9-]{8,90}$/.test(entry.id || '') ? entry.id : createId(), source: 'user'});
          await api('insert', {data: JSON.stringify(input)});
        }
        const saved = loadLocalPreview().filter(s => s.source !== 'user');
        localStorage.setItem(LOCAL_KEY, JSON.stringify(saved));
        state = (await api('read')).data;
        renderList(); renderMigrationButton(); notify('기존 구독을 가져왔습니다.');
      } catch (e) {
        alert('가져오던 중 오류가 발생했습니다: ' + e.message + '\n일부 항목은 저장됐을 수 있으니 시트를 확인하세요.');
        this.disabled = false;
        state = (await api('read').catch(() => ({data: state}))).data;
        renderList();
      }
    });
  }

  function setupList() {
    document.getElementById('search-input').addEventListener('input', renderList);
    document.getElementById('subscription-rows').addEventListener('click', async e => {
      const btn = e.target.closest('[data-delete]');
      if (!btn) return;
      if (!connected && !LOCAL_DEMO) { notify('Google Sheets 연결 후 삭제할 수 있습니다.'); return; }
      const id = btn.getAttribute('data-delete');
      const found = state.find(s => s.id === id);
      if (!found || !confirm('"' + found.name + '" 구독을 삭제할까요?')) return;
      btn.disabled = true;
      try {
        if (!LOCAL_DEMO) await api('delete', {id: id});
        state = state.filter(s => s.id !== id);
        if (LOCAL_DEMO) saveLocalDemo();
        renderList();
        notify(LOCAL_DEMO ? '이 브라우저의 로컬 구독을 삭제했습니다.' : 'Google Sheets에서 삭제했습니다.');
      } catch (error) {
        btn.disabled = false;
        notify('삭제 실패: ' + error.message);
      }
    });
  }

  // User selects a per-subscription preference and verifies one reusable
  // receiving address without leaving the add/edit page. Existing backend
  // endpoints and schema are reused; no email is sent in local demo mode.
  function setupInlineReminder(form) {
    const choice = form.querySelector('#reminder');
    const details = document.getElementById('reminder-details');
    const statusEl = document.getElementById('reminder-current-status');
    const emailEditor = document.getElementById('reminder-email-form');
    const emailInput = document.getElementById('reminder-email');
    const consent = document.getElementById('reminder-consent');
    const sendButton = document.getElementById('request-code-btn');
    const codeSection = document.getElementById('reminder-code-section');
    const codeInput = document.getElementById('reminder-code');
    const verifyButton = document.getElementById('verify-code-btn');
    const verifiedActions = document.getElementById('reminder-verified-actions');
    const changeButton = document.getElementById('change-reminder-email-btn');
    const disableButton = document.getElementById('disable-reminders-btn');
    const message = document.getElementById('reminder-message');
    const retryButton = document.getElementById('retry-reminder-btn');
    const state = {loaded:false, verified:false, maskedEmail:'', changing:false, loading:false, loadError:'', busy:false};
    if (!choice || !details || !statusEl || !retryButton) return {load:async()=>{},loadIfSelected:()=>{},isVerified:()=>false};
    function render() {
      details.hidden = !choice.checked;
      retryButton.hidden = !state.loadError || state.loading || !connected;
      if (!choice.checked) return;
      if (LOCAL_DEMO) {
        statusEl.textContent = '로컬 시연 모드: 알림 희망 여부만 저장됩니다. 실제 이메일은 발송되지 않습니다.';
        emailEditor.hidden = true;
        codeSection.hidden = true;
        verifiedActions.hidden = true;
        return;
      }
      if (!connected) {
        statusEl.textContent = '서버 연결 전에는 이메일 인증을 사용할 수 없습니다.';
        emailEditor.hidden = true;
        codeSection.hidden = true;
        verifiedActions.hidden = true;
        return;
      }
      if (!state.loaded) {
        statusEl.textContent = state.loadError || '이메일 인증 상태 확인 중...';
        emailEditor.hidden = true;
        codeSection.hidden = true;
        verifiedActions.hidden = true;
        return;
      }
      statusEl.textContent = state.verified
        ? '이메일 인증 완료 · ' + (state.maskedEmail || '인증된 수신 주소') + ' (실제 발송에는 일일 트리거 필요)'
        : '이메일 미인증: 아래에서 이메일 주소를 인증해야 알림이 활성화됩니다.';
      emailEditor.hidden = state.verified && !state.changing;
      verifiedActions.hidden = !state.verified;
    }
    async function load() {
      if (LOCAL_DEMO || !connected) { render(); return; }
      if(state.loading || state.busy)return;
      state.loading=true;state.loadError='';state.loaded=false;
      render();
      try {
        const data = await api('readReminderSettings',{table:'reminder_settings'});
        state.verified = !!data.enabled;
        state.maskedEmail = data.maskedEmail || '';
        state.changing = false;
        state.loaded = true;
        codeSection.hidden = true;
        message.textContent = '';
      } catch (e) {
        state.loaded = false;
        state.verified = false;
        state.loadError = '인증 상태를 확인할 수 없습니다: ' + e.message;
      } finally {state.loading=false;render();}
    }
    retryButton.addEventListener('click',load);
    const history=document.getElementById('reminder-history');
    const historyResult=document.getElementById('reminder-history-result');
    const historyRefresh=document.getElementById('reminder-history-refresh');
    let historyBusy=false;
    async function loadHistory(){
      if(!historyResult||historyBusy)return;
      if(LOCAL_DEMO||!connected){historyResult.textContent='서버에 연결한 뒤 확인할 수 있습니다.';return;}
      historyBusy=true;historyResult.textContent='이력을 불러오는 중입니다.';
      try{
        const response=await api('readReminderHistory',{table:'reminder_settings'});
        const labels={sent:'발송 성공',failed:'발송 실패 (자동 재발송 없음)',pending:'발송 결과 미확인'};
        historyResult.innerHTML=response.data.length?response.data.map(r=>'<span class="reminder-history-entry"><strong>'+escapeHTML(r.name)+'</strong> · 결제 '+escapeHTML(r.dueDate)+' · '+escapeHTML(labels[r.status]||'상태 미확인')+'<small>'+escapeHTML(r.sentAt)+'</small></span>').join(''):'발송 이력이 없습니다.';
      }catch(e){historyResult.textContent='이력 조회 실패: '+e.message;}finally{historyBusy=false;}
    }
    if(history&&historyRefresh){history.addEventListener('toggle',()=>{if(history.open)loadHistory();});historyRefresh.addEventListener('click',loadHistory);}

    function setBusy(busy){state.busy=busy;[sendButton,verifyButton,changeButton,disableButton].forEach(b=>b.disabled=busy);}
    choice.addEventListener('change', () => {
      render();
      formMessage('');
      if (choice.checked && !state.loaded && connected) load();
    });
    sendButton.addEventListener('click', async () => {
      if(state.busy)return;
      if (!connected || !state.loaded) { message.textContent='서버 연결을 먼저 확인해 주세요.';return; }
      const email = emailInput.value.trim();
      if (!email || !emailInput.checkValidity()) { message.textContent='올바른 이메일 주소를 입력해 주세요.';return; }
      if (!consent.checked) { message.textContent='이메일 수신 및 저장 동의가 필요합니다.';return; }
      setBusy(true);
      message.textContent = '인증번호를 보내는 중입니다...';
      try {
        const r = await api('sendReminderCode',{table:'reminder_settings',email,consent:'yes'});
        codeSection.hidden = false;
        codeInput.value = '';
        codeInput.focus();
        message.textContent = r.message || '인증번호를 발송했습니다. 이메일을 확인해 주세요.';
      } catch (e) { message.textContent='인증번호 발송 실패: '+e.message; }
      finally { setBusy(false); }
    });
    verifyButton.addEventListener('click', async () => {
      if(state.busy||!connected||!state.loaded)return;
      const code = codeInput.value.trim();
      if (!/^\d{6}$/.test(code)) { message.textContent='6자리 인증번호를 입력해 주세요.';return; }
      setBusy(true);
      message.textContent = '이메일 인증 중입니다...';
      try {
        const result = await api('verifyReminderCode',{table:'reminder_settings',code});
        state.verified = !!result.enabled;
        state.maskedEmail = result.maskedEmail || '';
        state.loaded = true;
        state.changing = false;
        changeButton.textContent = '이메일 변경';
        codeSection.hidden = true;
        codeInput.value = '';
        emailInput.value = '';
        consent.checked = false;
        render();
        formMessage('');
        message.textContent = '이메일 인증을 완료했습니다. 이제 아래 구독 저장 버튼을 누르세요. 실제 자동 발송에는 운영자의 일일 트리거가 필요합니다.';
      } catch (e) { message.textContent = '인증 실패: ' + e.message; }
      finally { setBusy(false); }
    });
    changeButton.addEventListener('click', () => {
      if(state.busy)return;
      state.changing = !state.changing;
      codeSection.hidden = true;
      message.textContent = state.changing ? '새 이메일 인증이 완료될 때까지 기존 인증 이메일이 유지됩니다.' : '';
      changeButton.textContent = state.changing ? '이메일 변경 취소' : '이메일 변경';
      render();
      if (state.changing) emailInput.focus();
    });
    disableButton.addEventListener('click', async () => {
      if(state.busy)return;
      if (!confirm('인증된 수신 이메일을 삭제하고 모든 결제 알림 발송을 해제할까요?')) return;
      setBusy(true);
      try {
        await api('disableReminder',{table:'reminder_settings'});
        state.verified = false;
        state.maskedEmail = '';
        state.changing = false;
        codeSection.hidden = true;
        emailInput.value = '';
        consent.checked = false;
        choice.checked = false;
        render();
        formMessage('수신 이메일 인증 및 전체 알림 발송을 해제했습니다. 이 구독의 알림 설정은 구독 저장 시 함께 변경됩니다.');
      } catch (e) { message.textContent = '이메일 해제 실패: ' + e.message; }
      finally { setBusy(false); }
    });
    if (location.hash === '#payment-reminder') choice.checked = true;
    render();
    return {load,loadIfSelected:()=>choice.checked?load():render(),isVerified:()=>state.loaded && state.verified && !state.busy};
  }

  function renderPage() {
    const page = document.body.getAttribute('data-page');
    if (page === 'dashboard') renderDashboard();
    if (page === 'subscriptions' && document.getElementById('subscription-rows')) { renderList(); renderMigrationButton(); }
  }

  async function connect() {
    if (LOCAL_DEMO) {
      connected = false;
      loading = false;
      status('로컬 시연 모드', false);
      renderPage();
      if (document.body.getAttribute('data-page') === 'edit') setupForm(true);
      if (reminderUi) reminderUi.loadIfSelected();
      return;
    }
    loading=true;
    try {
      ownerKey = ownerToken();
      if (!API_URL) throw new Error('API 주소가 없습니다.');
      const currentPage=document.body.getAttribute('data-page');
      const preview=['dashboard','subscriptions'].includes(currentPage)&&window.SubscriptionNoteCache.read(ownerKey);
      if(preview){state=preview.data;cachedPreview=true;}
      status(cachedPreview?'최근 조회 · 갱신 중':'DB 연결 중', false);
      renderPage();
      // A successful, well-shaped subscription read also proves backend connectivity.
      const result = await api('read');
      if (!Array.isArray(result.data)) throw new Error('서버 응답이 올바르지 않습니다.');
      state = result.data;
      cachedPreview=false;loading=false;
      connected = true;
      status('Google Sheets 연결됨', true);
      renderPage();
      if (document.body.getAttribute('data-page') === 'edit') setupForm(true);
      if (reminderUi) reminderUi.loadIfSelected();
    } catch (e) {
      console.error('Subscription API:', e.message);
      connected = false;
      loading=false;
      status('DB 연결 실패', false);
      renderPage();
      const msg = document.getElementById('form-message');
      if (msg) msg.textContent = 'DB 연결 대기: ' + e.message;
      notify(e.message);
      if (reminderUi) reminderUi.loadIfSelected();
    }
  }

  const menu = document.getElementById('mobile-menu');
  if (menu) menu.addEventListener('click', () => document.getElementById('side-nav').classList.toggle('open'));
  const page = document.body.getAttribute('data-page');
  const retry=document.getElementById('connection-progress');
  if(retry)retry.querySelector('button').addEventListener('click',()=>location.reload());
  if(window.addEventListener)window.addEventListener('pageshow',e=>{if(e.persisted&&!LOCAL_DEMO)location.reload();});
  renderPage(); // No misleading zero balances or legacy-local rows during remote load.
  if (page === 'subscriptions' && document.getElementById('subscription-rows')) setupList();
  if (page === 'add') setupForm(false);
  connect();
})();
