"""Build src/adoption.json (the tool-adoption slide) from the Zenodo replication package.

Usage: python3 -I scripts/build_adoption.py <replication_package_dir> src/adoption.json <messages.csv>
<messages.csv>: the raw platform message export with text (01_research_local/ai-teachers-1/data/messages.csv,
exported 2025-04-14; not in the public package). Words = whitespace-separated tokens in teacher (role == user)
messages, including any preset template text the tool inserted. The export ends 2025-04-14, so later conversations
(50 of the 1,070) count zero words: words are a slight undercount.

Denominator: treated teachers (AI Access, AI Access + Reminder) in the analytical sample, anchored the way the paper's
chat code anchors it (code/chat/chat_analysis.py: df_grades, is_drop == 0, treatment_pool == 1). This is the same
teacher set as the usage slide that follows (94 teachers, 1,070 conversations). The 193-teacher exam sample (also
requiring a standardized test score) is reported alongside as `exam_sample`.
Arms (`arms`): ai_access = AI Access, ai_exposure = AI Access + Reminder (weekly usage emails), the same variables
as build_arms.py (labels from code/main/arms_3panel.py). Adoption share compared with Fisher's exact test on teachers
and a linear probability model (used ~ reminder) with SEs clustered by school_dept; conversations compared with
Mann-Whitney U (teachers) and OLS (convs ~ reminder) clustered by school_dept. Histograms use the pooled bin widths.
Teacher prompts per conversation = message_count_effective / 2 (teacher and AI alternate), at least 1, as in
build_data.py.
"""
import json
import sys

import numpy as np
import pandas as pd
import statsmodels.formula.api as smf
from scipy import stats

RP, OUT, MSG = sys.argv[1], sys.argv[2], sys.argv[3]
DATA = f'{RP}/data/processed'

g = pd.read_csv(f'{DATA}/df_grades.csv', low_memory=False)
a = g[g['is_drop'] == 0]
treated = sorted(a.loc[a['treatment_pool'] == 1, 'teacher_id'].dropna().unique())
e = a.dropna(subset=['std_score_exp'])
treated_exam = sorted(e.loc[e['treatment_pool'] == 1, 'teacher_id'].dropna().unique())

c = pd.read_csv(f'{DATA}/filtered_chats_remapped.csv', low_memory=False)
c['prompts'] = (c['message_count_effective'] / 2).astype(int).clip(lower=1)
m = pd.read_csv(MSG, low_memory=False, usecols=['chat_id', 'role', 'content'])
m = m[m['role'] == 'user']
words = m['content'].fillna('').astype(str).str.split().str.len().groupby(m['chat_id']).sum()
c['has_text'] = c['chat_id'].isin(set(m['chat_id']))
c['words'] = c['chat_id'].map(words).fillna(0).astype(int)
per = c.groupby('teacher_id').agg(convs=('chat_id', 'size'), prompts=('prompts', 'sum'), words=('words', 'sum'))


def summary(ids):
    d = per.reindex(ids, fill_value=0)  # non-users count as zero
    users = int((d['convs'] > 0).sum())
    return d, {'n_treated': len(ids), 'users': users, 'pct_users': round(users / len(ids), 4),
               'conversations': int(d['convs'].sum())}


d, main = summary(treated)
_, exam = summary(treated_exam)

