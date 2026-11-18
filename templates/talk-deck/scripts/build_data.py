"""Build src/data.json for the interactive charts from the Zenodo replication package.

Usage: python3 -I scripts/build_data.py <replication_package_dir> src/data.json
Package: https://zenodo.org/records/21414530 (unzip; pass the folder that holds code/ and data/).
Estimates reuse the paper's own Figure 2 code (code/main/primary_2x2.py, everything above the
figure section) and the chat category mapping in code/chat/chat_analysis.py.
"""
import json
import sys

import numpy as np
import pandas as pd

RP, OUT = sys.argv[1], sys.argv[2]
DATA = f'{RP}/data/processed'

# --- Figure 2 estimates: run the paper's script up to its figure section --------------------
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


out = {'effects': {}, 'items': {}}
for k, v in ns['results'].items():
    s, ip = v['splits'], v['int_pvals']
    out['effects'][k] = {
        'ate': pack(v['ate']),
        'perf': {'a': pack(s['teacher_perf_above'][0]), 'b': pack(s['teacher_perf_above'][1]),
                 'p_int': round(float(ip['teacher_perf_above']), 4)},
        'aiuse': {'a': pack(s['teacher_ai_use_above'][0]), 'b': pack(s['teacher_ai_use_above'][1]),
                  'p_int': round(float(ip['teacher_ai_use_above']), 4)},
    }
for it in ['importance', 'enjoyable', 'interest', 'confidence', 'progress']:
    out['items'][it] = pack(ns['run_reg'](ns['df_student'], f'{it}_z'))

# --- Exam score distribution (analytical sample, experiment-period standardized exam) -------
g = ns['df_grades']
edges = [0, 60, 65, 70, 75, 80, 85, 90, 95, 100]
out['exam'] = {}
for arm, m in [('control', g['control'] == 1), ('ai', g['treatment_pool'] == 1)]:
    x = g.loc[m, 'std_score_exp'].dropna()
    bins = [int(((x >= lo) & (x < hi)).sum()) for lo, hi in zip(edges[:-1], edges[1:])] + [int((x == 100).sum())]
    out['exam'][arm] = {'n': int(len(x)), 'mean': round(float(x.mean()), 2), 'ge95': round(float((x >= 95).mean()), 4),
                        'eq100': round(float((x == 100).mean()), 4), 'bins': bins}
out['exam']['edges'] = edges
# Pooled (both arms) histogram of the raw scores in 1-point bins: bin k counts scores in [k, k+1); 100 is its own bin.
x = g.loc[(g['control'] == 1) | (g['treatment_pool'] == 1), 'std_score_exp'].dropna()
lo = int(np.floor(x.min()))
counts = [int(((x >= k) & (x < k + 1)).sum()) for k in range(lo, 100)] + [int((x == 100).sum())]
assert sum(counts) == len(x)
out['exam']['pooled'] = {'n': int(len(x)), 'ge95': round(float((x >= 95).mean()), 4), 'eq100': round(float((x == 100).mean()), 4),
                         'lo': lo, 'counts': counts}

# --- Chat logs (treated teachers in the analytical sample, remapped categories) -------------
csrc = open(f'{RP}/code/chat/chat_analysis.py').read()
exec(csrc[csrc.index('TM_RAW = {'): csrc.index('def to_main2')], ns)
exec(csrc[csrc.index('def to_main2'): csrc.index("    return 'GU'") + len("    return 'GU'")], ns)
exec(csrc[csrc.index('EN_LABELS = {'): csrc.index('def prep(d):')], ns)
gr = ns['df_grades_raw']  # same teacher set as the paper's chat figure
ids = set(gr.loc[(gr['is_drop'] == 0) & (gr['treatment_pool'] == 1), 'teacher_id'].unique())
c = pd.read_csv(f'{DATA}/filtered_chats_remapped.csv', low_memory=False)
c = c[c['teacher_id'].isin(ids)].copy()
c['grp'] = c['category'].apply(ns['to_main2'])
c['label'] = c['category'].map(ns['EN_LABELS']).fillna(c['category'])
c['turns'] = (c['message_count_effective'] / 2).astype(int).clip(lower=1)
N = len(c)
subs = c.groupby(['grp', 'label']).size().reset_index(name='n').sort_values('n', ascending=False)
out['chats'] = {
    'n': N, 'teachers': int(c['teacher_id'].nunique()), 'median_prompts': float(np.median(c['turns'])),
    'groups': {k: int((c['grp'] == k).sum()) for k in ['TM', 'ISF', 'GU']},
    'sub': [{'grp': r.grp, 'label': r.label, 'n': int(r.n)} for r in subs.itertuples() if r.grp != 'GU'],
    # Conversations by number of teacher prompts, 1..max, one bin per integer (no capped tail bin).
    'prompts': c['turns'].value_counts().reindex(range(1, int(c['turns'].max()) + 1), fill_value=0).astype(int).tolist(),
}
json.dump(out, open(OUT, 'w'), indent=1)
print('wrote', OUT)
