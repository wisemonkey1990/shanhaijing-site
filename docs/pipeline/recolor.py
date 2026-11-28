import numpy as np, os, json
from PIL import Image, ImageFilter
SRC='work/full'; OUT='/home/user/shanhaijing-site/public'
os.makedirs(OUT+'/img',exist_ok=True);os.makedirs(OUT+'/thumb',exist_ok=True);os.makedirs(OUT+'/ink',exist_ok=True)
book=json.load(open('/home/user/shanhaijing-site/src/data/book.json'))
ids=[f['id'] for f in book['figs']]
def tone(im):
    a=np.asarray(im.convert('RGB')).astype(np.float32)
    lum=a@np.array([0.299,0.587,0.114],np.float32)
    # local paper level via heavy blur (handles uneven yellowing / shadows)
    g=Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(40))
    bg=np.asarray(g).astype(np.float32)
    bg=np.maximum(bg,np.percentile(lum,70)*0.8)
    r=np.clip(lum/bg,0,1.0)
    r=np.clip((r-0.45)/0.5,0,1)         # push paper to white, keep ink
    r=r**1.1
    return r
for k in ids:
    f=k[0]+'-'+k[1:]+'.jpg'
    im=Image.open(f'{SRC}/{f}');w,h=im.size
    r=tone(im)
    ink=np.array([40,36,32],np.float32)
    rgb=ink[None,None,:]+(255-ink)[None,None,:]*r[...,None]
    out=Image.fromarray(rgb.astype(np.uint8))
    big=out.resize((780,int(h*780/w)),Image.LANCZOS); big.save(f'{OUT}/img/{k}.webp',quality=82,method=6)
    th=out.resize((360,int(h*360/w)),Image.LANCZOS); th.save(f'{OUT}/thumb/{k}.webp',quality=80,method=6)
    if k in ('b011','b114','a109','b008','a103','b010','a094','b052','b013','b017'):
        # creature cutout: crop out caption column / frame, alpha from ink
        x0,x1,y0,y1=int(w*0.13),int(w*0.84),int(h*0.26),int(h*0.93)
        sub=r[y0:y1,x0:x1]
        alpha=np.clip((1-sub)*1.6,0,1)
        sh,sw=alpha.shape
        alpha[:int(sh*0.62),int(sw*0.70):]=0
        alpha[int(sh*0.90):,:]=0
        rgba=np.zeros(sub.shape+(4,),np.uint8); rgba[...,:3]=ink.astype(np.uint8); rgba[...,3]=(alpha*255).astype(np.uint8)
        Image.fromarray(rgba).resize((int(sub.shape[1]*0.75),int(sub.shape[0]*0.75)),Image.LANCZOS).save(f'{OUT}/ink/{k}.webp',quality=82,method=6)
print('ok',len(ids))
