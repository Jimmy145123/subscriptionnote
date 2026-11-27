// One-time append only; do not change existing approvals or verification dates.
function appendDiscountCatalogV42() {
  var data = [
  [
    "catalog-v42-disney-standard-year",
    "Disney+",
    "Disney+ 스탠다드 연간 이용권",
    "연 99,000원",
    "스탠다드 연간 정상 요금. 월 결제에서 전환할 때 결제 경로, 잔여기간, 환불 및 선결제 조건을 확인하세요.",
    "https://www.disneyplus.com/ko-kr?cid=DSS-Search-Google-15163668928-",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-disney-premium-year",
    "Disney+",
    "Disney+ 프리미엄 연간 이용권",
    "연 139,000원",
    "프리미엄 연간 정상 요금. 동일 등급 유지, 선결제 및 중복 결제 방지 확인.",
    "https://www.disneyplus.com/ko-kr?cid=DSS-Search-Google-15163668928-",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-disney-tving",
    "Disney+",
    "Disney+ · TVING 스탠다드 번들",
    "월 18,000원 안내",
    "두 서비스 모두 스탠다드. 공식 검색 자료에 표시된 가격으로 현재 가입 화면 재확인 필요. 기존 결제 중복 주의.",
    "https://www.disneyplus.com/ko-kr/browse/entity-a4a06e0c-c4d8-4b34-a55e-a28c57ecc429",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-disney-tving-wavve",
    "Disney+",
    "Disney+ · TVING · Wavve 스탠다드 번들",
    "월 21,500원 안내",
    "3개 서비스 스탠다드 결합. 최신 가입 화면의 가격과 각 계정 활성화 조건 재확인 필요.",
    "https://www.disneyplus.com/ko-kr/browse/entity-a4a06e0c-c4d8-4b34-a55e-a28c57ecc429",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-tving-year",
    "TVING",
    "TVING 연간 이용권",
    "연간 이용권 혜택 안내",
    "공식 페이지에 연간 이용권이 안내되지만 등급별 현재 금액은 가입 화면에서 확인 필요. 선결제 조건 확인.",
    "https://mkt.tving.com/annual/index.html",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-millie-year",
    "밀리의 서재",
    "밀리의 서재 연 정기구독",
    "연간 결제 상품 제공",
    "전자책과 종이책 상품을 구분하고 현재 가입 금액 및 해지 조건 확인. 과거 프로모션 가격은 사용하지 않음.",
    "https://www.millie.co.kr/v4/product?nav_hidden=y",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-ridi-first",
    "리디셀렉트",
    "리디셀렉트 첫 구독 포인트백",
    "첫 구독 혜택 100% 포인트백 안내",
    "첫 구독 대상. 포인트는 리디 작품 구매·대여에 사용하며 첫 유료 구독 기간 내 사용. 현금 할인 아님.",
    "https://ridihelp.ridibooks.com/support/solutions/articles/154000238644",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-genie-first",
    "지니뮤직",
    "지니 첫 달 할인",
    "첫 달 110원 안내",
    "공식 구매 화면에서 해당 대상 이용권과 가입 자격 확인. 이후 정상가 결제.",
    "https://pay.genie.co.kr/product/productSub/popular",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-genie-kb",
    "지니뮤직",
    "지니뮤직 KB Pay 결제 혜택",
    "KB Pay 신규 고객 첫 결제 1,000P 추가 적립 안내",
    "KB Pay 대상 신규 고객 및 지정 이용권. 결제수단 변경 시 혜택 중단 가능. 현행 이벤트 기간 확인.",
    "https://pay.genie.co.kr/product/kbpay",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-genie-teen",
    "지니뮤직",
    "지니 틴틴 청소년 요금제",
    "월 3,960원 안내",
    "만 14~18세 해당 상품 가입 대상, 만 19세부터 정상가 전환. 현재 가입 화면 확인.",
    "https://pay.genie.co.kr/product/f_Product_Main",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-notion-education",
    "Notion",
    "Notion 교육 플러스",
    "자격 충족 시 무료",
    "WHED 등록 교육기관 이메일, 1인 워크스페이스. AI 유료 기능 및 팀 워크스페이스는 별도 확인.",
    "https://www.notion.com/ko/help/notion-for-education?nxtPslug=notion-for-education",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-notion-org",
    "Notion",
    "Notion 승인 학생 단체 플러스",
    "승인 단체 무료 업그레이드",
    "학생 단체 심사 및 승인 필요. 개인 워크스페이스와 조건이 다름.",
    "https://www.notion.com/ko/help/notion-for-education?nxtPslug=notion-for-education",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-adobe-edu-month",
    "Adobe Creative Cloud",
    "Adobe 학생·교사 연간 약정 월별 결제",
    "첫해 교육 할인 제공",
    "공식 페이지별 할인 가격이 상이하므로 현재 결제 화면 확인. 연간 약정, 첫해 이후 갱신가와 중도 해지 비용 확인.",
    "https://www.adobe.com/kr/education/students.html",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-adobe-edu-year",
    "Adobe Creative Cloud",
    "Adobe 학생·교사 연간 선결제",
    "첫해 교육 할인 연간 선결제 제공",
    "공식 페이지별 가격 상이. 자격 확인, 첫해 이후 요금, 환불 조건 확인.",
    "https://www.adobe.com/kr/offer-terms/ste-special-offer.html",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-ms-personal-annual",
    "Microsoft 365",
    "Microsoft 365 Personal 연간 결제",
    "월간 대비 연간 결제 선택 가능",
    "동일 Personal 등급, 최신 한국 결제 금액 및 갱신가 확인.",
    "https://www.microsoft.com/ko-kr/microsoft-365/buy/compare-all-microsoft-365-products",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-ms-family-annual",
    "Microsoft 365",
    "Microsoft 365 Family 연간 결제",
    "가족 요금제 연간 결제 가능",
    "최대 6인, 개인별 저장공간 및 AI 기능 공유 범위 확인. 한국 결제 화면 확인.",
    "https://www.microsoft.com/ko-kr/microsoft-365/buy/compare-all-microsoft-365-products",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-ms-a1",
    "Microsoft 365",
    "Office 365 A1 교육용",
    "자격 충족 시 웹 앱 무료",
    "학교의 교육 자격 및 학교 계정 필요. 설치형 데스크톱 Office 및 개인 저장공간과 동일하지 않음.",
    "https://www.microsoft.com/ko-kr/education/products/office?lc=1042&ms.officeurl=getoffice365",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-canva-school",
    "Canva",
    "대학용 Canva",
    "학교에서 제공하면 프리미엄 기능 이용 가능",
    "학교가 대학용 Canva 라이선스를 제공하는 경우. 일반 대학생에게 자동 제공되는 무료 Pro가 아님.",
    "https://www.canva.com/ko_kr/education/students/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-canva-k12",
    "Canva",
    "초중고 교육용 Canva",
    "대상 교사·학생 무료",
    "초중고 대상, 교육자 초대 또는 확인 필요. 대학생 개인은 대상 아님.",
    "https://www.canva.com/ko_kr/help/about-canva-for-education/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-figma-edu",
    "Figma",
    "Figma 교육 플랜",
    "학생 및 교육자 무료 이용",
    "교육 자격 검증 및 교육 팀 생성. 상업용 프로젝트 및 팀 요금 조건 확인.",
    "https://help.figma.com/hc/en-us/articles/360041061214-Figma-for-Education",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-copilot-student",
    "GitHub Copilot",
    "GitHub Copilot Student",
    "인증 학생 무료",
    "GitHub Education 인증, AI 크레딧과 사용량 제한 확인. 유료 Pro와 완전 동일하다고 가정하지 않음.",
    "https://docs.github.com/en/copilot/get-started/plans",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-copilot-teacher",
    "GitHub Copilot",
    "GitHub Copilot Pro 교사·OSS 혜택",
    "자격 있는 교사·오픈소스 관리자 무료",
    "GitHub의 교사 인증 또는 인기 공개 프로젝트 관리자 자격 필요.",
    "https://docs.github.com/en/billing/concepts/product-billing/github-copilot-licenses",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-jetbrains-edu",
    "JetBrains",
    "JetBrains 학생·교사 팩",
    "교육용 라이선스 무료",
    "인증 교육기관 학생·교사, 교육 목적만 가능. 상업적 사용 금지.",
    "https://sales.jetbrains.com/hc/en-gb/articles/207241195-Do-you-offer-free-educational-licenses-for-students-and-teachers/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-jetbrains-grad",
    "JetBrains",
    "JetBrains 졸업 할인",
    "개인 구독 40% 할인 안내",
    "졸업 대상 학생, 적용 기간 및 대상 제품 확인.",
    "https://sales.jetbrains.com/hc/en-gb/articles/207241195-Do-you-offer-free-educational-licenses-for-students-and-teachers/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-autodesk-edu",
    "Autodesk",
    "Autodesk Education",
    "대상 학생 1년 무료",
    "교육 목적으로만 사용, 자격 검증 및 갱신 필요. 상업용 라이선스 대체 불가.",
    "https://www.autodesk.com/support/account/education/students-educators/overview?opt_id=undefined",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-perplexity-edu",
    "Perplexity",
    "Perplexity Education Pro",
    "인증 학생·교육자 할인",
    "SheerID 인증 및 지역별 적용 가격 확인. 계정의 실제 결제 화면 확인.",
    "https://www.perplexity.ai/help-center/en/articles/12590157-what-is-education-pro",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-claude-year",
    "Claude",
    "Claude Pro 연간 결제",
    "미국 달러 표시 기준 월 $20 / 연 $200",
    "연간 선결제 할인. 한국 실제 청구통화, 세금, 환율 및 취소 조건 확인.",
    "https://support.claude.com/en/articles/11049762-choose-a-claude-plan",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-google-ai-edu",
    "Google AI Pro",
    "Google One 학생 혜택",
    "학생 대상 AI 요금제 체험 또는 할인 안내",
    "지원 지역 고등교육기관 재학생, 계정별 대상 플랜과 기간 및 전환 요금 확인. 한국 계정 실제 혜택 확인.",
    "https://support.google.com/googleone/answer/17422238?hl=ko",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-google-ai-bundle",
    "Google AI Pro",
    "Google AI Pro · YouTube 학생 결합",
    "학생 결합 할인 안내",
    "지원 국가 및 계정별 자격, 결합 대상 YouTube 등급과 가격 확인 필요.",
    "https://one.google.com/offer/specialoffer?hl=ko-KR",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-google-workspace-edu",
    "Google Workspace",
    "Education Fundamentals",
    "자격 기관에 무상 제공",
    "학교에서 제공한 교육 계정, 관리자 설정과 저장 용량 제한 확인. 개인 유료 구독과 동일하지 않음.",
    "https://edu.google.com/workspace-for-education/editions/overview/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-chatgpt-go",
    "ChatGPT",
    "ChatGPT Go 저가형 요금제",
    "Plus보다 저렴한 하위 플랜",
    "모델·도구·사용량 차이 및 지역별 가격 확인. 개인 Go/Plus/Pro 연간 선결제 없음.",
    "https://help.openai.com/ko-kr/articles/11989085",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-chatgpt-plus-promo",
    "ChatGPT",
    "ChatGPT Plus 프로모션",
    "계정별 할인 또는 체험 혜택 가능",
    "프로모션 코드, 가입 이력, 지역, 결제수단 조건 확인. 보편 할인 아님.",
    "https://help.openai.com/ko-kr/articles/10492689-chatgpt-plus-promotions-and-referrals",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-dropbox-year",
    "Dropbox",
    "Dropbox Plus 연간 결제",
    "연간 결제 옵션 제공",
    "동일 용량 및 플랜의 지역별 최종 가격 확인.",
    "https://www.dropbox.com/plans",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-todoist-year",
    "Todoist",
    "Todoist Pro 연간 결제",
    "연 $60 안내, 월별 청구 대비 약 30% 할인",
    "연간 선결제, 지역별 세금 및 청구 통화 확인.",
    "https://www.todoist.com/help/account-and-billing/billing/set-up-a-todoist-pro-subscription-PLxdCDaH9",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-quizlet-year",
    "Quizlet",
    "Quizlet Plus 연간 결제",
    "연간 결제 할인 옵션",
    "대상 플랜, 지역 가격과 갱신 조건 확인.",
    "https://quizlet.com/upgrade?source=tabs",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-quizlet-family",
    "Quizlet",
    "Quizlet Plus 가족 플랜",
    "연간 가족 공유 최대 5계정",
    "플랜 관리자 포함 최대 5명. 지역 및 가족 플랜 요금 확인.",
    "https://quizlet.com/upgrade?source=tabs",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-1password-intro",
    "1Password",
    "1Password 신규 연간 구독 할인",
    "첫해 연간 결제 프로모션 안내",
    "직접 가입한 신규 고객, 첫해 한정, 갱신 정가 및 지역 가격 확인.",
    "https://1password.com/pricing/personal",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-overleaf-academic",
    "Overleaf",
    "Overleaf 학술 그룹 할인",
    "대학 소속 그룹 대상 40% 할인 안내",
    "학위 수여 기관의 그룹 상품에 적용. 개인 학생 할인으로 오해하지 않도록 실제 플랜 확인.",
    "https://www.overleaf.com/user/subscription/plans",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-nintendo-year",
    "Nintendo Switch Online",
    "Nintendo Switch Online 개인 연간 이용권",
    "월 5,900원 / 연 24,900원",
    "기본 개인 플랜(추가팩 제외). 성인 구매 계정, 잔여기간 및 선결제 확인.",
    "https://www.nintendo.co.kr/support/switch/nintendo_switch_online/03.html",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-nintendo-family",
    "Nintendo Switch Online",
    "Nintendo Switch Online 패밀리 이용권",
    "연 47,900원",
    "가족 그룹 이용, 기본 플랜. 기존 개인 이용권 잔여기간과 합산되지 않음. 개인 비용 절감액 자동 산정 제외.",
    "https://www.nintendo.co.kr/support/switch/nintendo_switch_online/03.html",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-psplus-year",
    "PlayStation Plus",
    "PlayStation Plus 장기 구독",
    "1·3·12개월 옵션 제공",
    "같은 멤버십 등급 기준 기간별 최신 가격 확인.",
    "https://www.playstation.com/ko-kr/ps-plus/",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-skt-youtube",
    "YouTube Premium",
    "SKT 베스트 109 유튜브 결합",
    "대상 요금제에서 월 1,000원, 2026-12-31까지 가입 시 0원 안내",
    "베스트 109 대상. T우주 상품 가입 필요. 통신요금 별도, 요금 인상 시 추가 부담 가능.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009801",
    "2026-12-31",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-skt-youtube-ott",
    "YouTube Premium",
    "SKT 베스트 Max 유튜브·OTT 결합",
    "대상 요금제 월 1,000원부터 안내",
    "베스트 Max 대상, T우주 추가 상품에 따라 비용 상이. 통신요금 별도.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009814",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-kt-millie",
    "밀리의 서재",
    "KT 구독 할인",
    "월 2,000원 할인 안내",
    "KT 개인 명의 5G/LTE 이용자 대상. 안내 페이지가 오래되어 신규 가입 및 실제 현재 가격 재확인 필요.",
    "https://m.product.kt.com/static/prodetail/1486/mobile/m_htmlUploadType_20240625161419.html",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-uplus-vip",
    "유독",
    "유독 VIP콕 구독 할인",
    "대상 구독 월 4,000원 할인 안내",
    "U+ VIP/VVIP, VIP콕 선택, 대상 상품 및 월별 자격 확인. 구독별 중복 할인 아님.",
    "https://www.lguplus.com/pogg/evet?detailSeq=58",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-uplus-youtube-bf",
    "YouTube Premium",
    "유독 블랙프라이데이 유튜브 할인",
    "대상 신규 가입 다음 달부터 2개월 50% 할인 안내",
    "공식 뉴스룸 안내. 대상 상품·가입 기간 확인 전 공개 보류.",
    "https://news.lguplus.com/23447",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-melon-special",
    "멜론",
    "멜론 할인 특가 이용권",
    "가입 이력별 할인 특가 제공",
    "이용 이력과 계정에 따라 할인 대상과 약정 기간이 달라짐. 현재 구매 화면에서 가격·갱신 조건 확인.",
    "https://www.melon.com/commerce/pamphlet/web/sale_listPromo1View.htm",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-melon-100",
    "멜론",
    "멜론 무제한 듣기 특가",
    "대상 고객 최대 3개월 각 100원 안내",
    "현재 상품이 없는 본인인증 계정, 1회 한정. 이벤트 종료 및 현재 참여 가능 여부 확인 필요.",
    "https://www.melon.com/buy/event/tmk/index.htm?tmId=TM000391",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-flo-first",
    "FLO",
    "FLO 최초 가입 할인",
    "첫 달 100원 안내",
    "한국 앱스토어 개발사 설명 기준. 실제 구매 상품, 대상 및 종료일 확인 필요.",
    "https://apps.apple.com/kr/app/flo-%ED%94%8C%EB%A1%9C/id1129048043",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-flo-skt",
    "FLO",
    "FLO SKT 고객 할인",
    "최대 6개월 30% 할인 안내",
    "한국 앱스토어 개발사 설명 기준. 대상 SKT 요금제, 결제 경로 및 현재 적용 여부 확인 필요.",
    "https://apps.apple.com/kr/app/flo-%ED%94%8C%EB%A1%9C/id1129048043",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v42-bugs-payco",
    "벅스",
    "벅스 PAYCO 적립",
    "정상가 결제 시 매월 적립 안내",
    "대상 이용권 및 적립률·계정 조건 확인. 현금 구독료 할인과 구분.",
    "https://music.bugs.co.kr/pay/public",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v42-tving-wavve",
    "TVING",
    "TVING · Wavve 더블 이용권",
    "두 OTT 결합 상품 제공",
    "공식 상품 페이지에서 현재 등급별 가격 확인. Wavve 계정 연동 필요, 두 서비스 기존 결제 중복 주의.",
    "https://mkt.tving.com/2025twdouble/index.html",
    "",
    "2026-11-27",
    "approved"
  ]
];
  var headers = ["id", "serviceName", "title", "benefit", "conditions", "sourceUrl", "validUntil", "verifiedAt", "status"];
  var lock=LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var db=SpreadsheetApp.openByUrl(SUB_NOTE_SHEET_URL), sheet=db.getSheetByName('discount_offers');
    if(!sheet)throw new Error('discount_offers missing');
    checkHeaders_(sheet,headers);
    var last=sheet.getLastRow(), rows=last>1?sheet.getRange(2,1,last-1,9).getValues():[];
    var existing=Object.create(null), additions=[];
    rows.forEach(function(r){var id=String(r[0]||'');if(!id)return;if(existing[id])throw new Error('Duplicate existing ID: '+id);existing[id]=r;});
    data.forEach(function(r){
      if(!existing[r[0]]){additions.push(r);return;}
      var prior=existing[r[0]].map(function(v,i){return (i===6||i===7)?snDiscountDate_(v):String(v||'');});
      if(prior.some(function(v,i){return v!==r[i];}))throw new Error('Existing row changed, refusing overwrite: '+r[0]);
    });
    if(additions.length){if(last+additions.length>sheet.getMaxRows())sheet.insertRowsAfter(sheet.getMaxRows(),last+additions.length-sheet.getMaxRows());sheet.getRange(last+1,1,additions.length,9).setValues(additions);SpreadsheetApp.flush();}
    Logger.log('v4.2 할인 후보 추가: '+additions.length+'건, 이미 일치: '+(data.length-additions.length)+'건. 기존 데이터 유지.');
  } finally {lock.releaseLock();}
}
