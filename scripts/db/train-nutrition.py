"""Fit the nutrition estimator and drink detector shipped as data/db/nutrition-model.json.

    python3 scripts/db/train-nutrition.py feat.ndjson     (needs numpy and scikit-learn)

feat.ndjson comes from scripts/db/features.mjs. Whole brands are held out: 80% train, 20% test, so
the printed error is for brands the model has never seen. Only needed when the matcher changes a lot.
"""
import sys
import json,numpy as np,collections
from sklearn.ensemble import HistGradientBoostingRegressor as H, HistGradientBoostingClassifier as C
R=[json.loads(l) for l in open(sys.argv[1])]
c=collections.Counter(a for r in R for a,_ in r['s']); T=[t for t,n in c.most_common() if n>=150][:250]; ix={t:i for i,t in enumerate(T)}
X=np.zeros((len(R),len(T)+2),np.float32); y=np.array([r['y'] for r in R],np.float32); f=np.array([r['f'] for r in R]); d=np.array([r['ty']=='drink' for r in R])
for i,r in enumerate(R):
    for a,b in r['s']:
        j=ix.get(a)
        if j is not None: X[i,j]=b
    X[i,-2]=d[i]; X[i,-1]=r['n']
te=f>=8; tr=~te
def trees(m):
    out=[]
    for p in m._predictors:
        n=p[0].nodes; out.append({'f':[-1 if a['is_leaf'] else int(a['feature_idx']) for a in n],'t':[0 if a['is_leaf'] else float(f"{a['num_threshold']:.4g}") for a in n],'l':[int(a['left']) for a in n],'r':[int(a['right']) for a in n],'v':[round(float(a['value']),2 if a['is_leaf'] else 0) if a['is_leaf'] else 0 for a in n]})
    return out
def run(ts,base,X):
    o=np.full(len(X),base)
    for t in ts:
        F,Th,L,Rr,V=map(np.array,(t['f'],t['t'],t['l'],t['r'],t['v'])); i=np.zeros(len(X),int)
        while True:
            q=F[i]>=0
            if not q.any(): break
            go=X[np.arange(len(X)),np.where(q,F[i],0)]<=Th[i]; i=np.where(q,np.where(go,L[i],Rr[i]),i)
        o+=V[i]
    return o
m=H(max_iter=120,max_leaf_nodes=31,learning_rate=0.12,min_samples_leaf=60,l2_regularization=1.0,max_bins=128).fit(X[tr],y[tr]); ts=trees(m); b=float(m._baseline_prediction[0][0]); p=np.clip(run(ts,b,X[te]),0,100)
mae=float(np.abs(p-y[te]).mean()); print('exported model MAE',round(mae,2),'same side of 50',round(100*((p>=50)==(y[te]>=50)).mean(),1),'r',round(np.corrcoef(p,y[te])[0,1],3))
Xd=X.copy(); Xd[:,-2]=0
g=H(max_iter=60,max_leaf_nodes=15,learning_rate=0.15,min_samples_leaf=40).fit(Xd[tr],100.0*d[tr]); td=trees(g); bd=float(g._baseline_prediction[0][0]); q=run(td,bd,Xd[te])>=50
print('drink precision',round(d[te][q].mean(),3),'recall',round(q[d[te]].mean(),3))
json.dump({'targets':T,'base':round(b,3),'mae':round(mae,1),'trees':ts,'drink':{'targets':T,'base':round(bd,3),'mae':0,'trees':td}},open('data/db/nutrition-model.json','w'),separators=(',',':'))
print('labels: train',tr.sum(),'test',te.sum())
