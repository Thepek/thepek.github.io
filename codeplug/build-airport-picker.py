"""Regenerate the static airport picker from the two local airband datasets."""
from pathlib import Path
from html import escape
import json
import re

ROOT = Path(__file__).resolve().parent
# Editorial ordering: busiest/main commercial airports first, then smaller
# airports and airfields. Every unique identifier in the radio database is shown.
MAJOR = {
    'uk': 'EGLL EGKK EGCC EGSS EGGW EGPH EGBB EGGD EGPF EGAA EGNM EGGP EGNT EGNX EGLC EGAC EGPD EGFF EGHI EGHH EGTE EGHQ EGNJ EGSH EGPE EGMC EGNV'.upper().split(),
    'pl': 'EPWA EPKK EPGD EPKT EPWR EPMO EPPO EPRZ EPSC EPLL EPBY EPLB EPRA EPSY EPZG'.split(),
}
engine = (ROOT / 'engine.mjs').read_text()
iata = json.loads(re.search(r'const airportIata=Object.freeze\((\{[^\n]+\})\);', engine).group(1))

def picker(country, data):
    airports = {}
    for row in data['rows']:
        code = row.get('icao')
        if not code:
            continue
        a = airports.setdefault(code, {'name': row.get('loc') or code, 'archive': True})
        a['archive'] &= bool(row.get('archive'))
    major = [code for code in MAJOR[country] if code in airports]
    others = sorted(airports.keys() - set(major), key=lambda code: (airports[code]['name'].casefold(), code))
    def label(code):
        a = airports[code]
        suffix = ' · '.join(dict.fromkeys([iata.get(code, code), code])) + (' · archive' if a['archive'] else '')
        return f'<label class="check"><input type="checkbox" value="{escape(code)}"><span>{escape(a["name"])} · <small>{escape(suffix)}</small></span></label>'
    return ('<h4 class="airport-group-title">Główne lotniska</h4>'
            '<div class="airport-options airport-major">' + ''.join(map(label, major)) + '</div>'
            '<details class="airport-regional"><summary><span>Lotniska regionalne i mniejsze</span>'
            f' <small>({len(others)})</small></summary><div class="airport-options">'
            + ''.join(map(label, others)) + '</div></details>')

def update():
    path = ROOT / 'index.html'
    html = path.read_text()
    for country, filename in [('uk','air.json'), ('pl','air-airport-pl.json')]:
        data = json.loads((ROOT / filename).read_text())
        start = f'<div class="airport-directory" id="airport-{country}-choices">'
        old = f'<div class="airport-options" id="airport-{country}-choices">'
        if old in html:
            html = html.replace(old, start, 1)
            i = html.index(start) + len(start)
            j = html.index('</div></div><div class="pick">', i)
            html = html[:i] + '<!-- AIRPORTS START -->' + picker(country, data) + '<!-- AIRPORTS END -->' + html[j:]
        else:
            i = html.index('<!-- AIRPORTS START -->', html.index(start)) + len('<!-- AIRPORTS START -->')
            j = html.index('<!-- AIRPORTS END -->', i)
            html = html[:i] + picker(country, data) + html[j:]
    path.write_text(html)

if __name__ == '__main__':
    update()
