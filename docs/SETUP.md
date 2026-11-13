# GitHub 준비 및 제출

## 1. GitHub 저장소 생성

GitHub 로그인 후 https://github.com/new 에서 **Private** 저장소 `subscriptionnote`를 생성하세요. README / .gitignore / License 자동 생성 옵션은 선택하지 않습니다(이 폴더에 이미 존재).

프로젝트를 공개해야 한다는 수업 지시가 확인되면 그때 공개 여부를 결정하세요. 공개 전 API 및 데이터 접근 보안을 별도로 검토해야 합니다.

## 2. 로컬에서 GitHub 업로드

이 ZIP을 압축 해제한 폴더를 VS Code에서 엽니다. macOS/Linux 터미널에서:

```bash
git init
git branch -M main
git add .
git commit -m "Initialize SubscriptionNote source"
git remote add origin https://github.com/<YOUR_GITHUB_ID>/subscriptionnote.git
git push -u origin main
```

이미 GitHub 저장소가 있으면 `git remote add origin` 대신 `git remote -v`로 현재 원격 저장소를 먼저 확인하세요.

## 3. 웹 실행 설정

```bash
cp js/api-config.example.js js/api-config.js
```

`js/api-config.js`의 `SUBSCRIPTION_API_URL`에 본인 Google Apps Script **웹 앱 배포 URL**을 넣습니다. 이 파일은 Git에서 제외됩니다. `index.html`을 파일로 더블클릭하는 것보다 VS Code Live Server를 이용하세요.

## 4. Apps Script

`backend/Code.gs`를 기존 프로젝트와 **비교해 병합**하세요. 그대로 덮어쓰면 현재 운영 중인 변경사항이 사라질 수 있습니다. Apps Script **프로젝트 설정 → 스크립트 속성**에 다음 항목을 설정합니다.

- `SUB_NOTE_SHEET_URL` : 현재 구독노트 Google Sheets URL
- `SUB_NOTE_SENDER_ALIAS` : 본인 계정에서 발송 별칭으로 확인된 주소

편집기에서 `snSetupDiscountDemoSheets`를 한 번 실행하면 할인용 탭 두 개가 생성됩니다. **기존 백엔드의 배포 관리 → 새 버전**으로 업데이트한 뒤 프론트엔드를 배포합니다.

## 5. Netlify

기존 Netlify 사이트는 당장 GitHub 연결을 바꿀 필요가 없습니다. 기말 제출은 GitHub 소스 링크, 데모는 기존 Netlify URL을 사용해도 됩니다(수업 지시가 다르면 그 지시 우선).

**중요:** 이 폴더는 10월 30일 프론트엔드 기반이므로 현재 운영 중인 사이트에 업로드하지 마세요. `docs/MERGE_LATEST.md`를 먼저 읽어야 합니다.
