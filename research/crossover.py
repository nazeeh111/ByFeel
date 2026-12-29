"""A cross-kitchen falsification test using public annotations only. See CROSSOVER.md."""
from collections import Counter, defaultdict
from dataclasses import dataclass
from decimal import Decimal
from fractions import Fraction
from hashlib import sha256
from itertools import combinations, product
from math import log
from pathlib import Path
from statistics import mean
import csv
import json
import re
import subprocess

from get import get

SPLIT = 'https://raw.githubusercontent.com/CaptainCook4D/annotations/a8a920a3293c4db27099a20ddbe3a3a9be1283e3/data_splits/recordings_data_split_normal.json'
SPLIT_HASH = 'aa6871e45cce8b72c88ba97550f846c5ccc472dedf693ea6da91e058ee0d539e'
PLAN_HASH = 'cfc03ef8d5aba4fb6335d0460de84edd6fd92f13f75165ab7b72b570b9160325'
TIMED = re.compile(r'(?<![a-z])(?:seconds?|secs?|minutes?|mins?|hours?|hrs?)(?![a-z])|(?<=\d)\s*[smh]\b', re.I)


def normal_ids():
    p = Path('work/kitchens/normal.json')
    data = p.read_bytes() if p.is_file() else subprocess.check_output(
        ['curl', '-qfsSL', '--proto', '=https', '--max-time', '60', SPLIT])
    if sha256(data).hexdigest() != SPLIT_HASH:
        raise ValueError('Unexpected recording split')
    if not p.exists():
        p.parent.mkdir(parents=True, exist_ok=True)
        with p.open('xb') as f:
            f.write(data)
    ids = [x for split in json.loads(data).values() for x in split]
    assert len(ids) == len(set(ids)) == 164
    return set(ids)


def rows(name):
    with get(name).open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


@dataclass
class Take:
    text: dict
    time: dict
    order: tuple


def load():
    meta, steps, keep = rows('metadata.csv'), rows('steps.csv'), normal_ids()
    assert len(meta) == 384 and len(steps) == 5700
    bad = {r['recording_id'] for r in steps if r['has_errors'] == 'True'}
    assert keep == {r['recording_id'] for r in meta} - bad
    counts = Counter((r['recording_id'], r['step_id']) for r in steps)
    records = defaultdict(list)
    for r in steps:
        rid, s = r['recording_id'], r['step_id']
        if rid not in keep or counts[rid, s] != 1:
            continue
        start, end = (Decimal(r[t]) for t in ('start_time', 'end_time'))
        if start.is_finite() and end.is_finite() and 0 <= start < end:
            records[rid].append((start, int(s), r['description'].strip(), Fraction(end) - Fraction(start)))
    recipes = defaultdict(lambda: defaultdict(list))
    for row in meta:
        rid = row['recording_id']
        if rid in keep:
            items = sorted(records[rid])
            t = Take({j: text for _, j, text, _ in items},
                     {j: d for _, j, _, d in items}, tuple(j for _, j, _, _ in items))
            recipes[rid.split('_')[0]][row['person_id']].append((row['environment_id'], t))
    return recipes


def contrasts(a, b, eligible):
    # No destination measurements enter here. Source ties use smaller IDs first.
    candidates = []
    for i, j in combinations(sorted(eligible), 2):
        if a[i] * b[j] < a[j] * b[i]:
            i, j = j, i
        ratio, bound = contrast(a, b, i, j)
        candidates.append((i, j, ratio, bound))
    return candidates


def contrast(a, b, i, j):
    ratio = a[i] * b[j] / (a[j] * b[i])
    bound = max(0, a[i] - 2) * max(0, b[j] - 2) / ((a[j] + 2) * (b[i] + 2))
    return ratio, bound


def select(candidates, guarded):
    if not candidates:
        return None
    best = max(candidates, key=lambda p: (p[3] if guarded else 0, p[2], -p[0], -p[1]))
    return None if guarded and best[3] <= 1 else best[:2]


def as_score(fit, backwards, nominal, abstain=False):
    assert not (fit and backwards)
    return dict(robust=int(fit), reversed=int(backwards),
                uncertain=int(not (fit or backwards or abstain)), abstain=int(abstain), nominal=nominal)


def score(pair, c, d):
    if not pair:
        return as_score(False, False, 0, True)
    i, j = pair
    r, lower = contrast(c, d, i, j)
    _, reverse = contrast(c, d, j, i)
    return as_score(lower > 1, reverse > 1, 1 if r > 1 else 0.5 if r == 1 else 0)


def raw_score(a, b, c, d, eligible):
    if not eligible:
        return as_score(False, False, 0, True)
    i = max(sorted(eligible), key=lambda k: max(a[k]/b[k], b[k]/a[k]))
    x, y = (c[i], d[i]) if a[i] >= b[i] else (d[i], c[i])
    return as_score(x - 2 > y + 2, y - 2 > x + 2, 1 if x > y else 0.5 if x == y else 0)


