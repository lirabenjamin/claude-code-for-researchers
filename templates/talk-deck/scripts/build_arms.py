"""Build src/arms.json: the deck's outcome charts with the two AI arms estimated separately.

Usage: python3 -I scripts/build_arms.py <replication_package_dir> src/arms.json
Same samples, baseline controls and moderator subsamples as the pooled charts (code/main/primary_2x2.py, run up to
its figure section, as in build_data.py); the pooled indicator is replaced by two arm dummies, ai_access (AI Access)
and ai_exposure (AI Access + Reminder), control omitted. SEs clustered by school_dept. `p_eq` is the Wald test of
beta_access = beta_reminder with the same clustered covariance.
"""
import json
import sys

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

# The pooled model must reproduce the deck's numbers before the arm split means anything.
pooled = json.load(open('src/data.json'))['effects']
for k, v in ns['results'].items():
    assert abs(v['ate']['coef'] - pooled[k]['ate']['b']) < 1e-4, k
    assert abs(v['ate']['pval'] - pooled[k]['ate']['p']) < 1e-4, k


def arms(data, outcome, baseline):
    keep = [outcome, 'ai_access', 'ai_exposure', CL] + ([baseline] if baseline else [])
    sub = data.dropna(subset=keep)
    X = sm.add_constant(sub[['ai_access', 'ai_exposure'] + ([baseline] if baseline else [])].astype(float))
    res = sm.OLS(sub[outcome].astype(float), X).fit(cov_type='cluster', cov_kwds={'groups': sub[CL]})

    def pack(c):
        b, se = float(res.params[c]), float(res.bse[c])
        return {'b': round(b, 4), 'se': round(se, 4), 'lo': round(b - Z * se, 4), 'hi': round(b + Z * se, 4),
                'p': round(float(res.pvalues[c]), 4), 'n': int((sub[c] == 1).sum())}

    return {'access': pack('ai_access'), 'reminder': pack('ai_exposure'),
            'p_eq': round(float(res.f_test('ai_access = ai_exposure').pvalue), 4),
            'n': int(res.nobs), 'n_control': int((sub['control'] == 1).sum())}


out = {}
for key, source, outcome, baseline, _ in ns['PANELS']:
    df = {'student': ns['df_student'], 'grades': ns['df_grades'], 'teacher': ns['df_teacher']}[source]
    out[key] = {'ate': arms(df, outcome, baseline)}
    for m, var in [('aiuse', 'teacher_ai_use_above'), ('perf', 'teacher_perf_above')]:
        out[key][m] = {'a': arms(df[df[var] == 0], outcome, baseline), 'b': arms(df[df[var] == 1], outcome, baseline)}
json.dump(out, open(OUT, 'w'), indent=1)
print('wrote', OUT)
for k, v in out.items():
    for row, r in [('All', v['ate']), ('Light', v['aiuse']['a']), ('Heavy', v['aiuse']['b']),
                   ('Below', v['perf']['a']), ('Above', v['perf']['b'])]:
        a, m = r['access'], r['reminder']
        print(f"{k:10s} {row:6s} Acc {a['b']:+.3f} [{a['lo']:+.3f},{a['hi']:+.3f}] p={a['p']:.3f} n={a['n']:5d} | "
              f"Rem {m['b']:+.3f} [{m['lo']:+.3f},{m['hi']:+.3f}] p={m['p']:.3f} n={m['n']:5d} | ctl n={r['n_control']} p_eq={r['p_eq']:.3f}")
