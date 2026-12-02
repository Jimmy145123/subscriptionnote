#!/usr/bin/env python3
"""Offline fixture-driven tests: no network access or secrets."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / 'scripts' / 'monitor-official-sources.py'
URL = 'https://www.spotify.com/kr-ko/premium/'
HTML = '<html><main>' + ('Korean Spotify Premium prices subscription plan. ' * 8) + '</main></html>'
CHANGED = '<html><main>' + ('Korean Spotify Premium prices have changed subscription plan. ' * 8) + '</main></html>'

def run(status, offers, fixture, accept=False):
    args = [sys.executable, str(SCRIPT),'--output',str(status),'--offers',str(offers),'--fixture',str(fixture)]
    if accept: args.extend(['--accept-reviewed-url',URL])
    subprocess.run(args,check=True,capture_output=True,text=True)
    return json.loads(status.read_text())['sources'][URL]

with tempfile.TemporaryDirectory() as t:
    root=Path(t);status=root/'state.json';offers=root/'offers.js';fixture=root/'response.json'
    offers.write_text('window.SubscriptionNoteOfficialOffers = '+json.dumps([{'sourceUrl':URL,'status':'approved'}])+';')
    fixture.write_text(json.dumps({URL:{'html':HTML}}))
    r=run(status,offers,fixture)
    assert r['state']=='ok' and len(r['referenceHash'])==64 and r['failures']==0
    assert run(status,offers,fixture)['state']=='ok'
    fixture.write_text(json.dumps({URL:{'html':CHANGED}}))
    assert run(status,offers,fixture)['state']=='needs_review'
    assert run(status,offers,fixture)['state']=='needs_review'
    assert run(status,offers,fixture,accept=True)['state']=='ok'
    fixture.write_text(json.dumps({URL:{'error':'HTTP 403'}}))
    assert run(status,offers,fixture)['failures']==1
    assert run(status,offers,fixture)['failures']==2
    assert run(status,offers,fixture)['state']=='unreachable'
    fixture.write_text(json.dumps({URL:{'html':CHANGED}}))
    assert run(status,offers,fixture)['state']=='ok' # exact previous reference recovered
    # No successful initial reference: still require human review after repeated failures.
    status.unlink()
    fixture.write_text(json.dumps({URL:{'error':'HTTP 403'}}))
    for _ in range(3): r=run(status,offers,fixture)
    assert r['state']=='unreachable' and not r.get('referenceHash')
    fixture.write_text(json.dumps({URL:{'html':CHANGED}}))
    assert run(status,offers,fixture)['state']=='needs_review'
    assert run(status,offers,fixture,accept=True)['state']=='ok'
    # Unrelated source cannot be accepted by the reviewed URL argument.
    other='https://www.spotify.com/kr-ko/student/'
    offers.write_text('window.SubscriptionNoteOfficialOffers = '+json.dumps([{'sourceUrl':u,'status':'approved'} for u in [URL,other]])+';')
    fixture.write_text(json.dumps({URL:{'html':CHANGED},other:{'html':HTML}}))
    run(status,offers,fixture)
    fixture.write_text(json.dumps({URL:{'html':HTML},other:{'html':CHANGED}}))
    run(status,offers,fixture,accept=True)
    assert json.loads(status.read_text())['sources'][other]['state']=='needs_review'
print('PASS: official-source baseline, page change, sticky review, 3 failed fetches, and manual acceptance.')
