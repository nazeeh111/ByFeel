"""Synthetic workflow fixtures, never observations or trial data."""
from io import StringIO
import unittest,csv
import trial

class MemoryPath:
    """Exercise exclusive creation, CSV reads, writes and drift with no participant files."""
    def __init__(self,fs=None,name='root'):
        self.fs={} if fs is None else fs
        self.name=name
    def __truediv__(self,name):
        return MemoryPath(self.fs,self.name+'/'+name)
    def mkdir(self,**opts):
        if self.name in self.fs and not opts.get('exist_ok'): raise FileExistsError(self.name)
        self.fs[self.name]=None
    def read_text(self): return self.fs[self.name]
    def write_text(self,text): self.fs[self.name]=text
    def open(self,mode='r',**opts):
        if mode=='x' and self.name in self.fs: raise FileExistsError(self.name)
        if mode=='r': return StringIO(self.fs[self.name])
        save=self.write_text
        class Output(StringIO):
            def close(self):
                if not self.closed: save(self.getvalue())
                super().close()
        return Output()

class Workflow(unittest.TestCase):
    def setUp(self):
        self.base=MemoryPath()/'synthetic'
        self.digest=trial.create(self.base,2,'synthetic-test-only')
        rows,self.mapping,_=trial.read_design(self.base)
        self.key={r['code']:r for r in rows}
        self.plan=trial.load_rows(self.base/'presentation.csv',trial.PRESENTATIONS)
        self.lookup={r['alias']:r['code'] for r in self.plan}
    def change(self,path,fn):
        p=self.base/path
        with p.open() as f:
            rows=list(csv.DictReader(f))
        for r in rows:fn(r,self.key[self.lookup.get(r['code'],r['code'])])
        with p.open('w') as f:
            out=csv.DictWriter(f,rows[0].keys());out.writeheader();out.writerows(rows)
    def fill(self):
        def record(r,k):
            t=k['target']
            width=35 if t=='A' else 55
            access=k['arm'] if k['phase']=='immediate' else 'none' if k['phase']=='delayed' else 'text'
            day={'screen':'01','immediate':'02','delayed':'09'}[k['phase']]
            r.update(status='done',finished_utc=f'2026-02-{day}T10:0{k["order"]}:00Z',width_mm=width,cross_mm=width,
                     access=access,unfamiliar='yes' if k['role']=='learner' else 'na')
        self.change('observations.csv',record)
        for judge in trial.RATERS:
            for field in trial.CHANNELS:
                def vote(v,k):
                    correct=k['arm'] in ('lesson','') or field=='result'
                    side=self.mapping[judge][field][k['kitchen']].index(k['target'])
                    v.update(vote='LR'[side if correct else 1-side])
                for role in ('screen','learner'):self.change(f'masked/{judge}-{role}-{field}.csv',vote)
    def test_separate_aliases(self):
        self.assertEqual(len(self.plan),len(self.lookup))
        self.assertEqual(len(self.plan),104*6)
        self.assertFalse(set(self.lookup)&set(self.key))
        self.fill()
        self.change('presentation.csv',lambda r,k:r.update(alias='VCHANGED'))
        with self.assertRaisesRegex(ValueError,'Presentation key changed'):
            trial.assess(self.base)
    def test_blank(self):
        with self.assertRaises(ValueError):trial.assess(self.base)
        with self.assertRaises(FileExistsError):trial.create(self.base)
        self.assertEqual(len(self.key),108)
    def test_full_and_drift(self):
        self.fill()
        screen=trial.assess(self.base,True)
        self.assertTrue(screen['screen']['eligible'])
        self.assertNotIn('endpoints',screen)
        result=trial.assess(self.base)
        c=result['contrasts']['delayed_vs_film']
        self.assertEqual(c['wins'],8)
        self.assertEqual(c['risk_difference'],1)
        self.assertAlmostEqual(c['two_sided_exact_p'],2/256)
        self.change('organizer.csv',lambda r,k:r.update(target='A'))
        with self.assertRaises(ValueError):trial.assess(self.base)
    def test_distinguishability(self):
        self.fill()
        self.change('observations.csv',lambda r,k:r.update(width_mm=44,cross_mm=44))
        self.assertFalse(trial.assess(self.base,True)['screen']['eligible'])
        self.assertNotIn('contrasts',trial.assess(self.base))
    def test_help_and_time(self):
        self.fill()
        self.change('observations.csv',lambda r,k:r.update(access='film') if k['phase']=='delayed' and k['arm']=='lesson' else None)
        self.assertEqual(trial.assess(self.base)['endpoints']['delayed_lesson']['joint'],0)
        self.change('observations.csv',lambda r,k:r.update(access='none',finished_utc=r['finished_utc'].replace('02-09','02-04')) if k['phase']=='delayed' else None)
        self.assertEqual(trial.assess(self.base)['events']['outside_window_or_no_first_attempt'],48)
    def test_missing(self):
        self.fill()
        def missing(k):
            return k['phase']=='delayed' and k['arm']=='lesson' and k['target']=='B'
        self.change('observations.csv',lambda r,k:r.update(**{x:'missing' if x=='status' else '' for x in trial.OUTCOME}) if missing(k) else None)
        with self.assertRaises(ValueError):trial.assess(self.base)
        for j in trial.RATERS:
            for channel in trial.CHANNELS:
                self.change(f'masked/{j}-learner-{channel}.csv',lambda r,k:r.update(vote='missing') if missing(k) else None)
        result=trial.assess(self.base)
        self.assertEqual(result['endpoints']['delayed_lesson']['missing'],8)
        self.assertEqual(result['contrasts']['delayed_vs_film']['bounds_if_all_invalid_unknown'],[0,1])
    def test_screen_freeze(self):
        self.fill()
        snap=trial.assess(self.base,True)['screen_digest']
        self.assertEqual(trial.assess(self.base,expected_screen=snap)['screen_digest'],snap)
        self.change('observations.csv',lambda r,k:r.update(width_mm='36') if k['role']=='anchor' and k['target']=='A' else None)
        self.assertTrue(trial.assess(self.base,True)['screen']['eligible'])
        with self.assertRaisesRegex(ValueError,'Screen inputs changed'):
            trial.assess(self.base,expected_screen=snap)

    def test_return_order(self):
        self.fill()
        first={(k['participant'],k['order']):k['target'] for k in self.key.values() if k['phase']=='immediate'}
        schedules={}
        for k in self.key.values():
            if k['phase']!='delayed':continue
            key=k['set'],k['order']
            self.assertEqual(schedules.setdefault(key,k['target']),k['target'])
        self.assertEqual(len(schedules),16)
        self.assertEqual({s.split('-')[1][0]==target for (s,i),target in schedules.items() if i=='1'}, {False,True})
        def replay(k):
            return first[k['participant'],str(3-int(k['order']))] if k['arm']=='lesson' else 'A'
        for judge in trial.RATERS:
            for channel in trial.CHANNELS:
                def vote(v,k):
                    if k['phase']=='delayed':
                        side=self.mapping[judge][channel][k['kitchen']].index(replay(k))
                        v.update(vote='LR'[side])
                self.change(f'masked/{judge}-learner-{channel}.csv',vote)
        def width(r,k):
            if k['phase']=='delayed':
                w=35 if replay(k)=='A' else 55
                r.update(width_mm=w,cross_mm=w)
        self.change('observations.csv',width)
        result=trial.assess(self.base)
        expected=sum(s.split('-')[1][0]!=v for (s,i),v in schedules.items() if i=='1')
        e=result['endpoints']['delayed_lesson']
        self.assertEqual([e['joint'],e['opposite'],e['signed']],[expected,8-expected,2*expected-8])
        self.assertEqual(result['endpoints']['delayed_film']['both_A'],8)
        self.assertFalse(result['switch_check']['all_three_thresholds_met'])

    def test_ties_and_split_votes(self):
        self.fill()
        result=trial.assess(self.base)
        self.assertTrue(result['switch_check']['all_three_thresholds_met'])
        self.assertEqual(result['endpoints']['delayed_film']['unclear'],8)
        # Both channels have two matching judges. Only one judge agrees
        # with the target on both. The others explicitly decline one vote.
        for judge,channel in [('oak','technique'),('pine','result')]:
            self.change(f'masked/{judge}-learner-{channel}.csv',lambda v,k:v.update(vote='tie'))
        result=trial.assess(self.base)
        e=result['endpoints']['delayed_lesson']
        self.assertEqual([e[k] for k in ['joint','opposite','result','technique','unclear']],[0,0,8,8,8])
        self.assertEqual(result['switch_check']['lesson_prompt']['one_sided_exact_p'],1)
        self.assertFalse(result['switch_check']['all_three_thresholds_met'])

    def test_return_clock_is_prompt_invariant(self):
        self.fill()
        def at(day,times):
            def change(r,k):
                if k['phase']=='delayed':
                    r.update(finished_utc=f'2026-02-{day}T10:{times[int(k["order"])-1]}:00Z')
            self.change('observations.csv',change)
            return trial.assess(self.base)['endpoints']['delayed_lesson']
        # Originals at minutes 01 and 02. Each of the four possible time
        # differences must be inside the inclusive [6,8] day window.
        self.assertEqual(at('08',['02','03'])['joint'],8)
        self.assertEqual(at('08',['01','02'])['invalid'],8)
        self.assertEqual(at('10',['00','01'])['joint'],8)
        self.assertEqual(at('10',['01','02'])['invalid'],8)
        with self.assertRaisesRegex(ValueError,'Attempt order'):at('09',['03','01'])
        for text in ['2026-02-01Z','2026-02-01T01:02:03+02:00Z','2026-02-01T00:00:00']:
            with self.assertRaises(ValueError):trial.clock(text)

    def test_prior_protocol(self):
        self.fill()
        spec=self.base/'assignment.json'
        old=spec.read_text().replace(trial.PROTOCOL,'by-feel-transfer/2')
        spec.write_text(old)
        with self.assertRaisesRegex(ValueError,'original kit'):trial.assess(self.base)
        self.assertEqual(spec.read_text(),old)

    def test_sizing(self):
        self.assertEqual(trial.power(4,.5,.25),0)
        self.assertLess(trial.power(80,.3,.3),.05)
        self.assertGreater(trial.power(120,.5,.25),.8)

if __name__=='__main__':unittest.main()
