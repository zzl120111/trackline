"""Recompute statistics on assembled, overlaid *unpruned* Pages source tree.

No checked-in source is mutated. Actual observation time and immutable source
commit time are separate. Prior successful Pages snapshot history is carried
forward only as existing observed records, never interpolated or invented.
"""
import argparse, functools, importlib.util, json, os, re, time
from datetime import datetime, timezone
from pathlib import Path

SCHEMA='trackline-catalog-stats.v1'
SGT=timezone(__import__('datetime').timedelta(hours=8))
def stamp(v):
    if not isinstance(v,str): raise ValueError('missing timestamp')
    x=datetime.fromisoformat(v.replace('Z','+00:00'))
    if x.tzinfo is None: raise ValueError('timestamp requires explicit zone')
    return x
def read(p):
    return json.loads(p.read_text()) if p and p.is_file() else {}
def eligible_history_entry(x,now):
    if not isinstance(x,dict): return False
    try: at=stamp(x.get('at'))
    except (TypeError,ValueError): return False
    return (at<=now and isinstance(x.get('counts'),dict)
            and all(isinstance(k,str) and isinstance(v,int) for k,v in x['counts'].items())
            and isinstance(x.get('source'),str)
            and bool(re.fullmatch(r'[0-9a-f]{40}',x['source'])))
def merge_prior(old, prior, now):
    """Retain the raw source history and accepted previous successful build observations.
    The checked-in snapshot wins conflicts, and its historical rows are not rewritten."""
    keep={}
    if prior.get('schema')==SCHEMA:
        for row in [*prior.get('history',[]),prior.get('current')]:
            if eligible_history_entry(row,now):keep.setdefault(row['at'],row)
    for row in [*old.get('history',[]),old.get('current')]:
        if eligible_history_entry(row,now):keep[row['at']]=row
    # Existing raw rows that lack minimum requirements stay archived intact in the
    # source; they must not enter baseline arithmetic. Keep their data separately.
    rejected=[r for r in old.get('history',[]) if not eligible_history_entry(r,now)]
    return sorted(keep.values(),key=lambda r:stamp(r['at'])),rejected
def latest_report(old,prior,state,now):
    # Use the newest preserved *report*, not the time of the current rebuild.
    # Never silently re-label older round/next/gallery evidence as this batch.
    candidates=[]
    for data in (old,prior):
        if data.get('schema')!=SCHEMA:continue
        try: at=stamp(data.get('roundReportAt') or data.get('asOf'))
        except (TypeError,ValueError):continue
        if at<=now and all(isinstance(data.get(k),dict) for k in ('round','next','plan')):
            candidates.append((at,data))
    if state:
        at=stamp(state['reportAt'])
        if at>now:raise ValueError('batch report time is in the future')
        if not all(isinstance(state.get(k),dict) for k in ('round','next','plan')):
            raise ValueError('batch state must contain actual round, next, plan')
        candidates.append((at,state))
    if not candidates:raise ValueError('no genuine batch report to retain')
    at,data=max(candidates,key=lambda x:x[0])
    return at.isoformat(),data
def choose_gallery(old,prior,state,now):
    candidates=[]
    for data in (old,prior,state):
        g=data.get('galleryDisplayAudit')
        if not isinstance(g,dict):continue
        try: at=stamp(g.get('asOf'))
        except (TypeError,ValueError):continue
        if at<=now:candidates.append((at,g))
    return max(candidates,key=lambda x:x[0])[1] if candidates else None
