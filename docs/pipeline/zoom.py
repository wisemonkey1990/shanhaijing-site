import sys,os
from PIL import Image,ImageDraw
keys=sys.argv[2:];out=sys.argv[1]
cw,ch=240,360;cols=7
rows=(len(keys)+cols-1)//cols
S=Image.new('RGB',(cw*cols,ch*rows),'white')
for i,k in enumerate(keys):
    f=k[0]+'-'+k[1:]+'.jpg'
    im=Image.open('work/full/'+f);w,h=im.size
    c=im.crop((int(w*0.58),int(h*0.0),w,int(h*0.30))).resize((cw-4,ch-4))
    S.paste(c,((i%cols)*cw,(i//cols)*ch))
    ImageDraw.Draw(S).text(((i%cols)*cw+3,(i//cols)*ch+2),k,fill=(220,0,0))
S.save(out,quality=90)
