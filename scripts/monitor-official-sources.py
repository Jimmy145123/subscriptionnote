#!/usr/bin/env python3
"""Check curated official pages; persist changes for manual review.

A fetch is not evidence that the price/eligibility is correct. Never auto-update
verifiedAt or pricing. A changed normalized page or three consecutive failures
block offers associated with that source. An outage may recover automatically
only if the previous reference text is identical; changed pages require review.
Only reads the fixed official URLs in js/verified-offers.js; no arbitrary input URLs.
"""
import argparse
import hashlib
import json
import re
import sys
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
OFFERS = ROOT / 'js' / 'verified-offers.js'
STATUS = ROOT / 'data' / 'source-monitor.json'
ALLOWED_HOSTS = {
    'www.spotify.com', 'support.spotify.com', 'blog.youtube',
    'help.naver.com', 'www.apple.com', 'support.apple.com',
    'www.lguplus.com', 'help.netflix.com',
    'blog.duolingo.com', 'card.kbcard.com', 'frontendmasters.com', 'github.com', 'help.naver.com', 'm.product.kt.com', 'm.tworld.co.kr', 'product.kt.com', 'support.grammarly.com', 'unity.com', 'www.coursera.org', 'www.datacamp.com', 'www.gitkraken.com', 'www.lguplus.com', 'www.shinhancard.com', 'www.termius.com', 'www.wolframalpha.com',
    '1password.com', 'docs.github.com', 'edu.google.com', 'help.figma.com', 'help.openai.com', 'm.tworld.co.kr', 'mkt.tving.com', 'music.bugs.co.kr', 'pay.genie.co.kr', 'quizlet.com', 'ridihelp.ridibooks.com', 'sales.jetbrains.com', 'support.claude.com', 'www.adobe.com', 'www.autodesk.com', 'www.canva.com', 'www.disneyplus.com', 'www.lguplus.com', 'www.melon.com', 'www.microsoft.com', 'www.nintendo.co.kr', 'www.notion.com', 'www.overleaf.com', 'www.perplexity.ai', 'www.todoist.com',
}
MAX_HTML = 1_500_000

class TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip_depth = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() in {'script','style','noscript','svg','nav','footer','header'}:
            self.skip_depth += 1

    def handle_endtag(self, tag):
        if tag.lower() in {'script','style','noscript','svg','nav','footer','header'} and self.skip_depth:
            self.skip_depth -= 1

    def handle_data(self, data):
        if not self.skip_depth:
            self.parts.append(data)

def normalize_html(html):
    parser = TextExtractor()
    parser.feed(html)
    text = ' '.join(parser.parts).lower()
    return re.sub(r'\s+', ' ', text).strip()

def digest(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()

def load_offers(path):
    raw = path.read_text(encoding='utf-8')
    marker = 'window.SubscriptionNoteOfficialOffers = '
    if marker not in raw:
        raise ValueError('Cannot parse curated offers file')
    return json.loads(raw.split(marker, 1)[1].strip().removesuffix(';'))

def is_official(url):
    u = urlparse(url)
    return u.scheme == 'https' and u.hostname in ALLOWED_HOSTS and not u.username and not u.password

def fetch_url(url):
    request = Request(url, headers={
        'User-Agent': 'Mozilla/5.0 (compatible; SubscriptionNoteSourceMonitor/1.0; official-offer-recheck)',
        'Accept': 'text/html,application/xhtml+xml',
    })
    with urlopen(request, timeout=18) as response:
        final = response.geturl()
        if not is_official(final):
            raise ValueError('Redirected outside the official host allowlist')
        content_type = response.headers.get('Content-Type', '').lower()
        if not ('text/html' in content_type or 'application/xhtml' in content_type):
            raise ValueError('Unexpected content type: ' + content_type[:50])
        payload = response.read(MAX_HTML + 1)
        if len(payload) > MAX_HTML:
            raise ValueError('Page exceeds the monitor size limit')
        encoding = response.headers.get_content_charset() or 'utf-8'
        return payload.decode(encoding, errors='replace')

def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument('--offers', type=Path, default=OFFERS)
    p.add_argument('--output', type=Path, default=STATUS)
    p.add_argument('--fixture', type=Path, help='Local test response map; never for production')
    p.add_argument('--accept-reviewed-url', action='append', default=[], help='Exact URL, repeat only after reviewing every approved offer attached to that URL')
    args = p.parse_args(argv)
    offers = load_offers(args.offers)
    urls = sorted({o['sourceUrl'] for o in offers if o.get('status') == 'approved' and o.get('sourceUrl')})
    bad = [u for u in urls if not is_official(u)]
    if bad:
        raise ValueError('Unsafe or non-official URL(s) in curated offer data: ' + ', '.join(bad))
    if set(args.accept_reviewed_url) - set(urls):
        p.error('--accept-reviewed-url must be an exact approved catalog URL')
    prior = json.loads(args.output.read_text(encoding='utf-8')) if args.output.exists() else {}
    previous = prior.get('sources') if isinstance(prior.get('sources'), dict) else {}
    fixtures = json.loads(args.fixture.read_text(encoding='utf-8')) if args.fixture else {}
    today = datetime.now(ZoneInfo('Asia/Seoul')).date().isoformat()
    current = {}
    changed = []
    unreachable = []
    for url in urls:
        old = previous.get(url, {})
        record = dict(old)
        record.pop('error', None)
        try:
            if args.fixture:
                response = fixtures.get(url)
                if response is None or response.get('error'):
                    raise RuntimeError((response or {}).get('error', 'fixture missing'))
                html = response['html']
            else:
                html = fetch_url(url)
            page_text = normalize_html(html)
            if len(page_text) < 100:
                raise ValueError('Insufficient readable text; automated access may be blocked')
            new_hash = digest(page_text)
            recorded = old.get('referenceHash')
            if url in args.accept_reviewed_url or (not recorded and old.get('state') not in ('needs_review','unreachable')):
                # First access creates a reference fingerprint, not a verification of the offer.
                record.update(referenceHash=new_hash, state='ok', failures=0, lastCheckedAt=today)
            elif old.get('state') == 'needs_review' or (old.get('state') == 'unreachable' and not recorded):
                # A changed page or never-established reference needs human review.
                record.update(state='needs_review', failures=0, lastCheckedAt=today)
            elif new_hash != recorded:
                record.update(state='needs_review', failures=0, lastCheckedAt=today, changedAt=today)
            else:
                # A transient outage recovered with exactly the previous reference text.
                record.update(state='ok', failures=0, lastCheckedAt=today)
        except Exception as exc:
            failures = int(old.get('failures', 0)) + 1
            state = old.get('state', 'ok')
            if failures >= 3 and state != 'needs_review':
                state = 'unreachable'
            record.update(state=state, failures=failures, lastCheckedAt=today,
                          error=str(exc)[:180])
        current[url] = record
        if record.get('state') == 'needs_review':
            changed.append(url)
        if record.get('state') == 'unreachable':
            unreachable.append(url)
        print(f"{record.get('state','unknown'):>13} {url} failures={record.get('failures',0)}")
    out = {'schemaVersion': 1, 'checkedAt': today, 'sources': current}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(out, ensure_ascii=False, indent=2, sort_keys=True) + '\n', encoding='utf-8')
    print(f'Sources: {len(urls)} | needs_review: {len(changed)} | unreachable: {len(unreachable)}')
    return 0

if __name__ == '__main__':
    sys.exit(main())