def build_public(root,old, prior,state,source,source_committed_at,observed_at,builder):
    now=stamp(observed_at)
    commit_time=stamp(source_committed_at)
    if commit_time>now:raise ValueError('source timestamp later than observation')
    if not re.fullmatch(r'[0-9a-f]{40}',source):raise ValueError('invalid immutable source commit')
    history,rejected=merge_prior(old,prior,now)
    report_at,report=latest_report(old,prior,state,now)
    supplied={
      'asOf':observed_at,'publishedAt':observed_at,'sourceCommit':source,
      'sourceKind':'deployment-recomputed-data',
      'round':report['round'],'next':report['next'],'plan':report['plan'],
    }
    if isinstance(report.get('scope'),dict):supplied['scope']=report['scope']
    data=builder(root,supplied,{'history':history})
    if data.get('schema')!=SCHEMA:raise ValueError('stats builder schema mismatch')
    current=data['current']
    if current.get('source')!=source or current.get('at')!=observed_at:
        raise ValueError('stats builder did not return exact requested snapshot')
    current['sourceCommittedAt']=commit_time.isoformat()
    current['observationKind']='assembled-overlaid-catalog-before-public-delivery-pruning'
    data['roundReportAt']=report_at
    if supplied.get('scope'):data['scope']=supplied['scope']
    gallery=choose_gallery(old,prior,state,now)
    if gallery is not None:data['galleryDisplayAudit']=gallery
    # The underlying builder prunes to 60h. Keep historical observations instead
    # of erasing older source rows; only valid observations participate in recent math.
    entries={x['at']:x for x in history}
    if observed_at in entries and entries[observed_at]!=current:
        raise ValueError('ambiguous observation timestamp')
    entries[observed_at]=current
    data['history']=sorted(entries.values(),key=lambda r:stamp(r['at']))
    archived=[*old.get('legacyUnusableHistory',[]),*rejected]
    if prior.get('schema')==SCHEMA:archived+=prior.get('legacyUnusableHistory',[])
    if archived:
        data['legacyUnusableHistory']=list({json.dumps(r,sort_keys=True,ensure_ascii=False):r for r in archived}.values())
    recent=data['recent'];baseline=entries.get(recent.get('baseline'))
    # No near-time assumption turns into "exact 24h". Exact observation at cutoff
    # or existing explicit validity interval only; otherwise show real dated basis.
    cutoff=stamp(recent['cutoff'])
    exact=False
    if baseline:
        bt=stamp(baseline['at'])
        exact=bt==cutoff
        if not exact and baseline.get('validUntil'):
            try:exact=bt<=cutoff<=stamp(baseline['validUntil'])
            except (TypeError,ValueError):exact=False
    recent['exactWindow']=exact
    recent['basisKind']='actual-observation-no-interpolation'
    # No fresh scope means last old batch math must not masquerade as current scope.
    if 'batch' not in data.get('completeness',{}) and (old.get('completeness') or {}).get('batch'):
        data['previousBatchCompleteness']={'asOf':old.get('asOf'),'values':old['completeness']['batch']}
    elif 'batch' not in data.get('completeness',{}) and old.get('previousBatchCompleteness'):
        data['previousBatchCompleteness']=old['previousBatchCompleteness']
    return data
def load_builder():
    p=Path(__file__).with_name('build-catalog-stats.py')
    spec=importlib.util.spec_from_file_location('trackline_stats_builder',p)
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    # Exact full-record memoization within *one immutable source snapshot*.
    # No cross-source cache, no weakened whitelist, no approximate matching.
    raw_cover_valid=mod.cover_valid
    @functools.lru_cache(maxsize=32768)
    def cover_checked(payload,root):
        return raw_cover_valid(json.loads(payload),root)
    def cover_valid(c,root):
        if not isinstance(c,dict):return raw_cover_valid(c,root)
        return cover_checked(json.dumps(c,sort_keys=True,separators=(',',':'),ensure_ascii=False),root)
    mod.cover_valid=cover_valid
    return mod.build
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('root',type=Path)
    p.add_argument('--source',required=True)
    p.add_argument('--source-committed-at',required=True)
    p.add_argument('--prior',type=Path)
    a=p.parse_args()
    root=a.root.resolve()
    if root.name!='public':raise SystemExit('refuse to rewrite anything other than isolated public build')
    out=root/'catalog-stats.json'
    old=read(out);state=read(root/'catalog-stats-state.json')
    try:prior=read(a.prior)
    except (ValueError,OSError) as e:
        print('Previous stats artifact not readable; retain committed observations only:',str(e))
        prior={}
    if not isinstance(prior,dict):prior={}

    # A corrupted optional cache must not block a truthful fresh decode.
    if os.environ.get('TRACKLINE_VERIFIED_PHOTO_CACHE'):
        try:
            cache=read(Path(os.environ['TRACKLINE_VERIFIED_PHOTO_CACHE']))
            if cache.get('schema')!='trackline-decoded-sha.v1' or not isinstance(cache.get('images'),dict):
                raise ValueError('optional decoder cache schema')
        except (ValueError,OSError,AttributeError) as e:
            print('Previous decoder cache invalid; fresh decode:',str(e))
            os.environ.pop('TRACKLINE_VERIFIED_PHOTO_CACHE',None)
    observed=datetime.now(SGT).isoformat(timespec='microseconds')
    t=time.monotonic()
    data=build_public(root,old,prior,state,a.source,a.source_committed_at,observed,load_builder())
    tmp=out.with_suffix('.json.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
    os.replace(tmp,out)
    print(json.dumps({'at':data['current']['at'],'source':data['current']['source'],
                      'sourceCommittedAt':data['current']['sourceCommittedAt'],
                      'roundReportAt':data['roundReportAt'],'history':len(data['history']),
                      'exact24h':data['recent']['exactWindow'],
                      'seconds':round(time.monotonic()-t,2)},ensure_ascii=False))
if __name__=='__main__':main()
