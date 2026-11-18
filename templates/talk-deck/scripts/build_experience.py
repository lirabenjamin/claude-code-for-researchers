"""Build src/experience.json: EXPLORATORY (not preregistered) moderation by teacher experience.

Usage: python3 -I scripts/build_experience.py <replication_package_dir> src/experience.json
Experience = `experience` in data/processed/df_teacher.csv (baseline survey, 1-5 ordinal band; no
codebook for year cut-points). Uses the paper's Figure 2 code (code/main/primary_2x2.py) unchanged:
same samples, same run_reg (baseline controls for test scores and teacher beliefs, SEs clustered by
school_dept), subsample fits per group plus an interaction model for the difference between groups.
Output holds aggregates only (estimates, CIs, p-values, group sizes).
"""
import json
import sys

import pandas as pd

RP, OUT = sys.argv[1], sys.argv[2]
DATA = f'{RP}/data/processed'

src = open(f'{RP}/code/main/primary_2x2.py').read()
src = src[: src.index('# FIGURE — 2×2 layout')].rsplit('\n# ====', 1)[0]
src = src.replace("DATA_DIR = f'{BASE_DIR}/data/processed'", f'DATA_DIR = {DATA!r}')
src = src.replace('os.makedirs(OUTPUT_DIR, exist_ok=True)', '')
ns = {'__file__': f'{RP}/code/main/primary_2x2.py', '__name__': 'primary_2x2'}
exec(compile(src, 'primary_2x2.py', 'exec'), ns)
Z = 1.959963984540054


def pack(r):
    return {'b': round(float(r['coef']), 4), 'lo': round(float(r['coef'] - Z * r['se']), 4),
            'hi': round(float(r['coef'] + Z * r['se']), 4), 'p': round(float(r['pval']), 4), 'n': int(r['n'])}


# 1. Pooled main effects must reproduce src/data.json.
ref = json.load(open('src/data.json'))['effects']
for k, v in ns['results'].items():
    assert pack(v['ate']) == ref[k]['ate'], (k, pack(v['ate']), ref[k]['ate'])
print('pooled main effects reproduce data.json')

# 2. Experience band per teacher (baseline survey).
t = pd.read_csv(f'{DATA}/df_teacher.csv', low_memory=False)
exp = t.drop_duplicates('teacher_id').set_index('teacher_id')['experience']
SPLIT = 3  # bands 1..SPLIT = less experienced; SPLIT+1..5 = more experienced
an = sorted(ns['analytical_teachers'])
bands = exp.reindex(an)
dist = bands.value_counts().sort_index()
print('analytical-sample teachers by band:', dist.to_dict(), 'missing:', int(bands.isna().sum()))
for s in [2, 3, 4]:  # 1-3 vs 4-5 and 1-4 vs 5 are equally (un)balanced; 1-3 vs 4-5 keeps the median band (4) with "more"
    print(f'  split 1-{s} vs {s+1}-5:', int((bands <= s).sum()), 'vs', int((bands > s).sum()))

DIM = 'exp_more'
ns['PRIMARY_DIMS'] = [(DIM, 'Teacher experience', {0: 'Less experienced', 1: 'More experienced'})]
frames = {'student': 'df_student', 'grades': 'df_grades', 'teacher': 'df_teacher'}
for name in frames.values():
    d = ns[name]
    e = d['teacher_id'].map(exp)
    d[DIM] = (e > SPLIT).astype(float).where(e.notna())

out = {'split': {'less': f'1-{SPLIT}', 'more': f'{SPLIT + 1}-5'},
       'teachers': {'less': int((bands <= SPLIT).sum()), 'more': int((bands > SPLIT).sum()),
                    'missing': int(bands.isna().sum()), 'total': len(an)},
       'effects': {}}
for key, source, outcome, baseline, title in ns['PANELS']:
    df = ns[frames[source]]
    ate, splits, ip = ns['compute_panel'](df, outcome, baseline, title)
    est = df.dropna(subset=[outcome, 'treatment_pool', ns['CLUSTER_VAR']] + ([baseline] if baseline else []))
    tch = {g: int(est.loc[est[DIM] == g, 'teacher_id'].nunique()) for g in [0, 1]}  # teachers in each fit
    out['effects'][key] = {'ate': pack(ate),
                           'less': {**pack(splits[DIM][0]), 'teachers': tch[0]},
                           'more': {**pack(splits[DIM][1]), 'teachers': tch[1]},
                           'p_int': round(float(ip[DIM]), 4)}
json.dump(out, open(OUT, 'w'), indent=1)
print(json.dumps(out, indent=1))
