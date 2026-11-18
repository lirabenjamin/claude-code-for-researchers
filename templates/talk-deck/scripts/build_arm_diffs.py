"""Build src/arm_diffs.json: the estimated difference between the two AI arms (Reminder - Access) on each outcome.

Usage: python3 -I scripts/build_arm_diffs.py <replication_package_dir> src/arm_diffs.json
Same model as scripts/build_arms.py (main effects, all students or teachers): outcome on ai_access and ai_exposure
(control omitted) plus the baseline control where the paper uses one, SEs clustered by school_dept. The difference is
beta_exposure - beta_access with its clustered SE and a normal 95% CI (as arms.json); p is the Wald F test, equal to
arms.json's p_eq (asserted).
"""
import json
import sys

import numpy as np
import statsmodels.api as sm

RP, OUT = sys.argv[1], sys.argv[2]
DATA = f'{RP}/data/processed'

src = open(f'{RP}/code/main/primary_2x2.py').read()
src = src[: src.index('# FIGURE — 2×2 layout')].rsplit('\n# ====', 1)[0]
src = src.replace("DATA_DIR = f'{BASE_DIR}/data/processed'", f'DATA_DIR = {DATA!r}')
src = src.replace('os.makedirs(OUTPUT_DIR, exist_ok=True)', '')
ns = {'__file__': f'{RP}/code/main/primary_2x2.py', '__name__': 'primary_2x2'}
exec(compile(src, 'primary_2x2.py', 'exec'), ns)
Z = 1.959963984540054
CL = ns['CLUSTER_VAR']
arms = json.load(open('src/arms.json'))

out = {}
for key, source, outcome, baseline, _ in ns['PANELS']:
    df = {'student': ns['df_student'], 'grades': ns['df_grades'], 'teacher': ns['df_teacher']}[source]
    keep = [outcome, 'ai_access', 'ai_exposure', CL] + ([baseline] if baseline else [])
    sub = df.dropna(subset=keep)
    X = sm.add_constant(sub[['ai_access', 'ai_exposure'] + ([baseline] if baseline else [])].astype(float))
    res = sm.OLS(sub[outcome].astype(float), X).fit(cov_type='cluster', cov_kwds={'groups': sub[CL]})
    t = res.t_test('ai_exposure - ai_access = 0')
    b, se = float(np.squeeze(t.effect)), float(np.squeeze(t.sd))
    p = float(res.f_test('ai_exposure = ai_access').pvalue)  # the same Wald F test as arms.json's p_eq
    assert abs(p - arms[key]['ate']['p_eq']) < 1e-4, (key, p)
    assert abs(float(res.params['ai_access']) - arms[key]['ate']['access']['b']) < 1e-4, key
    out[key] = {'b': round(b, 4), 'se': round(se, 4), 'lo': round(b - Z * se, 4), 'hi': round(b + Z * se, 4), 'p': round(p, 4)}
json.dump(out, open(OUT, 'w'), indent=1)
print(json.dumps(out, indent=1))
