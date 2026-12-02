# 공식 할인 정보 자동 점검 및 30일 검증 기한

이 기능은 **실제 공식 웹사이트를 주기적으로 읽고 변경 가능성을 감지**합니다. 할인 가격을 자동으로 추출·확정하거나, 사용자 할인 적용 자격을 검증하는 기능은 아닙니다.

## 실제 동작 범위

1. `.github/workflows/official-source-monitor.yml`: GitHub Actions가 기본 브랜치에서 **매일 한국시간 오전 9시 17분**에 실행되도록 설정합니다(UTC `17 0 * * *`). GitHub Actions의 실제 예약 실행은 지연될 수 있으며 일시적으로 누락될 수 있습니다.
2. `scripts/monitor-official-sources.py`: `js/verified-offers.js`에서 **approved 상태이면서 허용된 공식 도메인**의 URL만 수집합니다. HTML의 스크립트·스타일·메뉴 등을 제외한 본문 텍스트를 정규화해 SHA-256 지문을 비교합니다.
3. 최초 성공적으로 읽힌 URL은 **비교 기준(baseline)** 을 만듭니다. 이것 자체가 가격 및 조건 검증을 의미하지는 않습니다.
4. 본문이 달라지면 `needs_review`, 3회 연속 읽지 못하면 `unreachable`로 기록합니다. `data/source-monitor.json` 파일을 GitHub에 갱신하고, 문제가 있으면 GitHub Issue를 생성합니다. 일부 사이트의 봇 차단이나 동적 텍스트 때문에 거짓 경보가 발생할 수 있습니다.
5. `discounts.html`은 상태가 `needs_review` 또는 `unreachable`인 URL의 혜택을 **추천에서 자동 제외**합니다. 또한 사람이 검토한 날짜 `verifiedAt`이 30일을 초과하거나 `validUntil`이 지난 데이터도 자동으로 숨깁니다.
6. Apps Script 백엔드의 `discount_offers` 공개 읽기 API에는 **검증일 30일 초과 차단**을 추가했습니다. 다만 GitHub Actions가 Google Sheets의 `approved` 상태를 수정하지는 않습니다. 공식 페이지 변경으로 인한 자동 제외는 정적 프론트엔드에서 적용됩니다.

## 개발자 최초 설치

```bash
# 프로젝트 루트
node tests/offer-health.test.cjs
python3 tests/source-monitor.test.py
node tests/deploy.test.cjs

# 수동 모니터링 실행 (실제 공식 페이지를 가져오므로 인터넷 필요)
python3 scripts/monitor-official-sources.py
```

1. GitHub `main`에 파일을 올린 뒤 **Actions → Check official discount sources → Run workflow**를 눌러 첫 실행 결과를 확인합니다.
2. 성공하면 GitHub Actions가 `data/source-monitor.json`을 갱신합니다. 첫 실행의 `ok`는 공식 출처 페이지와 비교용 지문이 확보됐다는 뜻이지, 할인 데이터가 재인증됐다는 뜻이 아닙니다.
3. GitHub 저장소 **Settings → Actions → General → Workflow permissions**에서 Actions 작업에 `contents:write`, `issues:write`가 실제로 부여되는지 확인합니다. 조직 정책에 따라 변경이 제한될 수 있습니다.
4. Netlify에서 연결된 `main` 브랜치의 **자동 배포가 실제로 발생하는지 확인**하고, `https://<SITE>/data/source-monitor.json`이 열리는지 확인합니다.
5. 봇 차단/접근 제한이 있는 사이트는 계속 재검토 상태가 될 수 있으므로 수동 확인 경로를 유지합니다.

## 공식 페이지 변경 시 재승인

**수동 확인 없이 아래 명령어를 실행하지 마세요.**

