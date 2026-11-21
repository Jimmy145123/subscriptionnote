# 구독노트: GitHub → Netlify → Google Sheets 실제 연결 절차

> **2026-11-21 현재:** GitHub Actions 공식 페이지 점검은 실행된 것이 확인됐습니다. 그러나 Google Apps Script 운영 웹 앱의 최신 코드 적용과 Netlify의 `SUBSCRIPTION_API_URL` 환경변수는 사용자 배포가 필요합니다. **로컬 시연 모드는 실제 DB나 이메일로 저장/발송하지 않습니다.**

## 0. 무엇이 연결되고 무엇이 연결되지 않나요?

- GitHub Actions → `data/source-monitor.json`: **자동**. 변경 감지·접근 실패 상태가 기록되고 Netlify 재배포 시 웹 화면에서 읽습니다.
- Google Sheets → 웹 할인 목록: **Apps Script가 배포되고 Netlify 환경변수가 설정된 경우** 실제 시트의 공개 승인 데이터만 조회합니다.
- GitHub Actions → Google Sheets의 `status`: **자동 수정하지 않습니다.** 이는 의도된 안전장치입니다. 변경된 소스를 화면에서 제외하지만, 관리자만 최종 가격과 혜택을 확인한 후 Sheet를 수정합니다.
- 이메일: 별도의 메일 발신자 설정과 Apps Script 시간 트리거 설치가 필요합니다.

## 1. 기존 Apps Script 코드 백업

1. 기존 웹 앱 프로젝트를 열고 전체 `Code.gs`를 별도 파일에 저장합니다.
2. Script Properties(`프로젝트 설정 → 스크립트 속성`)에서 현재 `SUB_NOTE_SHEET_URL` 값을 확인합니다. 이 값은 기존 서비스의 Google Sheets URL이어야 합니다.
3. **현재 서비스의 인증/알림 관련 코드를 무심코 덮어쓰지 마세요.** 가장 안전한 방법은 아래처럼 독립 테스트 Apps Script 프로젝트를 새로 만드는 것입니다.

## 2. 독립 테스트 백엔드에 실제 Sheets 연결

1. `https://script.google.com/` → 새 Apps Script 프로젝트를 만듭니다.
2. GitHub의 `backend/Code.gs` 전체를 새 프로젝트의 `Code.gs`에 붙여넣습니다. 기존 운영 프로젝트에는 붙여넣지 않습니다.
3. **프로젝트 설정 → 스크립트 속성 → 속성 추가**: 이름 `SUB_NOTE_SHEET_URL`, 값은 본인이 소유하거나 사용 권한이 있는 구독노트 Google Sheets 전체 URL입니다. 비공개 문서 사용을 권장합니다.
4. 기존 Google Sheets에 필요한 시트가 있는지 확인합니다: `subscriptions`, `visitors`, `reminder_settings`, `reminder_log`, `tab_final`, `discount_offers`, `discount_reports`. 없는 시트를 임의로 생성하지 마세요. 현재 구독노트 운영 Sheet에는 이들 탭이 이미 있습니다.
5. Apps Script에서 `doGet` 함수를 선택해 직접 실행하면 인수가 없어 오류가 날 수 있으므로, 테스트는 **웹 앱 배포 후 URL**로 진행합니다.
6. **배포 → 새 배포 → 웹 앱**: 실행 사용자 `나`, 액세스 권한 `모든 사용자`(계정 정책에서 허용되는 경우). `/exec`로 끝나는 URL을 복사합니다.
7. 브라우저에서 `<EXEC_URL>?action=ping`과 `<EXEC_URL>?action=read&table=discount_offers`를 차례로 엽니다. 날짜 기준 30일 이상 지난 혜택은 공개 응답에서 제외됩니다.

보안 참고: 현재 시스템은 `ownerKey`라는 브라우저 내 임의 키로 구독 데이터를 나눕니다. **로그인 사용자 인증이 아니므로 민감한 결제정보나 실제 카드정보는 저장하지 마세요.** 공개 편집 가능한 Google Sheets는 신뢰성 및 개인정보 보호 측면에서 위험하므로 가능하면 비공개로 변경하고 Apps Script 실행 계정만 접근하게 구성하세요.

## 3. Netlify 환경변수 입력 및 재배포

1. `https://app.netlify.com/` → 프로젝트 `subscriptionnote` → `Environment variables`를 엽니다.
2. `SUBSCRIPTION_API_URL`이라는 이름으로 위 `/exec` 전체 URL을 설정합니다. 이것은 브라우저에서 공개되는 API 주소이므로 **비밀번호가 아닙니다**. 비밀 토큰을 넣지 마세요.
3. 저장한 뒤 **Deploys → Trigger deploy → Deploy project**로 새 배포를 시작합니다. 환경변수만 바꾸면 기존 배포 파일이 자동으로 다시 빌드되지 않을 수 있습니다.
4. 페이지를 새로고침하고 `discounts.html`에서 `Google Sheets 공식 혜택 연동` 문구를 확인합니다.
5. 실제 구독 한 건을 추가하고 `subscriptions` 탭에 행이 생성됐는지 확인합니다. 그 구독의 할인 추천이 `discount_offers` 시트에 승인된 행으로부터 표시되는지 비교합니다.

## 4. 추가 검증 (데이터를 변경하지 않는 명령어)

```bash
cd ~/Documents/subscriptionnote-github-final
node scripts/check-live-api.cjs "<새로 배포한 Google Apps Script /exec URL>"
```

위 명령은 `ping`과 공개 할인 목록만 읽습니다. 구독·할인 제보 등의 쓰기 작업은 수행하지 않습니다.

### 정상 작동 판정

- GitHub Actions 실행 성공 + `data/source-monitor.json`에 `checkedAt`, `sources` 데이터 존재
- Netlify **Published** 상태 + `https://subscriptionnote.netlify.app/data/source-monitor.json` 접근 가능
- `check-live-api.cjs`에서 **PASS** 2개 출력
- 브라우저 구독 등록 후 Google Sheets `subscriptions` 행 증가 확인
- `discount_offers`에서 `approved` 행 수정 시 웹 페이지 반영(백엔드 새로고침 필요)
- 소스 변경 `needs_review`는 페이지에서 제외되지만, Google Sheets 상태는 관리자가 수동으로 갱신

## 5. 향후 30일 후 혜택이 사라지는 경우

이는 고장이라기보다 안전 정책입니다. 혜택의 `verifiedAt` 날짜를 무조건 오늘로 업데이트하지 마세요. **공식 페이지에서 가격·조건·기존 가입자 적용 가능 여부를 직접 확인한 행만** 날짜와 가격을 업데이트해 재승인합니다. 정적 백업 혜택도 별도 갱신할 필요가 있습니다.

## 6. 경고 1건 해결

기존 `actions/checkout@v4`, `actions/setup-python@v5`는 Node.js 20 경고를 출력할 수 있습니다. 이번 패치에서 `checkout@v5`, `setup-python@v6`, 빌드용 `setup-node@v5`로 교체했습니다. 이 조합은 Node.js 24 기반으로 동작합니다. 업데이트 후 수동 GitHub Actions 실행 로그에서 경고가 해소됐는지 확인하세요.
