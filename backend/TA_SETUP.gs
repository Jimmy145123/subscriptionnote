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
  Logger.log('Official-source curated offers seeded; verify price/eligibility before application.');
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
  var rows = [["verified-spotify-student","Spotify","Spotify Premium 학생 요금제","개인 11,990원 → 학생 6,600원/월","승인 대학 재학·18세 이상·SheerID 인증. 최대 4년 사용, 매년 재인증 필요. 무료 체험은 이전 체험 이력에 따라 제외될 수 있음.","https://www.spotify.com/kr-ko/student/","","2026-11-21","approved"],["verified-spotify-basic","Spotify","Spotify Premium 베이직 전환","개인 11,990원 → 베이직 8,690원/월","음악 다운로드·오프라인 감상 기능이 빠지는 등 일부 기능이 달라집니다. 현재 이용권 변경 가능 여부 확인.","https://www.spotify.com/kr-ko/premium/","","2026-11-21","approved"],["verified-spotify-duo","Spotify","Spotify Premium 듀오 요금제","같은 주소에 거주하는 2인: 개인 2개 합계 23,980원 → 듀오 17,985원/월","같은 주소에 거주하는 두 사람용. 개인별 총 구독 지출과 분담 방식 확인 필요. 한 사람 기준 절감액은 자동 산정하지 않습니다.","https://support.spotify.com/kr-ko/article/duo-plan/","","2026-11-21","approved"],["verified-youtube-lite","유튜브 프리미엄","YouTube Premium Lite 전환","Premium 14,900원 → Lite 8,500원/월 (웹·Android 기준)","음악 콘텐츠·Shorts 등에서 Premium과 기능 범위가 다릅니다. iOS 결제 가격이 다를 수 있습니다. 동일 상품이 아닙니다.","https://blog.youtube/intl/ko-kr/news-and-events/yt-premium-lite-kr/","","2026-11-21","approved"],["verified-naverplus-annual","네이버플러스","네이버플러스 연간 결제 전환","월 4,900원 → 연 46,800원 (월 환산 3,900원)","1년 치 선결제, 연간 해지·환불 조건 확인. 일부 결제수단 이용자는 전환 불가능.","https://help.naver.com/service/23168/contents/22358?osType=COMMONOS","","2026-11-21","approved"],["verified-naverplus-netflix","넷플릭스","네이버플러스에서 Netflix 광고형 스탠다드 이용","네이버플러스 멤버십 디지털 콘텐츠 1종으로 선택 시 추가 요금 0원","네이버플러스 멤버십 비용은 별도. 4종 중 한 개만 선택 가능. 기존 넷플릭스가 있으면 계정 연결 시 기존 이용권이 중단·변경될 수 있습니다.","https://help.naver.com/service/23168/contents/23884?lang=ko&osType=COMMONOS","","2026-11-21","approved"],["verified-naverplus-spotify","Spotify","네이버플러스에서 Spotify Premium 베이직 이용","네이버플러스 멤버십 디지털 콘텐츠 1종으로 Spotify 베이직 선택 가능","네이버플러스 비용 별도. 다른 디지털 콘텐츠와 중복 선택 불가. Spotify 베이직은 음악 오프라인 다운로드 제외.","https://help.naver.com/service/23168/contents/19902?osType=COMMONOS","","2026-11-21","approved"],["verified-naverplus-gamepass","PC Game Pass","네이버플러스에서 PC Game Pass 이용","네이버플러스 멤버십 디지털 콘텐츠 1종으로 PC Game Pass 선택 가능","네이버플러스 비용 별도. 다른 디지털 콘텐츠와 중복 선택 불가. 기존 Xbox 구독이 활성화된 계정 연동 시 적용 조건 별도 확인.","https://help.naver.com/service/23168/contents/21904?lang=ko&osType=COMMONOS","","2026-11-21","approved"],["verified-uplus-disney-standard","디즈니플러스","LG U+ 유독 Disney+ 스탠다드","정가 9,900원 → 유독 9,405원/월 (5%)","유독에서 새로 가입·연동해야 합니다. 기존 Disney+ 구독과 중복 결제 주의.","https://www.lguplus.com/pogg/product/%EB%94%94%EC%A6%88%EB%8B%88%ED%94%8C%EB%9F%AC%EC%8A%A4-%EC%9B%94%EC%A0%95%EC%95%A1-%EA%B5%AC%EB%8F%85","","2026-11-21","approved"],["verified-uplus-disney-premium","디즈니플러스","LG U+ 유독 Disney+ 프리미엄","정가 13,900원 → 유독 13,205원/월 (5%)","프리미엄 요금제 선택 및 유독 가입·계정 연동 필요. 기존 구독·요금제와 비교.","https://www.lguplus.com/pogg/product/%EB%94%94%EC%A6%88%EB%8B%88%ED%94%8C%EB%9F%AC%EC%8A%A4-%EC%9B%94%EC%A0%95%EC%95%A1-%EA%B5%AC%EB%8F%85","","2026-11-21","approved"],["verified-apple-music-family","Apple Music","Apple Music 가족 요금제","월 13,500원으로 가족 최대 6명 이용","Apple Music 가족 요금제, 가족 최대 6명 공유. 가족 공유·초대 필요. 1명 개인 요금제와 단순 비교하면 절감이 아닐 수 있음.","https://www.apple.com/kr/apple-music/","","2026-11-21","approved"],["verified-apple-music-student","Apple Music","Apple Music 학생 구독","학생 할인 요금제 제공 · 정확한 현행 가격은 가입 화면에서 확인","대학 학위 과정 재학생 및 학생 신분 인증 필요. 최대 48개월, 학생 자격 재확인 필요. 가격 공식 페이지 확인 후 절감액 산정.","https://support.apple.com/ko-kr/106008","","2026-11-21","approved"],["verified-apple-one","Apple One","Apple One 결합 요금제","Apple Music·TV+·Arcade·iCloud+ 결합, 월 14,900원부터","이미 여러 Apple 구독을 별도로 이용하는 경우에만 실질적인 절감 가능. 각 현재 요금과 포함 서비스를 비교해야 합니다.","https://www.apple.com/kr/apple-one/","","2026-11-21","approved"]];
  s.getRange(2,1,rows.length,9).setValues(rows);
}
