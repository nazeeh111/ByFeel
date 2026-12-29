"""Fit a small L2-regularized conditional model. Training and validation only."""
from pathlib import Path
import numpy as np
import json
ROOT=Path('work/levels')
def read(split):
    rows=json.loads((ROOT/(split+'-features.json')).read_text())
    return (np.array([x['x'] for x in rows]),np.array([x['truth'] for x in rows]),
            np.array([x['id'] for x in rows]),np.array([x['edge'] for x in rows]))
X,y,ids,edge=read('train')
V,yv,vids,ev=read('validation')
pos=(5+np.arange(X.shape[1]))/128
def softmax(s):
    u=np.exp(s-s.max(axis=1,keepdims=True))
    return u/u.sum(axis=1,keepdims=True)

def fit(rows,label,lam):
    m,n,d=rows.shape
    target=softmax(-.5*((pos[None,:]-label[:,None])/.024)**2)
    w=np.zeros(d)
    def loss(v):
        p=softmax(rows@v)
        return -(target*np.log(np.maximum(p,1e-30))).sum()+.5*lam*(v@v)
    for k in range(32):
        p=softmax(rows@w)
        grad=(rows*(p-target)[:,:,None]).sum(axis=(0,1))+lam*w
        mu=(rows*p[:,:,None]).sum(axis=1)
        a=((rows-mu[:,None,:])*np.sqrt(p[:,:,None])).reshape(-1,d)
        direction=np.linalg.solve(a.T@a+lam*np.eye(d),grad)
        old=loss(w)
        length=1.
        while length>1e-5 and loss(w-length*direction)>old:length*=.5
        w-=length*direction
        if np.linalg.norm(direction)*length<1e-8:break
    return w

def metrics(x,truth,w):
    p=softmax(x@w)
    k=np.ones(11)
    votes=np.stack([np.convolve(a,k,mode='same') for a in p])
    pred=pos[votes.argmax(axis=1)]
    second=pos[np.where(abs(pos[None,:]-pred[:,None])>.11,votes,-1).argmax(axis=1)]
    err=abs(pred-truth)
    return dict(mean=round(err.mean().item(),4),median=round(float(np.median(err)),4),
        close=int((err<=.05).sum()),any=int((np.minimum(err,abs(second-truth))<=.05).sum()),
        peaks=votes.max(axis=1).round(2).tolist(),errors=err.round(3).tolist())

if __name__=='__main__':
    print('validation IDs',vids,'truth',yv.round(3))
    for t in [ev,np.full(len(V),.5),np.full(len(V),np.median(y))]:
        print('baseline',np.abs(t-yv).mean(),int(sum(np.abs(t-yv)<=.05)))
    fits={}
    for lam in [1,8,32,128]:
        w=fit(X,y,lam)
        m=metrics(V,yv,w)
        fits[lam]=dict(weights=w.round(7).tolist(),validation=m)
        print(lam,m)
    (ROOT/'choices.json').write_text(json.dumps(fits)+'\n')