1. GitHub Issues에서 변경 URL을 확인하고, 해당 공식 페이지의 **가격·대상·기존 가입자 조건·적용 기능·유효기간**을 다시 확인합니다.
2. 실제 조건이 바뀌었다면 `js/verified-offers.js`의 혜택 값을 수정하고, 확인한 혜택에 대해서만 `verifiedAt`을 실제 확인 날짜로 변경합니다. Google Sheets 연동을 사용하는 경우 **동일한 내용과 검증일을** `discount_offers`에도 반영합니다. 혜택이 종료됐다면 두 곳 모두 `needs_review` 또는 비공개 상태로 전환합니다.
3. 실제 페이지를 눈으로 확인해 정보가 맞는 경우에만 로컬 개발자 터미널에서 다음 명령으로 새로운 비교 기준을 승인합니다.

```bash
python3 scripts/monitor-official-sources.py --accept-reviewed-url "<검토한 정확한 catalog URL>"
node tests/offer-health.test.cjs
node scripts/build-site.cjs
node scripts/check-build.cjs
git add js/verified-offers.js data/source-monitor.json
# Sheets 내용은 별도로 검토/수정합니다.
git commit -m "Reverify changed official discount sources"
git push origin main
```

`--accept-reviewed-url`은 해당 URL에 연결된 모든 승인 혜택을 사람이 검토한 후에만 사용합니다. 여러 URL을 검토했다면 옵션을 반복합니다. 미검토 URL은 기존 점검 규칙을 적용하며, HTTP 요청 실패는 재승인하지 않습니다. 전체 일괄 재승인 옵션은 제거했습니다. 반복 접근 실패 후 과거 기준 지문과 정확히 같은 본문이 다시 확보된 경우에만 `ok`로 복구합니다. 기준 지문이 없거나 변경된 페이지는 계속 수동 검토가 필요합니다. `verifiedAt`은 자동 연장되지 않습니다.

### 평가용 시연과 실제 추천 분리 (v4.7)

운영 추천은 위 점검 규칙을 유지합니다. 명시적으로 `평가용 예시 체험`을 선택한 경우에만 2026-11-27 기준 저장소 스냅샷과 가상 구독을 사용해 같은 최적화 엔진을 계산합니다. 결과 및 화면에 과거 평가 자료임을 표시하며 실제 구독/DB와 섞지 않습니다. 과거 가격을 현재 이용 가능한 혜택으로 재승인하지 않습니다. 시연 종료 후 실제 모드로 돌아옵니다.

## 서비스 운영상의 한계

- **실시간 크롤링·실시간 가격 자동 갱신이 아닙니다.** 정기적인 변경 감지와 미검증 데이터 차단입니다.
- GitHub Actions가 실행되지 않으면 소스 변경을 감지하지 못합니다. 그래도 브라우저에서 30일 경과한 혜택은 자동으로 숨깁니다.
- 공식 사이트의 동적 HTML, 로그인·지역별 가격, A/B 테스트, 접근 제한에 따라 오탐과 탐지 실패가 발생할 수 있습니다.
- 공식 페이지가 변경되지 않아도 **실제 프로모션이 종료될 수 있으므로** 검증일을 자동 연장하지 않습니다.
- Netlify 배포와 Google Sheets 연동은 별개입니다. `.gs` 코드를 수정했으면 Apps Script 웹 앱도 **새 버전으로 배포**해야 합니다.
- 비공개 저장소의 GitHub Issues는 접근 권한이 있는 사람만 읽을 수 있습니다.

## 모니터링 정보 표시 및 Google Sheets 연계

할인 페이지는 점검일, 공식 URL 개수, 재검토 대상, 접근 실패 중인 사이트 수를 공개 상태로 보여 줍니다. 최초 실행이나 상태 파일 읽기 실패 시 점검하지 않았다고 알립니다. `needs_review`/`unreachable`인 URL은 정적 혜택과 Google Sheets API 혜택 모두 화면에서 제외됩니다. 시트의 `status`는 자동 변경하지 않습니다. 실제 DB 연결 방법은 [실서비스 Google Sheets 연결](LIVE_SHEETS_CONNECTION.md) 참고.
