// One-time repair for the v3 catalog. Does not send mail or change approval/verification dates.
function syncApprovedDiscountCatalogV3() {
  var snapshot = [
  {
    "id": "verified-spotify-student",
    "serviceName": "Spotify",
    "sourceUrl": "https://www.spotify.com/kr-ko/student/",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "Spotify Premium 학생 요금제",
      "개인 11,990원 → 학생 6,600원/월",
      "승인 대학 재학·18세 이상·SheerID 인증. 12개월마다 재인증, 최대 4년."
    ],
    "next": [
      "Spotify Premium 학생 요금제",
      "개인 11,990원 → 학생 6,600원/월",
      "승인 대학 재학·18세 이상·SheerID 인증. 최대 4년 사용, 매년 재인증 필요. 무료 체험은 이전 체험 이력에 따라 제외될 수 있음."
    ]
  },
  {
    "id": "verified-spotify-basic",
    "serviceName": "Spotify",
    "sourceUrl": "https://www.spotify.com/kr-ko/premium/",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "Spotify Premium 베이직 전환",
      "개인 11,990원 → 베이직 8,690원/월",
      "음악 다운로드 기능 제외. 기존 플랜 전환 시 기능 차이 확인."
    ],
    "next": [
      "Spotify Premium 베이직 전환",
      "개인 11,990원 → 베이직 8,690원/월",
      "음악 다운로드·오프라인 감상 기능이 빠지는 등 일부 기능이 달라집니다. 현재 이용권 변경 가능 여부 확인."
    ]
  },
  {
    "id": "verified-spotify-duo",
    "serviceName": "Spotify",
    "sourceUrl": "https://support.spotify.com/kr-ko/article/duo-plan/",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "Spotify Premium 듀오",
      "같은 주소의 2명: 개인 2개 23,980원 → 듀오 17,985원/월",
      "같은 주소 거주 2인 가입 조건. 단일 구독 기준 절감액 산정 불가."
    ],
    "next": [
      "Spotify Premium 듀오 요금제",
      "같은 주소에 거주하는 2인: 개인 2개 합계 23,980원 → 듀오 17,985원/월",
      "같은 주소에 거주하는 두 사람용. 개인별 총 구독 지출과 분담 방식 확인 필요. 한 사람 기준 절감액은 자동 산정하지 않습니다."
    ]
  },
  {
    "id": "verified-youtube-lite",
    "serviceName": "유튜브 프리미엄",
    "sourceUrl": "https://blog.youtube/intl/ko-kr/news-and-events/yt-premium-lite-kr/",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "YouTube Premium Lite 전환",
      "Premium 14,900원 → Lite 8,500원/월(웹·Android)",
      "음악 콘텐츠·Shorts 등 기능 제한. iOS 결제가격 별도 확인."
    ],
    "next": [
      "YouTube Premium Lite 전환",
      "Premium 14,900원 → Lite 8,500원/월 (웹·Android 기준)",
      "음악 콘텐츠·Shorts 등에서 Premium과 기능 범위가 다릅니다. iOS 결제 가격이 다를 수 있습니다. 동일 상품이 아닙니다."
    ]
  },
  {
    "id": "verified-naverplus-annual",
    "serviceName": "네이버플러스",
    "sourceUrl": "https://help.naver.com/service/23168/contents/22358?osType=COMMONOS",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "네이버플러스 연간 요금제 전환",
      "월 4,900원 → 연 46,800원(월 환산 3,900원)",
      "연간 선결제. 환불 조건 및 전환 불가 결제수단 확인."
    ],
    "next": [
      "네이버플러스 연간 결제 전환",
      "월 4,900원 → 연 46,800원 (월 환산 3,900원)",
      "1년 치 선결제, 연간 해지·환불 조건 확인. 일부 결제수단 이용자는 전환 불가능."
    ]
  },
  {
    "id": "verified-naverplus-netflix",
    "serviceName": "넷플릭스",
    "sourceUrl": "https://help.naver.com/service/23168/contents/23884?lang=ko&osType=COMMONOS",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "네이버플러스 Netflix 광고형 이용",
      "네이버플러스 디지털 콘텐츠 1종으로 선택, 추가요금 0원",
      "네이버플러스 멤버십 비용은 별도. 4종 중 1종만 선택. 기존 넷플릭스 플랜 변경·중복결제 확인."
    ],
    "next": [
      "네이버플러스에서 Netflix 광고형 스탠다드 이용",
      "네이버플러스 멤버십 디지털 콘텐츠 1종으로 선택 시 추가 요금 0원",
      "네이버플러스 멤버십 비용은 별도. 4종 중 한 개만 선택 가능. 기존 넷플릭스가 있으면 계정 연결 시 기존 이용권이 중단·변경될 수 있습니다."
    ]
  },
  {
    "id": "verified-naverplus-spotify",
    "serviceName": "Spotify",
    "sourceUrl": "https://help.naver.com/service/23168/contents/19902?osType=COMMONOS",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "네이버플러스 Spotify 베이직 이용",
      "네이버플러스 디지털 콘텐츠 1종으로 Spotify 베이직 선택",
      "네이버플러스 비용 별도, 다른 콘텐츠와 중복 선택 불가. Spotify 베이직은 음악 다운로드 불가."
    ],
    "next": [
      "네이버플러스에서 Spotify Premium 베이직 이용",
      "네이버플러스 멤버십 디지털 콘텐츠 1종으로 Spotify 베이직 선택 가능",
      "네이버플러스 비용 별도. 다른 디지털 콘텐츠와 중복 선택 불가. Spotify 베이직은 음악 오프라인 다운로드 제외."
    ]
  },
  {
    "id": "verified-naverplus-gamepass",
    "serviceName": "PC Game Pass",
    "sourceUrl": "https://help.naver.com/service/23168/contents/21904?lang=ko&osType=COMMONOS",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "네이버플러스 PC Game Pass 이용",
      "네이버플러스 디지털 콘텐츠 1종으로 PC Game Pass 선택",
      "네이버플러스 비용 별도. 기존 Xbox/Game Pass 계정 연결 제한 확인."
    ],
    "next": [
      "네이버플러스에서 PC Game Pass 이용",
      "네이버플러스 멤버십 디지털 콘텐츠 1종으로 PC Game Pass 선택 가능",
      "네이버플러스 비용 별도. 다른 디지털 콘텐츠와 중복 선택 불가. 기존 Xbox 구독이 활성화된 계정 연동 시 적용 조건 별도 확인."
    ]
  },
  {
    "id": "verified-uplus-disney-standard",
    "serviceName": "디즈니플러스",
    "sourceUrl": "https://www.lguplus.com/pogg/product/%EB%94%94%EC%A6%88%EB%8B%88%ED%94%8C%EB%9F%AC%EC%8A%A4-%EC%9B%94%EC%A0%95%EC%95%A1-%EA%B5%AC%EB%8F%85",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "LG U+ 유독 Disney+ 스탠다드",
      "정가 9,900원 → 유독 9,405원/월",
      "유독 가입 및 계정 연결 필요. 기존 직접 결제 중복 청구 주의."
    ],
    "next": [
      "LG U+ 유독 Disney+ 스탠다드",
      "정가 9,900원 → 유독 9,405원/월 (5%)",
      "유독에서 새로 가입·연동해야 합니다. 기존 Disney+ 구독과 중복 결제 주의."
    ]
  },
  {
    "id": "verified-uplus-disney-premium",
    "serviceName": "디즈니플러스",
    "sourceUrl": "https://www.lguplus.com/pogg/product/%EB%94%94%EC%A6%88%EB%8B%88%ED%94%8C%EB%9F%AC%EC%8A%A4-%EC%9B%94%EC%A0%95%EC%95%A1-%EA%B5%AC%EB%8F%85",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "LG U+ 유독 Disney+ 프리미엄",
      "정가 13,900원 → 유독 13,205원/월",
      "유독 프리미엄 이용권 선택. 기존 직접 결제 중복 청구 주의."
    ],
    "next": [
      "LG U+ 유독 Disney+ 프리미엄",
      "정가 13,900원 → 유독 13,205원/월 (5%)",
      "프리미엄 요금제 선택 및 유독 가입·계정 연동 필요. 기존 구독·요금제와 비교."
    ]
  },
  {
    "id": "verified-apple-music-family",
    "serviceName": "Apple Music",
    "sourceUrl": "https://www.apple.com/kr/apple-music/",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "Apple Music 가족 공유 요금제",
      "가족 최대 6명 월 13,500원",
      "가족 공유 설정 필수. 단일 가입자 8,900원 대비 절감 아님. 2명 이상 합산 비교."
    ],
    "next": [
      "Apple Music 가족 요금제",
      "월 13,500원으로 가족 최대 6명 이용",
      "Apple Music 가족 요금제, 가족 최대 6명 공유. 가족 공유·초대 필요. 1명 개인 요금제와 단순 비교하면 절감이 아닐 수 있음."
    ]
  },
  {
    "id": "verified-apple-music-student",
    "serviceName": "Apple Music",
    "sourceUrl": "https://support.apple.com/ko-kr/106008",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "Apple Music 학생 구독",
      "학생 할인 요금제 존재 · 정확한 가입가격은 공식 화면 확인",
      "학위 과정 재학 인증 필요. 최대 48개월, 정기 재인증."
    ],
    "next": [
      "Apple Music 학생 구독",
      "학생 할인 요금제 제공 · 정확한 현행 가격은 가입 화면에서 확인",
      "대학 학위 과정 재학생 및 학생 신분 인증 필요. 최대 48개월, 학생 자격 재확인 필요. 가격 공식 페이지 확인 후 절감액 산정."
    ]
  },
  {
    "id": "verified-apple-one",
    "serviceName": "Apple One",
    "sourceUrl": "https://www.apple.com/kr/apple-one/",
    "verifiedAt": "2026-11-21",
    "validUntil": "",
    "old": [
      "Apple One 결합 요금제",
      "Music·TV+·Arcade·iCloud+ 포함, 월 14,900원부터",
      "여러 Apple 서비스를 따로 구독 중일 때만 경제성 비교 가능. 단일 Apple Music 구독보다 비쌈."
    ],
    "next": [
      "Apple One 결합 요금제",
      "Apple Music·TV+·Arcade·iCloud+ 결합, 월 14,900원부터",
      "이미 여러 Apple 구독을 별도로 이용하는 경우에만 실질적인 절감 가능. 각 현재 요금과 포함 서비스를 비교해야 합니다."
    ]
  }
];
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty('SUB_NOTE_SHEET_URL');
  if (!url) throw new Error('SUB_NOTE_SHEET_URL 설정이 필요합니다.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.openByUrl(url).getSheetByName('discount_offers');
    if (!sheet || sheet.getLastRow() < 2) throw new Error('discount_offers 시트를 확인하세요.');
    var values = sheet.getRange(1, 1, sheet.getLastRow(), 9).getValues();
    var headers = ['id','serviceName','title','benefit','conditions','sourceUrl','validUntil','verifiedAt','status'];
    if (JSON.stringify(values[0]) !== JSON.stringify(headers)) throw new Error('할인 시트 헤더 불일치');
    function day(v) {
      return Object.prototype.toString.call(v) === '[object Date]' ? Utilities.formatDate(v,'Asia/Seoul','yyyy-MM-dd') : String(v || '').trim();
    }
    var changes = [];
    // Validate the entire repair before performing any writes.
    snapshot.forEach(function(o) {
      var matches = [];
      for (var i=1;i<values.length;i++) if (String(values[i][0]) === o.id) matches.push(i);
      if (matches.length !== 1) throw new Error('누락 또는 중복 ID: '+o.id);
      var row = matches[0], r = values[row];
      if (String(r[1]) !== o.serviceName || String(r[5]) !== o.sourceUrl || day(r[6]) !== o.validUntil || day(r[7]) !== o.verifiedAt || String(r[8]).trim() !== 'approved') throw new Error('검증 상태 또는 출처 변경: '+o.id);
      var current = JSON.stringify(r.slice(2,5));
      if (current === JSON.stringify(o.next)) return;
      if (current !== JSON.stringify(o.old)) throw new Error('기존 설명이 예상과 달라 변경하지 않습니다: '+o.id);
      changes.push({row:row+1, next:o.next, id:o.id});
    });
    changes.forEach(function(c) { sheet.getRange(c.row,3,1,3).setValues([c.next]); });
    SpreadsheetApp.flush();
    var check = sheet.getRange(1,1,sheet.getLastRow(),9).getValues();
    snapshot.forEach(function(o){
      var r = check.find(function(row){return String(row[0])===o.id;});
      if (!r || JSON.stringify(r.slice(2,5))!==JSON.stringify(o.next) || day(r[7])!==o.verifiedAt || r[8]!=='approved') throw new Error('동기화 결과 재확인 필요: '+o.id);
    });
    Logger.log('공식 혜택 설명 동기화 완료: '+changes.length+'건 수정, '+(snapshot.length-changes.length)+'건 이미 일치. 승인 상태·검증일 유지.');
  } finally { lock.releaseLock(); }
}
