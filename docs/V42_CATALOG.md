# v4.2 할인 카탈로그 확장 및 서비스명 매칭

2026-11-27 공개 공식 사이트 검색/조회 기준. 가격은 결제 화면에서 확인해야 하며, 지역·자격·기간 미확인 항목은 needs_review로 보류한다. 기존 21건의 상태, 가격 및 검증일은 바꾸지 않는다. 새 정보는 대부분 안내용이며 연간 가격 3건만 명시적 기능 및 선결제 동의 후 최적화 후보로 추가한다. 기존 할인 정책과 30일 만료 가드 유지.

배포: v4.1 기준 패치 적용, `pbcopy < backend/DiscountCatalogV42.gs`로 새 Apps Script 파일 추가, 저장 후 `appendDiscountCatalogV42` 수동 1회 실행. 기존 DB 데이터 수정 없음, Apps Script 웹앱 재배포 불필요. 그 후 GitHub push/Netlify 배포. 새 할인 행과 JS 스냅샷 일치 필수. 이미 추가한 행은 변경하지 않으며 불일치 시 쓰기 중지.

서비스명은 입력 원문을 유지하고 공유 별칭 사전으로 매칭. 자동완성은 선택 사항이며 알 수 없는 이름은 정확하게 일치할 때만 매칭. YouTube Music, PC Game Pass와 Xbox Game Pass, ChatGPT와 OpenAI API 등 다른 상품은 분리. 광범위한 접두사 추측은 사용하지 않음. Apple One, TVING/Wavve 등 명시적으로 연관된 정보성 혜택도 매칭하되 관련 서비스의 자동 절감액은 산정하지 않음. 신규 공식 페이지 검증일은 공개 자료 조사일이며 로그인 후 결제 페이지 확인은 별도.

## 신규 공식 출처 후보

