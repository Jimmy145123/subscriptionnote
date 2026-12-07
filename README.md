# 구독노트 (SubscriptionNote) v4.9

[서비스 이용하기](https://subscriptionnote.netlify.app/) · [최적화 시연](https://subscriptionnote.netlify.app/discounts?examples=1)

구독노트는 필요한 서비스 기능을 유지하면서 구독 비용을 줄이고, 결제일 이틀 전에 이메일로 알려주는 구독 관리 서비스입니다.

- **구독 비용 최적화:** 결합 상품, 학생 할인, 카드별 할인 한도, 선결제 예산을 함께 고려해 12개월 총비용이 가장 낮은 조합을 찾습니다.
- **변경 부담 비교:** 비용과 변경 영향 구독 수의 Pareto front 및 12개월 지출 그래프를 제공합니다.
- **자동 결제 알림:** 이메일 인증과 반복 결제일 계산을 바탕으로 서버에서 매일 알림 대상을 확인하고 발송합니다.

기술 스택: HTML/CSS/JavaScript, Chart.js, Netlify Functions, Google Apps Script, Google Sheets, GitHub Actions.

## 1. 빠른 실행 (계정 및 API Key 불필요)

실행 목적에 따라 필요한 설정이 다릅니다. 단순 시연은 서버 설치 없이 바로 이용할 수 있습니다.

| 확인할 기능 | 실행 방법 | 필요한 설정 |
|---|---|---|
| 배포 사이트 및 Core A 시연 | 상단 서비스/시연 링크 | 없음 |
| 소스코드 실행 및 Core A·B 자동 테스트 | 아래 로컬 실행 및 5절 | Git(또는 ZIP), Node.js, Python |
| 독립 DB 연동 및 실제 Core B 메일 발송 | 3~4절 | 본인 Google/Gmail·GitHub·Netlify 계정 및 발신 별칭 |

### 실행 환경 준비

- [Node.js](https://nodejs.org/en/download) 22 권장(18 이상), [Python](https://www.python.org/downloads/) 3.9 이상, [Git](https://git-scm.com/downloads) 설치. Windows에서는 설치 시 PATH 추가 옵션을 선택합니다.
- Mac/Linux 터미널 또는 Windows PowerShell에서 `node --version`, `python3 --version`(Windows는 `python --version` 또는 `py -3 --version`), `git --version`으로 설치를 확인합니다. 외부 npm 패키지 설치는 필요하지 않습니다.
- Git이 없다면 저장소의 `Code → Download ZIP`으로 내려받아 압축을 풀고, `README.md`와 `scripts` 폴더가 있는 위치에서 터미널을 엽니다. 아래 `git clone`, `cd subscriptionnote` 두 줄은 생략합니다.

### Mac/Linux (bash 또는 zsh)

```sh
git clone https://github.com/Jimmy145123/subscriptionnote.git
cd subscriptionnote
SUBSCRIPTION_API_URL= node scripts/build-site.cjs
node scripts/check-build.cjs
python3 -m http.server 8000 --directory dist
```

### Windows (PowerShell)

```powershell
git clone https://github.com/Jimmy145123/subscriptionnote.git
cd subscriptionnote
Remove-Item Env:SUBSCRIPTION_API_URL -ErrorAction SilentlyContinue
node scripts/build-site.cjs
node scripts/check-build.cjs
python -m http.server 8000 --directory dist
```

Windows에서 `python` 대신 `py -3`가 동작한다면 해당 명령을 사용합니다. 빌드 및 검사 명령이 오류 없이 끝난 뒤 HTTP 서버를 실행합니다. 서버가 실행 중인 터미널을 그대로 두고 브라우저에서 [http://localhost:8000/](http://localhost:8000/)에 접속합니다. 로컬 모드는 localStorage에 구독을 저장하며, 실제 DB 및 이메일 연결은 3~4절의 독립 서버 설정으로 재현할 수 있습니다. 포트가 사용 중이면 명령과 브라우저 주소의 8000을 함께 8001 등으로 변경합니다. 서버 종료는 `Ctrl+C`입니다. `dist/`는 빌드 결과입니다.

### Core A 시연 (DB와 외부 공식 페이지의 응답에 의존하지 않는 평가용 계산)

로컬 [시연 페이지](http://localhost:8000/discounts.html?examples=1) 또는 [온라인 시연 페이지](https://subscriptionnote.netlify.app/discounts?examples=1)에 접속한 뒤 `평가용 예시 체험 → 평가용 시연 사례`에서 사례를 선택합니다. **2026-11-27 고정 할인 스냅샷과 가상 구독**으로 실제 최적화 엔진을 재현합니다. 현재 가입 가능 여부와는 별개이며, 실제 구독 및 DB는 변경하지 않습니다. `평가용 예시 종료`로 원래 화면에 복귀할 수 있습니다.

| 사례 | 조작 | 기대 결과 (월 환산) |
|---|---|---:|
| 학생·네이버플러스 결합 | 기본 설정 | 30,390 → 10,500원 |
| 카드와 결합 상품 | 기본 / 유독 12개월 약정 허용 | 28,400 / 24,400원 |
| 카드와 결합 상품 | 위 조건 + KB 보유·한도 5,000원 + 두 구독 직접결제 체크 | 23,400원 |
| 카드와 결합 상품 | 추가로 신한 보유·40만원 구간·한도 12,000원 | 13,400원 |
| 연간 예산·변경 부담 | 기본(예산 빈칸) / 30,000원 / 0원 | 10,325 / 11,975 / 15,800원 |
| 6개월 무료 후 요금 | 기본(가상 월 40,000원, 갱신 40,000원) / 갱신 80,000원 | 20,000 / 40,000원 |

조건 변경 후 `최적의 구독 조합 찾기`를 누릅니다. `변경 부담과 절약액 비교`, `12개월 예상 지출 비교`, `알고리즘 계산 정보`를 펼치면 세부 결과를 볼 수 있습니다. 연간 예산 사례의 연간 비용/변경 영향은 (0개, 189,600원), (1개, 143,700원), (2개, 123,900원)입니다. 예산 30,000원이면 1개월차 34,800원, 이후 11개월은 각 9,900원입니다. 실제 서버 및 이메일 연동은 3~4절에서 재현할 수 있습니다.

## 2. Core 기술 및 시스템 설계

| Core | 문제 해결의 핵심 | 구현 위치 |
|---|---|---|
| A. 다중 제약조건 기반 구독 비용 최적화 | 단독 최저가 비교로 찾을 수 없는 결합·카드·선결제 간 상호작용을 해결하고 변경 부담을 함께 비교 | `js/subscription-optimizer.js`, `js/discounts.js` |
| B. 반복 결제일 예측 및 사전 알림 | 사용자가 접속하지 않아도 인증된 수신자에게 D-2 알림을 발송하고 발송 이력으로 중복을 제어 | `backend/Code.gs`, `js/app.js` |

### Core A

각 구독 행을 정확히 한 번 덮는 후보(유지/전환/결합/결제수단 변경)를 생성합니다. 필수 기능·자격 확인, 중복 결합 금지, 카드별 월 잔여한도 및 건당한도, 총 신규 선결제 예산 등을 만족하는 조합에서 연간 정수 원화 비용을 최소화합니다. 기존 카드 보유와 조건 유지가 전제입니다. 비용은 카드 공유 한도를 적용한 순비용으로 비교합니다.

- Branch and Bound: 이미 충족한 행의 bitmask, 카드별 잔여 월 한도, 사용한 신규 선결제 예산, 변경 영향 수(제한할 때)를 탐색 상태로 사용합니다. 완화된 비용 하한과 동일 상태의 지배 비용을 이용해 가지치기합니다.
- Epsilon-constraint: 영향받는 구독 수의 상한을 줄여가며 최소 비용을 재계산합니다. 비용·변경 수의 비지배점(Pareto front)을 제시하며, 동일 목적값을 갖는 모든 조합을 나열하는 것은 아닙니다.
- 최대 30개 등록 행, 기본 탐색 150,000노드 및 추가 Pareto 탐색 100,000노드 제한. 탐색 완료 시 **생성된 후보 집합 내** 최적해를 보장하며, 제한에 도달하면 발견한 해와 미완료 상태를 표시합니다.
- 12개월 비교: 연간 결제는 1개월차 일괄 지급, 월간 결제는 매월, 명시적으로 자격을 확인한 Frontend Masters 6개월 무료는 이후 입력한 원화 월 요금으로 계산합니다. 전환 시점부터의 12개월 모형으로, 기존 계약의 잔여기간·환불·세금·환율·위약금은 별도 확인합니다.

수학적 모델 및 알고리즘 상세: [v4.4 설계](docs/V44_OPTIMIZER.md), [v4.6 설계](docs/V46_FINAL.md). 이 문서들의 당시 배포 절차와 날짜는 역사적 기록이며 현재 실행은 이 README를 따릅니다.

### Core B

월간/연간 결제 기준일에서 다음 발생일을 계산합니다. 월말의 날짜 부족과 윤년을 처리하고 원래 기준일은 보존합니다. 등록·수정 폼에서 이메일 수신 동의 및 OTP 인증 후 알림을 저장합니다. 6자리 인증번호는 해시·만료·시도 제한을 사용합니다. Apps Script의 서울 시간 일일 트리거가 오늘+2일 결제 대상과 수신 동의를 확인합니다. ScriptLock 및 결제 건 고유 키와 발송 전 pending 로그로 중복 발송을 방지합니다. `sent`/`failed`/`pending` 상태를 구분해 발송 이력을 관리하며, 중복 방지를 위해 발송 여부가 불확실한 건은 자동 재시도하지 않습니다.

### 구조 및 데이터

```text
브라우저 (HTML/CSS/JS, 최적화 엔진, 사용자별 임시 조회 캐시)
  └─ 동일 출처 HTTPS POST JSON → Netlify Function → Apps Script Web App → Sheets
                                                          └─ 일일 트리거 → Gmail
GitHub Actions → 공식 출처 텍스트 지문 점검 → data/source-monitor.json → 정적 배포
```

- `subscriptions`: 등록명·금액·주기·기준일·알림·브라우저 키 등
- `reminder_settings`, `reminder_log`: 인증/수신 설정 및 중복 방지·발송 기록
- `discount_offers`, `discount_reports`: 정형 혜택 및 검토 대기 제보
- `visitors`, `tab_final`: 동의 기반 방문 및 의견/이메일 데이터
- `js/offer-matcher.js`, `js/service-icons.js`: 서비스명 정규화(94개 서비스, 330개 별칭)와 자체 아이콘
- `js/verified-offers.js`: 121건(수동 승인 80, 검토 보류 41), 전체가 자동 최적화에 사용되는 것은 아님. 30일/종료일/출처 상태와 정적 데이터·DB의 정확한 일치로 계산 후보를 제한합니다. 출처 자동 점검과 수동 재승인을 분리하며, 점검 파일이 없으면 최근 수동 확인 자료만 사용하고 경고를 표시합니다. [출처 점검 절차](docs/SOURCE_MONITORING.md) 참고.

## 3. 독립 DB 및 Netlify 배포 (실제 서버 연결 검증)

운영자의 DB 접근 권한이나 비밀키는 필요 없습니다. 본인 계정의 **새 Apps Script 프로젝트**, **새 Google Sheets DB**, **새 Netlify 프로젝트**를 사용합니다. 기존 운영 DB에 아래 초기화 함수를 실행하지 마세요. 실제 개인 구독 대신 테스트 데이터만 사용합니다.

### 3-1. Apps Script와 테스트 DB 생성

1. [Apps Script](https://script.google.com/)에 본인 Google 계정으로 로그인하고 `새 프로젝트`를 선택합니다. 프로젝트 이름을 정하고 기본 `Code.gs`의 내용을 지운 후 [backend/Code.gs](backend/Code.gs) 전체를 붙여넣습니다.
2. 편집기 왼쪽 `파일` 옆 `+ → 스크립트`로 `TA_SETUP` 파일을 만들고 [backend/TA_SETUP.gs](backend/TA_SETUP.gs) 전체를 붙여넣습니다. 두 파일을 같은 프로젝트에 저장합니다. 다른 백엔드 파일을 붙여넣을 필요는 없습니다.
3. 상단 함수 선택 메뉴에서 `setupNewTaDemoWorkbook`을 선택한 뒤 `실행`을 누릅니다. 권한 요청이 나오면 본인이 생성한 프로젝트와 요청 권한을 확인하고 승인합니다. 조직에서 권한을 제한한다면 사용 가능한 개인 테스트 계정을 사용합니다.
4. 실행 로그의 `DEMO SPREADSHEET` 주소를 엽니다. `subscriptions`, `visitors`, `reminder_settings`, `reminder_log`, `tab_final`, `discount_offers`, `discount_reports`의 7개 탭과 `discount_offers` 데이터 121행(80 approved, 41 needs_review)을 확인합니다. 초기화가 `SUB_NOTE_SHEET_URL`을 자동 저장합니다. 재실행 시 이미 DB가 설정되어 있으면 기존 데이터를 보호하기 위해 중단되므로 한 번만 실행합니다.
5. 왼쪽 톱니바퀴 `프로젝트 설정 → 스크립트 속성`에서 `SUB_NOTE_SHEET_URL`이 본인 테스트 DB 주소인지 확인합니다. 시간대는 `Asia/Seoul`로 설정합니다. DB 공유 설정은 제한됨으로 유지합니다.

초기화는 기존 할인 검증일·상태를 변경하지 않습니다. 30일 경과나 출처 상태에 따라 일반 화면의 혜택 수가 줄어들 수 있으므로 Core A의 정량 비교에는 1절의 고정 평가 사례를 사용합니다.

### 3-2. 서버 간 인증 키 생성 및 웹 앱 배포

로컬 터미널에서 아래 명령으로 테스트용 난수를 생성합니다(Mac/Linux 및 Windows 공통, Node.js 사용).

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

생성한 값은 본인만 보관하고, Apps Script `프로젝트 설정 → 스크립트 속성 → 스크립트 속성 추가`에서 `SUB_NOTE_PROXY_SECRET`을 등록합니다. 이후 Netlify에도 **같은 값**을 입력합니다. GitHub, 브라우저 코드, 공유 문서에는 값을 기록하지 않습니다.

1. Apps Script 상단 `배포 → 새 배포 → 유형 선택 → 웹 앱`을 선택합니다.
2. 실행 사용자 `나`, 액세스 권한 `모든 사용자(Anyone)`를 선택합니다(조직 정책상 허용되지 않으면 개인 테스트 계정 사용). 배포 권한을 승인하고 웹 앱 URL을 복사합니다. 개발용 `/dev`가 아니라 `/exec`로 끝나는 주소여야 합니다.
3. 복사한 URL 뒤에 `?action=ping`을 붙여 브라우저로 접속합니다. JSON에서 `success: true`를 확인합니다. 로그인 화면이 나오면 웹 앱 접근 범위와 계정을 다시 확인합니다. GET ping은 비밀키 없이 확인할 수 있지만 보호 대상 데이터 요청은 서버 간 인증이 필요합니다.

### 3-3. Netlify 연결 및 환경변수 설정

1. [GitHub 저장소](https://github.com/Jimmy145123/subscriptionnote)에서 본인 GitHub 계정으로 로그인하고 `Fork → Create fork`로 복제합니다. Fork가 이미 있다면 최신 `main`을 동기화합니다.
2. [Netlify](https://app.netlify.com/)에 로그인한 뒤 새 프로젝트 추가(`Add new project` 또는 `Add new site`)에서 Git 저장소 가져오기(`Import an existing project` 또는 유사 메뉴) → GitHub를 선택합니다. GitHub 연결 권한을 승인하고 본인 Fork를 선택합니다. 배포 브랜치는 `main`입니다.
3. 아래 빌드 설정을 확인합니다. 저장소의 [netlify.toml](netlify.toml)이 이미 지정하고 있습니다.

   | 항목 | 값 |
   |---|---|
   | Base directory | 저장소 루트(빈칸) |
   | Build command | `node scripts/build-site.cjs` |
   | Publish directory | `dist` |
   | Functions directory | `netlify/functions` |
   | Node.js | 22 |

4. 프로젝트의 `Project configuration → Environment variables`에서 아래 변수를 추가합니다. 스코프 선택이 제공되면 표에 표시된 범위를 포함합니다. 배포 컨텍스트는 Production을 포함하도록 설정합니다. 비밀키는 Secret으로 지정할 수 있다면 지정합니다. 최초 배포 전에 등록하거나, 이미 배포했다면 설정 후 `Deploys → Trigger deploy`에서 새 배포를 실행합니다.

| 위치 | 키 | 값 / 설정 시점 |
|---|---|---|
| Netlify (Builds 및 Functions) | `SUBSCRIPTION_API_URL` | 3-2절의 본인 Apps Script `/exec` URL |
| Netlify (Functions) | `SUBSCRIPTION_PROXY_SECRET` | 3-2절에서 생성한 테스트용 난수 |
| Apps Script 스크립트 속성 | `SUB_NOTE_SHEET_URL` | 3-1절에서 자동 저장된 테스트 DB 주소 |
| Apps Script 스크립트 속성 | `SUB_NOTE_PROXY_SECRET` | Netlify에 입력한 난수와 동일한 값 |
| Apps Script 스크립트 속성 | `SUB_NOTE_SENDER_ALIAS` | 4절에서 본인 Gmail 발신 별칭 등록 후 설정 |

5. Netlify 배포 상태가 Published인지 확인하고 본인 사이트 주소를 엽니다. 정적 프론트엔드에서 Apps Script URL이나 비밀키를 직접 입력할 필요는 없습니다.

### 3-4. DB 연결 및 API 확인

본인 Netlify 사이트의 `구독 등록`에서 테스트 서비스 이름, 카테고리, 결제 금액, 주기, 다음 결제일을 입력하고 알림을 끈 상태로 `구독 저장`을 누릅니다. 새로고침 후 `내 구독`에서 조회·수정·삭제하고, 본인 테스트 DB의 `subscriptions` 탭에 각각 반영되는지 확인합니다. 일반 화면에는 정상 연결 상태 배너를 표시하지 않습니다.

추가로 읽기 전용 API 검사도 가능합니다. 아래 명령의 `<DEPLOYMENT_ID>` 부분을 본인의 배포 ID로 바꿉니다. 로컬 프로세스에 테스트용 비밀키를 잠시 설정하고 검사 직후 제거합니다.

Mac/Linux:

```sh
printf "Test proxy secret: "
read -r -s SUBSCRIPTION_PROXY_SECRET; echo
export SUBSCRIPTION_PROXY_SECRET
node scripts/check-live-api.cjs 'https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec'
unset SUBSCRIPTION_PROXY_SECRET
```

Windows PowerShell:

```powershell
$secret = Read-Host "Test proxy secret" -AsSecureString
$env:SUBSCRIPTION_PROXY_SECRET = [System.Net.NetworkCredential]::new('', $secret).Password
try {
    node scripts/check-live-api.cjs 'https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec'
} finally {
    Remove-Item Env:SUBSCRIPTION_PROXY_SECRET -ErrorAction SilentlyContinue
    Remove-Variable secret
}
```

`PASS: Apps Script ping`과 `PASS: 공개 할인 API 응답`을 확인합니다. 혜택 수는 유효기간에 따라 0건일 수 있습니다. 이 검사는 DB를 수정하거나 개인정보를 조회하지 않습니다. 보호 대상 직접 POST 요청은 비밀키가 없으면 `Unauthorized proxy`로 거부되며, Netlify GET 데이터 요청도 차단됩니다. 서버 간 인증과 브라우저 식별 키 기반 구독 관리는 별도로 동작합니다. 브라우저 식별 키는 계정 인증용 자격 증명이 아니므로 공유하지 않습니다.

설정 참고: [Apps Script 웹 앱](https://developers.google.com/apps-script/guides/web?hl=ko), [스크립트 속성](https://developers.google.com/apps-script/guides/properties), [Netlify 환경변수](https://docs.netlify.com/build/environment-variables/get-started/), [v4 전환/롤백 가이드](docs/V4_RELEASE.md).

## 4. Core B 실제 알림 시연

3절의 **본인 독립 테스트 환경**에서 진행합니다. 메일 발송 및 OTP에는 Apps Script 실행 계정에서 확인된 발신 별칭이 필요합니다.

### 4-1. Gmail 발신 별칭 등록 및 권한 확인

1. Apps Script 프로젝트를 만든 계정으로 [Gmail](https://mail.google.com/)에 로그인합니다. 이미 등록한 별칭이 있다면 해당 주소를 사용합니다. 없다면 본인이 소유하고 인증할 수 있는 다른 Gmail 주소 또는 Google Workspace 별칭을 준비합니다.
2. Gmail `설정(톱니바퀴) → 모든 설정 보기 → 계정 및 가져오기(또는 계정) → 다른 주소에서 메일 보내기(Send mail as) → 다른 이메일 주소 추가`에서 주소를 등록합니다. 안내에 따라 별칭 주소에서 인증 메일을 확인하고 등록을 완료합니다. 계정에 따라 SMTP 설정 또는 관리자의 허용이 필요할 수 있습니다. [Gmail 공식 별칭 등록 안내](https://support.google.com/mail/answer/22370?hl=ko) 참고.
3. Apps Script `프로젝트 설정 → 스크립트 속성`에서 `SUB_NOTE_SENDER_ALIAS`에 등록을 완료한 별칭의 이메일 주소를 저장합니다. 실행 계정의 기본 이메일을 그대로 입력하는 것이 아니라 `GmailApp.getAliases()`에서 확인되는 별칭이어야 합니다.
4. 편집기로 돌아가 함수 선택 메뉴에서 `authorizeMailAccess`를 선택하고 `실행`합니다. 메일 권한을 승인하고 실행 로그의 `구독노트 발신 별칭 사용 가능`을 확인합니다. 이어 `testAliasSender`를 실행하면 실행 계정 본인에게만 테스트 메일이 발송됩니다. 수신함과 스팸함에서 확인합니다.

별칭 등록이나 권한 승인이 조직 정책상 불가능하면 실제 메일 재현에는 별칭을 사용할 수 있는 계정이 필요합니다. Core B의 결제일 계산·OTP·중복 방지 등은 5절의 자동 테스트로 계정 없이 검증할 수 있습니다.

### 4-2. 테스트 구독 등록 및 즉시 발송 확인

1. 본인 Netlify 사이트의 `구독 등록`에서 테스트 값을 입력합니다. 결제일은 서울 시간 기준 오늘+2일(예: 12월 7일에 시험한다면 12월 9일)로 지정합니다.

   | 입력 항목 | 예시 |
   |---|---|
   | 서비스 이름 | 테스트 구독 |
   | 카테고리 | 기타 |
   | 결제 금액 | 1000 |
   | 결제 주기 | 매월 |
   | 다음 결제일 | 오늘+2일 |

2. `결제 2일 전 이메일 알림 받기`를 체크하고 본인 수신 이메일 주소를 입력합니다. 이메일 수신 및 저장 동의 후 `이메일 인증번호 받기`를 누릅니다. 받은 6자리 코드를 입력하고 `이메일 인증 완료`를 누른 뒤 `구독 저장`을 클릭합니다. 코드 유효시간은 10분, 입력 허용 횟수는 5회입니다.
3. Apps Script 함수 선택 메뉴에서 `previewDailyReminderChecks`를 실행합니다. 실행 로그에서 `dryRun: true`, `eligible`이 1 이상인지 확인합니다. 미리보기는 실제 메일을 보내거나 로그를 쓰지 않습니다.
4. 다른 사용자의 정보가 없는 **독립 DB**에서 `runDailyReminderChecks`를 실행합니다. 테스트 구독 하나만 등록했다면 `sent: 1`을 기대할 수 있습니다. 실제 메일 수신과 `reminder_log`의 `sent` 상태를 확인합니다. 같은 함수를 다시 실행하면 이미 처리된 결제 건은 제외되므로 `sent: 0`이어야 합니다. 운영 DB에서 수동 실행하지 않습니다.

### 4-3. 시간 기반 자동 발송 확인

1. Apps Script 편집기에서 `installDailyReminderTrigger`를 선택하고 `실행`합니다. 왼쪽 `트리거` 메뉴에서 `runDailyReminderChecks` 시간 기반 트리거가 생성됐는지 확인합니다. 동일 핸들러의 중복 설치는 방지됩니다.
2. 별도의 테스트 구독을 추가하고 다음 트리거 실행일+2일로 결제일을 지정해 알림을 켭니다. 수동 발송 함수를 실행하지 않고 예약 실행을 확인합니다. 트리거는 매일 서울 시간 오전 9~10시 범위에 실행되며 정확한 시각은 Google이 정합니다.
3. Apps Script `실행` 기록에서 시간 기반 실행 성공, 받은 메일 및 `reminder_log`의 `sent` 기록을 확인합니다. 평가가 끝나면 필요에 따라 `removeDailyReminderTrigger`로 테스트 트리거를 제거합니다.

HTML 이메일에 원래 구독노트 운영 URL이 포함됩니다. 독립 배포에서는 해당 링크를 누르기보다 본인 테스트 사이트에서 관리하세요. 과거 로그는 보존되지만 UI는 v4 이후 본인 구독과 연결된 최근 이력만 보여줍니다.

### 연결 및 발송 문제 확인

| 증상 | 확인할 항목 |
|---|---|
| `node`/`python` 명령을 찾을 수 없음 | 1절 설치·PATH 확인, 새 터미널 열기 |
| API 응답이 HTML이거나 로그인 화면 | Apps Script `/exec` 주소, 실행 사용자 및 액세스 권한 |
| `Unauthorized proxy` | Apps Script와 Netlify의 테스트 비밀키가 동일한지, Netlify 재배포 여부 |
| 구독 저장 후 DB에 나타나지 않음 | `SUBSCRIPTION_API_URL`의 Builds/Functions 범위, 배포 성공 여부, 테스트 DB 주소 |
| 발신 별칭 인증 오류 또는 OTP 미수신 | `authorizeMailAccess`, `testAliasSender`, Gmail 별칭 등록, 메일 할당량, 스팸함 |
| 미리보기 `eligible: 0` | 오늘+2일(서울 시간) 결제일, 알림 체크, OTP 인증·동의, 이미 처리한 결제 건 여부 |
| 발송 실패/자동 실행 없음 | 실행 로그, 발신 별칭·할당량, 트리거 설치 여부 및 실행 날짜 확인 |

## 5. 테스트 및 정량적 검증

저장소 루트에서 실행합니다. 실제 운영 환경변수는 설정하지 않아도 됩니다. 모든 자동 테스트는 실제 사용자 DB/이메일에 접근하지 않습니다.

Mac/Linux:

```sh
for f in tests/*.test.cjs; do node "$f" || exit 1; done
python3 tests/source-monitor.test.py
node scripts/benchmark-optimizer.cjs
SUBSCRIPTION_API_URL= node scripts/build-site.cjs
node scripts/check-build.cjs
```

Windows PowerShell:

```powershell
Get-ChildItem tests/*.test.cjs | ForEach-Object {
    node $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Test failed: $($_.Name)" }
}
python tests/source-monitor.test.py
node scripts/benchmark-optimizer.cjs
Remove-Item Env:SUBSCRIPTION_API_URL -ErrorAction SilentlyContinue
node scripts/build-site.cjs
node scripts/check-build.cjs
```

Windows에서 Python의 `ZoneInfoNotFoundError`가 발생하면 `python -m pip install tzdata`로 시간대 데이터만 설치하고 Python 테스트를 다시 실행합니다(`py -3`를 사용하는 환경은 해당 명령으로 대체). 현재 자동 테스트 파일은 JavaScript 21개 및 Python 1개입니다. 모든 명령이 오류 없이 종료되는지 확인합니다.

| 실험 | 비교 결과 |
|---|---|
| 기존 가격 회귀 | 48/48 |
| 제약 최적화 (250개 합성 시나리오) | 독립 전수 탐색 최적값 250/250 일치; 노드 411,796 → 6,408 (98.44% 감소) |
| Pareto 최적화 (300개 합성 시나리오) | 독립 전수 탐색 비지배 목적값 300/300 일치; 노드 570,041 → 81,976 (85.62% 감소) |
| 가지치기 벤치마크 14행 합성 그래프 | 최적값 일치, 332,928 → 162 노드 |
| 알림 | 월말·윤년, D-2, OTP, 동의, 중복, 발송 실패·할당량 모의 검증 |

위 감소율은 합성 후보 그래프의 **탐색 노드 수** 기준입니다. 자동 UI 테스트는 DOM 모의 환경에서 실행되며, 실제 운영 브라우저 및 Gmail 발송은 별도로 검증했습니다. CI는 `.github/workflows/build-check.yml`에서 실행합니다.

## 6. 운영 및 보안 안내

- 공식 할인 데이터는 검증일(30일), 유효기간, 공식 출처 상태 및 DB 일치 여부를 기준으로 관리합니다. 출처 변경이 감지되면 개별 검토 후 재승인합니다. [출처 점검 가이드](docs/SOURCE_MONITORING.md) 참고.
- 실제 운영 Credential은 Netlify 환경변수와 Apps Script 스크립트 속성에 보관합니다. 운영 DB에는 이메일·IP·브라우저 식별값 등이 포함될 수 있으므로 접근 권한을 제한하고, 공개용 가설 검정 자료는 비식별화하여 분리하는 것을 권장합니다. 방문 지표는 동의 기반 브라우저 단위로 집계합니다.
- `Code.gs`를 수정하면 새 Apps Script 버전 배포가 필요하고, Netlify 환경변수를 변경하면 재배포가 필요합니다. `TA_SETUP`은 독립 테스트 환경의 신규 DB 생성에 사용합니다.

### 최종 화면 (v4.9)

[디자인 변경 사항](docs/V48_DESIGN.md)을 기반으로 구독 관리, 비용 비교, 추천 조합 및 월별 지출 중심으로 화면을 정리했습니다. 일반 화면에서는 내부 점검 통계와 평가용 진단 정보를 숨기고, 필요한 할인 조건과 오류 안내는 유지합니다. 평가용 주소에서 고정 시나리오와 진단 정보를 재현할 수 있습니다.

UI 출처: [Tooplate 2108 Dashboard](https://www.tooplate.com/view/2108-dashboard). 포함된 서드파티 코드 및 `LICENSE-fullcalendar.txt` 참고.