def average(rows):
    return {k: mean(r[k] for r in rows) for k in rows[0]}


def forecast(a, b, c, d, eligible):
    errors = []
    for x, y, target, other in [(a, b, c, d), (b, a, d, c)]:
        for i in sorted(eligible):
            own, peer, here, there = map(log, (x[i], y[i], target[i], other[i]))
            errors.append(dict(own=abs(own - here), local=abs(there - here),
                               ratio=abs(own + there - peer - here),
                               midpoint=abs((own + there) / 2 - here)))
    return average(errors)


def conditions(takes, pair):
    if not pair:
        return dict(sameOrder=0, samePast=0)
    i, j = pair
    def prefix(t, k):
        return frozenset(t.order[:t.order.index(k)])
    return dict(sameOrder=int(len({t.order.index(i) < t.order.index(j) for t in takes}) == 1),
                samePast=int(all(len({prefix(t, k) for t in takes}) == 1 for k in (i, j))))


def evaluate(takes):
    source = takes[:2]
    assert all(t.text == source[0].text for t in takes), 'Step sets or wording differ across takes'
    eligible = [k for k, v in source[0].text.items() if not TIMED.search(v)]
    assert len(eligible) >= 2
    a, b, c, d = [t.time for t in takes]
    pairs = contrasts(a, b, eligible)
    chosen = select(pairs, True)
    others = select(pairs, False)
    return dict(guarded=score(chosen, c, d), greatest=score(others, c, d),
                uniform=average([score((i, j), c, d) for i, j, _, _ in pairs]),
                raw=raw_score(a, b, c, d, eligible), forecast=forecast(a, b, c, d, eligible),
                context=conditions(takes, chosen), sameSequence=int(len({t.order for t in takes}) == 1),
                eligible=len(eligible), allSteps=len(a), allowedPairs=len(pairs))


def summarize(groups):
    comparisons = [obs for group in groups.values() for obs in group]
    methods = ('guarded', 'greatest', 'uniform', 'raw', 'forecast')
    group_rates = {m: [average([r[m] for r in rows]) for rows in groups.values()] for m in methods}
    values = [r['robust'] for r in group_rates['guarded']]
    leave = [(sum(values) - v) / (len(values)-1) for v in values]
    sums = {m: {k: sum(r[m][k] for r in comparisons) for k in comparisons[0][m]} for m in methods[:-1]}
    return dict(recipes=len({key[0] for key in groups}), groups=len(groups), comparisons=len(comparisons),
                sameSequence=sum(r['sameSequence'] for r in comparisons),
                actions=sum(r['allSteps'] for r in comparisons), eligible=sum(r['eligible'] for r in comparisons),
                pairs=sum(r['allowedPairs'] for r in comparisons), counts=sums,
                context={k: sum(r['context'][k] for r in comparisons) for k in ('sameOrder','samePast')},
                groupMeans={m: average(v) for m, v in group_rates.items()}, leaveOneGroupOut=[min(leave), max(leave)])


def run():
    hashes = {p: sha256(Path(p).read_bytes()).hexdigest()
              for p in ('research/crossover.py','research/CROSSOVER.md','research/get.py')}
    assert hashes['research/CROSSOVER.md'] == PLAN_HASH
    recipes = load()
    groups = {'shared':defaultdict(list), 'different':defaultdict(list)}
    repeats = 0
    for recipe, cooks in recipes.items():
        repeats += sum(len({k for k, t in records}) > 1 for records in cooks.values())
        for left, right in combinations(sorted(cooks), 2):
            x, y = cooks[left], cooks[right]
            for (sx, a), (sy, b), (tx, c), (ty, d) in product(x, y, x, y):
                if sx != sy or sx in (tx, ty):
                    continue
                shared = tx == ty
                places = tuple(sorted((sx, tx))) if shared else (sx, tx, ty)
                groups['shared' if shared else 'different'][recipe, left, right, places].append(evaluate([a,b,c,d]))
    out = {k: summarize(v) for k, v in groups.items()}
    assert (repeats, out['shared']['groups'], out['shared']['comparisons'], out['different']['comparisons']) == (47,9,22,80)
    return dict(scope='Published annotation times. No judgment, expertise level, novice or training effect measured.',
                digests=hashes, normalSHA256=SPLIT_HASH, normal=164, repeatedCookRecipe=repeats, **out)


if __name__ == '__main__':
    result=run()
    Path('reports/crossover.json').write_text(json.dumps(result,indent=2,allow_nan=False)+'\n')
    for key in ['shared','different']:
        print(key, json.dumps(result[key],indent=2))
