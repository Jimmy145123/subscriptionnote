# 구독노트 (SubscriptionNote) — 기말 데모데이

> **핵심 과제:** 구독 현황과 다음 결제일을 관리하고, 등록한 구독과 관련된 할인 혜택을 찾아 비용 절감 선택지를 확인하는 웹 애플리케이션입니다.
>
> **조교님께:** 이 저장소의 `main` 브랜치를 복제하면 **API 설정 없이도 정적 웹사이트를 빌드하고, 브라우저에 구독을 등록·수정·삭제하면서 할인 매칭을 시연**할 수 있습니다. 이 모드는 **로컬 시연 모드이며 Google Sheets에 저장하지 않습니다**. 실제 DB 기반 구독 CRUD·할인 제보·이메일 인증까지 검증하려면 아래 3절에서 **조교님 본인의 테스트용 Google Sheets와 Apps Script**를 생성해 연결해 주세요. 학생의 기존 운영 DB 접근권한은 필요하지 않습니다.

**제출 코드:** `https://github.com/Jimmy145123/subscriptionnote` (`main`)  
**기본 배포:** GitHub → Netlify, 선택적으로 GitHub Pages  
**구현:** HTML/CSS/JavaScript, Chart.js, Google Apps Script, Google Sheets  
**외부 npm 패키지:** 필요 없음 (Node.js 18+; CI 및 권장 환경 Node.js 22)

## 1. 평가 시 보여드릴 Core (2개)

| Core | 입력 → 처리 → 출력 | 확인 페이지 |
|---|---|---|
| **Core A. 제약조건 기반 다중 구독 비용 최적화** | 등록 구독·필수 기능·자격조건 → 승인된 요금제와 결합 상품의 제약조건 탐색 및 가지치기 → 최소 비용 조합·절감액·추천 근거 | `discounts.html` |
| **Core B. 반복 결제 일정 기반 인증형 자동 알림 시스템** | 인증된 이메일·결제 기준일·결제 주기 → 서울 시간 D-2 일정 계산 및 서버 트리거·중복 방지 → 이메일 알림 및 발송 로그 | `add-product.html`, `edit-product.html`, `backend/Code.gs` |

- **결제 2일 전 이메일 알림 설정은 구독 등록·수정 폼 안에 통합**되어 있습니다. 기존에 이메일을 인증했다면 다른 구독에서는 재인증 없이 같은 주소를 재사용합니다. 이메일 발송은 Apps Script 일일 트리거를 이용하는 서버 연결 선택 기능입니다. 트리거/메일 별칭이 설정되지 않으면 실제 발송되지 않습니다.
- 사용자 의견 제출 및 할인 제보는 Core의 보조 기능입니다.
- **Core A에는 공식 출처를 확인한 혜택 스냅샷과 검토 보류 데이터가 포함되어 있습니다. 30일 경과 혜택은 공개되지 않습니다. 예전 가상 예시는 배포 코드에서 승인 데이터로 취급하지 않습니다.** 서비스명 매칭은 규칙 기반이며, 별도 제약조건 기반 조합 최적화 기능(Core A)을 제공합니다. AI 추천은 아니며 실제 할인 적용은 보장하지 않습니다.

### 결제 이메일 알림 — 등록 화면에 통합

구독을 등록하거나 수정할 때 **`결제 2일 전 이메일 알림 받기`**를 켜면 같은 화면에서 이메일 인증을 진행할 수 있습니다.

- **처음 사용:** 이메일 입력 → 수신 동의 → 인증번호 발송 → 6자리 인증 → 구독 저장
- **이후 사용:** 동일 브라우저 키에 인증 이메일이 이미 있으면 재인증하지 않고 구독별 알림 체크만 하면 됩니다.
- **이메일 변경:** 같은 등록/수정 화면에서 변경을 선택하고 새 주소를 인증합니다. 변경 전 기존 인증은 유지됩니다.
- **알림 해제:** 구독마다 체크를 해제할 수 있고, `수신 이메일 인증 해제`를 누르면 전체 발송이 중단됩니다.
- **서버 연결 모드:** 이메일 인증을 하지 않고 알림 체크만 한 구독은 저장할 수 없습니다. 체크를 끄면 이메일 인증 없이 구독 저장이 가능합니다.
- **로컬 시연 모드:** 체크 상태만 로컬에 저장하며 실제 이메일 인증·발송은 할 수 없습니다.
- 구독별 체크박스는 `subscriptions.reminder`, 인증된 공통 수신 주소는 `reminder_settings`에 저장합니다. 별도의 `알림 설정` 사이드바 메뉴는 없으며 예전 `accounts.html` 링크는 구독 등록 화면으로 이동합니다.

