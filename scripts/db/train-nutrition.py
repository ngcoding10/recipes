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
# ---- one small model per nutrient, for the "Sugar / Calories / Salt" rows when only ingredients are given ----
# Each predicts Nutri-Score points (0-10, or 0-5 for fibre and protein); the site shows four bands.
V=np.array([r['v'] for r in R],np.float64); kj=V[:,0]*4.184
def steps(v,c): return (v[:,None]>np.array(c)).sum(1)
E=[335*i for i in range(1,11)]; S=[4.5,9,13.5,18,22.5,27,31,36,40,45]
P={'energy':np.where(d,steps(kj,[0,30,60,90,120,150,180,210,240,270]),steps(kj,E)),'sugar':np.where(d,steps(V[:,1],[0,1.5,3,4.5,6,7.5,9,10.5,12,13.5]),steps(V[:,1],S)),
   'satFat':steps(V[:,2],range(1,11)),'sodium':steps(V[:,3],[90*i for i in range(1,11)]),'fiber':steps(V[:,4],[.9,1.9,2.8,3.7,4.7]),'protein':steps(V[:,5],[1.6,3.2,4.8,6.4,8])}
band=lambda k,p: np.digitize(p,[1.5,3.5] if k in('fiber','protein') else [1.5,3.5,6.5])
N={}
for k,t in P.items():
    h=H(max_iter=50,max_leaf_nodes=20,learning_rate=0.18,min_samples_leaf=80,l2_regularization=1.0,max_bins=64).fit(X[tr],t[tr].astype(float)); q=trees(h); b0=float(h._baseline_prediction[0][0]); e=run(q,b0,X[te])
    A,B=band(k,e),band(k,t[te]); c=np.bincount(B)/len(B)
    N[k]={'base':round(b0,3),'trees':q,'exact':round(100*float((A==B).mean())),'near':round(100*float((abs(A-B)<=1).mean()))}
    print(k,'right band %d%%, within one band %d%% (always guessing the most common band: %d%%)'%(N[k]['exact'],N[k]['near'],100*c.max()))
json.dump({'targets':T,'base':round(b,3),'mae':round(mae,1),'trees':ts,'drink':{'targets':T,'base':round(bd,3),'mae':0,'trees':td}},open('data/db/nutrition-model.json','w'),separators=(',',':'))
json.dump({'targets':T,'rows':N},open('data/db/nutrient-model.json','w'),separators=(',',':'))
print('labels: train',tr.sum(),'test',te.sum())
