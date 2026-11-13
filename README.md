# 구독노트 (Subscription Note)

여러 구독 서비스의 결제 금액과 결제일을 관리하고 결제 예정일 2일 전에 이메일로 알림을 받는 웹 서비스입니다. 장기적으로는 구독 서비스별 할인 정보와 결제수단 혜택 제공을 목표로 합니다.

- 프론트엔드: HTML, CSS, JavaScript, Bootstrap, jQuery, Chart.js
- 배포: Netlify
- 백엔드: Google Apps Script (`backend/Code.gs`)
- DB: Google Sheets
- 기말 데모 기능(개발 중): 할인 조회, 내 구독 매칭, 할인 제보 및 승인

## 현재 저장소의 상태 (중요)

이 폴더는 **현재 운영 중인 사이트의 최신 소스가 아닙니다.** 사용자가 업로드한 2026-10-30 프론트엔드 ZIP에 2026-11-13 할인 기능 시연 코드를 합쳤으며, 백엔드는 2026-11-02 발신 별칭 코드 기반입니다. 이번에 제공된 ZIP에는 `feedback.html`과 `js/feedback.js`가 포함되어 있습니다. 다만 이것이 실제 운영 중인 최신 배포 폴더인지는 확인되지 않았습니다. **이 ZIP을 Netlify에 통째로 재배포하지 마세요.** 최종 GitHub 제출 전에 현재 VS Code/Netlify 배포 폴더의 최신 코드를 병합해야 합니다.

할인 페이지에서 보이는 3개의 혜택은 **가상 시연 데이터**이며 실존하는 프로모션이 아닙니다. 공식 출처가 검증된 혜택만 실제 혜택으로 게시해야 합니다.

## 기능 구조

1. 구독 등록·조회·수정·삭제 (`index.html`, `products.html`, `add-product.html`, `edit-product.html`)
2. 결제일 관리 및 이메일 알림 (`accounts.html`, `backend/Code.gs`)
3. 할인 정보 조회 및 내 구독 관련 필터 (`discounts.html`, `js/discounts.js`)
4. 할인 정보 사용자 제보 및 관리자 검수 (`discount_reports`, `discount_offers` Google Sheets 탭)

## 설치·배포

정확한 설정은 [docs/SETUP.md](docs/SETUP.md) 및 [docs/MERGE_LATEST.md](docs/MERGE_LATEST.md)를 참고하세요.

`js/api-config.js`는 개인별 배포 설정이므로 Git에서 제외했습니다. `js/api-config.example.js`를 복사해서 로컬에 API URL을 입력해야 합니다. Apps Script에서는 `SUB_NOTE_SHEET_URL`, `SUB_NOTE_SENDER_ALIAS`를 스크립트 속성으로 설정해야 합니다.

## 보안 및 제한사항

기존 API는 GET/JSONP와 브라우저 내 `ownerKey`로 접근하므로 **실제 사용자 인증이 아닙니다.** 개인 데이터나 운영용 결제 정보를 저장하는 서비스로 사용해서는 안 됩니다. 실제 운영 전 계정 인증, 쓰기 요청 인증, 서버 측 검증, 데이터 접근 권한 및 개인정보 처리를 강화해야 합니다.

Google Sheets의 실제 사용자 이메일·IP·브라우저 식별값 등은 GitHub에 업로드하지 않습니다.

## 템플릿 출처

프론트엔드는 [Tooplate 2108 Dashboard](https://www.tooplate.com/view/2108-dashboard)를 바탕으로 수정되었습니다. 포함된 서드파티 라이브러리의 라이선스는 관련 파일에서 확인하세요.