자세한 화면별 동작 조건은 [알림 통합 구현 안내](docs/REMINDER_ONE_SCREEN.md)를 참고하세요.

### 일반 Chrome에서도 작동하도록 API 연결 개선

Google 계정 다중 로그인 문제를 피하도록 **Netlify Functions 동일 도메인 프록시**를 사용합니다.
Apps Script `/exec` 주소는 Netlify의 `SUBSCRIPTION_API_URL` 환경변수에 등록하고, 브라우저는
`/.netlify/functions/subscription-api`로 접근합니다. API가 미설정이면 기존 로컬 시연 모드가 유지됩니다.
**개인정보 보호나 사용자 인증이 자동으로 해결되는 기능은 아닙니다.**
재현 방법 및 기능 점검은 [Chrome/Netlify API 연결](docs/CHROME_API_CONNECTION.md)을 참고하세요.

### 실제 Google Sheets 연결 확인 (배포 검증)

- 배포된 Google Apps Script의 `/exec` URL을 Netlify 환경변수 `SUBSCRIPTION_API_URL`에 입력해야 클라우드 DB의 구독/할인을 실제로 읽고 씁니다.
- 설치 절차, `ping` 및 할인 목록 검사 명령어, 브라우저 저장 확인 체크리스트는 [실서비스 Google Sheets 연결 안내](docs/LIVE_SHEETS_CONNECTION.md)에 있습니다.
- `node scripts/check-live-api.cjs "<YOUR_EXEC_URL>"`는 **읽기 전용**으로 API 실행 여부를 점검합니다.
- GitHub Actions는 Google Sheets 자체의 상태를 변경하지 않습니다. 변경 감지 결과는 웹페이지에서 교차 필터링되며 최종 가격 검증 및 시트 상태 변경은 수동으로 이루어집니다.

### 공식 할인 데이터 자동 점검 (Core A 보조 기능)

- 승인된 공식 할인 목록을 매일 GitHub Actions가 확인하여 웹페이지 본문 변경을 감지합니다.
- 마지막 수동 검증일로부터 **30일 경과**, 안내 종료일 경과 또는 소스 변경/반복 오류 시 공개 추천에서 자동 제외합니다.
- 감지 결과는 `data/source-monitor.json`에 기록되며, 문제 발생 시 GitHub Issue가 생성됩니다.
- 실제 요금·조건은 **자동 갱신하지 않습니다**. 관리자가 공식 페이지를 수동 확인한 후 재승인해야 합니다.
- 자세한 설정·재검토 절차: [공식 출처 자동 점검](docs/SOURCE_MONITORING.md)

## 2. 조교님 빠른 배포 (별도 Google 계정 불필요)

### 방법 A. Netlify GitHub 저장소 연결 (권장)

1. Netlify 가입/로그인 → **Add new project / Import an existing project** → GitHub를 선택합니다.
2. 저장소 **`Jimmy145123/subscriptionnote`**를 선택합니다. 비공개 저장소라면 Netlify에 해당 저장소 접근권한을 허용하거나 평가자에게 저장소 접근권한을 부여해야 합니다.
3. Production branch를 **`main`**으로 선택합니다.
4. 설정은 저장소 루트의 `netlify.toml`을 사용합니다.
   - **Base directory:** 저장소 루트(빈칸)
   - **Build command:** `node scripts/build-site.cjs`
   - **Publish directory:** `dist`
   - **Node.js:** `22`
5. **환경변수를 입력하지 않고 Deploy**합니다. 이 상태가 `로컬 시연 모드`입니다.
6. 사이트 URL에서 `index.html`과 `discounts.html`을 열어 2-3절의 시연을 확인하세요.

