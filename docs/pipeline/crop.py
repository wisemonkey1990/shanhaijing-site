import numpy as np, glob, os, sys
from PIL import Image
def frame(path):
    im=Image.open(path).convert('RGB'); a=np.asarray(im).astype(int)
    R,G,B=a[...,0],a[...,1],a[...,2]
    paper=(R>130)&(G>95)&(R-B>25)
    ys=np.where(paper.sum(1)>paper.shape[1]*0.25)[0]; xs=np.where(paper.sum(0)>paper.shape[0]*0.25)[0]
    y0,y1,x0,x1=ys[0],ys[-1],xs[0],xs[-1]
    sub=a[y0:y1,x0:x1]; g=sub.mean(2); dark=g<95
    H,W=dark.shape
    colc=dark.sum(0); rowc=dark.sum(1)
    cols=np.where(colc>H*0.45)[0]; rows=np.where(rowc>W*0.45)[0]
    return im,(x0,y0,x1,y1),cols,rows
if __name__=='__main__':
    for p in sys.argv[1:]:
        im,b,cols,rows=frame(p); print(p,im.size,b,cols[:3],cols[-3:],rows[:3],rows[-3:])
