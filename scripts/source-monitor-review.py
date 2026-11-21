#!/usr/bin/env python3
"""Print a short issue body if source review is needed."""
import json
from pathlib import Path
file = Path(__file__).resolve().parents[1] / 'data' / 'source-monitor.json'
data = json.loads(file.read_text(encoding='utf-8'))
review = [(url, r) for url, r in data.get('sources', {}).items()
          if r.get('state') in ('needs_review', 'unreachable')]
if review:
    print('Source content changed or retrieval failed repeatedly. Verify official price/conditions before republishing.\n')
    for url, r in review:
        print(f"- {url} ({r.get('state')})")
    print('\nSee docs/SOURCE_MONITORING.md. No prices are changed automatically.')
