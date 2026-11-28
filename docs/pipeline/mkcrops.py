import json,os
from PIL import Image
boxes=json.load(open('data/boxes.json'))
os.makedirs('work/full',exist_ok=True);os.makedirs('work/cap',exist_ok=True)
for k,b in sorted(boxes.items()):
    if not b: continue
    im=Image.open('/tmp/shj/hi/'+k)
    c=im.crop((b[0]-6,b[1]-6,b[2]+6,b[3]+6))
    c.save(f'work/full/{k}',quality=86)
    w,h=c.size
    cap=c.crop((int(w*0.62),0,w,int(h*0.42)))
    cap.save(f'work/cap/{k}',quality=80)
print(len(os.listdir('work/full')))
