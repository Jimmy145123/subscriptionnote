# Chrome Google 계정 문제와 Netlify API 브리지

## 문제
구독노트는 원래 브라우저에서 Google Apps Script `/exec`로 JSONP 요청을 보냈습니다.
Google 계정에 여러 개 로그인한 Chrome에서는 정상적인 공개 웹 앱도 Google Drive 오류로 리디렉션될 수 있습니다.
시크릿 창에서는 정상인 것으로 확인되어 같은 문제가 재현될 수 있습니다.

## 이번 개선

- `SUBSCRIPTION_API_URL`은 Netlify 서버의 환경변수로 유지합니다.
- API가 연결된 빌드에는 `js/api-config.js`에 **`/.netlify/functions/subscription-api`**만 기록합니다.
- 브라우저는 Netlify 동일 도메인으로 JSONP 호출합니다.
- Netlify Function은 사용자 Chrome의 Google 쿠키를 보내지 않고 Google Apps Script의 웹 앱을 호출해 JSON을 반환받고 JSONP로 응답합니다.
- 원본 Apps Script의 구독 CRUD, 할인 조회·제보, 이메일 인증 로직은 변경하지 않습니다.

## Netlify 배포 후 검증

1. 환경변수 `SUBSCRIPTION_API_URL`이 기존 Apps Script `/exec` URL인지 확인합니다. **All scopes**에 둡니다.
2. Netlify에서 GitHub의 최신 `main`을 빌드합니다. Functions 목록에 `subscription-api`가 나타나는지 확인합니다.
3. `https://subscriptionnote.netlify.app/js/api-config.js`에서 상대 경로 `/.netlify/functions/subscription-api`가 보이는지 확인합니다.
4. `https://subscriptionnote.netlify.app/.netlify/functions/subscription-api?action=ping`에서 `success:true`인지 확인합니다.
5. 일반 Chrome과 시크릿 Chrome에서 각각 사이트를 열어 `Google Sheets 연결됨` 상태를 확인합니다.
6. 실제 구독 1건을 등록·수정·삭제하여 Google Sheets에 동일하게 반영되는지 확인합니다.

## 실패 시 진단

- 404: Netlify Functions가 생성되지 않았거나 배포가 오래된 버전입니다.
- `Apps Script 백엔드 URL 설정이 없습니다`: Functions 실행 환경에 `SUBSCRIPTION_API_URL`이 없으므로 Netlify 환경변수 및 재배포를 확인합니다.
- Google 계정 로그인 또는 웹 앱 접근 권한 경고: Apps Script 배포의 실행 사용자/공개 범위를 확인합니다.
- `Google Sheets 연결됨`인데 시크릿 창에 내 구독이 없는 경우: 브라우저마다 `ownerKey`가 달라 정상입니다. 실제 사용자 로그인 시스템은 없습니다.
- Node 테스트만으로 실제 서버 요청 성공을 보증하지 않습니다. `tests/proxy-api.test.cjs`는 네트워크를 모의한 테스트입니다.

## 보안 관련

이 프록시는 Google 세션 충돌을 피하려는 통신 개선이지 **로그인/인증 기능이 아닙니다**.
공개 GET API와 `ownerKey`의 한계를 그대로 갖습니다. 정식 서비스를 위해서는
인증된 계정, POST 기반 변경 요청, 사용자별 접근제어, 요청 제한, 개인정보 보호를 추가해야 합니다.
메일 요청 한도를 포함한 Apps Script 측 기존 제한은 그대로 적용됩니다.
