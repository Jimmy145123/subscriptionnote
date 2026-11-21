# 공식 출처 기반 할인 DB 구축 기록 (2026-11-21)

조회일: 2026-11-21. 금액/혜택은 **실시간 값이 아니며**, 구독 전 해당 사업자 공식 페이지에서 재확인해야 합니다.

## 적용 기준

- 공식 페이지에서 할인/요금제와 기본 조건이 확인되면 `approved`로 공개. 확인되지 않은 금액·한시 혜택은 `needs_review`.
- 실제로 해지가 진행되거나 할인 적용을 대행하지 않습니다.
- 기존 상품과 기능이 달라지는 경우 경고하고, 타 서비스 가입비나 여러 사람의 분담이 필요한 비교는 절감액 자동 계산에서 제외합니다.

## 공개 승인 목록 (13건)

| 서비스 | 혜택 | 공식 출처 |
|---|---|---|
| Spotify | Spotify Premium 학생 요금제 | https://www.spotify.com/kr-ko/student/ |
| Spotify | Spotify Premium 베이직 전환 | https://www.spotify.com/kr-ko/premium/ |
| Spotify | Spotify Premium 듀오 요금제 | https://support.spotify.com/kr-ko/article/duo-plan/ |
| 유튜브 프리미엄 | YouTube Premium Lite 전환 | https://blog.youtube/intl/ko-kr/news-and-events/yt-premium-lite-kr/ |
| 네이버플러스 | 네이버플러스 연간 결제 전환 | https://help.naver.com/service/23168/contents/22358?osType=COMMONOS |
| 넷플릭스 | 네이버플러스에서 Netflix 광고형 스탠다드 이용 | https://help.naver.com/service/23168/contents/23884?lang=ko&osType=COMMONOS |
| Spotify | 네이버플러스에서 Spotify Premium 베이직 이용 | https://help.naver.com/service/23168/contents/19902?osType=COMMONOS |
| PC Game Pass | 네이버플러스에서 PC Game Pass 이용 | https://help.naver.com/service/23168/contents/21904?lang=ko&osType=COMMONOS |
| 디즈니플러스 | LG U+ 유독 Disney+ 스탠다드 | https://www.lguplus.com/pogg/product/%EB%94%94%EC%A6%88%EB%8B%88%ED%94%8C%EB%9F%AC%EC%8A%A4-%EC%9B%94%EC%A0%95%EC%95%A1-%EA%B5%AC%EB%8F%85 |
| 디즈니플러스 | LG U+ 유독 Disney+ 프리미엄 | https://www.lguplus.com/pogg/product/%EB%94%94%EC%A6%88%EB%8B%88%ED%94%8C%EB%9F%AC%EC%8A%A4-%EC%9B%94%EC%A0%95%EC%95%A1-%EA%B5%AC%EB%8F%85 |
| Apple Music | Apple Music 가족 요금제 | https://www.apple.com/kr/apple-music/ |
| Apple Music | Apple Music 학생 구독 | https://support.apple.com/ko-kr/106008 |
| Apple One | Apple One 결합 요금제 | https://www.apple.com/kr/apple-one/ |

## 추가 검증 대기 (8건)

다음 후보는 확인한 공식 페이지에서 정확한 가격, 적용 기간 또는 자격 조건을 재현하지 못하여 공개 추천에서는 제외했습니다.

| 서비스 | 후보 | 상태 |
|---|---|---|
| Spotify | Spotify Premium 개인 신규 3개월 무료 | needs_review |
| 넷플릭스 | Netflix 광고형 스탠다드 전환 | needs_review |
| 넷플릭스 | 네이버플러스 경유 Netflix 스탠다드 | needs_review |
| 넷플릭스 | 네이버플러스 경유 Netflix 프리미엄 | needs_review |
| 넷플릭스 | LG U+ 유독 Netflix 광고형 스탠다드 | needs_review |
| 티빙 | LG U+ 유독 TVING 광고형 스탠다드 | needs_review |
| 티빙 | LG U+ VIP 추가 할인 TVING 광고형 | needs_review |
| 네이버플러스 | 네이버플러스 스튜던트 신규 혜택 | needs_review |

## 실제 동작과 한계

1. 등록된 구독의 브랜드명과 공식 할인/대안 브랜드를 연결합니다.
2. 학생/기존 네이버플러스 회원/U+ VIP/신규가입 여부를 선택하면 조건 적합성을 사용자 입력값 기준으로 표시합니다.
3. 가격 비교는 `plan_switch` 또는 `annual_prepaid`에서만 내 등록 금액과 새 월 가격을 단순 비교합니다. 세금·기능 차이·중복 청구를 별도로 고려해야 합니다.
4. 검증일이 오래되면 수동으로 다시 확인하는 것이 운영에 필요합니다. **현재 자동 재검증 기능은 없습니다.**
5. 실서비스 Google Sheets에는 원래 가상 예시 세 건을 `archived_demo`로 보관하고 승인 혜택을 추가했습니다. 기존 구독 데이터는 수정하지 않았습니다.
