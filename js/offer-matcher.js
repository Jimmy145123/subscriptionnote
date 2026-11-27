/* Rule-based subscription-to-offer matching. No AI inference or invented savings. */
(function (global) {
  'use strict';
  const services = [
  {
    "key": "youtube-premium",
    "name": "YouTube Premium",
    "category": "영상",
    "aliases": [
      "유튜브",
      "youtube",
      "yt premium",
      "유튜브 프리미엄",
      "유튜브 프리미엄 라이트",
      "YouTube Premium Lite",
      "유튜브프리미엄라이트",
      "유튜브 프리미엄 가족"
    ]
  },
  {
    "key": "youtube-music",
    "name": "YouTube Music",
    "category": "음악",
    "aliases": [
      "유튜브 뮤직",
      "YouTube Music Premium",
      "유튜브 뮤직 프리미엄",
      "yt music"
    ]
  },
  {
    "key": "spotify",
    "name": "Spotify",
    "category": "음악",
    "aliases": [
      "스포티파이",
      "Spotify Premium",
      "Spotify Premium 학생",
      "Spotify Premium Basic",
      "Spotify Premium Duo",
      "스포티파이 프리미엄",
      "스포티파이 학생",
      "Spotify Student",
      "Spotify Basic",
      "Spotify Duo"
    ]
  },
  {
    "key": "netflix",
    "name": "Netflix",
    "category": "영상",
    "aliases": [
      "넷플릭스",
      "넷플",
      "Netflix Standard",
      "Netflix Premium",
      "Netflix 광고형",
      "넷플릭스 스탠다드",
      "넷플릭스 프리미엄",
      "넷플릭스 광고형",
      "넷플릭스 광고형 스탠다드"
    ]
  },
  {
    "key": "naverplus",
    "name": "네이버플러스",
    "category": "기타",
    "aliases": [
      "naverplus",
      "네이버 멤버십",
      "네이버플러스 멤버십",
      "Naver Plus Membership",
      "네이버+",
      "네이버플러스 스튜던트"
    ]
  },
  {
    "key": "disney",
    "name": "Disney+",
    "category": "영상",
    "aliases": [
      "디즈니플러스",
      "disneyplus",
      "디즈니+",
      "Disney+ Standard",
      "Disney+ Premium",
      "디즈니플러스 스탠다드",
      "디즈니플러스 프리미엄"
    ]
  },
  {
    "key": "tving",
    "name": "TVING",
    "category": "영상",
    "aliases": [
      "티빙",
      "티빙 스탠다드",
      "티빙 베이직",
      "티빙 프리미엄",
      "TVING Standard",
      "티빙 광고형 스탠다드"
    ]
  },
  {
    "key": "wavve",
    "name": "Wavve",
    "category": "영상",
    "aliases": [
      "웨이브",
      "웨이브 스탠다드",
      "Wavve Standard"
    ]
  },
  {
    "key": "watcha",
    "name": "WATCHA",
    "category": "영상",
    "aliases": [
      "왓챠"
    ]
  },
  {
    "key": "coupangplay",
    "name": "쿠팡플레이",
    "category": "영상",
    "aliases": [
      "coupang play"
    ]
  },
  {
    "key": "coupangwow",
    "name": "쿠팡 와우",
    "category": "기타",
    "aliases": [
      "쿠팡와우",
      "와우 멤버십",
      "coupang wow"
    ]
  },
  {
    "key": "applemusic",
    "name": "Apple Music",
    "category": "음악",
    "aliases": [
      "애플뮤직",
      "Apple Music Student",
      "Apple Music Family",
      "애플뮤직 학생",
      "애플뮤직 가족"
    ]
  },
  {
    "key": "appleone",
    "name": "Apple One",
    "category": "기타",
    "aliases": [
      "애플원",
      "애플 원"
    ]
  },
  {
    "key": "appletv",
    "name": "Apple TV+",
    "category": "영상",
    "aliases": [
      "Apple TV",
      "애플티비",
      "애플tv+",
      "애플 TV 플러스"
    ]
  },
  {
    "key": "applearcade",
    "name": "Apple Arcade",
    "category": "기타",
    "aliases": [
      "애플 아케이드"
    ]
  },
  {
    "key": "icloud",
    "name": "iCloud+",
    "category": "클라우드",
    "aliases": [
      "아이클라우드",
      "icloud",
      "아이클라우드 플러스",
      "iCloud Plus"
    ]
  },
  {
    "key": "melon",
    "name": "멜론",
    "category": "음악",
    "aliases": [
      "melon",
      "멜론 스트리밍"
    ]
  },
  {
    "key": "genie",
    "name": "지니뮤직",
    "category": "음악",
    "aliases": [
      "genie",
      "genie music",
      "지니"
    ]
  },
  {
    "key": "flo",
    "name": "FLO",
    "category": "음악",
    "aliases": [
      "플로"
    ]
  },
  {
    "key": "vibe",
    "name": "VIBE",
    "category": "음악",
    "aliases": [
      "바이브",
      "네이버 바이브"
    ]
  },
  {
    "key": "bugs",
    "name": "벅스",
    "category": "음악",
    "aliases": [
      "bugs",
      "벅스뮤직"
    ]
  },
  {
    "key": "pcgamepass",
    "name": "PC Game Pass",
    "category": "기타",
    "aliases": [
      "pc 게임패스",
      "PC게임패스"
    ]
  },
  {
    "key": "xboxgamepass",
    "name": "Xbox Game Pass",
    "category": "기타",
    "aliases": [
      "xbox 게임패스",
      "엑스박스 게임패스",
      "게임패스",
      "Game Pass",
      "Xbox Game Pass Ultimate",
      "Xbox Game Pass Premium",
      "Xbox Game Pass Essential"
    ]
  },
  {
    "key": "psplus",
    "name": "PlayStation Plus",
    "category": "기타",
    "aliases": [
      "PS Plus",
      "PS+",
      "플레이스테이션 플러스",
      "PS Plus Essential",
      "PS Plus Extra",
      "PS Plus Deluxe",
      "PS Plus Premium"
    ]
  },
  {
    "key": "nintendoonline",
    "name": "Nintendo Switch Online",
    "category": "기타",
    "aliases": [
      "닌텐도 스위치 온라인",
      "닌텐도 온라인",
      "NSO"
    ]
  },
  {
    "key": "chatgpt",
    "name": "ChatGPT",
    "category": "AI·생산성",
    "aliases": [
      "챗지피티",
      "챗gpt",
      "chat gpt",
      "ChatGPT Plus",
      "ChatGPT Pro",
      "ChatGPT Go",
      "챗GPT 플러스",
      "챗지피티 플러스"
    ]
  },
  {
    "key": "claude",
    "name": "Claude",
    "category": "AI·생산성",
    "aliases": [
      "클로드",
      "Claude Pro",
      "Claude Max",
      "클로드 프로"
    ]
  },
  {
    "key": "gemini",
    "name": "Google AI Pro",
    "category": "AI·생산성",
    "aliases": [
      "Gemini",
      "제미나이",
      "Gemini Advanced",
      "Google AI Plus",
      "Google AI Ultra",
      "구글 AI 프로",
      "Gemini Pro"
    ]
  },
  {
    "key": "perplexity",
    "name": "Perplexity",
    "category": "AI·생산성",
    "aliases": [
      "퍼플렉시티",
      "Perplexity Pro",
      "Perplexity Education Pro"
    ]
  },
  {
    "key": "notion",
    "name": "Notion",
    "category": "AI·생산성",
    "aliases": [
      "노션",
      "Notion Plus",
      "Notion Business",
      "노션 플러스"
    ]
  },
  {
    "key": "notionai",
    "name": "Notion AI",
    "category": "AI·생산성",
    "aliases": [
      "노션 AI"
    ]
  },
  {
    "key": "adobecc",
    "name": "Adobe Creative Cloud",
    "category": "AI·생산성",
    "aliases": [
      "Adobe CC",
      "어도비 크리에이티브 클라우드",
      "크리에이티브 클라우드",
      "Creative Cloud",
      "Creative Cloud Pro"
    ]
  },
  {
    "key": "photoshop",
    "name": "Adobe Photoshop",
    "category": "AI·생산성",
    "aliases": [
      "포토샵",
      "Photoshop"
    ]
  },
  {
    "key": "illustrator",
    "name": "Adobe Illustrator",
    "category": "AI·생산성",
    "aliases": [
      "일러스트레이터",
      "Illustrator"
    ]
  },
  {
    "key": "microsoft365",
    "name": "Microsoft 365",
    "category": "AI·생산성",
    "aliases": [
      "MS365",
      "Office 365",
      "오피스365",
      "Microsoft 365 Personal",
      "Microsoft 365 Family",
      "마이크로소프트 365",
      "Microsoft 365 Premium"
    ]
  },
  {
    "key": "canva",
    "name": "Canva",
    "category": "AI·생산성",
    "aliases": [
      "캔바",
      "Canva Pro"
    ]
  },
  {
    "key": "figma",
    "name": "Figma",
    "category": "AI·생산성",
    "aliases": [
      "피그마",
      "Figma Professional"
    ]
  },
  {
    "key": "githubcopilot",
    "name": "GitHub Copilot",
    "category": "AI·생산성",
    "aliases": [
      "깃허브 코파일럿",
      "GitHub Copilot Pro",
      "Github Copilot Student"
    ]
  },
  {
    "key": "github",
    "name": "GitHub",
    "category": "AI·생산성",
    "aliases": [
      "깃허브",
      "GitHub Pro"
    ]
  },
  {
    "key": "jetbrains",
    "name": "JetBrains",
    "category": "AI·생산성",
    "aliases": [
      "젯브레인",
      "JetBrains All Products Pack",
      "JetBrains Student Pack"
    ]
  },
  {
    "key": "pycharm",
    "name": "PyCharm",
    "category": "AI·생산성",
    "aliases": [
      "파이참",
      "PyCharm Professional"
    ]
  },
  {
    "key": "intellij",
    "name": "IntelliJ IDEA",
    "category": "AI·생산성",
    "aliases": [
      "인텔리제이",
      "IntelliJ",
      "IntelliJ IDEA Ultimate"
    ]
  },
  {
    "key": "autodesk",
    "name": "Autodesk",
    "category": "AI·생산성",
    "aliases": [
      "오토데스크"
    ]
  },
  {
    "key": "autocad",
    "name": "AutoCAD",
    "category": "AI·생산성",
    "aliases": [
      "오토캐드"
    ]
  },
  {
    "key": "cursor",
    "name": "Cursor",
    "category": "AI·생산성",
    "aliases": [
      "커서",
      "Cursor Pro"
    ]
  },
  {
    "key": "overleaf",
    "name": "Overleaf",
    "category": "AI·생산성",
    "aliases": [
      "오버리프"
    ]
  },
  {
    "key": "todoist",
    "name": "Todoist",
    "category": "AI·생산성",
    "aliases": [
      "투두이스트",
      "Todoist Pro"
    ]
  },
  {
    "key": "quizlet",
    "name": "Quizlet",
    "category": "AI·생산성",
    "aliases": [
      "퀴즐렛",
      "Quizlet Plus"
    ]
  },
  {
    "key": "1password",
    "name": "1Password",
    "category": "AI·생산성",
    "aliases": [
      "원패스워드",
      "1Password Individual",
      "1Password Families"
    ]
  },
  {
    "key": "grammarly",
    "name": "Grammarly",
    "category": "AI·생산성",
    "aliases": [
      "그래머리",
      "Grammarly Pro"
    ]
  },
  {
    "key": "evernote",
    "name": "Evernote",
    "category": "AI·생산성",
    "aliases": [
      "에버노트"
    ]
  },
  {
    "key": "googleone",
    "name": "Google One",
    "category": "클라우드",
    "aliases": [
      "구글원",
      "구글 원"
    ]
  },
  {
    "key": "googleworkspace",
    "name": "Google Workspace",
    "category": "AI·생산성",
    "aliases": [
      "구글 워크스페이스"
    ]
  },
  {
    "key": "dropbox",
    "name": "Dropbox",
    "category": "클라우드",
    "aliases": [
      "드롭박스",
      "Dropbox Plus"
    ]
  },
  {
    "key": "onedrive",
    "name": "OneDrive",
    "category": "클라우드",
    "aliases": [
      "원드라이브"
    ]
  },
  {
    "key": "mybox",
    "name": "네이버 MYBOX",
    "category": "클라우드",
    "aliases": [
      "마이박스",
      "MYBOX",
      "Naver MYBOX"
    ]
  },
  {
    "key": "millie",
    "name": "밀리의 서재",
    "category": "기타",
    "aliases": [
      "밀리",
      "millie",
      "millie의 서재"
    ]
  },
  {
    "key": "ridiselect",
    "name": "리디셀렉트",
    "category": "기타",
    "aliases": [
      "RIDI Select",
      "리디 셀렉트"
    ]
  },
  {
    "key": "class101",
    "name": "CLASS101",
    "category": "기타",
    "aliases": [
      "클래스101",
      "클래스 101"
    ]
  },
  {
    "key": "duolingo",
    "name": "Duolingo",
    "category": "기타",
    "aliases": [
      "듀오링고",
      "Super Duolingo"
    ]
  },
  {
    "key": "kurly",
    "name": "컬리멤버스",
    "category": "기타",
    "aliases": [
      "컬리 멤버스",
      "kurly members"
    ]
  },
  {
    "key": "baeminclub",
    "name": "배민클럽",
    "category": "기타",
    "aliases": [
      "배민 클럽",
      "배달의민족 클럽"
    ]
  },
  {
    "key": "tworld",
    "name": "T우주",
    "category": "기타",
    "aliases": [
      "T 우주",
      "우주패스",
      "T우주패스"
    ]
  },
  {
    "key": "uplus",
    "name": "유독",
    "category": "기타",
    "aliases": [
      "LG U+ 유독",
      "유플러스 유독"
    ]
  },
  {
    "key": "storytel",
    "name": "Storytel",
    "category": "기타",
    "aliases": [
      "스토리텔"
    ]
  },
  {
    "key": "nordvpn",
    "name": "NordVPN",
    "category": "AI·생산성",
    "aliases": [
      "노드VPN"
    ]
  },
  {
    "key": "surfshark",
    "name": "Surfshark",
    "category": "AI·생산성",
    "aliases": [
      "서프샤크"
    ]
  },
  {
    "key": "linkedin",
    "name": "LinkedIn Premium",
    "category": "AI·생산성",
    "aliases": [
      "링크드인 프리미엄"
    ]
  },
  {
    "key": "coursera",
    "name": "Coursera",
    "category": "기타",
    "aliases": [
      "코세라",
      "Coursera Plus"
    ]
  },
  {
    "key": "headspace",
    "name": "Headspace",
    "category": "기타",
    "aliases": [
      "헤드스페이스"
    ]
  },
  {
    "key": "calm",
    "name": "Calm",
    "category": "기타",
    "aliases": [
      "캄"
    ]
  },
  {
    "key": "strava",
    "name": "Strava",
    "category": "기타",
    "aliases": [
      "스트라바"
    ]
  },
  {
    "key": "chzzk",
    "name": "치지직",
    "category": "영상",
    "aliases": [
      "CHZZK"
    ]
  },
  {
    "key": "soop",
    "name": "SOOP",
    "category": "영상",
    "aliases": [
      "숲",
      "아프리카TV"
    ]
  },
  {
    "key": "twitch",
    "name": "Twitch",
    "category": "영상",
    "aliases": [
      "트위치"
    ]
  },
  {
    "key": "discord",
    "name": "Discord Nitro",
    "category": "AI·생산성",
    "aliases": [
      "디스코드 니트로",
      "Discord"
    ]
  },
  {
    "key": "zoom",
    "name": "Zoom",
    "category": "AI·생산성",
    "aliases": [
      "줌",
      "Zoom Pro"
    ]
  },
  {
    "key": "slack",
    "name": "Slack",
    "category": "AI·생산성",
    "aliases": [
      "슬랙"
    ]
  },
  {
    "key": "kakaotalk",
    "name": "카카오톡 톡서랍",
    "category": "클라우드",
    "aliases": [
      "톡서랍",
      "톡서랍 플러스"
    ]
  },
  {
    "key": "kakaoemoticon",
    "name": "카카오 이모티콘 플러스",
    "category": "기타",
    "aliases": [
      "이모티콘 플러스"
    ]
  },
  {
    "key": "brunch",
    "name": "브런치스토리",
    "category": "기타",
    "aliases": [
      "브런치"
    ]
  },
  {
    "key": "kakaopage",
    "name": "카카오페이지",
    "category": "기타",
    "aliases": [
      "kakaopage"
    ]
  },
  {
    "key": "series",
    "name": "네이버 시리즈",
    "category": "기타",
    "aliases": [
      "네이버시리즈"
    ]
  },
  {
    "key": "webtoon",
    "name": "네이버웹툰",
    "category": "기타",
    "aliases": [
      "네이버 웹툰"
    ]
  },
  {
    "key": "nfl",
    "name": "NFL Game Pass",
    "category": "영상",
    "aliases": [
      "NFL 게임패스"
    ]
  },
  {
    "key": "nba",
    "name": "NBA League Pass",
    "category": "영상",
    "aliases": [
      "NBA 리그패스"
    ]
  },
  {
    "key": "yogipass",
    "name": "요기패스X",
    "category": "기타",
    "aliases": [
      "요기패스",
      "요기요 요기패스",
      "요기패스 X",
      "Yogipass"
    ]
  },
  {
    "key": "laundry",
    "name": "세탁특공대",
    "category": "기타",
    "aliases": [
      "세탁 특공대"
    ]
  },
  {
    "key": "datacamp",
    "name": "DataCamp",
    "category": "기타",
    "aliases": [
      "데이터캠프",
      "DataCamp Premium"
    ]
  },
  {
    "key": "termius",
    "name": "Termius",
    "category": "AI·생산성",
    "aliases": [
      "터미우스",
      "Termius Pro"
    ]
  },
  {
    "key": "gitkraken",
    "name": "GitKraken",
    "category": "AI·생산성",
    "aliases": [
      "깃크라켄",
      "GitKraken Pro"
    ]
  },
  {
    "key": "frontendmasters",
    "name": "Frontend Masters",
    "category": "기타",
    "aliases": [
      "프론트엔드 마스터스",
      "FrontendMasters"
    ]
  },
  {
    "key": "unity",
    "name": "Unity",
    "category": "AI·생산성",
    "aliases": [
      "유니티",
      "Unity Pro",
      "Unity Student"
    ]
  },
  {
    "key": "wolfram",
    "name": "Wolfram Alpha",
    "category": "AI·생산성",
    "aliases": [
      "Wolfram|Alpha",
      "WolframAlpha",
      "Wolfram Alpha Pro",
      "울프럼알파",
      "울프람알파"
    ]
  }
];
  function cleaned(input) {
    return String(input == null ? '' : input).toLowerCase().normalize('NFKC').replace(/[\s.\-_()·]/g,'');
  }
  const index = new Map();
  for (const service of services) {
    for (const name of [service.name, ...service.aliases]) {
      const key=cleaned(name);
      if(index.has(key) && index.get(key)!==service) throw new Error('Ambiguous service alias: '+name);
      index.set(key,service);
    }
  }
  function identify(input) { return index.get(cleaned(input)) || null; }
  function normalizedService(input) {
    const known=identify(input);
    // Prefix/partial matches are suggestions only; unknown names remain exact.
    return known?known.key:cleaned(input);
  }
  function suggestions(input, limit=8) {
    const q=cleaned(input);
    if(!q)return services.slice(0,limit);
    const scored=services.map(s=>({s,rank:Math.min(...[s.name,...s.aliases].map(n=>{
      const v=cleaned(n);return v===q?0:v.startsWith(q)?1:v.includes(q)?2:99;
    }))})).filter(x=>x.rank<99).sort((a,b)=>a.rank-b.rank);
    return scored.slice(0,limit).map(x=>x.s);
  }
  function matches(subscription, offer) {
    const a = normalizedService(subscription && subscription.name);
    const b = normalizedService(offer && offer.serviceName);
    return Boolean(a && b && (a === b || (Array.isArray(offer.relatedServiceKeys) && offer.relatedServiceKeys.includes(a))));
  }
  function matchingOffers(subscriptions, offers) {
    return (offers || []).filter(o => (subscriptions || []).some(s => matches(s,o)));
  }
  function coveredSubscriptions(subscriptions, offers) {
    return (subscriptions || []).filter(s => (offers || []).some(o => matches(s,o)));
  }
  function monthlySpend(subscriptions) {
    return (subscriptions || []).reduce((sum, item) => {
      const n = Number(item.amount);
      if (!Number.isFinite(n) || n < 0) return sum;
      return sum + n / (item.cycle === 'yearly' ? 12 : 1);
    }, 0);
  }
  const api = { identify, suggestions, services, normalizedService, matches, matchingOffers, coveredSubscriptions, monthlySpend };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SubscriptionNoteMatching = api;
})(typeof window !== 'undefined' ? window : globalThis);
