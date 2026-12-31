"""Run the published first-use examples in private macOS WebKit.

The engine reads checked build bytes from dist. First require the local
packaged copies to match the reviewed digests and the files under test.
"""
from pathlib import Path
import json, os, runpy, subprocess
from zipfile import ZipFile

release = runpy.run_path('release.py')
out = release['OUT']
sha = release['digest']
proof = json.loads(Path('reports/release.json').read_text())
files = release['inventory']()
assert proof['sha256'] == {name: sha(data) for name, data in files.items()}
assert (out / 'BY-FEEL.html').read_bytes() == files['BY FEEL.html']
with ZipFile(out / 'BY-FEEL.zip') as package:
    assert package.namelist() == ['BY FEEL/' + name for name in files]
    for name, data in files.items():
        assert package.read('BY FEEL/' + name) == data

engine = 'work/guide-engine'
subprocess.run(['clang','-fobjc-arc','-Wno-deprecated-declarations','-framework','Cocoa',
                '-framework','WebKit','tests/engine.m','-o',engine],check=True)
sessions = {
    'BY FEEL':'home,guidepick,guideenter,guidefirst,replyanother,replyboth,replydone,boardstart,boardview,boardside,foldbegin,folddrawing,foldmargin,foldblank,foldchoice,foldreveal,foldrepeat,foldproportion,foldspecial,folddone',
    'Your moment':'guideenter,guidefirst,replyanother,replyboth,replydone',
    'One pour':'guidepour,guideheight,guidefail',
    'One fold':'guidefold,guidehands',
    'Four moments':'fourcompare,fourdemo,fourorder,fourfirst,fourquiz,fourtrap,fouragain,foursolo',
    'Two kitchens':'guideswitch',
    'Folding the corn':'guidecorn',
    'Just right':'readytest,readnow',
    'One spoon':'guidecompare',
    'Two passes':'backbeat,passanswer,mirrored,mirrortest,mirrorback',
    'Two rhythms':'guiderhythm,tryrhythm',
    'Mira’s dip':'guideyogurt',
    'Toast':'guideshade',
    'Corn kitchen card':'card'
}
assert list(sessions) == list(release['PAGES'])
results = []
for name, steps in sessions.items():
    env = {k:v for k,v in os.environ.items() if k not in ('RUNTIME','SAMPLE','CARD','FORCE','COVER_ONLY')}
    env.update(SCREENS=steps, SHOTS='none', STARTER=name)
    if steps == 'card':
        env['CARD']='1'
    p = subprocess.run([engine,'390'], env=env, capture_output=True,text=True,timeout=1200)
    if p.returncode:
        print(p.stdout[-1100:],p.stderr[-250:])
        raise ValueError(f'Failed to start {name} (engine code {p.returncode})')
    checks = [json.loads(s[9:]) for s in p.stdout.splitlines() if s.startswith('TEST 390 ')]
    views = [json.loads(s[s.index('{'):]) for s in p.stdout.splitlines() if s.startswith('LAYOUT ')]
    if steps == 'card':
        assert 'CARD 390 14 images 0 scripts' in p.stdout
    else:
        assert [x['name'] for x in checks] == steps.split(',')
        assert all(x['pass'] and not x['errors'] for x in checks)
        assert len(views)==len(checks) and all(x['headings']==1 and x['width']==390 and
          not x['small'] and not x['errors'] and not x['unnamed'] and 0 not in x['images'] for x in views)
    results.append({'file': name+'.html','steps':steps.split(',')})
    print('OK',name,flush=True)
record = {'scope':'macOS WebKit, private 390 px view. Packaged pages matched the exact tested bytes.',
          'pages':results, 'manifest':sha(Path('reports/release.json').read_bytes())}
Path('reports/first-use.json').write_text(json.dumps(record,indent=2,ensure_ascii=False)+'\n')