> `dist/js/api-config.js`는 빌드 과정에서 자동 생성됩니다. 소스 저장소에 `js/api-config.js`가 없는 것이 정상이며 **404 오류가 나지 않아야** 합니다. 기존 코드에서 이 파일이 누락돼 생기던 배포 문제를 수정했습니다.

### 방법 B. 터미널에서 로컬 빌드 재현

```bash
git clone https://github.com/Jimmy145123/subscriptionnote.git
cd subscriptionnote
node --version
node tests/offer-matcher.test.cjs
node tests/deploy.test.cjs
node tests/proxy-api.test.cjs
node tests/offer-health.test.cjs
python3 tests/source-monitor.test.py
node scripts/build-site.cjs
node scripts/check-build.cjs
python3 -m http.server 8000 --directory dist
```

`http://localhost:8000/` 접속 → 상단 상태 `로컬 시연 모드` 확인. 빌드 검사 출력에 `PASS`가 표시되어야 합니다. `npm install`은 필요하지 않습니다.

### 2-3. 조교님 로컬 시연 시나리오 (3분 이내)

1. 첫 화면 `대시보드`에서 구독 목록 및 월 지출을 확인합니다.
2. `구독 등록`에서 **Spotify**, **11,990원**, **매월**, **오늘 이후의 날짜**를 넣고 저장합니다.
3. `내 구독`에서 Spotify가 등록되어 있는지 확인하고 필요하면 수정합니다. 월 지출이 대시보드에 반영됩니다.
4. `비용 절약`에서 `내 구독 관련` 탭을 누르면 **Spotify의 공식 학생·베이직 요금제 후보**이 표시됩니다. 상단에 등록한 구독 수·관련 혜택 보유 구독 수·월 환산 비용이 표시됩니다.
5. `내 구독`에서 삭제 → 새로고침 후 목록에서 사라지는지 확인합니다.

이 흐름은 **브라우저의 localStorage에만 저장**됩니다. 시크릿 모드/다른 브라우저로 옮기면 동일 데이터가 표시되지 않습니다. **Google Sheets 저장·실제 이메일 인증/발송·할인 제보는 로컬 모드에서 작동하지 않습니다.** 구독별 이메일 알림 체크박스는 시연용 선호도만 저장하며 실제 발송이 되었다고 표시하지 않습니다.

## 3. 구글 DB까지 재현하기 (완전한 서버 연결 테스트)

별도 Google 계정 및 본인에게 권한이 있는 새 프로젝트에서 진행합니다. 기존 학생의 시트 링크를 사용하지 않습니다.

1. https://script.google.com/ 에서 **새 Apps Script 프로젝트**를 만듭니다.
2. 기본 `Code.gs`를 저장소의 **`backend/Code.gs` 전체 내용으로 교체**합니다. *새 프로젝트에서만 허용; 기존에 사용 중인 운영 코드에는 덮어쓰지 마세요.*
3. Apps Script 왼쪽 **파일 옆 `+` → 스크립트**에서 `TA_SETUP`을 만들고 **`backend/TA_SETUP.gs`** 전체를 붙여넣습니다.
4. 함수 선택 메뉴에서 **`setupNewTaDemoWorkbook` 실행 → 승인**합니다. 실행 로그의 `DEMO SPREADSHEET` URL에서 새로운 Google Sheets가 생성됐는지 확인합니다. 해당 함수는 기존 연결(`SUB_NOTE_SHEET_URL`)이 있으면 작동을 거부하므로 원본 DB를 덮어쓰지 않습니다.
5. Sheets에 `subscriptions`, `visitors`, `reminder_settings`, `reminder_log`, `tab_final`, `discount_offers`, `discount_reports`가 존재하는지 확인합니다. `discount_offers`에는 **공식 출처 스냅샷 승인 항목 13건**이 등록됩니다. 재검토가 필요한 자료는 추천에 표시되지 않습니다.
6. Apps Script **배포 → 새 배포 → 웹 앱**을 선택하고, **실행 사용자 `나`, 접근 권한 `모든 사용자`(가능한 계정에서)**로 설정해 배포합니다. Google 조직 정책상 `모든 사용자`가 불가능하면 브라우저 연결이 제한됩니다.
7. 배포한 `/exec` 주소를 브라우저에서 확인합니다.
   - `<YOUR_EXEC_URL>?action=ping` → `success:true`, `version:subscription-v1`
   - `node scripts/check-live-api.cjs <YOUR_EXEC_URL>` → POST로 승인 혜택 조회 검증(비밀키를 설정한 경우 로컬 환경변수 사용)
