(function () {
  'use strict';
  var ENDPOINT = window.SUBSCRIPTION_API_URL || '';
  var STORAGE_KEY = 'subscription-notebook-owner-v1';
  var form = document.getElementById('feedback-form');
  if (!form) return;
  var button = document.getElementById('submit');
  var error = document.getElementById('feedback-error');
  if (!ENDPOINT) {
    button.disabled = true;
    button.textContent = '서버 연결 후 의견 제출 가능';
    error.textContent = '현재는 로컬 시연 모드입니다. 의견 제보는 Google Apps Script를 연결한 이후 사용할 수 있습니다.';
    return;
  }

  function setBusy(busy) {
    button.disabled = busy;
    button.textContent = busy ? '제출 중...' : '지금 제출!';
    if (window.jQuery && typeof window.jQuery.busyLoadFull === 'function') {
      window.jQuery.busyLoadFull(busy ? 'show' : 'hide');
    }
  }

  function visitorId() {
    var key;
    try { key = localStorage.getItem(STORAGE_KEY) || ''; } catch (e) { key = ''; }
    if (!/^[a-f0-9]{32}$/.test(key)) {
      return Promise.reject(new Error('브라우저 식별값을 불러오지 못했습니다. 페이지를 새로고침해 주세요.'));
    }
    if (!window.crypto || !window.crypto.subtle || !window.TextEncoder) {
      return Promise.reject(new Error('이 브라우저는 필수 보안 기능을 지원하지 않습니다. HTTPS로 접속해 주세요.'));
    }
    return window.crypto.subtle.digest('SHA-256', new window.TextEncoder().encode(key))
      .then(function (buffer) {
        return Array.from(new Uint8Array(buffer)).map(function (b) {
          return b.toString(16).padStart(2, '0');
        }).join('').slice(0, 32);
      });
  }

  function request(data) {
    return new Promise(function (resolve, reject) {
      var cb = 'snFeedback_' + Math.random().toString(36).slice(2) + '_' + Date.now();
      var script = document.createElement('script');
      var query = new URLSearchParams({action:'insert', table:'tab_final', data:JSON.stringify(data), callback:cb});
      var done = false;
      function cleanup() {
        if (done) return false;
        done = true;
        clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        return true;
      }
      window[cb] = function (payload) {
        if (!cleanup()) return;
        if (payload && payload.success) resolve(payload);
        else reject(new Error((payload && payload.error) || '저장 중 오류가 발생했습니다.'));
      };
      script.onerror = function () {
        if (cleanup()) reject(new Error('Google Apps Script에 접속하지 못했습니다. 배포 상태를 확인해 주세요.'));
      };
      var timer = setTimeout(function () {
        if (cleanup()) reject(new Error('서버 응답 시간이 초과됐습니다. Google Sheets에 이미 저장됐는지 확인해 주세요.'));
      }, 20000);
      script.src = ENDPOINT + '?' + query.toString();
      document.head.appendChild(script);
    });
  }

  function showSuccess(result) {
    var updated = !!result.updated;
    var detail = document.querySelector('#feedback-popup-content p');
    if (detail) {
      detail.textContent = (updated ? '기존 의견이 업데이트되었습니다.' : '의견이 Google Sheets에 저장되었습니다.') +
        (result.emailSent ? ' 감사 이메일도 발송했습니다.' :
          (updated ? ' 기존 제출 내용 수정 시에는 감사 이메일을 다시 보내지 않습니다.' : ' 감사 이메일은 발송되지 않았습니다.')) +
        ' 정식 출시 알림은 아직 준비 중입니다.';
    }
    if (window.jQuery && window.jQuery.fn && typeof window.jQuery.fn.simplePopup === 'function') {
      window.jQuery('#feedback-popup-trigger').simplePopup({type:'html', htmlSelector:'#feedback-popup-content'});
    } else {
      alert(detail ? detail.textContent : '의견을 저장했습니다.');
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (button.disabled) return;
    error.textContent = '';
    var email = document.getElementById('submit-email').value.trim();
    var advice = document.getElementById('submit-advice').value.trim();
    if (!email || !document.getElementById('submit-email').checkValidity()) {
      error.textContent = '유효한 이메일 주소를 입력해 주세요.';
      return;
    }
    if (!document.getElementById('feedback-agree').checked) {
      error.textContent = '이메일·의견 수집 및 저장에 동의해야 제출할 수 있습니다.';
      return;
    }
    if (!ENDPOINT) { error.textContent = 'Apps Script 주소가 설정되지 않았습니다.'; return; }
    setBusy(true);
    visitorId().then(function (id) {
      return request({id:id, email:email, advice:advice});
    }).then(function (result) {
      form.reset();
      showSuccess(result);
    }).catch(function (e) {
      error.textContent = '제출 실패: ' + e.message;
    }).then(function () {
      setBusy(false);
    });
  });
})();
