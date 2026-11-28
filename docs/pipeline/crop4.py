import numpy as np, glob, os, json
from PIL import Image
def detect(f):
    im=Image.open(f).convert('RGB'); sm=im.resize((im.width//2,im.height//2))
    a=np.asarray(sm).astype(int)
    R,G,B=a[...,0],a[...,1],a[...,2]
    paper=(R>130)&(G>95)&(R-B>25)
    ys=np.where(paper.sum(1)>paper.shape[1]*0.3)[0]; xs=np.where(paper.sum(0)>paper.shape[0]*0.3)[0]
    x0,x1,y0,y1=xs[0]+4,xs[-1]-4,ys[0]+4,ys[-1]-4
    g=a.mean(2); med=np.median(g[y0:y1,x0:x1]); dark=(g<med*0.66)
    d=dark[y0:y1,x0:x1]; H,W=d.shape
    rc=d.sum(1); rows=[r for r in range(int(H*.08),int(H*.97)) if rc[r]>W*0.5]
    if len(rows)<2: return im,None
    top,bot=rows[0],rows[-1]
    cc=d[top:bot].sum(0); cols=[c for c in range(W) if cc[c]>(bot-top)*0.6]
    if len(cols)<2: return im,None
    return im,tuple(2*v for v in (x0+cols[0],y0+top,x0+cols[-1],y0+bot))
if __name__=='__main__':
    res={};bad=[]
    for f in sorted(glob.glob('/tmp/shj/hi/*.jpg')):
        k=os.path.basename(f);im,b=detect(f)
        if b is None: bad.append(k)
        else: res[k]=[int(v) for v in b]
    json.dump(res,open('data/boxes2.json','w'))
    import collections
    W=[(v[2]-v[0]) for v in res.values()];H=[(v[3]-v[1]) for v in res.values()]
    print(len(res),'bad',bad);print(np.percentile(W,[5,25,50,75,95]),np.percentile(H,[5,25,50,75,95]))
    print(res['a-118.jpg'],res['b-004.jpg'],res['b-010.jpg'],res['a-099.jpg'])
