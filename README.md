# 구독노트 (SubscriptionNote) v4.9

[서비스 이용하기](https://subscriptionnote.netlify.app/) · [최적화 시연](https://subscriptionnote.netlify.app/discounts?examples=1)

구독노트는 필요한 서비스 기능을 유지하면서 구독 비용을 줄이고, 결제일 이틀 전에 이메일로 알려주는 구독 관리 서비스입니다.

- **구독 비용 최적화:** 결합 상품, 학생 할인, 카드별 할인 한도, 선결제 예산을 함께 고려해 12개월 총비용이 가장 낮은 조합을 찾습니다.
- **변경 부담 비교:** 비용과 변경 영향 구독 수의 Pareto front 및 12개월 지출 그래프를 제공합니다.
- **자동 결제 알림:** 이메일 인증과 반복 결제일 계산을 바탕으로 서버에서 매일 알림 대상을 확인하고 발송합니다.

기술 스택: HTML/CSS/JavaScript, Chart.js, Netlify Functions, Google Apps Script, Google Sheets, GitHub Actions.

## 1. 빠른 실행 (계정 및 API Key 불필요)

Node.js 22 권장(18 이상), Python 3.9 이상(`zoneinfo` 사용). 외부 npm 패키지 설치는 필요하지 않습니다.

```sh
git clone https://github.com/Jimmy145123/subscriptionnote.git
cd subscriptionnote
# 이미 ZIP을 압축 해제한 경우에는 해당 폴더에서 아래부터 실행
SUBSCRIPTION_API_URL= node scripts/build-site.cjs
node scripts/check-build.cjs
python3 -m http.server 8000 --directory dist
```

브라우저에서 [http://localhost:8000/](http://localhost:8000/)에 접속합니다. 로컬 모드는 localStorage에 구독을 저장하며, 실제 DB 및 이메일 연결은 3~4절의 독립 서버 설정으로 재현할 수 있습니다. 포트가 사용 중이면 8001 등 빈 포트로 변경하세요. `dist/`는 빌드 결과입니다.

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

운영자의 DB 접근 권한은 필요 없습니다. 본인 계정의 **새 Apps Script 프로젝트**와 **새 Netlify 프로젝트**를 사용합니다. 기존 운영 DB에 아래 초기화 함수를 실행하지 마세요.

1. https://script.google.com/ 에서 새 프로젝트 생성. `backend/Code.gs` 전체를 `Code.gs`에 붙여넣습니다.
2. 새 스크립트 파일 `TA_SETUP`에 `backend/TA_SETUP.gs` 전체를 붙여넣습니다. 저장 후 `setupNewTaDemoWorkbook`을 수동 실행하고 권한을 승인합니다. 이 함수는 `SUB_NOTE_SHEET_URL`이 이미 설정되어 있으면 실행을 거부합니다.
3. 로그의 `DEMO SPREADSHEET` 주소를 열어 7개 탭과 `discount_offers`의 121개 데이터 행(80 approved, 41 needs_review)을 확인합니다. 초기화는 검증일·상태를 변경하지 않습니다. 30일 경과나 현재 출처 상태로 실제 화면의 혜택 수는 줄어듭니다. 평가용 예시로 계산을 독립 재현할 수 있습니다.
4. Apps Script `배포 → 새 배포 → 웹 앱`, 실행 사용자 `나`, 접근 권한 `모든 사용자`로 배포합니다(조직 정책으로 제한될 수 있음). `/exec` URL을 복사합니다. `?action=ping`으로 응답을 확인합니다.
5. Netlify에서 본인 GitHub 저장소/포크를 연결한 새 사이트를 만듭니다. Base directory는 저장소 루트, Build command `node scripts/build-site.cjs`, Publish directory `dist`, Functions directory `netlify/functions` (저장소 `netlify.toml`에 지정).
6. Netlify 환경변수에 아래 설정을 등록하고 새 배포합니다. 운영 비밀키를 제출하거나 공개 저장소에 올리지 않습니다.

| 위치 | 키 | 값 |
|---|---|---|
| Netlify | `SUBSCRIPTION_API_URL` | 본인 Apps Script `/exec` URL (빌드 및 Functions) |
| Apps Script 속성 | `SUB_NOTE_SHEET_URL` | 초기화가 생성한 본인 테스트 DB 주소 (자동 저장) |
| Apps Script 속성 | `SUB_NOTE_SENDER_ALIAS` | 본인 Gmail에서 검증된 발신 별칭 (이메일 시험 시) |
| Netlify | `SUBSCRIPTION_PROXY_SECRET` | 본인이 생성한 비밀 난수 (Functions; 서버 간 인증 활성화) |
| Apps Script 속성 | `SUB_NOTE_PROXY_SECRET` | 위와 동일한 난수 |

7. 서버 검증: 테스트 구독 등록→새로고침→조회→수정→삭제 후 Sheets 반영을 확인합니다. 일반 화면에는 정상 연결 상태 배너를 표시하지 않습니다. 혜택 API는 읽기 전용이며 날짜 조건에 따라 0건일 수도 있습니다.

```sh
# URL은 본인의 테스트 웹 앱 주소로 대체
node scripts/check-live-api.cjs 'https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec'
```

비밀키 적용 후 위 명령을 실행하려면 로컬 환경에 `SUBSCRIPTION_PROXY_SECRET`을 안전하게 제공해야 합니다. 값은 출력하거나 공유하지 않습니다. API 응답 확인은 `ping` 및 공개 할인 조회만 하며 개인정보를 조회하지 않습니다.

**보안 활성화:** 먼저 POST 정상 동작을 확인한 다음 `openssl rand -hex 32`로 새 난수를 만들고 Netlify에 설정·재배포합니다. 이후 동일 값을 Apps Script 속성에 저장합니다. 속성 변경은 코드 재배포 불필요. 양쪽이 불일치하는 동안 연결이 실패할 수 있습니다. 실제 브라우저에서 CRUD·인증을 다시 확인하고, 비밀키 없이 원본 `/exec`에 보내는 보호 대상 POST 데이터 요청(`{"action":"read","table":"discount_offers"}`)이 `Unauthorized proxy`로 거부되는지 확인합니다. Netlify 경유 POST 할인 조회는 정상이어야 하며 Netlify GET 데이터 요청은 차단됩니다. GET ping은 유지됩니다. 기존 환경 전환 및 롤백은 [v4 가이드](docs/V4_RELEASE.md) 참고. 서버 간 인증과 브라우저 식별 키 기반 구독 관리는 별도로 동작합니다. 브라우저 식별 키는 계정 인증용 자격 증명이 아니므로 공유하지 않습니다.

## 4. Core B 실제 알림 시연

새 테스트 DB에서만 진행합니다. Gmail에서 확인한 별칭을 `SUB_NOTE_SENDER_ALIAS`로 등록하고 `authorizeMailAccess`를 실행합니다. 필요한 경우 `testAliasSender`로 본인에게만 시험 메일을 보냅니다. 별칭이 없으면 본인 기본 주소로 대체 발송하지 않습니다. 설치 함수 `installDailyReminderTrigger`는 동일 핸들러가 있으면 중복 설치하지 않습니다(매일 서울 시간 오전 9~10시 범위, 실제 실행 시각은 Google이 정함).

- 테스트 구독의 결제일을 오늘+2일로 지정, 알림 켜기, 테스트 이메일 입력·동의·OTP 인증, 저장.
- `previewDailyReminderChecks` 실행: 해당 구독이 대상인지 확인하고 실제 발송이나 로그 쓰기가 없음을 확인.
- 다른 사용자의 데이터가 없는 **독립 DB**에서 `runDailyReminderChecks`를 실행하여 실제 수신 및 `reminder_log` sent 확인. 다시 실행해 `sent:0`인지 확인. 운영 DB에서 이 함수를 수동으로 실행하지 않음.
- 무인 검증은 별도 테스트 구독 결제일을 다음 트리거 실행일+2일로 지정. 수동 실행 없이 Apps Script 실행 기록의 시간 기반 실행, 실제 받은 메일, 발송 로그 및 최근 발송 이력을 확인.

HTML 이메일에 원래 구독노트 운영 URL이 포함됩니다. 독립 배포에서는 해당 링크를 누르기보다 본인 테스트 사이트에서 관리하세요. 실제 발송 확인 시 Gmail 권한·별칭·할당량과 수신함(스팸함 포함), 트리거 실행 기록을 함께 확인합니다. 과거 로그는 보존되지만 UI는 v4 이후 본인 구독과 연결된 최근 이력만 보여줍니다.

## 5. 테스트 및 정량적 검증

저장소 루트에서 실행합니다. 모든 자동 테스트는 실제 사용자 DB/이메일에 접근하지 않습니다.

```sh
for f in tests/*.test.cjs; do node "$f" || exit 1; done
python3 tests/source-monitor.test.py
node scripts/benchmark-optimizer.cjs
SUBSCRIPTION_API_URL= node scripts/build-site.cjs
node scripts/check-build.cjs
```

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
- 실제 운영 Credential은 Netlify 환경변수와 Apps Script 스크립트 속성에 보관합니다. 운영 DB에는 이메일·IP·브라우저 식별값 등이 포함될 수 있어 공개하지 않으며, 가설 검정 자료는 비식별화하여 분리합니다. 방문 지표는 동의 기반 브라우저 단위로 집계합니다.
- `Code.gs`를 수정하면 새 Apps Script 버전 배포가 필요하고, Netlify 환경변수를 변경하면 재배포가 필요합니다. `TA_SETUP`은 독립 테스트 환경의 신규 DB 생성에 사용합니다.

### 최종 화면 (v4.9)

[디자인 변경 사항](docs/V48_DESIGN.md)을 기반으로 구독 관리, 비용 비교, 추천 조합 및 월별 지출 중심으로 화면을 정리했습니다. 일반 화면에서는 내부 점검 통계와 평가용 진단 정보를 숨기고, 필요한 할인 조건과 오류 안내는 유지합니다. 평가용 주소에서 고정 시나리오와 진단 정보를 재현할 수 있습니다.

UI 출처: [Tooplate 2108 Dashboard](https://www.tooplate.com/view/2108-dashboard). 포함된 서드파티 코드 및 `LICENSE-fullcalendar.txt` 참고.
