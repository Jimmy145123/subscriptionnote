# v4.7 최종 안정화 및 평가 재현

기준: 제출자가 제공한 `eae4576` 소스 ZIP. 현재 운영 추천의 가격·조건·검증일·승인 상태 및 `data/source-monitor.json`을 변경하지 않았다. 핵심 최적화/알림 엔진은 v4.6과 동일하다.

## 출처 상태 진단

첨부 ZIP의 2026-12-02 점검 파일: 64개 URL, ok 26, needs_review 22, unreachable 16. 80개 승인 혜택 중 35개가 그날의 상태 및 검증일 조건을 통과한다(41개 검토 보류 별도). 공식 출처의 본문 변경 또는 HTTP 접근 제한은 가격 변경을 직접 의미하지 않는다. `needs_review`는 수동 확인까지 유지한다. `unreachable`은 이미 확보한 비교 지문과 정확히 같은 본문이 복구되면 자동 복구 가능하다. 기준 지문이 없으면 수동 확인이 필요하다. URL별 재승인만 허용한다.

2026-12-02 공개 공식 자료 재확인 기록(검색 및 웹 열람 가능한 자료 기준, 실계정 구매 단계는 미검증):

- Nintendo: https://www.nintendo.co.kr/support/switch/nintendo_switch_online/03.html — 개인 30일 5,900원 / 365일 24,900원, 성인 계정 등 조건 확인.
- KB NEED Pay: https://card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=09800&mainCC=a&solicitorcode=7030084000 — 대상 정기결제 30%, 건당 3천원, 월 통합 5천원, 실적 40만원 기준 확인.
- Disney+: https://www.disneyplus.com/ko-kr — 검색 가능한 공식 페이지에서 정상 연간 99,000/139,000원 확인. 기존 추적 URL 전체 본문은 직접 열람 실패.
- LG U+ https://www.lguplus.com/pogg/product/double-streaming-3rd/ — 검색 가능한 공식 자료에서 광고형 18,900원 확인. 전체 상세 조건·등급별 가격 직접 확인 실패.
- Frontend Masters: https://frontendmasters.com/welcome/github-student-developers/ — GitHub Student Pack 대상 6개월 무료, 종료 후 유료 전환 선택 가능. 기존 유료 고객의 자격 및 실제 원화 비용은 개인 확인 필요.

전체 페이지의 현행 조건 및 원본 모니터 지문 재설정까지 완료한 것은 아니므로 이 자료로 운영 승인을 변경하지 않았다.

## 배포

v4.6에 패치 적용, 전체 테스트, GitHub push, Netlify Published 확인. 운영 Apps Script나 기존 Sheets를 수정하지 않음. `backend/TA_SETUP.gs` 변경은 평가자가 별도 새 프로젝트를 설치할 때만 사용한다. README의 4개 고정 예시 및 조교 재현 절차를 따른다. 평가 예시는 현재 가입 가능성을 입증하는 자료가 아니다.

## 최종 운영 검증 (아직 실환경 확인 필요)

1. 평가용 예시 4개 및 예시 종료 후 실제 구독 복귀, 실제 모드의 차단 유지.
2. 일반 브라우저와 모바일 구독 CRUD, 할인 탭/필터, 실제 DB 연결 확인.
3. 기존 POST를 확인하고 README의 비밀키를 양쪽에 설정. 공개 GET 데이터 차단 및 프론트 정상 작동 확인. 키는 절대 공유하지 않는다.
4. 독립 테스트 DB 또는 본인 테스트 구독의 무인 트리거 발송 기록, 수신 이메일, 발송 이력 확인. 운영 DB 전체 수동 실행 금지.
5. 조교에게 GitHub 읽기 권한 제공. 원본 DB 공개 금지. 필요한 경우 비식별 가설 검정 자료와 평가용 스냅샷을 제출.

모든 운영 확인과 최종 발표는 별개이다. 모의 테스트 결과를 실제 이메일 수신 또는 현재 할인 사용 가능으로 주장하지 않는다.