8. Netlify에서 **Project configuration → Environment variables**에 아래 값을 등록하고 **새 배포를 실행**합니다. 이 URL은 Netlify Function에서 사용하며, 비밀키를 URL에 포함하지 않습니다.

   | Key | Value |
   |---|---|
   | `SUBSCRIPTION_API_URL` | `https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec` |

9. Netlify 새 빌드가 완료되면 사이트의 `대시보드`에 **`Google Sheets 연결됨`**이 표시되는지 확인합니다. 구독 등록 → 수정 → 삭제를 진행하고 `subscriptions` 시트에서 데이터가 반영되는지 확인합니다. `비용 절약` 화면은 시트의 승인된 공식 혜택만 읽고 서비스명과 관련 조건을 비교합니다.
10. 할인 제보를 시험하려면 `discounts.html`에서 HTTPS 출처를 포함한 **테스트용** 제보를 제출하고, DB `discount_reports`에 `pending` 행이 생성되는지 확인합니다. 제보는 승인 전 공개되지 않습니다.

**앱스 스크립트 재배포:** `Code.gs`를 수정했다면 **배포 관리 → 기존 배포 편집 → 버전 `새 버전` → 배포**를 눌러야 웹 앱 코드가 바뀝니다. Netlify 환경변수를 변경했다면 별도로 **새 Netlify 빌드**가 필요합니다.

### 이메일 알림을 시험하는 경우 (선택)

Google Apps Script **프로젝트 설정 → 스크립트 속성**에 `SUB_NOTE_SENDER_ALIAS`를 해당 Google 계정에 확인된 발신 별칭 주소로 등록합니다. `authorizeMailAccess`로 발신 권한을 확인하고 `installDailyReminderTrigger`로 일일 트리거를 설치합니다. 사이트의 `add-product.html` 또는 `edit-product.html`에서 **결제 2일 전 이메일 알림 받기**를 켜고, 같은 화면에서 테스트용 이메일 인증 및 알림 신청을 진행합니다. 인증이 완료되면 구독 저장을 누르세요. 인증되지 않았다면 서버 연결 모드에서 알림을 켠 구독을 저장할 수 없고, 알림을 끄면 구독만 저장할 수 있습니다. 트리거가 실행되는 날 기준 정확히 2일 뒤 결제 예정인 구독에 대해서만 발송됩니다. 이 기능은 Apps Script 권한·발신 별칭·메일 할당량에 영향을 받으므로 배포 직후 즉시 메일이 발송되는 방식이 아닙니다.

## 4. GitHub Pages (선택)

`docs/github-pages.workflow.yml`을 `.github/workflows/deploy-pages.yml`로 복사하여 커밋한 뒤, 저장소 **Settings → Pages → Build and deployment → GitHub Actions**로 설정합니다. GitHub Pages는 정적 웹사이트만 배포하며 Apps Script는 별도로 필요합니다. GitHub Free의 비공개 저장소에서는 Pages가 지원되지 않을 수 있으므로 **Netlify 경로를 우선** 추천합니다. GitHub Pages에서는 로컬 시연만 지원합니다. 서버 연동에는 Netlify Function이 필요합니다. Project Pages 경로는 `/subscriptionnote/`입니다.

## 5. 기능별 성공 기준

| 검증 항목 | 로컬 데모 | 서버 연결 |
|---|---|---|
| 첫 화면·할인 페이지 열기 | 정상 | 정상 |
| 구독 등록·수정·삭제 | 해당 브라우저에 저장 | `subscriptions` 시트에 저장 |
| 월 환산 비용 및 결제일 계산 | 정상 | 정상 |
| 서비스명과 할인 혜택 매칭 | 공식 스냅샷 중 최근 30일 검증된 항목 | 시트의 최근 30일 검증된 승인 항목 |
| 할인 제보·의견 제출 | 비활성 | 시트에 저장 |
| 이메일 인증·자동 발송 | 비활성 | 별칭·트리거 설정 후 이용 |

### 장애 대응

