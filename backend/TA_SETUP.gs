/**
 * Optional, TA-facing one-time setup for a NEW, independent Apps Script project.
 * Create a fresh Google Sheets workbook and matching table headers for this demo.
 * Run once manually AFTER pasting backend/Code.gs into the same Apps Script project.
 *
 * SAFETY: This function refuses to run when SUB_NOTE_SHEET_URL is already configured.
 * It never edits the original student's production Google Sheet.
 * WARNING: Run only in your newly created demo Apps Script project.
 */
function setupNewTaDemoWorkbook() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SUB_NOTE_SHEET_URL')) {
    throw new Error('SUB_NOTE_SHEET_URL already exists. Refusing to replace an existing database.');
  }
  var ss = SpreadsheetApp.create('SubscriptionNote TA Demo - ' + new Date().toISOString().slice(0, 10));
  var firstSheet = ss.getSheets()[0];
  firstSheet.setName('subscriptions');

  function init(sheet, headers) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  init(firstSheet, SUB_COLS);
  init(ss.insertSheet('visitors'), VISITOR_COLS);
  init(ss.insertSheet('reminder_settings'), REMINDER_SETTINGS_COLS);
  init(ss.insertSheet('reminder_log'), REMINDER_LOG_COLS);
  init(ss.insertSheet('tab_final'), ['id', 'email', 'advice']);

  props.setProperty('SUB_NOTE_SHEET_URL', ss.getUrl());
  // Global var in Code.gs was initialized before this function was invoked.
  SUB_NOTE_SHEET_URL = ss.getUrl();
  snSetupDiscountDemoSheets();
  seedVerifiedOfficialOffersForTa_(ss);
  Logger.log('DEMO SPREADSHEET: ' + ss.getUrl());
  Logger.log('121 historical catalog rows seeded (80 approved, 41 review); current freshness and source checks still apply.');
  Logger.log('Mail features additionally require a verified SUB_NOTE_SENDER_ALIAS and trigger.');
  return ss.getUrl();
}

