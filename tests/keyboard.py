"""macOS keyboard smoke test. No global input, assistance permission or real camera."""
from pathlib import Path
from hashlib import sha256
import json
import subprocess

file=Path('dist/Four moments.html')
exe=Path('work/native-keys')
exe.parent.mkdir(exist_ok=True)
subprocess.run(['clang','-fobjc-arc','-Wno-deprecated-declarations','-framework','Cocoa','-framework',
                'WebKit','tests/keyboard.m','-o',exe],check=True)
proof={'scope':'AppKit Option-Tab and Space events delivered to an offscreen WebKit document. No system keystrokes or screen reader.',
       'sha256':sha256(file.read_bytes()).hexdigest(),'runs':{}}
for width in [320,390,1024]:
    result=subprocess.run([exe,str(width)],check=True,text=True,capture_output=True,timeout=300)
    out=json.loads(result.stdout)
    assert out['notes'] and out['order'] and out['untrusted']==0 and out['tab']>=12
    assert out['space']==out['clicks']==12
    proof['runs'][width]=out
    print(width,out)
assert proof['sha256']==sha256(file.read_bytes()).hexdigest()
Path('reports/keyboard.json').write_text(json.dumps(proof,indent=2)+'\n')