| 증상 | 원인·조치 |
|---|---|
| Netlify 빌드 실패 | Base 디렉터리가 저장소 루트인지, Node.js 18+인지, `netlify.toml`이 읽히는지 확인 |
| `api-config.js` 404 | Publish directory가 `dist`인지, 빌드 로그에 `Site built into dist/`가 있는지 확인 |
| DB 연결 실패 | `/exec` 주소·앱 접근권한·Netlify 환경변수·재배포 여부 확인 |
| 웹 화면은 열리나 등록 안 됨 | `SUBSCRIPTION_API_URL`이 설정된 상태에서 백엔드가 실패하면 **의도적으로 로컬 저장을 막습니다**. 잘못된 서버에 기록되는 것을 방지하기 위해서입니다 |
| 할인 데이터가 표시되지 않음 | `verifiedAt`이 30일을 넘었거나 `needs_review` 상태일 수 있습니다. 공식 페이지 재확인 후 수동 재승인하세요 |
| 메일이 오지 않음 | 발신 별칭 인증, Apps Script 접근권한, 일일 트리거 및 이메일 한도 확인 |
| 저장소가 보이지 않음 | 저장소 소유자가 조교에게 GitHub Private 접근권한을 주었는지 확인 |

## 6. 보안·데이터·범위

- 수업용 프로토타입이며 **실제 계정 로그인/인증을 구현하지 않았습니다.** 브라우저의 `ownerKey`는 인증이 아니고, v4 POST 전송과 선택적 프록시 비밀키를 사용해도 브라우저 키는 계정 인증이 아니므로 정식 상용 서비스에 적합하지 않습니다. 실제 이메일/구독정보 등 민감한 데이터를 저장하지 마세요.
- GitHub에는 원본 학생 DB의 개인정보, 발신자 비밀정보, 임시 토큰을 올리지 않습니다. `js/api-config.js`, `dist/`, `.env`는 Git에서 제외했습니다.
- 기존 가상 할인 3건은 새 테스트 DB 초기화 시 사용되지 않으며, 운영 Sheet에서는 `archived_demo`로 보류되어 있습니다. `approved` 혜택도 이용 전에 공식 조건을 재확인해야 합니다.
- `SUBSCRIPTION_API_URL`은 Netlify Functions에서 사용됩니다. 브라우저에는 동일 도메인 API 경로만 공개되지만, 원본 Google Apps Script 웹 앱 자체는 여전히 공개 엔드포인트입니다. 웹 앱 URL을 인증 수단으로 생각하지 마세요.
- 실제 사용자 반응은 선택사항입니다. 수집했다면 참여자 수·날짜·실행 과제·관찰 결과를 기록하고, 수집하지 않았다면 데이터를 꾸미지 않습니다.
- 기존 운영 Netlify와 GitHub 소스 버전이 동일한지는 검증되지 않았습니다. **기존 운영 사이트를 무검토로 덮어쓰지 말고 별도의 테스트 Netlify 사이트에서 이 저장소를 먼저 배포하세요.**

## 프로젝트 구조

```text
index.html, products.html, add-product.html, edit-product.html
discounts.html, feedback.html, login.html
accounts.html                이전 북마크를 구독 등록 화면으로 이동시키는 리다이렉트
js/app.js                    구독 CRUD/대시보드 (로컬 시연 + DB 모드)
js/offer-matcher.js          구독과 혜택의 규칙 기반 매칭
js/discounts.js              할인 목록·매칭·제보 UI
backend/Code.gs              Apps Script (구독·방문·알림·할인 API)
backend/TA_SETUP.gs          새 테스트 Google Sheets DB 준비
scripts/build-site.cjs       dist 정적 프론트엔드 빌드/API 설정 생성
netlify/functions/subscription-api.mjs  Google 로그인 세션과 분리된 Netlify API 브리지
scripts/check-build.cjs      배포 리소스 검사
netlify.toml                  Netlify 설정
.github/workflows/build-check.yml    push 시 자동 빌드·테스트
```

