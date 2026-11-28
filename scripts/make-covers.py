"""Cut a clean cover image for each chapter card from public/img: keep the main figure,
drop the frame and caption text. Usage: python3 scripts/make-covers.py "b085 b069 ..." (needs scipy)."""
from PIL import Image
import numpy as np, os, sys
from scipy import ndimage as nd
ids=sys.argv[1].split()
ts=[]
for i in ids:
  src=np.array(Image.open(f'public/img/{i}.webp').convert('L')).astype(np.uint8); h,w=src.shape
  dark=src<170
  # whiten long straight lines (frame borders)
  colfrac=dark.mean(0); rowfrac=dark.mean(1)
  img=src.copy()
  for x in np.nonzero(colfrac>0.35)[0]: img[:,max(0,x-3):x+4]=255
  for y in np.nonzero(rowfrac>0.35)[0]: img[max(0,y-3):y+4,:]=255
  img[:int(h*.5), int(w*.70):]=255   # caption column
  img[:int(h*.1)]=255
  dark=img<170
  lab,n=nd.label(nd.binary_dilation(dark,iterations=6))
  sizes=nd.sum(dark,lab,range(1,n+1))
  keep=np.zeros(n+1,bool); big=sizes.max()
  keep[1:]=sizes>=max(150,big*0.15)
  for k,sl in enumerate(nd.find_objects(lab),1):
    if sl is None: continue
    bh=sl[0].stop-sl[0].start; bw=sl[1].stop-sl[1].start
    if bw<0.06*w and bh>0.08*h: keep[k]=False   # text columns, frame lines
  objs=nd.find_objects(lab); bi=int(np.argmax(sizes))+1; bs=objs[bi-1]
  for k,sl in enumerate(objs,1):
    if sl is None or k==bi: continue
    inside = sl[0].start>=bs[0].start-10 and sl[0].stop<=bs[0].stop+10 and sl[1].start>=bs[1].start-10 and sl[1].stop<=bs[1].stop+10
    if not inside: keep[k]=False
  m=keep[lab]
  img[~nd.binary_dilation(m,iterations=3)]=255
  ys,xs=np.nonzero(m)
  pad=8; y0,y1,x0,x1=max(0,ys.min()-pad),min(h,ys.max()+pad),max(0,xs.min()-pad),min(w,xs.max()+pad)
  rgb=np.array(Image.open(f'public/img/{i}.webp').convert('RGB'))
  rgb[img==255]=255
  c=Image.fromarray(rgb[y0:y1,x0:x1])
  scale=min(224/c.width,284/c.height); c=c.resize((round(c.width*scale),round(c.height*scale)),Image.LANCZOS)
  out=Image.new('RGB',(240,300),'white'); out.paste(c,((240-c.width)//2,(300-c.height)//2))
  out.save(f'public/cover/{i}.webp','WEBP',quality=72,method=6)
  ts.append(out.resize((120,150)))
s=Image.new('RGB',(120*9,150*((len(ts)+8)//9)),'white')
for k,t in enumerate(ts): s.paste(t,((k%9)*120,(k//9)*150))
s.save('/tmp/covers.png')
print(sum(os.path.getsize(f'public/cover/{i}.webp') for i in ids)//1024,'KB')