# True histograms: equal-width bins [k*w, (k+1)*w) on a linear axis from 0 to the maximum, y = number of teachers.
# Non-users (value 0) fall in the first bin; `zeros` gives their count so the chart can shade them.
WIDTH = {'convs': 1, 'prompts': 10, 'words': 100}
dist = {}
for k, w in WIDTH.items():
    x = d[k]
    nb = int(x.max() // w) + 1
    counts = np.bincount((x // w).astype(int), minlength=nb).astype(int).tolist()
    assert sum(counts) == len(x)
    used = x[x > 0]
    dist[k] = {'median': float(np.median(x)), 'mean': round(float(x.mean()), 2), 'max': int(x.max()),
               'median_users': float(np.median(used)), 'mean_users': round(float(used.mean()), 2),
               'w': w, 'zeros': int((x == 0).sum()), 'counts': counts}

# Per-arm breakdown (arm and school_dept are constant within teacher in the analytical sample).
tinfo = a[a['treatment_pool'] == 1].groupby('teacher_id')[['ai_exposure', 'school_dept']].first().reindex(treated)
assert (a[a['treatment_pool'] == 1].groupby('teacher_id')[['ai_access', 'ai_exposure', 'school_dept']].nunique() == 1).all().all()
td = d.join(tinfo)
td['used'] = (td['convs'] > 0).astype(int)
td['reminder'] = td['ai_exposure'].astype(int)
arms = {}
for key, r in [('access', 0), ('reminder', 1)]:
    x = td[td['reminder'] == r]
    arm = {'n_treated': len(x), 'users': int(x['used'].sum()), 'pct_users': round(float(x['used'].mean()), 4),
           'conversations': int(x['convs'].sum())}
    for k, w in WIDTH.items():
        nb = len(dist[k]['counts'])
        counts = np.bincount((x[k] // w).astype(int), minlength=nb).astype(int).tolist()
        assert len(counts) == nb
        arm[k] = {'median': float(np.median(x[k])), 'mean': round(float(x[k].mean()), 2),
                  'zeros': int((x[k] == 0).sum()), 'counts': counts}
    arms[key] = arm
for k in WIDTH:
    assert [i + j for i, j in zip(arms['access'][k]['counts'], arms['reminder'][k]['counts'])] == dist[k]['counts']
acc, rem = td[td['reminder'] == 0], td[td['reminder'] == 1]
fisher = stats.fisher_exact([[int(rem['used'].sum()), int((1 - rem['used']).sum())],
                             [int(acc['used'].sum()), int((1 - acc['used']).sum())]])
cl = {'cov_type': 'cluster', 'cov_kwds': {'groups': td['school_dept']}}
lpm = smf.ols('used ~ reminder', td).fit(**cl)
ols = smf.ols('convs ~ reminder', td).fit(**cl)
arms['tests'] = {
    'adopt_fisher_p': round(float(fisher.pvalue), 4), 'adopt_odds_ratio': round(float(fisher.statistic), 3),
    'adopt_lpm_diff': round(float(lpm.params['reminder']), 4), 'adopt_lpm_se': round(float(lpm.bse['reminder']), 4),
    'adopt_lpm_p': round(float(lpm.pvalues['reminder']), 4),
    'convs_mwu_p': round(float(stats.mannwhitneyu(rem['convs'], acc['convs'], alternative='two-sided').pvalue), 4),
    'convs_ols_diff': round(float(ols.params['reminder']), 3), 'convs_ols_se': round(float(ols.bse['reminder']), 3),
    'convs_ols_p': round(float(ols.pvalues['reminder']), 4),
    'clusters': int(td['school_dept'].nunique()),
}

users_all = set(c['teacher_id'])
ids_all, ids_a = set(g['teacher_id']), set(a['teacher_id'])
out = {
    **main,
    'dist': dist,
    'arms': arms,
    'exam_sample': exam,
    'reconcile': {
        'chat_log_teachers': len(users_all),
        'in_treated_sample': len(users_all & set(treated)),
        'not_in_grades_file': len(users_all - ids_all),
        'dropped_from_analytical_sample': len(users_all & (ids_all - ids_a)),
        'in_sample_but_control': len(users_all & set(a.loc[a['treatment_pool'] == 0, 'teacher_id'])),
        'chat_log_conversations': len(c),
        'treated_conversations_with_text': int(c.loc[c['teacher_id'].isin(treated), 'has_text'].sum()),
    },
}
assert out['reconcile']['in_treated_sample'] == main['users']
json.dump(out, open(OUT, 'w'), indent=1)
print(json.dumps(out, indent=1))
