# v4 운영 업데이트 / 재현 가이드

## 변경 사항

- 기존 구독·결제일·이메일 인증·결합 제약 로직 유지. POST JSON으로 브라우저 → Netlify → Apps Script 요청 전달. 민감한 값을 URL에 넣지 않음. 자동 재시도/GET fallback 없음.
- `SUBSCRIPTION_PROXY_SECRET` (Netlify)와 `SUB_NOTE_PROXY_SECRET` (Apps Script)를 동일한 서버 전용 난수로 설정하면 기존 GET 데이터 요청과 비밀키 없는 직접 POST가 차단됨. 키가 없으면 전환 기간 호환용 GET이 남음. 브라우저 키는 계정 로그인이나 사용자 신원 확인이 아님.
- 조건별 최적해 비교(현재 조건, 신규 연간 선결제 금지, 신규 결합 제외), 기존→추천 비용과 공식 출처 표시. Disney+ 유독 스탠다드/프리미엄 프로필 추가: 사용자가 가입/연동 가능 여부를 확인하고 기존 승인 스냅샷이 유효할 때만 사용. 최신 공식 요금 재검증이나 승인 상태 변경을 수행하지 않았음.
- HTML 인증/결제 알림 이메일(기존 일반 텍스트도 유지), 새 발송 이력 최대 20건. 이력은 현재 등록된 본인 구독 중 v4 이후 소유자 키에 바인딩된 기록만 표시함. 이전 발송 이력은 DB에 보존되며 기존 키로 중복 발송 차단. 구독 삭제 후 이력은 UI에서 표시하지 않음. 실패·pending은 자동 재발송하지 않음(전송 결과 불확실시 중복 발송 방지 우선).
- `backend/DiscountCatalogSync.gs`는 기존 13건의 v3 설명 동기화에 사용한 일회성 복구 코드. 이미 동기화된 운영 DB에는 실행할 필요 없음. 변경·만료된 공식 혜택은 자동 승인하지 않음. 가격·조건 설명이 스냅샷과 다르면 보수적으로 제외하는 기존 정책을 유지함.

## 기존 운영 사이트 업데이트 순서 (중요)

1. 현재 `main` 동기화, clean 확인. 백업 브랜치 생성 후 v4 패치 적용. 이 단계에서는 push하지 않음.
2. 기존 Apps Script `Code.gs` 백업. 새 `backend/Code.gs` 내용으로 교체, 저장. 기존 스크립트 속성 `SUB_NOTE_SHEET_URL`, `SUB_NOTE_SENDER_ALIAS` 및 기존 트리거 유지. 기존 배포 관리에서 새 버전으로 업데이트(동일 /exec URL 유지). 다른 스크립트 파일은 삭제하지 않음. `SUB_NOTE_PROXY_SECRET`은 아직 설정하지 않음. 기존 v3 GET 경로가 계속 동작해야 함.
3. Netlify 운영 환경에 기존 `SUBSCRIPTION_API_URL`이 설정되어 있는지 확인. v4 커밋 push 후 Published 확인. 강력 새로고침. 구독 조회/등록/수정/삭제 및 할인 목록, 이메일 인증, 이력 조회를 검증. POST 핸들러를 먼저 배포하지 않으면 새 프론트엔드가 실패함.
4. POST 확인 후 선택적 프록시 보호 활성화 권장: 로컬 터미널 `openssl rand -hex 32`로 난수를 생성. 비밀값을 채팅·GitHub·공유 문서·프론트엔드에 저장하지 말 것. Netlify 환경변수 `SUBSCRIPTION_PROXY_SECRET`에 해당 값을 등록(Functions 실행 환경 포함), 재배포. 동일 값을 Apps Script의 스크립트 속성 `SUB_NOTE_PROXY_SECRET`으로 저장. 속성 변경은 웹앱 코드 재배포 필요 없음. 두 값 모두 설정 후 웹사이트 동작 확인. 비밀키 없는 직접 GET 데이터 접근과 Netlify GET 데이터 접근은 거부되고 ping만 유지되어야 함. 키 변경 중에는 서비스 요청이 실패할 수 있음.
5. 무인 발송: 본인 테스트 구독의 결제일을 다음 트리거 실행일+2일로 설정하고 저장. 직접 발송 함수 실행하지 않음. 트리거 실행 기록, 수신 이메일, reminder_log 및 v4 이력 화면 확인. 기존 테스트 발송을 재사용하면 중복 방지로 미발송될 수 있음.

## 테스트

```sh
for f in tests/*.test.cjs; do node "$f" || exit 1; done
python3 tests/source-monitor.test.py
node scripts/build-site.cjs
node scripts/check-build.cjs
node scripts/benchmark-optimizer.cjs
```

벤치마크는 구독 수에 따라 두 개의 단독 후보와 인접 2개 결합 후보를 생성한 합성 그래프를 사용. 동일한 탐색 커널에서 비용 상한 및 메모이제이션 사용 여부를 비교한다. 실제 상용 상품 수나 모든 케이스의 시간 개선을 의미하지 않음. 실행 시간은 장비·JIT·부하에 따라 달라지므로 노드 수와 최적해 일치 여부를 중심으로 해석한다.

## 되돌리기

POST 전환 뒤 구버전으로 돌아갈 경우 먼저 Apps Script `SUB_NOTE_PROXY_SECRET` 및 Netlify `SUBSCRIPTION_PROXY_SECRET`을 해제하고, 이전 프론트엔드 배포를 복원. 새 백엔드는 호환 GET을 지원하므로 구버전 백엔드로 되돌릴 필요 없음. v4 발송 키를 알지 못하는 과거 백엔드로 되돌리면 중복 발송 위험이 있으므로 자동 발송 함수를 실행하거나 구버전 백엔드를 복원하지 말 것. 필요시 자동 트리거를 일시 중지하고 로그를 점검할 것.

## 제한

- 운영 Google Sheets/Apps Script/Netlify는 패치 생성 시점에 직접 변경하지 않았음.
- 모의 서비스 자동 테스트는 실 Gmail 전달/자동 시간 트리거/실제 브라우저 통합 테스트를 대신하지 않음.
- 실계정 로그인, 세션 기반 사용자 인증, IP 기반 요청 제한/WAF, 장애 후 안전한 자동 재시도, 전체 요금제 확장은 향후 작업. 제3자 IP 조회 실패시 `unknown` 기록. 수업용 데모 외에 사용하지 말 것.