**UI 출처:** [Tooplate 2108 Dashboard](https://www.tooplate.com/view/2108-dashboard). 포함된 서드파티 코드와 `LICENSE-fullcalendar.txt`의 라이선스 정보를 참고하세요.


## Core A: 제약조건 기반 다중 구독 비용 최적화 (공식 데이터 스냅샷 2026-11-21 기준)

`js/subscription-optimizer.js`는 기존 구독 유지 및 검증된 대체 요금제·결합 상품을 후보로 생성합니다. 사용자가 명시적으로 허용한 기능 범위와 학생 자격·연간 선결제·네이버플러스 콘텐츠 1종 제한을 적용하고, 연 환산 정수 비용 기준으로 정확한 최소 비용 조합을 탐색합니다. 네이버플러스 결합 후보는 등록한 멤버십과 콘텐츠 구독을 동시에 대체하므로 중복 혜택을 선택할 수 없습니다. 지원되지 않거나 중복 등록된 서비스는 유지합니다. 상세 범위·테스트·데모 절차는 `docs/CORE_IMPLEMENTATION.md` 참고.

- `js/verified-offers.js`: 공식 안내를 확인하고 수동으로 정리한 **가격·조건 스냅샷** 21개. 그중 13개만 `approved`로 표시하고 8개는 `needs_review`로 보류합니다. **실시간 할인 API나 자동 크롤러가 아닙니다.**
- `discounts.html`: 실제 승인 정보만 목록에 노출; 자신이 등록한 구독명과 매칭합니다. 학생·네이버플러스 조건은 최적화 영역에서 한 번만 확인하고 U+ VIP·신규회원 조건은 할인 목록에서 따로 선택합니다. 이를 **입력 기반 조건**으로 표시합니다. 실제 확인 상태는 예시 모드와 분리됩니다. 가입자격을 자동으로 검증하지 않습니다.
- `js/discounts.js`: `plan_switch`와 `annual_prepaid` 요금제에만 사용자 등록 월 환산 금액과 비교한 **차액**을 표시합니다. 기존 개별 혜택 카드의 차액 산정은 공유·묶음·무료체험 및 정확한 가격이 불명확한 항목을 제외합니다. 별도의 Core A 최적화에서는 조건을 확인한 네이버플러스 결합 상품을 포함합니다. 기능이 달라지는 요금제의 경우 경고합니다.
- **실제 할인 신청은 수행하지 않습니다.** 공식 사이트 링크에서 최종 조건·가격·중복 결제를 확인합니다.
- Google Apps Script API가 준비되어 있으면 `discount_offers` 시트의 승인 항목으로 바꿔 표시합니다. **이때 정적 목록과 API의 항목 ID·내용·검증일이 일치**하면 `verified-offers.js`에 포함된 조건 메타데이터와 자동 매칭됩니다.
- Google Sheets DB에 접근할 수 없는 조교도 **구독 등록 → 혜택 매칭 → 조건 선택 → 출처 이동**을 직접 실행할 수 있습니다. 알림 메일·제보 등록·클라우드 저장은 별도의 Google Apps Script 설정이 필요합니다.
- 신규 조교용 독립 시트 생성: `backend/Code.gs`와 `backend/TA_SETUP.gs`를 새 Apps Script에 붙여 넣은 후 `setupNewTaDemoWorkbook()`을 한 번 실행하면 승인 데이터 13건을 넣습니다. **기존 실서비스 시트에 실행하지 마세요.**
- 코드 확인: `node tests/verified-offers.test.cjs && node tests/offer-matcher.test.cjs && node tests/deploy.test.cjs && node scripts/check-build.cjs`

**데이터 업데이트 프로세스:** 원본 공식 페이지의 가격·자격·기간 확인 → 검증일 기록 → `needs_review`에서 `approved`로 수동 변경 → 사이트 반영. 무단 자동 크롤링 및 자동 승인은 구현하지 않았습니다. 가격은 변동될 수 있고 사용자의 현재 요금제와 실제 혜택이 다를 수 있습니다. `docs/OFFICIAL_OFFERS_2026-11-21.md`에 출처 및 판단 근거를 적었습니다.

## v4 배포 및 검증

기존 운영 환경 업데이트는 [v4 배포 가이드](docs/V4_RELEASE.md)를 먼저 확인하세요. 새 백엔드를 먼저 배포한 뒤 프론트엔드를 배포합니다. `node scripts/benchmark-optimizer.cjs`로 합성 후보 그래프의 전수 탐색/가지치기 비교를 재현할 수 있습니다.
