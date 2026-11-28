import numpy as np, glob, os, sys, json
from PIL import Image
def detect(path):
    im=Image.open(path).convert('RGB'); a=np.asarray(im).astype(int)
    R,G,B=a[...,0],a[...,1],a[...,2]
    paper=(R>130)&(G>95)&(R-B>25)
    ys=np.where(paper.sum(1)>paper.shape[1]*0.3)[0]; xs=np.where(paper.sum(0)>paper.shape[0]*0.3)[0]
    y0,y1,x0,x1=ys[0]+8,ys[-1]-8,xs[0]+8,xs[-1]-8
    g=a[y0:y1,x0:x1].mean(2); dark=g<110
    H,W=dark.shape
    rc=dark.sum(1); cc=dark.sum(0)
    rows=[r for r in range(int(H*0.08),int(H*0.95)) if rc[r]>W*0.4]
    cols=[c for c in range(0,W) if cc[c]>H*0.35]
    if not rows or not cols: return im,None
    top,bot=rows[0],rows[-1]
    # columns restricted to within top..bot
    sub=dark[top:bot]
    cc=sub.sum(0); cols=[c for c in range(W) if cc[c]>(bot-top)*0.5]
    if not cols: return im,None
    left,right=cols[0],cols[-1]
    return im,(x0+left,y0+top,x0+right,y0+bot)
if __name__=='__main__':
    fs=sorted(glob.glob('/tmp/shj/hi/*.jpg'))
    boxes={}
    for f in fs:
        im,b=detect(f); boxes[os.path.basename(f)]=[int(v) for v in b] if b else None
    json.dump(boxes,open('data/boxes.json','w'))
    bad=[k for k,v in boxes.items() if not v]
    print(len(fs),'bad',bad)
    import collections
    ws=collections.Counter((v[2]-v[0])//20*20 for v in boxes.values() if v);hs=collections.Counter((v[3]-v[1])//20*20 for v in boxes.values() if v)
    print(ws.most_common(5),hs.most_common(5))
