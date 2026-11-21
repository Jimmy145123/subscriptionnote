/* Shared, pure freshness and official-source guard (browser + Node tests). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SubscriptionNoteOfferHealth = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const MAX_VERIFICATION_AGE_DAYS = 30;
  function parseDay(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const time = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : NaN;
  }
  function evaluate(offer, monitor, today) {
    const nowText = typeof today === 'string' ? today :
      new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const now = parseDay(nowText);
    if (!offer || offer.isDemo || offer.status !== 'approved') return 'not_approved';
    if (!/^https:\/\//.test(String(offer.sourceUrl || ''))) return 'bad_source';
    const verified = parseDay(offer.verifiedAt);
    if (!Number.isFinite(verified) || !Number.isFinite(now) || verified > now) return 'not_verified';
    if (now - verified > MAX_VERIFICATION_AGE_DAYS * 86400000) return 'stale';
    if (offer.validUntil) {
      const until = parseDay(offer.validUntil);
      if (!Number.isFinite(until) || until < now) return 'expired';
    }
    const source = monitor && monitor.sources && monitor.sources[offer.sourceUrl];
    if (source && (source.state === 'needs_review' || source.state === 'unreachable')) return 'source_changed';
    return 'ok';
  }
  function filter(offers, monitor, today) {
    return (Array.isArray(offers) ? offers : []).filter(o => evaluate(o, monitor, today) === 'ok');
  }
  function monitorSummary(monitor, today) {
    const nowText = typeof today === 'string' ? today :
      new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const now = parseDay(nowText);
    if (!monitor || monitor.schemaVersion !== 1 || !monitor.sources ||
        typeof monitor.sources !== 'object' || Array.isArray(monitor.sources)) {
      return {kind:'missing',total:0,changed:0,unreachable:0,retrying:0,checkedAt:''};
    }
    const entries = Object.values(monitor.sources);
    const checked = parseDay(monitor.checkedAt);
    const aged = !Number.isFinite(checked) || !Number.isFinite(now) || checked > now || now - checked > 7*86400000;
    return {
      kind: entries.length === 0 ? 'uninitialized' : aged ? 'old' : 'ok',
      total: entries.length,
      changed: entries.filter(x=>x && x.state === 'needs_review').length,
      unreachable: entries.filter(x=>x && x.state === 'unreachable').length,
      retrying: entries.filter(x=>x && x.state === 'ok' && Number(x.failures) > 0).length,
      checkedAt: typeof monitor.checkedAt === 'string' ? monitor.checkedAt : ''
    };
  }
  return {MAX_VERIFICATION_AGE_DAYS, evaluate, filter, monitorSummary};
});
