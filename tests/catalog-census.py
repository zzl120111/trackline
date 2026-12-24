"""Regression: legacy ID mismatch must not be treated as an empty catalog."""
import importlib.util
from pathlib import Path
spec=importlib.util.spec_from_file_location('stats',Path(__file__).parent.parent/'scripts/build-catalog-stats.py')
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
root=Path(__file__).parent.parent
r=mod.profile_catalog_census(root)
all_rows=[x for values in r.values() for x in values]
assert len(all_rows)==len({x['id'] for x in all_rows})==len(mod.parse_javascript(root/'artists/catalog.js'))
for pid in ('artist-babymonster','artist-bigbang','artist-baekhyun'):
 x=next(x for x in r['partial']+r['nonempty'] if x['id']==pid)
 assert x['editions']>0 and x['catalogArtistId']!=pid
assert any(x['id']=='artist-triples-alphie' for x in r['empty'])
print('PASS actual data-catalog paths, legacy artistId mismatches not missing, Alphie empty.')
