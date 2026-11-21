/* Rule-based subscription-to-offer matching. No AI inference or invented savings. */
(function (global) {
  'use strict';
  const aliases = [
    ['youtube-premium', ['유튜브프리미엄','youtubepremium','ytpremium']],
    ['naverplus', ['네이버플러스','naverplus','네이버멤버십','네이버플러스멤버십']],
    ['applemusic', ['애플뮤직','applemusic','apple music']],
    ['pcgamepass', ['pcgamepass','pc game pass','게임패스','xboxgamepass']],
    ['youtube-music', ['유튜브뮤직','youtubemusic']],
    ['chatgpt', ['chatgpt','챗지피티','챗gpt','openai','오픈ai']],
    ['netflix', ['넷플릭스','netflix']],
    ['melon', ['멜론','melon']],
    ['spotify', ['스포티파이','spotify']],
    ['disney', ['디즈니플러스','disneyplus','디즈니+','disney+']],
    ['tving', ['티빙','tving']],
    ['wavve', ['웨이브','wavve']],
    ['coupangplay', ['쿠팡플레이','coupangplay']],
    ['notion', ['노션','notion']],
    ['googleone', ['구글원','googleone']],
    ['icloud', ['아이클라우드','icloud']],
  ];
  function cleaned(input) {
    return String(input == null ? '' : input).toLowerCase().normalize('NFKC').replace(/[\s.\-_()·]/g,'');
  }
  function normalizedService(input) {
    const t = cleaned(input);
    if (!t) return '';
    for (const [key, names] of aliases) {
      if (names.some(name => t.startsWith(cleaned(name)))) return key;
    }
    // Unknown service names require an exact normalized match: no vague substring matches.
    return t;
  }
  function matches(subscription, offer) {
    const a = normalizedService(subscription && subscription.name);
    const b = normalizedService(offer && offer.serviceName);
    return Boolean(a && b && a === b);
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
  const api = { normalizedService, matches, matchingOffers, coveredSubscriptions, monthlySpend };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SubscriptionNoteMatching = api;
})(typeof window !== 'undefined' ? window : globalThis);
