"""How many real people could hold both pills of a shared-stamp pair? usage: people.py <nhanes folder>"""
import re
import sys

import pandas as pd

D, G = sys.argv[1] + '/', 'data/'
t=pd.read_json(G+'pills.json');v=pd.read_csv(G+'shared-stamps.csv')
R=pd.read_sas(D+'P_RX.xpt',encoding='latin1')[['SEQN','RXDDRUG']];M=pd.read_sas(D+'P_DEMO.xpt',encoding='latin1')[['SEQN','RIDAGEYR','WTINTPRP']]
R=R[R.RXDDRUG.astype(str).str.len()>3];L=R.groupby('SEQN').RXDDRUG.apply(lambda s:{x.split(';')[0].strip() if ';' not in x else '; '.join(sorted(y.strip() for y in x.split(';'))) for x in s})
w=M.set_index('SEQN');alln=sum(L.map(len)>=2);print('people on 2+ prescriptions',alln)
def nm(dose): return '; '.join(sorted(re.split(r' (?:HYDRO|DIHYDRO|SUCC|FUM|OXAL|SODIUM|POTASS|MESYL|PHOSPH|MEDOX|BESYL|MALE|MALATE|TRIHYD|DISOD|HCL|BENZO|TART|CITR|\.?\d)',p)[0] for p in dose.split(' + ')))
t['n']=t.dose.map(nm);tot=t.groupby('n').rx.sum()
names=set().union(*L);print('pill names found in lists',round(t[t.n.isin(names)].rx.sum()/t.rx.sum(),3))
for tiers in (['same'],['same','within 1 mm'],['same','within 1 mm','line, side or ink differs']):
    exp=0;both=0;have=set()
    for r in v[v.verdict.isin(tiers)].itertuples():
        a,b=nm(r.a_dose),nm(r.b_dose);pa,pb=r.a_rx/tot[a],r.b_rx/tot[b]
        P=[s for s,l in L.items() if a in l and b in l];have|=set(P);both+=len(P);exp+=len(P)*pa*pb
        if len(P)>=1 : print('   ',r.stamp,a,b,'people on both',len(P),'chance both pills are these',round(pa*pb,4))
    print(tiers,'people on both medicines',len(have),'expected with both exact pills',round(exp,2),'of',alln,'= 1 in',int(alln/exp) if exp else None)
