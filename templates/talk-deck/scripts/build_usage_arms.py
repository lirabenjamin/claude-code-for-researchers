"""Build src/usage_arms.json: conversation usage by treatment arm, for the backup table that justifies pooling the arms.

Usage: python3 -I scripts/build_usage_arms.py <replication_package_dir> src/usage_arms.json <messages.csv>
<messages.csv>: the raw platform message export with text, as in build_adoption.py (words per teacher only).
Same conversations as the usage slide (build_data.py: treated teachers in the analytical sample, df_grades_raw with
is_drop == 0 and treatment_pool == 1; 1,070 conversations by 94 teachers), the same category mapping
(code/chat/chat_analysis.py, to_main2) and the same prompts per conversation (message_count_effective / 2, at least 1).
Arms: ai_exposure == 1 is AI Access + Reminder, otherwise AI Access (as in build_arms.py and build_adoption.py).
Conversation-level tests of the arm difference, clustered by teacher (conversations from one teacher are not independent):
- share of conversations that were teaching material (tm) or instructional support (isf): linear probability model
  share ~ reminder, SEs clustered by teacher (plus an unclustered chi-square for reference);
- prompts per conversation: Mann-Whitney U on teacher-level medians (one value per teacher), plus OLS on the
  conversation level, SEs clustered by teacher.
Teacher-level tests (`teacher`): prompts and words per treated teacher (non-users count as zero, the same numbers as
src/adoption.json `arms`): Mann-Whitney U, plus OLS on the means with SEs clustered by school_dept (as build_adoption.py).
"""
import json
import sys

import numpy as np
import pandas as pd
import statsmodels.formula.api as smf
from scipy import stats

RP, OUT, MSG = sys.argv[1], sys.argv[2], sys.argv[3]
DATA = f'{RP}/data/processed'

ns = {'pd': pd, 'np': np}
csrc = open(f'{RP}/code/chat/chat_analysis.py').read()
exec(csrc[csrc.index('TM_RAW = {'): csrc.index('def to_main2')], ns)
exec(csrc[csrc.index('def to_main2'): csrc.index("    return 'GU'") + len("    return 'GU'")], ns)

g = pd.read_csv(f'{DATA}/df_grades.csv', low_memory=False)
a = g[(g['is_drop'] == 0) & (g['treatment_pool'] == 1)]
tinfo = a.groupby('teacher_id')[['ai_exposure', 'school_dept']].first()
arm = tinfo['ai_exposure'].astype(int)
assert (a.groupby('teacher_id')['ai_exposure'].nunique() == 1).all()

c = pd.read_csv(f'{DATA}/filtered_chats_remapped.csv', low_memory=False)
c = c[c['teacher_id'].isin(arm.index)].copy()
grp = c['category'].apply(ns['to_main2'])
c['tm'] = (grp == 'TM').astype(int)
c['isf'] = (grp == 'ISF').astype(int)
c['prompts'] = (c['message_count_effective'] / 2).astype(int).clip(lower=1)
c['reminder'] = c['teacher_id'].map(arm)

# Must reproduce the usage slide's pooled numbers (src/data.json) before the split means anything.
pooled = json.load(open('src/data.json'))['chats']
assert len(c) == pooled['n'] and c['teacher_id'].nunique() == pooled['teachers'], (len(c), pooled['n'])
assert int(c['tm'].sum()) == pooled['groups']['TM']
assert float(np.median(c['prompts'])) == pooled['median_prompts']

out = {}
for key, r in [('access', 0), ('reminder', 1)]:
    x = c[c['reminder'] == r]
    out[key] = {'conversations': len(x), 'teachers': int(x['teacher_id'].nunique()), 'tm': int(x['tm'].sum()),
                'tm_share': round(float(x['tm'].mean()), 4),
                'isf': int(x['isf'].sum()), 'isf_share': round(float(x['isf'].mean()), 4), 'prompts_median': float(np.median(x['prompts'])),
                'prompts_mean': round(float(x['prompts'].mean()), 2)}

cl = {'cov_type': 'cluster', 'cov_kwds': {'groups': c['teacher_id']}}
lpm = smf.ols('tm ~ reminder', c).fit(**cl)
lpm_isf = smf.ols('isf ~ reminder', c).fit(**cl)
ols = smf.ols('prompts ~ reminder', c).fit(**cl)
chi = stats.chi2_contingency(pd.crosstab(c['reminder'], c['tm']), correction=False)
tmed = c.groupby('teacher_id').agg(p=('prompts', 'median'), r=('reminder', 'first'))
mwu = stats.mannwhitneyu(tmed.loc[tmed['r'] == 1, 'p'], tmed.loc[tmed['r'] == 0, 'p'], alternative='two-sided')
out['tests'] = {
    'tm_lpm_diff': round(float(lpm.params['reminder']), 4), 'tm_lpm_se': round(float(lpm.bse['reminder']), 4),
    'tm_lpm_p': round(float(lpm.pvalues['reminder']), 4),
    'isf_lpm_diff': round(float(lpm_isf.params['reminder']), 4), 'isf_lpm_p': round(float(lpm_isf.pvalues['reminder']), 4),
    'tm_chi2_p_unclustered': round(float(chi[1]), 4),
    'prompts_mwu_teacher_p': round(float(mwu.pvalue), 4),
    'prompts_ols_diff': round(float(ols.params['reminder']), 3), 'prompts_ols_se': round(float(ols.bse['reminder']), 3),
    'prompts_ols_p': round(float(ols.pvalues['reminder']), 4), 'clusters': int(c['teacher_id'].nunique()),
}

# Teacher level: prompts and words per treated teacher, zero for non-users (build_adoption.py's definitions).
m = pd.read_csv(MSG, low_memory=False, usecols=['chat_id', 'role', 'content'])
m = m[m['role'] == 'user']
words = m['content'].fillna('').astype(str).str.split().str.len().groupby(m['chat_id']).sum()
c['words'] = c['chat_id'].map(words).fillna(0).astype(int)
t = c.groupby('teacher_id')[['prompts', 'words']].sum().reindex(arm.index, fill_value=0).join(tinfo)
t['reminder'] = t['ai_exposure'].astype(int)
adopt = json.load(open('src/adoption.json'))['arms']
out['teacher'] = {}
for k in ['prompts', 'words']:
    for key, r in [('access', 0), ('reminder', 1)]:  # must match the adoption slide's per-arm numbers
        x = t.loc[t['reminder'] == r, k]
        assert float(np.median(x)) == adopt[key][k]['median'] and round(float(x.mean()), 2) == adopt[key][k]['mean'], k
    fit = smf.ols(f'{k} ~ reminder', t).fit(cov_type='cluster', cov_kwds={'groups': t['school_dept']})
    out['teacher'][k] = {
        'mwu_p': round(float(stats.mannwhitneyu(t.loc[t['reminder'] == 1, k], t.loc[t['reminder'] == 0, k],
                                                alternative='two-sided').pvalue), 4),
        'ols_diff': round(float(fit.params['reminder']), 3), 'ols_p': round(float(fit.pvalues['reminder']), 4),
        'clusters': int(t['school_dept'].nunique())}
json.dump(out, open(OUT, 'w'), indent=1)
print(json.dumps(out, indent=1))