| 상태 | 서비스 | 혜택 | 내용 | 공식 출처 |
|---|---|---|---|---|
| approved | Disney+ | Disney+ 스탠다드 연간 이용권 | 연 99,000원 | https://www.disneyplus.com/ko-kr?cid=DSS-Search-Google-15163668928- |
| approved | Disney+ | Disney+ 프리미엄 연간 이용권 | 연 139,000원 | https://www.disneyplus.com/ko-kr?cid=DSS-Search-Google-15163668928- |
| needs_review | Disney+ | Disney+ · TVING 스탠다드 번들 | 월 18,000원 안내 | https://www.disneyplus.com/ko-kr/browse/entity-a4a06e0c-c4d8-4b34-a55e-a28c57ecc429 |
| needs_review | Disney+ | Disney+ · TVING · Wavve 스탠다드 번들 | 월 21,500원 안내 | https://www.disneyplus.com/ko-kr/browse/entity-a4a06e0c-c4d8-4b34-a55e-a28c57ecc429 |
| needs_review | TVING | TVING 연간 이용권 | 연간 이용권 혜택 안내 | https://mkt.tving.com/annual/index.html |
| needs_review | 밀리의 서재 | 밀리의 서재 연 정기구독 | 연간 결제 상품 제공 | https://www.millie.co.kr/v4/product?nav_hidden=y |
| approved | 리디셀렉트 | 리디셀렉트 첫 구독 포인트백 | 첫 구독 혜택 100% 포인트백 안내 | https://ridihelp.ridibooks.com/support/solutions/articles/154000238644 |
| needs_review | 지니뮤직 | 지니 첫 달 할인 | 첫 달 110원 안내 | https://pay.genie.co.kr/product/productSub/popular |
| needs_review | 지니뮤직 | 지니뮤직 KB Pay 결제 혜택 | KB Pay 신규 고객 첫 결제 1,000P 추가 적립 안내 | https://pay.genie.co.kr/product/kbpay |
| approved | 지니뮤직 | 지니 틴틴 청소년 요금제 | 월 3,960원 안내 | https://pay.genie.co.kr/product/f_Product_Main |
| approved | Notion | Notion 교육 플러스 | 자격 충족 시 무료 | https://www.notion.com/ko/help/notion-for-education?nxtPslug=notion-for-education |
| approved | Notion | Notion 승인 학생 단체 플러스 | 승인 단체 무료 업그레이드 | https://www.notion.com/ko/help/notion-for-education?nxtPslug=notion-for-education |
| approved | Adobe Creative Cloud | Adobe 학생·교사 연간 약정 월별 결제 | 첫해 교육 할인 제공 | https://www.adobe.com/kr/education/students.html |
| approved | Adobe Creative Cloud | Adobe 학생·교사 연간 선결제 | 첫해 교육 할인 연간 선결제 제공 | https://www.adobe.com/kr/offer-terms/ste-special-offer.html |
| approved | Microsoft 365 | Microsoft 365 Personal 연간 결제 | 월간 대비 연간 결제 선택 가능 | https://www.microsoft.com/ko-kr/microsoft-365/buy/compare-all-microsoft-365-products |
| approved | Microsoft 365 | Microsoft 365 Family 연간 결제 | 가족 요금제 연간 결제 가능 | https://www.microsoft.com/ko-kr/microsoft-365/buy/compare-all-microsoft-365-products |
| approved | Microsoft 365 | Office 365 A1 교육용 | 자격 충족 시 웹 앱 무료 | https://www.microsoft.com/ko-kr/education/products/office?lc=1042&ms.officeurl=getoffice365 |
| approved | Canva | 대학용 Canva | 학교에서 제공하면 프리미엄 기능 이용 가능 | https://www.canva.com/ko_kr/education/students/ |
| approved | Canva | 초중고 교육용 Canva | 대상 교사·학생 무료 | https://www.canva.com/ko_kr/help/about-canva-for-education/ |
| approved | Figma | Figma 교육 플랜 | 학생 및 교육자 무료 이용 | https://help.figma.com/hc/en-us/articles/360041061214-Figma-for-Education |
| approved | GitHub Copilot | GitHub Copilot Student | 인증 학생 무료 | https://docs.github.com/en/copilot/get-started/plans |
| approved | GitHub Copilot | GitHub Copilot Pro 교사·OSS 혜택 | 자격 있는 교사·오픈소스 관리자 무료 | https://docs.github.com/en/billing/concepts/product-billing/github-copilot-licenses |
| approved | JetBrains | JetBrains 학생·교사 팩 | 교육용 라이선스 무료 | https://sales.jetbrains.com/hc/en-gb/articles/207241195-Do-you-offer-free-educational-licenses-for-students-and-teachers/ |
| approved | JetBrains | JetBrains 졸업 할인 | 개인 구독 40% 할인 안내 | https://sales.jetbrains.com/hc/en-gb/articles/207241195-Do-you-offer-free-educational-licenses-for-students-and-teachers/ |
| approved | Autodesk | Autodesk Education | 대상 학생 1년 무료 | https://www.autodesk.com/support/account/education/students-educators/overview?opt_id=undefined |
| approved | Perplexity | Perplexity Education Pro | 인증 학생·교육자 할인 | https://www.perplexity.ai/help-center/en/articles/12590157-what-is-education-pro |
| approved | Claude | Claude Pro 연간 결제 | 미국 달러 표시 기준 월 $20 / 연 $200 | https://support.claude.com/en/articles/11049762-choose-a-claude-plan |
| needs_review | Google AI Pro | Google One 학생 혜택 | 학생 대상 AI 요금제 체험 또는 할인 안내 | https://support.google.com/googleone/answer/17422238?hl=ko |
| needs_review | Google AI Pro | Google AI Pro · YouTube 학생 결합 | 학생 결합 할인 안내 | https://one.google.com/offer/specialoffer?hl=ko-KR |
| approved | Google Workspace | Education Fundamentals | 자격 기관에 무상 제공 | https://edu.google.com/workspace-for-education/editions/overview/ |
| approved | ChatGPT | ChatGPT Go 저가형 요금제 | Plus보다 저렴한 하위 플랜 | https://help.openai.com/ko-kr/articles/11989085 |
| needs_review | ChatGPT | ChatGPT Plus 프로모션 | 계정별 할인 또는 체험 혜택 가능 | https://help.openai.com/ko-kr/articles/10492689-chatgpt-plus-promotions-and-referrals |
| needs_review | Dropbox | Dropbox Plus 연간 결제 | 연간 결제 옵션 제공 | https://www.dropbox.com/plans |
| approved | Todoist | Todoist Pro 연간 결제 | 연 $60 안내, 월별 청구 대비 약 30% 할인 | https://www.todoist.com/help/account-and-billing/billing/set-up-a-todoist-pro-subscription-PLxdCDaH9 |
| approved | Quizlet | Quizlet Plus 연간 결제 | 연간 결제 할인 옵션 | https://quizlet.com/upgrade?source=tabs |
| approved | Quizlet | Quizlet Plus 가족 플랜 | 연간 가족 공유 최대 5계정 | https://quizlet.com/upgrade?source=tabs |
| approved | 1Password | 1Password 신규 연간 구독 할인 | 첫해 연간 결제 프로모션 안내 | https://1password.com/pricing/personal |
| approved | Overleaf | Overleaf 학술 그룹 할인 | 대학 소속 그룹 대상 40% 할인 안내 | https://www.overleaf.com/user/subscription/plans |
| approved | Nintendo Switch Online | Nintendo Switch Online 개인 연간 이용권 | 월 5,900원 / 연 24,900원 | https://www.nintendo.co.kr/support/switch/nintendo_switch_online/03.html |
| approved | Nintendo Switch Online | Nintendo Switch Online 패밀리 이용권 | 연 47,900원 | https://www.nintendo.co.kr/support/switch/nintendo_switch_online/03.html |
| needs_review | PlayStation Plus | PlayStation Plus 장기 구독 | 1·3·12개월 옵션 제공 | https://www.playstation.com/ko-kr/ps-plus/ |
| approved | YouTube Premium | SKT 베스트 109 유튜브 결합 | 대상 요금제에서 월 1,000원, 2026-12-31까지 가입 시 0원 안내 | https://m.tworld.co.kr/product/callplan?prod_id=NA00009801 |
| approved | YouTube Premium | SKT 베스트 Max 유튜브·OTT 결합 | 대상 요금제 월 1,000원부터 안내 | https://m.tworld.co.kr/product/callplan?prod_id=NA00009814 |
| needs_review | 밀리의 서재 | KT 구독 할인 | 월 2,000원 할인 안내 | https://m.product.kt.com/static/prodetail/1486/mobile/m_htmlUploadType_20240625161419.html |
| approved | 유독 | 유독 VIP콕 구독 할인 | 대상 구독 월 4,000원 할인 안내 | https://www.lguplus.com/pogg/evet?detailSeq=58 |
| needs_review | YouTube Premium | 유독 블랙프라이데이 유튜브 할인 | 대상 신규 가입 다음 달부터 2개월 50% 할인 안내 | https://news.lguplus.com/23447 |
| approved | 멜론 | 멜론 할인 특가 이용권 | 가입 이력별 할인 특가 제공 | https://www.melon.com/commerce/pamphlet/web/sale_listPromo1View.htm |
| needs_review | 멜론 | 멜론 무제한 듣기 특가 | 대상 고객 최대 3개월 각 100원 안내 | https://www.melon.com/buy/event/tmk/index.htm?tmId=TM000391 |
| needs_review | FLO | FLO 최초 가입 할인 | 첫 달 100원 안내 | https://apps.apple.com/kr/app/flo-%ED%94%8C%EB%A1%9C/id1129048043 |
| needs_review | FLO | FLO SKT 고객 할인 | 최대 6개월 30% 할인 안내 | https://apps.apple.com/kr/app/flo-%ED%94%8C%EB%A1%9C/id1129048043 |
| approved | 벅스 | 벅스 PAYCO 적립 | 정상가 결제 시 매월 적립 안내 | https://music.bugs.co.kr/pay/public |
| approved | TVING | TVING · Wavve 더블 이용권 | 두 OTT 결합 상품 제공 | https://mkt.tving.com/2025twdouble/index.html |
