// One-time append only; preserve existing data and approvals.
function appendDiscountCatalogV43() {
  var data = [
  [
    "catalog-v43-kb-need-pay",
    "Netflix",
    "KB NEED Pay 디지털 콘텐츠·멤버십 할인",
    "30% 할인, 월 통합 최대 5,000원",
    "전월 40만원 이상. 대상 OTT·Spotify·네이버플러스·컬리멤버스·배민클럽. 공식 정기결제 원칙, 지정 페이 예외 있음. 연회비 및 실적 유예 조건 확인. 1개 공용 한도.",
    "https://card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=09800&mainCC=a&solicitorcode=7030084000",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-shinhan-subscribe",
    "Netflix",
    "신한카드 구독 좋아요 디지털 구독 할인",
    "대상 정기결제 100%, 월 통합 12,000원 또는 20,000원 한도",
    "전월 40만원 이상 80만원 미만 12,000원, 80만원 이상 20,000원. 공식 직접 정기결제만. OTT·음악·전자책·멤버십·생활 대상 통합 한도, 인앱·통신 합산 제외. 연회비·신규 발급 확인.",
    "https://www.shinhancard.com/pconts/html/card/apply/credit/1220057_2207.html",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-kb-youth-a",
    "Netflix",
    "KB Youth Club 체크카드 A팩 OTT",
    "50%, 월 5,000원 한도 안내",
    "A/B 중 택1. 넷플릭스·유튜브·티빙·Spotify 대상. 카드 공식 검색 자료 기준, 실적·발급 자격·결제 제외 및 한도 세부 조건 재확인 필요.",
    "https://mapps.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=04124&mainCC=a",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-kb-youth-b",
    "네이버플러스",
    "KB Youth Club 체크카드 B팩 쇼핑 멤버십",
    "50%, 월 5,000원 한도 안내",
    "A/B 중 택1. 네이버플러스·쿠팡 와우 대상. 실적·발급 자격 및 정기결제 조건 재확인 필요. A팩과 중복 불가.",
    "https://mapps.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=04124&mainCC=a",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-kb-you-wish",
    "Netflix",
    "KB YOU Wish up OTT 할인",
    "OTT 정기결제 30% 안내",
    "카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 40만원 이상 구간 및 정확한 한도 확인 전 공개 보류.",
    "https://card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=09298&mainCC=a&solicitorcode=7030024780",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-kb-amex-blue",
    "Netflix",
    "American Express Blue KB국민카드 OTT 할인",
    "30% 안내",
    "카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 30만원 이상 구간, 상세 월 한도 확인 필요.",
    "https://card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=09115&mainCC=a",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-kb-my-wesh",
    "Netflix",
    "KB My WE:SH OTT 할인",
    "30% 안내",
    "카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 40만원 이상 구간, 대상 혜택 및 발급 여부 재확인.",
    "https://m.kbcard.com/CRD/DVIEW/MCAMCXHIACRC0002?allianceCode=09923&mainCC=b&solicitorcode=7035000001",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-hyundai-z-play",
    "Netflix",
    "현대카드 Z play 디지털 콘텐츠 할인",
    "10%, 월 통합 최대 10,000원 안내",
    "카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 넷플릭스·유튜브·디즈니+는 PC 공식 웹 결제수단 등록 필요. 전월 실적과 구간별 한도 확인 필요.",
    "https://card.hyundaicard.com/magazine/%EC%9C%A0%ED%8A%9C%EB%B8%8C-%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84-%ED%95%A0%EC%9D%B8-tip-%EC%9C%A0%ED%8A%9C%EB%B8%8C-%ED%94%84%EB%A6%AC%EB%AF%B8%EC%97%84-%EC%8B%B8%EA%B2%8C-%EB%B3%B4%EB%8A%94-%EB%B0%A9%EB%B2%95%EC%9D%80.hdc",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-hyundai-r",
    "Netflix",
    "현대카드 알파벳 R 디지털 콘텐츠 할인",
    "10% 청구 할인 안내",
    "카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 40만원 이상, 상세 한도 확인 전 공개 보류.",
    "https://card.hyundaicard.com/card/%EC%95%8C%ED%8C%8C%EB%B2%B3%EC%B9%B4%EB%93%9C.hdc",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-kb-tmap",
    "Netflix",
    "TMAP KB국민카드 OTT 할인",
    "10%, 월 5,000원 안내",
    "카드 보유 및 실적·연회비·월 통합한도 확인. 대상 공식 정기결제만 적용되며 인앱·통신사 합산 결제 등 제외될 수 있음. 서비스별 한도 중복 계산 금지. 전월 40만원 이상 구간 및 신규 발급 여부 재확인.",
    "https://card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076%3FmainCC%3Da%26cooperationcode%3D09389",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-skt-best-max-netflix",
    "Netflix",
    "SKT 베스트 Max 넷플릭스·추가 OTT",
    "월 1,000원부터, 최대 25,000원 할인",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT는 유튜브·Disney+·TVING·Wavve 중 하나.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009815",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-best-pro-netflix",
    "Netflix",
    "SKT 베스트 Pro 넷플릭스·추가 OTT",
    "월 1,000원부터, 최대 21,000원 할인",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 선택한 넷플릭스 등급에 따라 비용 상이.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009808",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-best109-netflix",
    "Netflix",
    "SKT 베스트 109 넷플릭스",
    "스탠다드 월 1,000원 안내",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT 없음.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009815",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-best99-netflix",
    "Netflix",
    "SKT 베스트 99 넷플릭스",
    "광고형 스탠다드 월 1,000원 안내",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 광고형 기능 제한.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009815",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-best89-netflix",
    "Netflix",
    "SKT 베스트 89 넷플릭스",
    "광고형 스탠다드 월 3,500원 안내",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 광고형 기능 제한.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009815",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-best-max-tw",
    "TVING",
    "SKT 베스트 MAX 티빙·웨이브",
    "월 1,000원부터, 최대 25,000원 할인",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT는 유튜브·넷플릭스·Disney+ 중 하나.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009810",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-best-pro-tw",
    "TVING",
    "SKT 베스트 PRO 티빙·웨이브",
    "월 1,000원부터, 최대 21,000원 할인",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT는 유튜브·넷플릭스·Disney+ 중 하나.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009810",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-best-109-tw",
    "TVING",
    "SKT 베스트 109 티빙·웨이브",
    "스탠다드 월 1,000원 안내",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT 선택 불가.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009810",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-best-99-tw",
    "TVING",
    "SKT 베스트 99 티빙·웨이브",
    "광고형 월 1,000원 안내",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT 선택 불가.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009810",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-best-89-tw",
    "TVING",
    "SKT 베스트 89 티빙·웨이브",
    "광고형 월 3,250원 안내",
    "해당 SKT 모바일 요금제를 이미 이용하거나 변경할 수 있는 고객. T우주 대상 상품 가입·계정 연결 필요. 통신 요금 별도이며 변경 시 할인 종료/중복 결제 주의. 월 추가액 및 혜택 기간 확인. 추가 OTT 선택 불가.",
    "https://m.tworld.co.kr/product/callplan?prod_id=NA00009810",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-skt-direct-netflix",
    "Netflix",
    "SKT 다이렉트5G 넷플릭스",
    "최대 월 13,500원 할인",
    "76/69/62 넷플릭스형. 대상 다이렉트5G 요금제 가입 및 지정 T우주 상품 선택 필요. 기존 통신료 대비 총비용과 현재 신규 가입 가능 여부 확인. 최대 할인은 모든 고객에게 적용되지 않음.",
    "https://m.shop.tworld.co.kr/exhibition/view?exhibitionId=P00000342",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-skt-direct-youtube",
    "YouTube Premium",
    "SKT 다이렉트5G 유튜브 프리미엄",
    "최대 월 13,900원 할인",
    "76 유튜브형. 대상 다이렉트5G 요금제 가입 및 지정 T우주 상품 선택 필요. 기존 통신료 대비 총비용과 현재 신규 가입 가능 여부 확인. 최대 할인은 모든 고객에게 적용되지 않음.",
    "https://m.shop.tworld.co.kr/exhibition/view?exhibitionId=P00000342",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-skt-direct-tving",
    "TVING",
    "SKT 다이렉트5G 티빙",
    "최대 100% 할인 안내",
    "76/69 티빙형. 대상 다이렉트5G 요금제 가입 및 지정 T우주 상품 선택 필요. 기존 통신료 대비 총비용과 현재 신규 가입 가능 여부 확인. 최대 할인은 모든 고객에게 적용되지 않음.",
    "https://m.shop.tworld.co.kr/exhibition/view?exhibitionId=P00000342",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-skt-direct-disney",
    "Disney+",
    "SKT 다이렉트5G 디즈니+",
    "최대 100% 할인 안내",
    "76/69 디즈니형. 대상 다이렉트5G 요금제 가입 및 지정 T우주 상품 선택 필요. 기존 통신료 대비 총비용과 현재 신규 가입 가능 여부 확인. 최대 할인은 모든 고객에게 적용되지 않음.",
    "https://m.shop.tworld.co.kr/exhibition/view?exhibitionId=P00000342",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-uplus-double",
    "Netflix",
    "LG U+ 유독 더블 스트리밍 연간권",
    "Netflix 광고형 + YouTube Premium 월 18,900원 안내",
    "12개월 약정 월별 결제 상품. 계정 연결, 기존 결제 중단, 중도해지·미납 할인반환금 확인. 단순 연간 선결제 상품 아님.",
    "https://www.lguplus.com/pogg/product/double-streaming-3rd/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-uplus-mvno",
    "유독",
    "LG U+ 알뜰폰 유독 할인쿠폰",
    "최대 4,400원 할인쿠폰 안내",
    "대상 알뜰폰 사업자 및 요금제, 쿠폰 발급 기간, 적용 상품 확인 필요. 차액 이월·환불 없음.",
    "https://www.lguplus.com/pogg/event/mvno",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-kt-tv-choice",
    "Netflix",
    "KT 지니 TV 초이스 결합",
    "대상 TV 요금제에 OTT 1종 선택",
    "Netflix·YouTube Premium·TVING·Disney+ 등 중 택1. TV 및 인터넷 요금·약정·셋톱박스 비용 별도, 기존 구독 중복 방지. 요금제별 등급과 실제 총액 확인.",
    "https://product.kt.com/wDic/productDetail.do?ItemCode=1515",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-kt-mobile-netflix",
    "Netflix",
    "KT 모바일 넷플릭스 초이스",
    "대상 모바일 요금제 Netflix 혜택 제공",
    "프리미엄·스페셜·베이직 및 최신 초이스 구성을 확인. 휴대폰 요금 별도, 계정 연결·기존 구독 확인.",
    "https://product.kt.com/wDic/simple/mNetflix.do",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-kt-mobile-tgm",
    "TVING",
    "KT 모바일 티빙·지니·밀리 초이스",
    "대상 요금제에 티빙·지니·밀리 제공 안내",
    "모바일 초이스 요금제 가입 필요. 공식 상품 안내에서 제공 등급 및 대상 서비스·변경 조건 확인. 통신료 별도.",
    "https://m.product.kt.com/static/prodetail/1485/mobile/m_htmlUploadType_20260626093203.html",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-naver-family",
    "네이버플러스",
    "네이버플러스 패밀리 초대",
    "대표 외 가족·친구 최대 3명 무료 가입",
    "기존 미가입자 초대, 실명 기준 중복 가입 불가. 디지털 콘텐츠는 대표 포함 1명만 이용 가능. 쇼핑 혜택과 디지털 콘텐츠 권한 구분.",
    "https://help.naver.com/service/23168/contents/14319",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-naver-mybox",
    "네이버 MYBOX",
    "네이버플러스 MYBOX 80GB 제공",
    "패밀리 대표 MYBOX 80GB 추가요금 없음",
    "네이버플러스 구독료 별도. 대표만 제공, 80GB 및 파일당 용량 제한 확인. 기존 MYBOX 유료 상품과 중복·전환 조건 확인.",
    "https://help.naver.com/service/23168/contents/19910",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-mybox-annual",
    "네이버 MYBOX",
    "MYBOX+ 연간 정기결제",
    "월간 대비 17% 할인",
    "같은 저장 용량의 월간/연간 상품 비교. 연간 선결제 및 환불 조건 확인. 네이버플러스 MYBOX 업그레이드와 별도 상품.",
    "https://help.naver.com/service/5594/contents/18360?osType=PC",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-naver-yogipass",
    "요기패스X",
    "네이버플러스 요기요 무료배달·포장 할인",
    "멤버십 라이프 혜택 제공",
    "네이버플러스 회원 대상, 네이버 계정으로 요기요 연결. 기존 요기요 유료 이용권 종료 후 전환 필요. 지역·가게·주문 조건에 따라 달라짐.",
    "https://help.naver.com/service/23168/contents/23398?lang=ko&osType=COMMONOS",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-google-ai-annual",
    "Google AI Pro",
    "Google AI Pro 연간 결제 프로모션",
    "공식 한국 안내 40% 할인 표시",
    "기간 한정, 실제 한국 계정에서 할인 기간·첫해/갱신 요금·선결제 확인 필요. 종료일 미확인으로 공개 보류.",
    "https://one.google.com/intl/ko_kr/about/google-ai-plans/",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-github-pro-edu",
    "GitHub",
    "GitHub Pro 학생 혜택",
    "인증 학생 무료",
    "GitHub Education 학생 인증 및 재학 자격 유지 필요. Copilot과 별도 플랜.",
    "https://github.com/education/students",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-datacamp-edu",
    "DataCamp",
    "DataCamp GitHub 학생 혜택",
    "3개월 무료",
    "GitHub Student Developer Pack 자격 및 기존 DataCamp 구독자가 아닌 경우. 체험 종료 후 유료 구독 필요.",
    "https://www.datacamp.com/ko/github-students",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-termius-edu",
    "Termius",
    "Termius 학생 혜택",
    "Pro·Team 기능 무료",
    "GitHub Student Developer Pack 인증 및 학생 자격 유지. 개인/팀 정책 확인.",
    "https://www.termius.com/education",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-gitkraken-edu",
    "GitKraken",
    "GitKraken 학생 혜택",
    "6개월 무료, 이후 Pro 75~80% 할인 안내",
    "GitHub Student Developer Pack 학생 인증. 통화 및 이후 학생 가격은 구매 화면 확인.",
    "https://www.gitkraken.com/github-student-developer-pack-bundle",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-frontendmasters-edu",
    "Frontend Masters",
    "Frontend Masters 학생 혜택",
    "6개월 무료",
    "GitHub Student Developer Pack 가입 학생. 체험 종료 및 가입 조건 확인.",
    "https://frontendmasters.com/welcome/github-student-developers/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-unity-edu",
    "Unity",
    "Unity Student 플랜",
    "학생 무료 라이선스",
    "개인 기기에서 학습 및 제작 목적. 학생 자격 인증, 라이선스 사용 조건 및 상업용 플랜 차이 확인.",
    "https://unity.com/products/unity-student",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-wolfram-edu",
    "Wolfram Alpha",
    "Wolfram|Alpha Pro 학생 구독",
    "학생 할인 구독 제공",
    "학교 이메일 등 자격 인증 필요. 학생용 등급과 현재 결제 통화·세금 확인.",
    "https://www.wolframalpha.com/input/pro/students/verify.jsp",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-grammarly-year",
    "Grammarly",
    "Grammarly Pro 연간 결제",
    "월 $30 → 연 $144 (월 환산 $12), 1인 기준",
    "동일 Pro 플랜 미국 달러 안내 기준. 연간 선결제 및 좌석당 가격, 지역 세금과 실제 결제 확인.",
    "https://support.grammarly.com/hc/en-us/articles/115000090011-How-much-does-Grammarly-Pro-cost",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-grammarly-quarter",
    "Grammarly",
    "Grammarly Pro 분기 결제",
    "월 $30 → 3개월 $60 (월 환산 $20), 1인 기준",
    "동일 Pro 플랜 미국 달러 안내 기준. 분기 선결제, 좌석당 가격 및 세금 확인.",
    "https://support.grammarly.com/hc/en-us/articles/115000090011-How-much-does-Grammarly-Pro-cost",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-coursera-year",
    "Coursera",
    "Coursera Plus 연간 구독",
    "연 $399 안내",
    "미국 달러 기준, 국내 실제 금액과 월간 요금 비교. 연간 결제는 14일 이내 환불 요청 가능, 조건 확인.",
    "https://www.coursera.org/courseraplus/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-coursera-trial",
    "Coursera",
    "Coursera Plus 월간 체험",
    "7일 무료 체험 안내",
    "대상 월간 플랜 신규 가입자, 체험 종료 후 유료 결제 및 취소 조건 확인. 계정별 적용 가능 여부 확인.",
    "https://www.coursera.org/courseraplus/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-duolingo-family",
    "Duolingo",
    "Super Duolingo 패밀리 플랜",
    "최대 6계정 공유",
    "가족 플랜 구매 및 초대. 개별 플랜과 실제 한국 결제 가격, 계정 자격 확인. 단독 가입자 절감액 자동 계산 제외.",
    "https://blog.duolingo.com/plus-family-plan/",
    "",
    "2026-11-27",
    "approved"
  ],
  [
    "catalog-v43-strava-family",
    "Strava",
    "Strava 패밀리 플랜",
    "대표 포함 최대 4명 연간 구독 공유",
    "지원 국가 및 거주 지역, 기존 구독 종료, 실제 플랜 가격 확인. 한국 제공 여부 재확인 전 공개 보류.",
    "https://support.strava.com/en-us/articles/15401631-what-is-strava-s-family-plan",
    "",
    "2026-11-27",
    "needs_review"
  ],
  [
    "catalog-v43-zoom-bf",
    "Zoom",
    "Zoom Workplace Pro 블랙프라이데이 할인",
    "대상 신규/Basic 고객 30% 안내",
    "선택 상품 월간 3개월 또는 연간 1년, 지역 및 행사 종료일 확인 전 공개 보류.",
    "https://www.zoom.com/en/lp/promo-free?itm_content=freeupgrade&zcid=36494",
    "",
    "2026-11-27",
    "needs_review"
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
    Logger.log('v4.3 할인 후보 추가: '+additions.length+'건, 이미 일치: '+(data.length-additions.length)+'건. 기존 데이터 유지.');
  } finally {lock.releaseLock();}
}
