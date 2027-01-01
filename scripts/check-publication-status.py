#!/usr/bin/env python3
"""Read-only release guard for published article and workbook status."""
from pathlib import Path
from html.parser import HTMLParser
import json, re, xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
class Links(HTMLParser):
 def __init__(self):super().__init__();self.links=[]
 def handle_starttag(self,tag,attrs):
  if tag=='a':
   v=dict(attrs).get('href','')
   if v.startswith('articles/'):self.links.append(v.split('#')[0])
p=Links();p.feed((ROOT/'blog.html').read_text());blog=set(p.links)
tree=ET.parse(ROOT/'sitemap.xml');ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
site={e.text.removeprefix('https://accounting-capsule.github.io/') for e in tree.findall('.//s:loc',ns) if e.text and '/articles/' in e.text}
status=json.loads((ROOT/'assets/download-status.json').read_text())
assert blog==site,'Blog/sitemap article targets disagree'
assert len(blog)==status['published_articles'],'Published article count disagrees'
assert all((ROOT/x).is_file() for x in blog),'Missing article file'
assert status['status']=='available','Status must be available'
STANDALONE={'downloads/chart-of-accounts-exercise.xlsx'}  # Single named exception, Omar 9 Dec 2026: a standalone exercise workbook that the catalog lists on its own, not an accounting/blank library pair, so it is subtracted from LIB below. Nothing else may be added here: any other workbook outside the pairs must still fail this gate.
LIB={str(x.relative_to(ROOT)) for x in (ROOT/'downloads').glob('*.xlsx')}-STANDALONE
fam={n.removesuffix('-accounting-blank.xlsx').removesuffix('-accounting.xlsx') for n in (x.split('/')[-1] for x in LIB)}
assert len(LIB)==2*len(fam) and all(f'downloads/{f}-accounting.xlsx' in LIB and f'downloads/{f}-accounting-blank.xlsx' in LIB for f in fam),'Library must be complete workbook pairs'
assert status['available_workbooks']==len(fam) and status['available_files']==len(LIB),f"Workbook status disagrees with the library on disk ({len(fam)} pairs / {len(LIB)} files)"
assert str(len(fam)) in str(status.get('message_ar','')),'Status message_ar must quote the workbook-pair count'
assert all((ROOT/'programs'/f'{f}.html').is_file() for f in fam),'Program page missing for a workbook family'
assert all(str(x.relative_to(ROOT)).startswith('assets/studies/') for x in ROOT.rglob('*.xlsx') if not str(x.relative_to(ROOT)).startswith('downloads/')),'Unexpected workbook outside the library or assets/studies/'  # Omar 10 Dec 2026: any .xlsx under assets/studies/ is a study model; no per-file list
pc=(ROOT/'projects.html').read_text()
cards=re.findall(r'data-study="([01])"',pc)
assert (cards.count('0'),cards.count('1'))==(status['project_activities'],status['feasibility_studies']) and len(cards)==status['projects_total'],'Project counts disagree with download-status.json'
for page in ('projects.html','downloads.html','index.html'):
 for k,v in re.findall(r'data-count="(\w+)">(\d+)<',(ROOT/page).read_text()):
  assert int(v)==status[k],f'Static fallback {k} in {page} disagrees'
print(f'PASS: {len(blog)} articles; {len(fam)} workbook pairs ({len(LIB)} files); {status["project_activities"]} activity cards + {status["feasibility_studies"]} studies = {status["projects_total"]} projects; dates: {status.get("review_dates",{})}')