/** Adds confirmed-offer snapshots to ONLY a newly created TA workbook. */
function seedVerifiedOfficialOffersForTa_(ss) {
  var s = ss.getSheetByName('discount_offers');
  if (!s) throw new Error('discount_offers missing');
  var existing = s.getLastRow();
  if (existing > 1) {
    var ids = s.getRange(2,1,existing-1,1).getValues().map(function(row){return String(row[0]);});
    if (ids.join(',') !== 'demo-melon,demo-youtube,demo-chatgpt') {
      throw new Error('Existing discount data is not the initial demo data. Refusing to overwrite.');
    }
    s.getRange(2,1,existing-1,9).clearContent();
  }
  // Generated from js/verified-offers.js. Dates and approval statuses are preserved.
  var rows = [
    ["verified-spotify-student","Spotify","Spotify Premium 학생 요금제","개인 11,990원 → 학생 6,600원/월","승인 대학 재학·18세 이상·SheerID 인증. 최대 4년 사용, 매년 재인증 필요. 무료 체험은 이전 체험 이력에 따라 제외될 수 있음.","https://www.spotify.com/kr-ko/student/","","2026-11-21","approved"],
    ["verified-spotify-basic","Spotify","Spotify Premium 베이직 전환","개인 11,990원 → 베이직 8,690원/월","음악 다운로드·오프라인 감상 기능이 빠지는 등 일부 기능이 달라집니다. 현재 이용권 변경 가능 여부 확인.","https://www.spotify.com/kr-ko/premium/","","2026-11-21","approved"],
    ["verified-spotify-duo","Spotify","Spotify Premium 듀오 요금제","같은 주소에 거주하는 2인: 개인 2개 합계 23,980원 → 듀오 17,985원/월","같은 주소에 거주하는 두 사람용. 개인별 총 구독 지출과 분담 방식 확인 필요. 한 사람 기준 절감액은 자동 산정하지 않습니다.","https://support.spotify.com/kr-ko/article/duo-plan/","","2026-11-21","approved"],
    ["verified-spotify-new-trial","Spotify","Spotify Premium 개인 신규 3개월 무료","대상 신규 가입자에 한해 3개월 0원, 이후 월 11,990원","일반적인 기존 유료 가입자는 적용되지 않을 수 있습니다. 프로모션은 2026-12-31 종료 예정. 가입 화면 자격 확인 필수.","https://www.spotify.com/kr-ko/premium/","2026-12-31","2026-11-21","needs_review"],
    ["verified-youtube-lite","유튜브 프리미엄","YouTube Premium Lite 전환","Premium 14,900원 → Lite 8,500원/월 (웹·Android 기준)","음악 콘텐츠·Shorts 등에서 Premium과 기능 범위가 다릅니다. iOS 결제 가격이 다를 수 있습니다. 동일 상품이 아닙니다.","https://blog.youtube/intl/ko-kr/news-and-events/yt-premium-lite-kr/","","2026-11-21","approved"],
    ["verified-netflix-ads","넷플릭스","Netflix 광고형 스탠다드 전환","스탠다드 13,500원 → 광고형 스탠다드 7,000원/월","광고 포함, 일부 콘텐츠·기기 제한. 기존 요금제와 혜택이 다르며 변경 경로·결제 파트너 조건 확인 필요.","https://help.netflix.com/ko/node/22","","2026-11-21","needs_review"],
    ["verified-naverplus-annual","네이버플러스","네이버플러스 연간 결제 전환","월 4,900원 → 연 46,800원 (월 환산 3,900원)","1년 치 선결제, 연간 해지·환불 조건 확인. 일부 결제수단 이용자는 전환 불가능.","https://help.naver.com/service/23168/contents/22358?osType=COMMONOS","","2026-11-21","approved"],
    ["verified-naverplus-netflix","넷플릭스","네이버플러스에서 Netflix 광고형 스탠다드 이용","네이버플러스 멤버십 디지털 콘텐츠 1종으로 선택 시 추가 요금 0원","네이버플러스 멤버십 비용은 별도. 4종 중 한 개만 선택 가능. 기존 넷플릭스가 있으면 계정 연결 시 기존 이용권이 중단·변경될 수 있습니다.","https://help.naver.com/service/23168/contents/23884?lang=ko&osType=COMMONOS","","2026-11-21","approved"],
    ["verified-naverplus-spotify","Spotify","네이버플러스에서 Spotify Premium 베이직 이용","네이버플러스 멤버십 디지털 콘텐츠 1종으로 Spotify 베이직 선택 가능","네이버플러스 비용 별도. 다른 디지털 콘텐츠와 중복 선택 불가. Spotify 베이직은 음악 오프라인 다운로드 제외.","https://help.naver.com/service/23168/contents/19902?osType=COMMONOS","","2026-11-21","approved"],
    ["verified-naverplus-gamepass","PC Game Pass","네이버플러스에서 PC Game Pass 이용","네이버플러스 멤버십 디지털 콘텐츠 1종으로 PC Game Pass 선택 가능","네이버플러스 비용 별도. 다른 디지털 콘텐츠와 중복 선택 불가. 기존 Xbox 구독이 활성화된 계정 연동 시 적용 조건 별도 확인.","https://help.naver.com/service/23168/contents/21904?lang=ko&osType=COMMONOS","","2026-11-21","approved"],
    ["verified-naverplus-netflix-standard","넷플릭스","네이버플러스 경유 Netflix 스탠다드","네이버플러스 월 4,900원 + 스탠다드 업그레이드 6,500원 = 합계 11,400원/월","네이버플러스 월간 신규 가입을 가정한 총비용. 연간 이용권이면 기본료 달라짐. 멤버십 콘텐츠로 넷플릭스를 선택해야 하며 해당 회차 다른 콘텐츠를 포기.","https://help.naver.com/service/23168/contents/11779","","2026-11-21","needs_review"],
    ["verified-naverplus-netflix-premium","넷플릭스","네이버플러스 경유 Netflix 프리미엄","네이버플러스 월 4,900원 + 프리미엄 업그레이드 10,000원 = 합계 14,900원/월","네이버플러스 월간 신규 가입 기준 전체 비용. 기존 네이버플러스 회원이라면 추가 요금 다름. 디지털 콘텐츠 1종 선택 제한.","https://help.naver.com/service/23168/contents/11779","","2026-11-21","needs_review"],
    ["verified-uplus-netflix-ads","넷플릭스","LG U+ 유독 Netflix 광고형 스탠다드","일반 월 7,000원 → 유독 월 6,500원","유독 가입 및 계정 연동 필요. 기존 Netflix 직접결제와 중복 청구 여부 확인. 결제 채널·조건 상이.","https://www.lguplus.com/pogg/product/%EB%84%B7%ED%94%8C%EB%A6%AD%EC%8A%A4","","2026-11-21","needs_review"],
    ["verified-uplus-disney-standard","디즈니플러스","LG U+ 유독 Disney+ 스탠다드","정가 9,900원 → 유독 9,405원/월 (5%)","유독에서 새로 가입·연동해야 합니다. 기존 Disney+ 구독과 중복 결제 주의.","https://www.lguplus.com/pogg/product/%EB%94%94%EC%A6%88%EB%8B%88%ED%94%8C%EB%9F%AC%EC%8A%A4-%EC%9B%94%EC%A0%95%EC%95%A1-%EA%B5%AC%EB%8F%85","","2026-11-21","approved"],
    ["verified-uplus-disney-premium","디즈니플러스","LG U+ 유독 Disney+ 프리미엄","정가 13,900원 → 유독 13,205원/월 (5%)","프리미엄 요금제 선택 및 유독 가입·계정 연동 필요. 기존 구독·요금제와 비교.","https://www.lguplus.com/pogg/product/%EB%94%94%EC%A6%88%EB%8B%88%ED%94%8C%EB%9F%AC%EC%8A%A4-%EC%9B%94%EC%A0%95%EC%95%A1-%EA%B5%AC%EB%8F%85","","2026-11-21","approved"],
    ["verified-uplus-tving-ads","티빙","LG U+ 유독 TVING 광고형 스탠다드","정가 5,500원 → 유독 4,950원/월","광고형 스탠다드 상품 기준. 기존 TVING 요금제와 제공 기능이 다를 수 있습니다.","https://www.lguplus.com/pogg/evet?detailSeq=58","","2026-11-21","needs_review"],
    ["verified-uplus-tving-vip","티빙","LG U+ VIP 추가 할인 TVING 광고형","정가 5,500원 → 유독/VIP 혜택 적용 시 월 950원","U+ VVIP/VIP 고객이 해당 월 VIP콕을 유독 할인으로 선택하는 등 적용 조건 충족 필요. 혜택 기간·중복할인 확인.","https://www.lguplus.com/pogg/evet?detailSeq=58","2026-12-31","2026-11-21","needs_review"],
    ["verified-apple-music-family","Apple Music","Apple Music 가족 요금제","월 13,500원으로 가족 최대 6명 이용","Apple Music 가족 요금제, 가족 최대 6명 공유. 가족 공유·초대 필요. 1명 개인 요금제와 단순 비교하면 절감이 아닐 수 있음.","https://www.apple.com/kr/apple-music/","","2026-11-21","approved"],
    ["verified-apple-music-student","Apple Music","Apple Music 학생 구독","학생 할인 요금제 제공 · 정확한 현행 가격은 가입 화면에서 확인","대학 학위 과정 재학생 및 학생 신분 인증 필요. 최대 48개월, 학생 자격 재확인 필요. 가격 공식 페이지 확인 후 절감액 산정.","https://support.apple.com/ko-kr/106008","","2026-11-21","approved"],
    ["verified-apple-one","Apple One","Apple One 결합 요금제","Apple Music·TV+·Arcade·iCloud+ 결합, 월 14,900원부터","이미 여러 Apple 구독을 별도로 이용하는 경우에만 실질적인 절감 가능. 각 현재 요금과 포함 서비스를 비교해야 합니다.","https://www.apple.com/kr/apple-one/","","2026-11-21","approved"],
    ["verified-naver-student-trial","네이버플러스","네이버플러스 스튜던트 신규 혜택","최초 가입 조건에 따라 최대 3개월 무료 체험 가능","국내 대학 재학 인증, 신규 가입 이력 등에 따라 적용 기간 달라짐. 끝난 후 정기 결제 가격과 갱신일 확인.","https://help.naver.com/service/23168/contents/20823?lang=ko&osType=COMMONOS","","2026-11-21","needs_review"],
    ["catalog-v42-disney-standard-year","Disney+","Disney+ 스탠다드 연간 이용권","연 99,000원","스탠다드 연간 정상 요금. 월 결제에서 전환할 때 결제 경로, 잔여기간, 환불 및 선결제 조건을 확인하세요.","https://www.disneyplus.com/ko-kr?cid=DSS-Search-Google-15163668928-","","2026-11-27","approved"],
    ["catalog-v42-disney-premium-year","Disney+","Disney+ 프리미엄 연간 이용권","연 139,000원","프리미엄 연간 정상 요금. 동일 등급 유지, 선결제 및 중복 결제 방지 확인.","https://www.disneyplus.com/ko-kr?cid=DSS-Search-Google-15163668928-","","2026-11-27","approved"],
    ["catalog-v42-disney-tving","Disney+","Disney+ · TVING 스탠다드 번들","월 18,000원 안내","두 서비스 모두 스탠다드. 공식 검색 자료에 표시된 가격으로 현재 가입 화면 재확인 필요. 기존 결제 중복 주의.","https://www.disneyplus.com/ko-kr/browse/entity-a4a06e0c-c4d8-4b34-a55e-a28c57ecc429","","2026-11-27","needs_review"],
    ["catalog-v42-disney-tving-wavve","Disney+","Disney+ · TVING · Wavve 스탠다드 번들","월 21,500원 안내","3개 서비스 스탠다드 결합. 최신 가입 화면의 가격과 각 계정 활성화 조건 재확인 필요.","https://www.disneyplus.com/ko-kr/browse/entity-a4a06e0c-c4d8-4b34-a55e-a28c57ecc429","","2026-11-27","needs_review"],
    ["catalog-v42-tving-year","TVING","TVING 연간 이용권","연간 이용권 혜택 안내","공식 페이지에 연간 이용권이 안내되지만 등급별 현재 금액은 가입 화면에서 확인 필요. 선결제 조건 확인.","https://mkt.tving.com/annual/index.html","","2026-11-27","needs_review"],
    ["catalog-v42-millie-year","밀리의 서재","밀리의 서재 연 정기구독","연간 결제 상품 제공","전자책과 종이책 상품을 구분하고 현재 가입 금액 및 해지 조건 확인. 과거 프로모션 가격은 사용하지 않음.","https://www.millie.co.kr/v4/product?nav_hidden=y","","2026-11-27","needs_review"],
    ["catalog-v42-ridi-first","리디셀렉트","리디셀렉트 첫 구독 포인트백","첫 구독 혜택 100% 포인트백 안내","첫 구독 대상. 포인트는 리디 작품 구매·대여에 사용하며 첫 유료 구독 기간 내 사용. 현금 할인 아님.","https://ridihelp.ridibooks.com/support/solutions/articles/154000238644","","2026-11-27","approved"],
    ["catalog-v42-genie-first","지니뮤직","지니 첫 달 할인","첫 달 110원 안내","공식 구매 화면에서 해당 대상 이용권과 가입 자격 확인. 이후 정상가 결제.","https://pay.genie.co.kr/product/productSub/popular","","2026-11-27","needs_review"],
    ["catalog-v42-genie-kb","지니뮤직","지니뮤직 KB Pay 결제 혜택","KB Pay 신규 고객 첫 결제 1,000P 추가 적립 안내","KB Pay 대상 신규 고객 및 지정 이용권. 결제수단 변경 시 혜택 중단 가능. 현행 이벤트 기간 확인.","https://pay.genie.co.kr/product/kbpay","","2026-11-27","needs_review"],
    ["catalog-v42-genie-teen","지니뮤직","지니 틴틴 청소년 요금제","월 3,960원 안내","만 14~18세 해당 상품 가입 대상, 만 19세부터 정상가 전환. 현재 가입 화면 확인.","https://pay.genie.co.kr/product/f_Product_Main","","2026-11-27","approved"],
    ["catalog-v42-notion-education","Notion","Notion 교육 플러스","자격 충족 시 무료","WHED 등록 교육기관 이메일, 1인 워크스페이스. AI 유료 기능 및 팀 워크스페이스는 별도 확인.","https://www.notion.com/ko/help/notion-for-education?nxtPslug=notion-for-education","","2026-11-27","approved"],
    ["catalog-v42-notion-org","Notion","Notion 승인 학생 단체 플러스","승인 단체 무료 업그레이드","학생 단체 심사 및 승인 필요. 개인 워크스페이스와 조건이 다름.","https://www.notion.com/ko/help/notion-for-education?nxtPslug=notion-for-education","","2026-11-27","approved"],
    ["catalog-v42-adobe-edu-month","Adobe Creative Cloud","Adobe 학생·교사 연간 약정 월별 결제","첫해 교육 할인 제공","공식 페이지별 할인 가격이 상이하므로 현재 결제 화면 확인. 연간 약정, 첫해 이후 갱신가와 중도 해지 비용 확인.","https://www.adobe.com/kr/education/students.html","","2026-11-27","approved"],
    ["catalog-v42-adobe-edu-year","Adobe Creative Cloud","Adobe 학생·교사 연간 선결제","첫해 교육 할인 연간 선결제 제공","공식 페이지별 가격 상이. 자격 확인, 첫해 이후 요금, 환불 조건 확인.","https://www.adobe.com/kr/offer-terms/ste-special-offer.html","","2026-11-27","approved"],
    ["catalog-v42-ms-personal-annual","Microsoft 365","Microsoft 365 Personal 연간 결제","월간 대비 연간 결제 선택 가능","동일 Personal 등급, 최신 한국 결제 금액 및 갱신가 확인.","https://www.microsoft.com/ko-kr/microsoft-365/buy/compare-all-microsoft-365-products","","2026-11-27","approved"],
    ["catalog-v42-ms-family-annual","Microsoft 365","Microsoft 365 Family 연간 결제","가족 요금제 연간 결제 가능","최대 6인, 개인별 저장공간 및 AI 기능 공유 범위 확인. 한국 결제 화면 확인.","https://www.microsoft.com/ko-kr/microsoft-365/buy/compare-all-microsoft-365-products","","2026-11-27","approved"],
    ["catalog-v42-ms-a1","Microsoft 365","Office 365 A1 교육용","자격 충족 시 웹 앱 무료","학교의 교육 자격 및 학교 계정 필요. 설치형 데스크톱 Office 및 개인 저장공간과 동일하지 않음.","https://www.microsoft.com/ko-kr/education/products/office?lc=1042&ms.officeurl=getoffice365","","2026-11-27","approved"],
    ["catalog-v42-canva-school","Canva","대학용 Canva","학교에서 제공하면 프리미엄 기능 이용 가능","학교가 대학용 Canva 라이선스를 제공하는 경우. 일반 대학생에게 자동 제공되는 무료 Pro가 아님.","https://www.canva.com/ko_kr/education/students/","","2026-11-27","approved"],
    ["catalog-v42-canva-k12","Canva","초중고 교육용 Canva","대상 교사·학생 무료","초중고 대상, 교육자 초대 또는 확인 필요. 대학생 개인은 대상 아님.","https://www.canva.com/ko_kr/help/about-canva-for-education/","","2026-11-27","approved"],
    ["catalog-v42-figma-edu","Figma","Figma 교육 플랜","학생 및 교육자 무료 이용","교육 자격 검증 및 교육 팀 생성. 상업용 프로젝트 및 팀 요금 조건 확인.","https://help.figma.com/hc/en-us/articles/360041061214-Figma-for-Education","","2026-11-27","approved"],
    ["catalog-v42-copilot-student","GitHub Copilot","GitHub Copilot Student","인증 학생 무료","GitHub Education 인증, AI 크레딧과 사용량 제한 확인. 유료 Pro와 완전 동일하다고 가정하지 않음.","https://docs.github.com/en/copilot/get-started/plans","","2026-11-27","approved"],
    ["catalog-v42-copilot-teacher","GitHub Copilot","GitHub Copilot Pro 교사·OSS 혜택","자격 있는 교사·오픈소스 관리자 무료","GitHub의 교사 인증 또는 인기 공개 프로젝트 관리자 자격 필요.","https://docs.github.com/en/billing/concepts/product-billing/github-copilot-licenses","","2026-11-27","approved"],
    ["catalog-v42-jetbrains-edu","JetBrains","JetBrains 학생·교사 팩","교육용 라이선스 무료","인증 교육기관 학생·교사, 교육 목적만 가능. 상업적 사용 금지.","https://sales.jetbrains.com/hc/en-gb/articles/207241195-Do-you-offer-free-educational-licenses-for-students-and-teachers/","","2026-11-27","approved"],
    ["catalog-v42-jetbrains-grad","JetBrains","JetBrains 졸업 할인","개인 구독 40% 할인 안내","졸업 대상 학생, 적용 기간 및 대상 제품 확인.","https://sales.jetbrains.com/hc/en-gb/articles/207241195-Do-you-offer-free-educational-licenses-for-students-and-teachers/","","2026-11-27","approved"],
    ["catalog-v42-autodesk-edu","Autodesk","Autodesk Education","대상 학생 1년 무료","교육 목적으로만 사용, 자격 검증 및 갱신 필요. 상업용 라이선스 대체 불가.","https://www.autodesk.com/support/account/education/students-educators/overview?opt_id=undefined","","2026-11-27","approved"],
    ["catalog-v42-perplexity-edu","Perplexity","Perplexity Education Pro","인증 학생·교육자 할인","SheerID 인증 및 지역별 적용 가격 확인. 계정의 실제 결제 화면 확인.","https://www.perplexity.ai/help-center/en/articles/12590157-what-is-education-pro","","2026-11-27","approved"],
    ["catalog-v42-claude-year","Claude","Claude Pro 연간 결제","미국 달러 표시 기준 월 $20 / 연 $200","연간 선결제 할인. 한국 실제 청구통화, 세금, 환율 및 취소 조건 확인.","https://support.claude.com/en/articles/11049762-choose-a-claude-plan","","2026-11-27","approved"],
    ["catalog-v42-google-ai-edu","Google AI Pro","Google One 학생 혜택","학생 대상 AI 요금제 체험 또는 할인 안내","지원 지역 고등교육기관 재학생, 계정별 대상 플랜과 기간 및 전환 요금 확인. 한국 계정 실제 혜택 확인.","https://support.google.com/googleone/answer/17422238?hl=ko","","2026-11-27","needs_review"],
    ["catalog-v42-google-ai-bundle","Google AI Pro","Google AI Pro · YouTube 학생 결합","학생 결합 할인 안내","지원 국가 및 계정별 자격, 결합 대상 YouTube 등급과 가격 확인 필요.","https://one.google.com/offer/specialoffer?hl=ko-KR","","2026-11-27","needs_review"],
    ["catalog-v42-google-workspace-edu","Google Workspace","Education Fundamentals","자격 기관에 무상 제공","학교에서 제공한 교육 계정, 관리자 설정과 저장 용량 제한 확인. 개인 유료 구독과 동일하지 않음.","https://edu.google.com/workspace-for-education/editions/overview/","","2026-11-27","approved"],
    ["catalog-v42-chatgpt-go","ChatGPT","ChatGPT Go 저가형 요금제","Plus보다 저렴한 하위 플랜","모델·도구·사용량 차이 및 지역별 가격 확인. 개인 Go/Plus/Pro 연간 선결제 없음.","https://help.openai.com/ko-kr/articles/11989085","","2026-11-27","approved"],
    ["catalog-v42-chatgpt-plus-promo","ChatGPT","ChatGPT Plus 프로모션","계정별 할인 또는 체험 혜택 가능","프로모션 코드, 가입 이력, 지역, 결제수단 조건 확인. 보편 할인 아님.","https://help.openai.com/ko-kr/articles/10492689-chatgpt-plus-promotions-and-referrals","","2026-11-27","needs_review"],
    ["catalog-v42-dropbox-year","Dropbox","Dropbox Plus 연간 결제","연간 결제 옵션 제공","동일 용량 및 플랜의 지역별 최종 가격 확인.","https://www.dropbox.com/plans","","2026-11-27","needs_review"],
    ["catalog-v42-todoist-year","Todoist","Todoist Pro 연간 결제","연 $60 안내, 월별 청구 대비 약 30% 할인","연간 선결제, 지역별 세금 및 청구 통화 확인.","https://www.todoist.com/help/account-and-billing/billing/set-up-a-todoist-pro-subscription-PLxdCDaH9","","2026-11-27","approved"],
    ["catalog-v42-quizlet-year","Quizlet","Quizlet Plus 연간 결제","연간 결제 할인 옵션","대상 플랜, 지역 가격과 갱신 조건 확인.","https://quizlet.com/upgrade?source=tabs","","2026-11-27","approved"],
    ["catalog-v42-quizlet-family","Quizlet","Quizlet Plus 가족 플랜","연간 가족 공유 최대 5계정","플랜 관리자 포함 최대 5명. 지역 및 가족 플랜 요금 확인.","https://quizlet.com/upgrade?source=tabs","","2026-11-27","approved"],
    ["catalog-v42-1password-intro","1Password","1Password 신규 연간 구독 할인","첫해 연간 결제 프로모션 안내","직접 가입한 신규 고객, 첫해 한정, 갱신 정가 및 지역 가격 확인.","https://1password.com/pricing/personal","","2026-11-27","approved"],
    ["catalog-v42-overleaf-academic","Overleaf","Overleaf 학술 그룹 할인","대학 소속 그룹 대상 40% 할인 안내","학위 수여 기관의 그룹 상품에 적용. 개인 학생 할인으로 오해하지 않도록 실제 플랜 확인.","https://www.overleaf.com/user/subscription/plans","","2026-11-27","approved"],
    ["catalog-v42-nintendo-year","Nintendo Switch Online","Nintendo Switch Online 개인 연간 이용권","월 5,900원 / 연 24,900원","기본 개인 플랜(추가팩 제외). 성인 구매 계정, 잔여기간 및 선결제 확인.","https://www.nintendo.co.kr/support/switch/nintendo_switch_online/03.html","","2026-11-27","approved"],
    ["catalog-v42-nintendo-family","Nintendo Switch Online","Nintendo Switch Online 패밀리 이용권","연 47,900원","가족 그룹 이용, 기본 플랜. 기존 개인 이용권 잔여기간과 합산되지 않음. 개인 비용 절감액 자동 산정 제외.","https://www.nintendo.co.kr/support/switch/nintendo_switch_online/03.html","","2026-11-27","approved"],
    ["catalog-v42-psplus-year","PlayStation Plus","PlayStation Plus 장기 구독","1·3·12개월 옵션 제공","같은 멤버십 등급 기준 기간별 최신 가격 확인.","https://www.playstation.com/ko-kr/ps-plus/","","2026-11-27","needs_review"],
    ["catalog-v42-skt-youtube","YouTube Premium","SKT 베스트 109 유튜브 결합","대상 요금제에서 월 1,000원, 2026-12-31까지 가입 시 0원 안내","베스트 109 대상. T우주 상품 가입 필요. 통신요금 별도, 요금 인상 시 추가 부담 가능.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009801","2026-12-31","2026-11-27","approved"],
    ["catalog-v42-skt-youtube-ott","YouTube Premium","SKT 베스트 Max 유튜브·OTT 결합","대상 요금제 월 1,000원부터 안내","베스트 Max 대상, T우주 추가 상품에 따라 비용 상이. 통신요금 별도.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009814","","2026-11-27","approved"],
    ["catalog-v42-kt-millie","밀리의 서재","KT 구독 할인","월 2,000원 할인 안내","KT 개인 명의 5G/LTE 이용자 대상. 안내 페이지가 오래되어 신규 가입 및 실제 현재 가격 재확인 필요.","https://m.product.kt.com/static/prodetail/1486/mobile/m_htmlUploadType_20240625161419.html","","2026-11-27","needs_review"],
    ["catalog-v42-uplus-vip","유독","유독 VIP콕 구독 할인","대상 구독 월 4,000원 할인 안내","U+ VIP/VVIP, VIP콕 선택, 대상 상품 및 월별 자격 확인. 구독별 중복 할인 아님.","https://www.lguplus.com/pogg/evet?detailSeq=58","","2026-11-27","approved"],
    ["catalog-v42-uplus-youtube-bf","YouTube Premium","유독 블랙프라이데이 유튜브 할인","대상 신규 가입 다음 달부터 2개월 50% 할인 안내","공식 뉴스룸 안내. 대상 상품·가입 기간 확인 전 공개 보류.","https://news.lguplus.com/23447","","2026-11-27","needs_review"],
    ["catalog-v42-melon-special","멜론","멜론 할인 특가 이용권","가입 이력별 할인 특가 제공","이용 이력과 계정에 따라 할인 대상과 약정 기간이 달라짐. 현재 구매 화면에서 가격·갱신 조건 확인.","https://www.melon.com/commerce/pamphlet/web/sale_listPromo1View.htm","","2026-11-27","approved"],
    ["catalog-v42-melon-100","멜론","멜론 무제한 듣기 특가","대상 고객 최대 3개월 각 100원 안내","현재 상품이 없는 본인인증 계정, 1회 한정. 이벤트 종료 및 현재 참여 가능 여부 확인 필요.","https://www.melon.com/buy/event/tmk/index.htm?tmId=TM000391","","2026-11-27","needs_review"],
    ["catalog-v42-flo-first","FLO","FLO 최초 가입 할인","첫 달 100원 안내","한국 앱스토어 개발사 설명 기준. 실제 구매 상품, 대상 및 종료일 확인 필요.","https://apps.apple.com/kr/app/flo-%ED%94%8C%EB%A1%9C/id1129048043","","2026-11-27","needs_review"],
    ["catalog-v42-flo-skt","FLO","FLO SKT 고객 할인","최대 6개월 30% 할인 안내","한국 앱스토어 개발사 설명 기준. 대상 SKT 요금제, 결제 경로 및 현재 적용 여부 확인 필요.","https://apps.apple.com/kr/app/flo-%ED%94%8C%EB%A1%9C/id1129048043","","2026-11-27","needs_review"],
    ["catalog-v42-bugs-payco","벅스","벅스 PAYCO 적립","정상가 결제 시 매월 적립 안내","대상 이용권 및 적립률·계정 조건 확인. 현금 구독료 할인과 구분.","https://music.bugs.co.kr/pay/public","","2026-11-27","approved"],
    ["catalog-v42-tving-wavve","TVING","TVING · Wavve 더블 이용권","두 OTT 결합 상품 제공","공식 상품 페이지에서 현재 등급별 가격 확인. Wavve 계정 연동 필요, 두 서비스 기존 결제 중복 주의.","https://mkt.tving.com/2025twdouble/index.html","","2026-11-27","approved"],
    ["catalog-v43-kb-need-pay","Netflix","KB NEED Pay 디지털 콘텐츠·멤버십 할인","30% 할인, 월 통합 최대 5,000원","전월 40만원 이상. 대상 OTT·Spotify·네이버플러스·컬리멤버스·배민클럽. 공식 정기결제 원칙, 지정 페이 예외 있음. 연회비 및 실적 유예 조건 확인. 1개 공용 한도.","https://card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=09800&mainCC=a&solicitorcode=7030084000","","2026-11-27","approved"],
    ["catalog-v43-shinhan-subscribe","Netflix","신한카드 구독 좋아요 디지털 구독 할인","대상 정기결제 100%, 월 통합 12,000원 또는 20,000원 한도","전월 40만원 이상 80만원 미만 12,000원, 80만원 이상 20,000원. 공식 직접 정기결제만. OTT·음악·전자책·멤버십·생활 대상 통합 한도, 인앱·통신 합산 제외. 연회비·신규 발급 확인.","https://www.shinhancard.com/pconts/html/card/apply/credit/1220057_2207.html","","2026-11-27","approved"],
    ["catalog-v43-kb-youth-a","Netflix","KB Youth Club 체크카드 A팩 OTT","50%, 월 5,000원 한도 안내","A/B 중 택1. 넷플릭스·유튜브·티빙·Spotify 대상. 카드 공식 검색 자료 기준, 실적·발급 자격·결제 제외 및 한도 세부 조건 재확인 필요.","https://mapps.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=04124&mainCC=a","","2026-11-27","needs_review"],
    ["catalog-v43-kb-youth-b","네이버플러스","KB Youth Club 체크카드 B팩 쇼핑 멤버십","50%, 월 5,000원 한도 안내","A/B 중 택1. 네이버플러스·쿠팡 와우 대상. 실적·발급 자격 및 정기결제 조건 재확인 필요. A팩과 중복 불가.","https://mapps.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=04124&mainCC=a","","2026-11-27","needs_review"],
    ["catalog-v43-kb-you-wish","Netflix","KB YOU Wish up OTT 할인","OTT 정기결제 30% 안내","카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 40만원 이상 구간 및 정확한 한도 확인 전 공개 보류.","https://card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=09298&mainCC=a&solicitorcode=7030024780","","2026-11-27","needs_review"],
    ["catalog-v43-kb-amex-blue","Netflix","American Express Blue KB국민카드 OTT 할인","30% 안내","카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 30만원 이상 구간, 상세 월 한도 확인 필요.","https://card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=09115&mainCC=a","","2026-11-27","needs_review"],
    ["catalog-v43-kb-my-wesh","Netflix","KB My WE:SH OTT 할인","30% 안내","카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 40만원 이상 구간, 대상 혜택 및 발급 여부 재확인.","https://m.kbcard.com/CRD/DVIEW/MCAMCXHIACRC0002?allianceCode=09923&mainCC=b&solicitorcode=7035000001","","2026-11-27","needs_review"],
    ["catalog-v43-hyundai-z-play","Netflix","현대카드 Z play 디지털 콘텐츠 할인","10%, 월 통합 최대 10,000원 안내","카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 넷플릭스·유튜브·디즈니+는 PC 공식 웹 결제수단 등록 필요. 전월 실적과 구간별 한도 확인 필요.","https://card.hyundaicard.com/magazine/%EC%9C%A0%ED%8A%9C%EB%B8%8C-%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84-%ED%95%A0%EC%9D%B8-tip-%EC%9C%A0%ED%8A%9C%EB%B8%8C-%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84-%EC%8B%B8%EA%B2%8C-%EB%B3%B4%EB%8A%94-%EB%B0%A9%EB%B2%95%EC%9D%80.hdc","","2026-11-27","needs_review"],
    ["catalog-v43-hyundai-r","Netflix","현대카드 알파벳 R 디지털 콘텐츠 할인","10% 청구 할인 안내","카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 40만원 이상, 상세 한도 확인 전 공개 보류.","https://card.hyundaicard.com/card/%EC%95%8C%ED%8C%8C%EB%B2%B3%EC%B9%B4%EB%93%9C.hdc","","2026-11-27","needs_review"],
    ["catalog-v43-kb-tmap","Netflix","TMAP KB국민카드 OTT 할인","10%, 월 5,000원 안내","카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 40만원 이상 구간 및 신규 발급 여부 재확인.","https://card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076%3FmainCC%3Da%26cooperationcode%3D09389","","2026-11-27","needs_review"],
    ["catalog-v43-skt-best-max-netflix","Netflix","SKT 베스트 Max 넷플릭스·추가 OTT","월 1,000원부터, 최대 25,000원 할인","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT는 유튜브·Disney+·TVING·Wavve 중 하나.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009815","","2026-11-27","approved"],
    ["catalog-v43-skt-best-pro-netflix","Netflix","SKT 베스트 Pro 넷플릭스·추가 OTT","월 1,000원부터, 최대 21,000원 할인","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 선택한 넷플릭스 등급에 따라 비용 상이.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009808","","2026-11-27","approved"],
    ["catalog-v43-skt-best109-netflix","Netflix","SKT 베스트 109 넷플릭스","스탠다드 월 1,000원 안내","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT 없음.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009815","","2026-11-27","approved"],
    ["catalog-v43-skt-best99-netflix","Netflix","SKT 베스트 99 넷플릭스","광고형 스탠다드 월 1,000원 안내","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 광고형 기능 제한.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009815","","2026-11-27","approved"],
    ["catalog-v43-skt-best89-netflix","Netflix","SKT 베스트 89 넷플릭스","광고형 스탠다드 월 3,500원 안내","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 광고형 기능 제한.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009815","","2026-11-27","approved"],
    ["catalog-v43-skt-best-max-tw","TVING","SKT 베스트 MAX 티빙·웨이브","월 1,000원부터, 최대 25,000원 할인","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT는 유튜브·넷플릭스·Disney+ 중 하나.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009810","","2026-11-27","approved"],
    ["catalog-v43-skt-best-pro-tw","TVING","SKT 베스트 PRO 티빙·웨이브","월 1,000원부터, 최대 21,000원 할인","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT는 유튜브·넷플릭스·Disney+ 중 하나.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009810","","2026-11-27","approved"],
    ["catalog-v43-skt-best-109-tw","TVING","SKT 베스트 109 티빙·웨이브","스탠다드 월 1,000원 안내","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT 선택 불가.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009810","","2026-11-27","approved"],
    ["catalog-v43-skt-best-99-tw","TVING","SKT 베스트 99 티빙·웨이브","광고형 월 1,000원 안내","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT 선택 불가.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009810","","2026-11-27","approved"],
    ["catalog-v43-skt-best-89-tw","TVING","SKT 베스트 89 티빙·웨이브","광고형 월 3,250원 안내","해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT 선택 불가.","https://m.tworld.co.kr/product/callplan?prod_id=NA00009810","","2026-11-27","approved"],
    ["catalog-v43-skt-direct-netflix","Netflix","SKT 다이렉트5G 넷플릭스","최대 월 13,500원 할인","76/69/62 넷플릭스형. 대상 다이렉트5G 요금제 가입 및 지정 T우주 상품 선택 필요. 기존 통신료 대비 총비용과 현재 신규 가입 가능 여부 확인. 최대 할인은 모든 고객에게 적용되지 않음.","https://m.shop.tworld.co.kr/exhibition/view?exhibitionId=P00000342","","2026-11-27","needs_review"],
    ["catalog-v43-skt-direct-youtube","YouTube Premium","SKT 다이렉트5G 유튜브 프리미엄","최대 월 13,900원 할인","76 유튜브형. 대상 다이렉트5G 요금제 가입 및 지정 T우주 상품 선택 필요. 기존 통신료 대비 총비용과 현재 신규 가입 가능 여부 확인. 최대 할인은 모든 고객에게 적용되지 않음.","https://m.shop.tworld.co.kr/exhibition/view?exhibitionId=P00000342","","2026-11-27","needs_review"],
    ["catalog-v43-skt-direct-tving","TVING","SKT 다이렉트5G 티빙","최대 100% 할인 안내","76/69 티빙형. 대상 다이렉트5G 요금제 가입 및 지정 T우주 상품 선택 필요. 기존 통신료 대비 총비용과 현재 신규 가입 가능 여부 확인. 최대 할인은 모든 고객에게 적용되지 않음.","https://m.shop.tworld.co.kr/exhibition/view?exhibitionId=P00000342","","2026-11-27","needs_review"],
    ["catalog-v43-skt-direct-disney","Disney+","SKT 다이렉트5G 디즈니+","최대 100% 할인 안내","76/69 디즈니형. 대상 다이렉트5G 요금제 가입 및 지정 T우주 상품 선택 필요. 기존 통신료 대비 총비용과 현재 신규 가입 가능 여부 확인. 최대 할인은 모든 고객에게 적용되지 않음.","https://m.shop.tworld.co.kr/exhibition/view?exhibitionId=P00000342","","2026-11-27","needs_review"],
    ["catalog-v43-uplus-double","Netflix","LG U+ 유독 더블 스트리밍 연간권","Netflix 광고형 + YouTube Premium 월 18,900원 안내","12개월 약정 월별 결제 상품. 계정 연결, 기존 결제 중단, 중도해지·미납 할인반환금 확인. 단순 연간 선결제 상품 아님.","https://www.lguplus.com/pogg/product/double-streaming-3rd/","","2026-11-27","approved"],
    ["catalog-v43-uplus-mvno","유독","LG U+ 알뜰폰 유독 할인쿠폰","최대 4,400원 할인쿠폰 안내","대상 알뜰폰 사업자 및 요금제, 쿠폰 발급 기간, 적용 상품 확인 필요. 차액 이월·환불 없음.","https://www.lguplus.com/pogg/event/mvno","","2026-11-27","needs_review"],
    ["catalog-v43-kt-tv-choice","Netflix","KT 지니 TV 초이스 결합","대상 TV 요금제에 OTT 1종 선택","Netflix·YouTube Premium·TVING·Disney+ 등 중 택1. TV 및 인터넷 요금·약정·셋톱박스 비용 별도, 기존 구독 중복 방지. 요금제별 등급과 실제 총액 확인.","https://product.kt.com/wDic/productDetail.do?ItemCode=1515","","2026-11-27","approved"],
    ["catalog-v43-kt-mobile-netflix","Netflix","KT 모바일 넷플릭스 초이스","대상 모바일 요금제 Netflix 혜택 제공","프리미엄·스페셜·베이직 및 최신 초이스 구성을 확인. 휴대폰 요금 별도, 계정 연결·기존 구독 확인.","https://product.kt.com/wDic/simple/mNetflix.do","","2026-11-27","needs_review"],
    ["catalog-v43-kt-mobile-tgm","TVING","KT 모바일 티빙·지니·밀리 초이스","대상 요금제에 티빙·지니·밀리 제공 안내","모바일 초이스 요금제 가입 필요. 공식 상품 안내에서 제공 등급 및 대상 서비스·변경 조건 확인. 통신료 별도.","https://m.product.kt.com/static/prodetail/1485/mobile/m_htmlUploadType_20260626093203.html","","2026-11-27","approved"],
    ["catalog-v43-naver-family","네이버플러스","네이버플러스 패밀리 초대","대표 외 가족·친구 최대 3명 무료 가입","기존 미가입자 초대, 실명 기준 중복 가입 불가. 디지털 콘텐츠는 대표 포함 1명만 이용 가능. 쇼핑 혜택과 디지털 콘텐츠 권한 구분.","https://help.naver.com/service/23168/contents/14319","","2026-11-27","approved"],
    ["catalog-v43-naver-mybox","네이버 MYBOX","네이버플러스 MYBOX 80GB 제공","패밀리 대표 MYBOX 80GB 추가요금 없음","네이버플러스 구독료 별도. 대표만 제공, 80GB 및 파일당 용량 제한 확인. 기존 MYBOX 유료 상품과 중복·전환 조건 확인.","https://help.naver.com/service/23168/contents/19910","","2026-11-27","approved"],
    ["catalog-v43-mybox-annual","네이버 MYBOX","MYBOX+ 연간 정기결제","월간 대비 17% 할인","같은 저장 용량의 월간/연간 상품 비교. 연간 선결제 및 환불 조건 확인. 네이버플러스 MYBOX 업그레이드와 별도 상품.","https://help.naver.com/service/5594/contents/18360?osType=PC","","2026-11-27","approved"],
    ["catalog-v43-naver-yogipass","요기패스X","네이버플러스 요기요 무료배달·포장 할인","멤버십 라이프 혜택 제공","네이버플러스 회원 대상, 네이버 계정으로 요기요 연결. 기존 요기요 유료 이용권 종료 후 전환 필요. 지역·가게·주문 조건에 따라 달라짐.","https://help.naver.com/service/23168/contents/23398?lang=ko&osType=COMMONOS","","2026-11-27","approved"],
    ["catalog-v43-google-ai-annual","Google AI Pro","Google AI Pro 연간 결제 프로모션","공식 한국 안내 40% 할인 표시","기간 한정, 실제 한국 계정에서 할인 기간·첫해/갱신 요금·선결제 확인 필요. 종료일 미확인으로 공개 보류.","https://one.google.com/intl/ko_kr/about/google-ai-plans/","","2026-11-27","needs_review"],
    ["catalog-v43-github-pro-edu","GitHub","GitHub Pro 학생 혜택","인증 학생 무료","GitHub Education 학생 인증 및 재학 자격 유지 필요. Copilot과 별도 플랜.","https://github.com/education/students","","2026-11-27","approved"],
    ["catalog-v43-datacamp-edu","DataCamp","DataCamp GitHub 학생 혜택","3개월 무료","GitHub Student Developer Pack 자격 및 기존 DataCamp 구독자가 아닌 경우. 체험 종료 후 유료 구독 필요.","https://www.datacamp.com/ko/github-students","","2026-11-27","approved"],
    ["catalog-v43-termius-edu","Termius","Termius 학생 혜택","Pro·Team 기능 무료","GitHub Student Developer Pack 인증 및 학생 자격 유지. 개인/팀 정책 확인.","https://www.termius.com/education","","2026-11-27","approved"],
    ["catalog-v43-gitkraken-edu","GitKraken","GitKraken 학생 혜택","6개월 무료, 이후 Pro 75~80% 할인 안내","GitHub Student Developer Pack 학생 인증. 통화 및 이후 학생 가격은 구매 화면 확인.","https://www.gitkraken.com/github-student-developer-pack-bundle","","2026-11-27","approved"],
    ["catalog-v43-frontendmasters-edu","Frontend Masters","Frontend Masters 학생 혜택","6개월 무료","GitHub Student Developer Pack 가입 학생. 체험 종료 및 가입 조건 확인.","https://frontendmasters.com/welcome/github-student-developers/","","2026-11-27","approved"],
    ["catalog-v43-unity-edu","Unity","Unity Student 플랜","학생 무료 라이선스","개인 기기에서 학습 및 제작 목적. 학생 자격 인증, 라이선스 사용 조건 및 상업용 플랜 차이 확인.","https://unity.com/products/unity-student","","2026-11-27","approved"],
    ["catalog-v43-wolfram-edu","Wolfram Alpha","Wolfram|Alpha Pro 학생 구독","학생 할인 구독 제공","학교 이메일 등 자격 인증 필요. 학생용 등급과 현재 결제 통화·세금 확인.","https://www.wolframalpha.com/input/pro/students/verify.jsp","","2026-11-27","approved"],
    ["catalog-v43-grammarly-year","Grammarly","Grammarly Pro 연간 결제","월 $30 → 연 $144 (월 환산 $12), 1인 기준","동일 Pro 플랜 미국 달러 안내 기준. 연간 선결제 및 좌석당 가격, 지역 세금과 실제 결제 확인.","https://support.grammarly.com/hc/en-us/articles/115000090011-How-much-does-Grammarly-Pro-cost","","2026-11-27","approved"],
    ["catalog-v43-grammarly-quarter","Grammarly","Grammarly Pro 분기 결제","월 $30 → 3개월 $60 (월 환산 $20), 1인 기준","동일 Pro 플랜 미국 달러 안내 기준. 분기 선결제, 좌석당 가격 및 세금 확인.","https://support.grammarly.com/hc/en-us/articles/115000090011-How-much-does-Grammarly-Pro-cost","","2026-11-27","approved"],
    ["catalog-v43-coursera-year","Coursera","Coursera Plus 연간 구독","연 $399 안내","미국 달러 기준, 국내 실제 금액과 월간 요금 비교. 연간 결제는 14일 이내 환불 요청 가능, 조건 확인.","https://www.coursera.org/courseraplus/","","2026-11-27","approved"],
    ["catalog-v43-coursera-trial","Coursera","Coursera Plus 월간 체험","7일 무료 체험 안내","대상 월간 플랜 신규 가입자, 체험 종료 후 유료 결제 및 취소 조건 확인. 계정별 적용 가능 여부 확인.","https://www.coursera.org/courseraplus/","","2026-11-27","approved"],
    ["catalog-v43-duolingo-family","Duolingo","Super Duolingo 패밀리 플랜","최대 6계정 공유","가족 플랜 구매 및 초대. 개별 플랜과 실제 한국 결제 가격, 계정 자격 확인. 단독 가입자 절감액 자동 계산 제외.","https://blog.duolingo.com/plus-family-plan/","","2026-11-27","approved"],
    ["catalog-v43-strava-family","Strava","Strava 패밀리 플랜","대표 포함 최대 4명 연간 구독 공유","지원 국가 및 거주 지역, 기존 구독 종료, 실제 플랜 가격 확인. 한국 제공 여부 재확인 전 공개 보류.","https://support.strava.com/en-us/articles/15401631-what-is-strava-s-family-plan","","2026-11-27","needs_review"],
    ["catalog-v43-zoom-bf","Zoom","Zoom Workplace Pro 블랙프라이데이 할인","대상 신규/Basic 고객 30% 안내","선택 상품 월간 3개월 또는 연간 1년, 지역 및 행사 종료일 확인 전 공개 보류.","https://www.zoom.com/en/lp/promo-free?itm_content=freeupgrade&zcid=36494","","2026-11-27","needs_review"]
  ];
  if (s.getMaxRows() < rows.length+1) s.insertRowsAfter(s.getMaxRows(),rows.length+1-s.getMaxRows());
  s.getRange(2,1,rows.length,9).setValues(rows);
}
