import numpy as np, glob, os, json
from PIL import Image
def longest_run(m):  # m bool 2D, along axis 1 -> per row longest run
    out=np.zeros(m.shape[0],int)
    for i,row in enumerate(m):
        d=np.diff(np.concatenate(([0],row.view(np.int8),[0])))
        s=np.where(d==1)[0];e=np.where(d==-1)[0]
        out[i]=(e-s).max() if len(s) else 0
    return out
def detect(f):
    im=Image.open(f).convert('RGB'); sm=im.resize((im.width//2,im.height//2))
    a=np.asarray(sm).astype(int)
    R,G,B=a[...,0],a[...,1],a[...,2]
    paper=(R>130)&(G>95)&(R-B>25)
    ys=np.where(paper.sum(1)>paper.shape[1]*0.3)[0]; xs=np.where(paper.sum(0)>paper.shape[0]*0.3)[0]
    x0,x1,y0,y1=xs[0]+3,xs[-1]-3,ys[0]+3,ys[-1]-3
    g=a.mean(2); med=np.median(g[y0:y1,x0:x1]); dark=(g<med*0.62)
    dark[:y0]=0;dark[y1:]=0;dark[:,:x0]=0;dark[:,x1:]=0
    hr=longest_run(dark); vr=longest_run(dark.T)
    rows=np.where(hr>0.55*(x1-x0))[0]; 
    cols=np.where(vr>0.40*(y1-y0))[0]
    return im,rows,cols,(x0,y0,x1,y1)
if __name__=='__main__':
    res={}
    for f in sorted(glob.glob('/tmp/shj/hi/*.jpg')):
        k=os.path.basename(f);im,rows,cols,pb=detect(f)
        res[k]=dict(rows=[int(x) for x in rows],cols=[int(x) for x in cols],pb=[int(x) for x in pb])
    json.dump(res,open('data/lines.json','w'))
    for k in ['a-118.jpg','b-004.jpg','b-010.jpg','a-099.jpg']: print(k,res[k])
