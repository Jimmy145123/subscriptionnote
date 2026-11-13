# 원본과 배포 버전 확인 안내

## 통합 내용
- 업로드한 `subscription-manager-full-features(1).zip` (2026-10-30)에서 **모든 기존 프론트엔드 기능을 유지**했습니다. 이 ZIP에는 `feedback.html` 및 `js/feedback.js`도 있습니다.
- 2026-11-13 할인 조회/개인화 필터/할인 제보 기능(`discounts.html`, `js/discounts.js`, `css/discounts-demo.css`)을 추가했습니다.
- 백엔드는 2026-11-02 이메일 발신자 설정 변경 버전에 할인 기능을 병합한 코드입니다.
- API 주소와 DB URL, 이메일 별칭은 소스에 넣지 않았습니다.

## 중요
- 이것이 현재 Netlify 운영 사이트와 같은 버전인지 확인하지 못했습니다. **Netlify에 이 전체 폴더를 바로 재배포하지 마세요.**
- 별도의 `js/api-config.js`가 있어야 실제 서버에 연결됩니다. `js/api-config.example.js`를 복사한 뒤 실제 Apps Script 배포 주소를 입력하세요. `.gitignore`에서 제외했습니다.
- Google Apps Script의 운영 Code.gs를 **절대 무검토로 덮어쓰지 마세요.** 할인 백엔드 코드를 먼저 비교·병합하고 기존 기능 테스트 후 재배포하세요.
- 시연 할인 정보 3건은 실존 혜택이 아닌 가상 데이터입니다.
- 정식 서비스용 인증 체계는 아직 갖춰지지 않았습니다. 실제 개인정보/결제정보를 저장하지 마세요.
- GitHub 업로드 후 `README.md`와 `docs/SETUP.md`를 참고하세요.
