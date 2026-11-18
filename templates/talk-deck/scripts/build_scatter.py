"""Build src/scatter.json (two descriptive teacher-level scatterplots, backup slides) from the replication package.

Usage: python3 -I scripts/build_scatter.py <replication_package_dir> src/scatter.json

Sample: treated teachers (treatment_pool == 1) in the analytical sample (df_grades, is_drop == 0): the 120 teachers
on the adoption slide. Kept if they have linked student-survey rows (df_student, is_drop == 0, joined on teacher_id).
Student outcomes are built as in code/main/primary_2x2.py:
  intrinsic motivation = mean(enjoyable_z, importance_z, interest_z); confidence = mean(confidence_z, progress_z);
  the paper uses no baseline control for these (single survey wave), so the teacher mean is raw.
  test scores = std_score_exp z-scored on control mean/SD, residualized on std_score_pre_z (the paper's baseline
  control), OLS over the whole analytical sample; teacher mean of the residual.
Belief change = impact_students (Q17, 1-5: "What overall impact do you believe AI tools will have on students'
  learning outcomes?") at time 2 (the MAY survey; the code calls it "midline") minus time 1 (baseline), linked by
  email as in primary_2x2.py. Teachers with several rows in a wave are averaged.
Usage = conversations and teacher prompts (message_count_effective / 2, at least 1) per teacher from
  filtered_chats_remapped.csv, as in build_adoption.py; non-users count as zero.
Fits are unweighted OLS at the teacher level (one dot = one teacher); dot area in the chart = linked students.
"""
import json
import sys

import numpy as np
import pandas as pd
from scipy import stats

RP, OUT = sys.argv[1], sys.argv[2]
D = f'{RP}/data/processed'

g = pd.read_csv(f'{D}/df_grades.csv', low_memory=False)
a = g[g['is_drop'] == 0].copy()
treated = set(a.loc[a['treatment_pool'] == 1, 'teacher_id'].dropna())

s = pd.read_csv(f'{D}/df_student.csv', low_memory=False)
s = s[(s['is_drop'] == 0) & s['teacher_id'].isin(treated)].copy()
s['intrinsic'] = s[['enjoyable_z', 'importance_z', 'interest_z']].mean(axis=1)
s['confidence'] = s[['confidence_z', 'progress_z']].mean(axis=1)
t = s.groupby('teacher_id').agg(n=('student_id', 'size'), intrinsic=('intrinsic', 'mean'),
                                confidence=('confidence', 'mean'))

ctrl = g['control'] == 1
for v in ['std_score_exp', 'std_score_pre']:
    g[f'{v}_z'] = (g[v] - g.loc[ctrl, v].mean()) / g.loc[ctrl, v].std(ddof=1)
e = g[g['is_drop'] == 0].dropna(subset=['std_score_exp_z', 'std_score_pre_z']).copy()
b = np.polyfit(e['std_score_pre_z'], e['std_score_exp_z'], 1)
e['resid'] = e['std_score_exp_z'] - np.polyval(b, e['std_score_pre_z'])
t['test'] = e[e['teacher_id'].isin(t.index)].groupby('teacher_id')['resid'].mean()

p = pd.read_csv(f'{D}/df_teacher_panel.csv', low_memory=False)
p['impact_students'] = pd.to_numeric(p['impact_students'], errors='coerce')
t1 = p[p['time'] == 1].groupby('email')['impact_students'].mean().rename('pre')
t2 = p[(p['time'] == 2) & p['teacher_id'].isin(t.index)][['email', 'teacher_id', 'impact_students']]
t2 = t2.join(t1, on='email').dropna(subset=['impact_students', 'pre'])
t2['change'] = t2['impact_students'] - t2['pre']
t['belief_change'] = t2.groupby('teacher_id')['change'].mean()

c = pd.read_csv(f'{D}/filtered_chats_remapped.csv', low_memory=False)
c['prompts'] = (c['message_count_effective'] / 2).astype(int).clip(lower=1)
use = c.groupby('teacher_id').agg(convs=('chat_id', 'size'), prompts=('prompts', 'sum'))
t = t.join(use).fillna({'convs': 0, 'prompts': 0})


def fit(x, y):
    m = x.notna() & y.notna()
    x, y = x[m].astype(float), y[m].astype(float)
    r = stats.linregress(x, y)
    return {'n': int(m.sum()), 'slope': round(r.slope, 4), 'intercept': round(r.intercept, 4),
            'se': round(r.stderr, 4), 'r': round(r.rvalue, 3), 'r2': round(r.rvalue ** 2, 4), 'p': round(r.pvalue, 4)}


specs = {}
for y in ['intrinsic', 'confidence', 'test']:
    specs[f'A_{y}'] = fit(t['belief_change'], t[y])
    for u in ['convs', 'prompts']:
        specs[f'B_{u}_linear_{y}'] = fit(t[u], t[y])
        specs[f'B_{u}_log_{y}'] = fit(np.log1p(t[u]), t[y])
        specs[f'B_{u}_users_linear_{y}'] = fit(t.loc[t[u] > 0, u], t.loc[t[u] > 0, y])


def band(x, y, xs):
    """OLS line and pointwise 95% band for the mean at each xs."""
    m = x.notna() & y.notna()
    x, y = x[m].to_numpy(float), y[m].to_numpy(float)
    n = len(x)
    bb, aa = np.polyfit(x, y, 1)
    res = y - (aa + bb * x)
    s2 = res @ res / (n - 2)
    se = np.sqrt(s2 * (1 / n + (xs - x.mean()) ** 2 / ((x - x.mean()) ** 2).sum()))
    q = stats.t.ppf(.975, n - 2)
    yh = aa + bb * xs
    return [[round(float(u), 4), round(float(v), 4), round(float(v - q * w), 4), round(float(v + q * w), 4)]
            for u, v, w in zip(xs, yh, se)]


A = t.dropna(subset=['belief_change', 'intrinsic'])
xa = np.linspace(A['belief_change'].min(), A['belief_change'].max(), 41)
xb = np.linspace(0, np.log1p(t['convs'].max()), 41)  # plotted on a log(1 + x) axis: the better fit
out = {
    'n_treated': len(treated), 'n_with_students': len(t), 'n_A': len(A),
    'n_students_B': int(t['n'].sum()), 'n_students_A': int(A['n'].sum()),
    'nonusers_B': int((t['convs'] == 0).sum()),
    'specs': specs,
    'A': {'pts': A[['belief_change', 'intrinsic', 'n']].round(4).values.tolist(), 'fit': specs['A_intrinsic'],
          'band': band(A['belief_change'], A['intrinsic'], xa)},
    'B': {'pts': t[['convs', 'intrinsic', 'n']].round(4).values.tolist(), 'fit': specs['B_convs_log_intrinsic'],
          'band': band(np.log1p(t['convs']), t['intrinsic'], xb)},
}
json.dump(out, open(OUT, 'w'), indent=1)
print(json.dumps({k: v for k, v in out.items() if k not in ('A', 'B')}, indent=1))
