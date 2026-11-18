# 사용자 업로드 ZIP 기준 변경 내역

기준: `subscriptionnote-main.zip` (기존 구독노트 전체 프론트엔드 및 Apps Script 백엔드).

1. **설치없이 정적 시연:** 백엔드 주소가 없으면 브라우저 localStorage에 구독을 등록·수정·삭제할 수 있도록 `js/app.js`를 보강했습니다. API 주소가 입력되어 있지만 서버가 실패할 때에는 로컬 저장으로 전환하지 않습니다.
2. **Core 1 동선:** 대시보드에서 구독 등록 → 월 환산 비용·다음 결제일 확인 → 수정·삭제를 시연할 수 있도록 했습니다.
3. **Core 2 동선:** `js/offer-matcher.js`로 한국어·영어 서비스 이름을 규칙 기반으로 매칭합니다. `discounts.html`에 보유 구독 수·매칭된 구독 수·월 환산 비용 및 비매칭 서비스 요약을 추가했습니다.
4. **정확성:** 가상 할인 3건은 명확히 표시하며, 실할인 적용 가능성이나 절감액을 자동으로 추정하지 않습니다.
5. **평가자 독립 배포:** `netlify.toml`, `scripts/build-site.cjs`, `scripts/check-build.cjs`, `.github/workflows/build-check.yml`, `backend/TA_SETUP.gs`, 상세 README 및 테스트를 추가했습니다.
6. **보존:** 기존 Apps Script `backend/Code.gs`의 구독 CRUD·이메일 알림·의견 제출·할인 API는 보존했습니다. 운영 Netlify와 Google Sheets는 수정하지 않았습니다.
7. **보안:** API URL이 비어 있을 때 방문자 IP 수집을 시도하지 않고, 서버가 없는 의견 제출을 비활성화했습니다.

## 검증 완료 범위

- Node 문법 검사 및 정적 사이트 빌드/리소스 검증
- 서비스명 매칭·월 환산 계산에 대한 단위 테스트
- Apps Script 할인 조회에서 비공개·만료 혜택을 제외하는 단위 모의 테스트
- 브라우저 모의 실행에서 로컬 월 구독료·할인 연결 화면 및 JSONP 제보 저장 동작 확인

## 아직 검증되지 않은 범위

- 실제 Google Apps Script 새 프로젝트 배포 및 Google Sheets 저장
- 실제 Gmail 이메일 발송 및 정기 트리거
- 실제 Netlify 및 GitHub Pages 배포 성공 여부
- 실제 최신 상업 할인 혜택 (가상 데이터만 시드로 포함)

## 결제 알림 통합 (2026-11-18)

- 구독 등록/수정 화면에서 알림 체크와 이메일 인증을 한 번에 진행하도록 통합.
- 별도 `알림 설정` 메뉴 제거 (`accounts.html`은 기존 링크를 위한 리다이렉트로 유지).
- 기존 Apps Script `readReminderSettings`, `sendReminderCode`, `verifyReminderCode`, `disableReminder` API 재사용.
- API 미연결 로컬 모드는 실제 이메일 발송 불가를 명시하고, 연결 모드에서는 이메일 미인증 상태로 알림 사용 구독을 저장할 수 없도록 검증.
- CI에 `tests/reminder-inline.test.cjs` 추가.
