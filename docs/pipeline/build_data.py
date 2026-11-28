import json,re,os
from PIL import Image
ws=json.load(open('data/ws_s.json'))
tr=json.load(open('data/tr2.json'))
al=json.load(open('data/align.json'))
names=json.load(open('data/names.json'))
import subprocess
# --- text
def clean_tr(t):
    t=re.sub(r'【([^】]{1,8})】',lambda m:m.group(0),t)
    return t
chapters=[]
for k,c in enumerate(ws):
    units=[]
    for a,b,x,y in al[k]:
        if b>a:
            t=''.join(tr[k][x:y]) if y>x else None
            units.append(dict(a=a,b=b,tr=t))
    chapters.append(dict(n=k+1,name_t=c['name'],name_s=c['name_s'],heads_t=c['heads'],heads_s=c['heads_s'],
        group='山经' if k<5 else '海经',paras=[dict(sec=p['sec'],t=p['t'],s=p['s'],notes=p['notes']) for p in c['paras']],units=units))
# --- figures
OVR={'鼓':'曰鼓','彘':'名曰彘','類':'名曰類','夔':'名曰夔','鴟':'名曰鴟','顒':'名曰顒','讙':'名曰讙','天狗':'名曰天狗','九尾狐':'其狀如狐而九尾','雷神':'雷澤中有雷神','狌狌':'名曰狌狌','鴸':'名曰鴸','彊良':'彊良','神魂':'神魂','英招':'英招'}
def find(name):
    keys=[OVR[name]] if name in OVR else [name,re.sub(r'(國|魚|民)$','',name),name+'之國']
    for key in keys:
        if len(key)<2: continue
        for ci,c in enumerate(chapters):
            for pi,p in enumerate(c['paras']):
                if key in p['t']: return ci,pi
    return None,None

os.makedirs('out/img',exist_ok=True);os.makedirs('out/thumb',exist_ok=True)
KIND_ORDER={'神':0,'異域':1,'獸':2,'禽':3,'鱗介':4}
figs=[]
unnamed={'b028':'獸','b056':'獸','b066':'禽','b072':'禽','b075':'禽','b080':'禽','b081':'禽','b082':'禽','b089':'鱗介','b091':'鱗介','b094':'鱗介','b099':'鱗介','b103':'鱗介','b105':'鱗介','b107':'鱗介'}
allk=dict((k,(n,t)) for k,(n,t) in names.items())
for k,t in unnamed.items(): allk[k]=(None,t)
for key,(name,kind) in sorted(allk.items(),key=lambda kv:(KIND_ORDER[kv[1][1]],kv[0])):
    f=key[0]+'-'+key[1:]+'.jpg'
    im=Image.open('work/full/'+f).convert('RGB')
    w,h=im.size
    big=im.resize((780,int(h*780/w)),Image.LANCZOS)
    big.save(f'out/img/{key}.webp',quality=80,method=6)
    th=im.resize((360,int(h*360/w)),Image.LANCZOS);th.save(f'out/thumb/{key}.webp',quality=78,method=6)
    ci,pi=(find(name) if name else (None,None))
    figs.append(dict(id=key,name_t=name,kind=kind,ci=ci,pi=pi,w=780,h=big.size[1]))
json.dump(dict(chapters=chapters,figs=figs),open('out/site_t.json','w'),ensure_ascii=False)
print(len(figs),'placed',sum(1 for f in figs if f['ci'] is not None),'named',sum(1 for f in figs if f['name_t']))
print([f['name_t'] for f in figs if f['name_t'] and f['ci'] is None])
