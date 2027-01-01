"""Unit regression for history, source binding, and preserving independent audits."""
import importlib.util,json,unittest
from datetime import timedelta
from pathlib import Path
f=Path(__file__).parents[1]/'scripts/rebuild-public-catalog-stats.py'
spec=importlib.util.spec_from_file_location('refresh',f);r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
SOURCE='a'*40
def row(at,count=100,source=SOURCE):
    return {'at':at,'source':source,'counts':{'artists':count}}
def fixture(at,history):
    return {'schema':r.SCHEMA,'asOf':at,'current':row(at),
            'history':history,'round':{'label':'旧批','status':'真实旧报告'},
            'next':{'label':'旧计划'},'plan':{'note':'旧计划'},
            'galleryDisplayAudit':{'asOf':at,'total':42}}
def builder(root,state,old):
    n=r.stamp(state['asOf']);cut=n-timedelta(hours=24)
    base=max((v for v in old['history'] if r.stamp(v['at'])<=cut),key=lambda x:r.stamp(x['at']),default=None)
    return {'schema':r.SCHEMA,'asOf':state['asOf'],'current':row(state['publishedAt'],111,state['sourceCommit']),
            'recent':{'baseline':base['at'] if base else None,'cutoff':cut.isoformat(),
              'net':{'artists':111-base['counts']['artists']} if base else {},'exactWindow':True},
            'round':state['round'],'next':state['next'],'plan':state['plan'],'history':[],
            'completeness':{'global':{'profiles':111},**({'batch':{'profiles':len(state['scope']['roots'])}} if state.get('scope') else {})}}
class Stats(unittest.TestCase):
    def test_preserve_history_and_gallery_actual_stale_round(self):
        old=fixture('2027-01-01T05:07:53+08:00',[row('2026-12-28T03:05:00+08:00'),row('2027-01-01T00:00:00+08:00')])
        prior=fixture('2027-01-01T23:05:00+08:00',[row('2027-01-01T23:05:00+08:00',106)])
        new=r.build_public(Path('.'),old,prior,{},SOURCE,'2027-01-02T01:29:00+08:00','2027-01-02T02:30:00+08:00',builder)
        self.assertEqual(new['current']['counts']['artists'],111)
        self.assertEqual(new['current']['sourceCommittedAt'],'2027-01-02T01:29:00+08:00')
        self.assertEqual(new['galleryDisplayAudit']['asOf'],'2027-01-01T23:05:00+08:00')
        self.assertEqual(new['roundReportAt'],'2027-01-01T23:05:00+08:00')
        self.assertIn('2026-12-28T03:05:00+08:00',[x['at'] for x in new['history']])
        self.assertFalse(new['recent']['exactWindow'])
        self.assertEqual(new['recent']['baseline'],'2027-01-01T00:00:00+08:00')
    def test_real_batch_state_and_scope(self):
        old=fixture('2027-01-01T05:07:53+08:00',[row('2027-01-01T02:30:00+08:00')])
        state={'reportAt':'2027-01-02T02:28:00+08:00','round':{'label':'Y–Z/四代','status':'已核'},
               'next':{'label':'数字符号/五代'},'plan':{'note':'冻结后实际批次'},
               'scope':{'roots':['artist-nmixx'],'members':[]},'galleryDisplayAudit':{'asOf':'2027-01-02T02:28:00+08:00','total':2200}}
        new=r.build_public(Path('.'),old,{},state,SOURCE,'2027-01-02T01:29:00+08:00','2027-01-02T02:30:00+08:00',builder)
        self.assertEqual(new['round']['label'],'Y–Z/四代')
        self.assertEqual(new['completeness']['batch']['profiles'],1)
        self.assertEqual(new['galleryDisplayAudit']['total'],2200)
        self.assertTrue(new['recent']['exactWindow'])
    def test_unproven_future_state_rejected(self):
        old=fixture('2027-01-01T05:07:53+08:00',[])
        with self.assertRaises(ValueError):
            r.build_public(Path('.'),old,{}, {'reportAt':'2027-01-03T00:00:00+08:00'},
                           SOURCE,'2027-01-02T01:29:00+08:00','2027-01-02T02:30:00+08:00',builder)
    def test_same_time_history_conflict_raw_wins(self):
        old=fixture('2027-01-01T05:07:53+08:00',[row('2027-01-01T00:00:00+08:00',100)])
        prior=fixture('2027-01-01T23:05:00+08:00',[row('2027-01-01T00:00:00+08:00',999)])
        new=r.build_public(Path('.'),old,prior,{},SOURCE,'2027-01-02T01:29:00+08:00','2027-01-02T02:30:00+08:00',builder)
        self.assertEqual(new['recent']['net']['artists'],11)
if __name__=='__main__':unittest.main()
