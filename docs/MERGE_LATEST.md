# 기존 운영 배포와 병합 시 주의

현재 저장소는 사용자가 제공한 `subscriptionnote-main.zip`을 기준으로 개선한 버전입니다. 기존 운영 Netlify 사이트의 최신 소스와 동일함을 보장할 수 없습니다.

- 기존 Netlify는 유지하고 별도 테스트 Netlify 사이트에 이 코드를 먼저 배포하세요.
- 기존 Apps Script에서 `Code.gs`를 무조건 덮어쓰지 마세요. 운영 중인 메일 발신 별칭 및 시트 설정이 달라질 수 있습니다.
- Apps Script/Sheets의 실제 운영 데이터는 GitHub에 포함하지 않았습니다.
- 조교는 README 절차에 따라 **새 테스트 DB**로 재현할 수 있습니다.
