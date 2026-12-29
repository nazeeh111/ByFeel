"""Keep development weights only. Check reproduction before replacing."""
from pathlib import Path
import json
fits=json.loads(Path('work/levels/choices.json').read_text())
selected=fits['8']['weights']
out=Path('app/line-fit.mjs')
src='// Per-row visual model, trained on 51 labeled training glasses only. See research/LINES.md.\nexport const lineFit='+json.dumps(selected,separators=(',',':'))+'\n'
if out.exists():
    old=json.loads(out.read_text().split('lineFit=')[1])
    assert len(old)==len(selected) and max(abs(a-b) for a,b in zip(old,selected))<2e-6
    print('Level model matches the reference to rounding.')
else:
    out.write_text(src)
