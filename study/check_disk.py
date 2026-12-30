"""Round-trip an explicitly synthetic study through the actual file CLI.
This program creates an isolated test folder only. It never accepts a real path.
"""
from pathlib import Path
import csv, json, subprocess, sys, tempfile
from test_trial import Workflow
import trial

root=Path(__file__).resolve().parents[1]
work=root/'work'
work.mkdir(exist_ok=True)
def main():
    # Use a unique path so that an earlier study is never overwritten.
    parent=Path(tempfile.mkdtemp(prefix='trial-only-',dir=work))
    folder=parent/'synthetic'
    files=[]
    def call(*args,success=True):
        proc=subprocess.run([sys.executable,'-B',str(root/'study/trial.py'),args[0],str(folder),*args[1:]],
                            capture_output=True,text=True)
        if success and proc.returncode:raise RuntimeError(proc.stderr[-290:])
        if not success:assert proc.returncode!=0
        return proc.stdout.strip() if success else proc.stderr
    try:
        digest=call('init','--blocks','1')
        files=[p for p in folder.rglob('*') if p.is_file()]
        assert len(files)==16
        baseline={p:p.read_bytes() for p in files}
        assert 'FileExistsError' in call('init',success=False)
        assert 'Complete or explicitly mark missing' in call('screen',success=False)
        assert all(p.read_bytes()==b for p,b in baseline.items())
        key,mapping,read=trial.read_design(folder)
        assert read==digest and len(key)==60
        fixture=Workflow()
        fixture.base=folder;fixture.mapping=mapping;fixture.key={r['code']:r for r in key}
        fixture.plan=trial.load_rows(folder/'presentation.csv',trial.PRESENTATIONS)
        fixture.lookup={r['alias']:r['code'] for r in fixture.plan}
        assert len(fixture.lookup)==336 and not fixture.lookup.keys()&fixture.key.keys()
        fixture.fill()
        screen=json.loads(call('screen'))
        assert screen['screen']['eligible']
        assert 'Supply --expected-screen' in call('analyze',success=False)
        assert 'Screen inputs changed' in call('analyze','--expected-screen','stale-test',success=False)
        results=json.loads(call('analyze','--expected-screen',screen['screen_digest']))
        assert results['digest']==digest
        assert results['contrasts']['delayed_vs_film']['two_sided_exact_p']==.125
        assert results['endpoints']['delayed_lesson']['joint']==4
        assert results['switch_check']['lesson_prompt']['one_sided_exact_p']==1/16
        assert results['switch_check']['lesson_minus_film']['two_sided_exact_p']==1/8
        assert not results['switch_check']['all_three_thresholds_met']
        print('Synthetic disk workflow passed. 60 batch rows, 12 ballot files and 336 unique aliases.')
    finally:
        for p in files:
            if p.is_file() and not p.is_symlink():p.unlink()
        for p in [folder/'masked',folder,parent]:
            try:p.rmdir()
            except (FileNotFoundError,PermissionError):pass

if __name__=='__main__':main()
