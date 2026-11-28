import json,re,math
ws=json.load(open('data/ws_s.json'))
raw=json.load(open('/tmp/shj/raw.json'))
def bg(s):
    s=re.sub(r'[，。、；：？！“”‘’「」『』（）《》\s,.]','',s)
    return [s[i:i+2] for i in range(len(s)-1)]
def sc(O,T):
    bo=bg(''.join(O)); bt=bg(''.join(T))
    from collections import Counter
    co=Counter(bo); ct=Counter(bt)
    com=sum(min(v,ct[k]) for k,v in co.items())
    return com
def align(Os,Ts,K=10):
    n,m=len(Os),len(Ts)
    NEG=-1e9
    LO=[0]
    for x in Os: LO.append(LO[-1]+max(len(x)-1,0))
    LT=[0]
    for x in Ts: LT.append(LT[-1]+max(len(x)-1,0))
    dp=[[NEG]*(m+1) for _ in range(n+1)]; bp=[[None]*(m+1) for _ in range(n+1)]
    dp[0][0]=0
    for i in range(n+1):
        for j in range(m+1):
            if dp[i][j]==NEG: continue
            for a in range(0,K+1):
                for b in range(0,K+1):
                    if (a==0 and b==0): continue
                    if a>1 and b>1: continue
                    ni,nj=i+a,j+b
                    if ni>n or nj>m: continue
                    if a==0: s=-0.35*LT[j+b]+0.35*LT[j]
                    elif b==0: s=-0.5*LO[ni]+0.5*LO[i]
                    else:
                        c=sc(Os[i:ni],Ts[j:nj]); lo=LO[ni]-LO[i];lt=LT[nj]-LT[j]
                        s=1.5*c-0.5*(lo+0.6*lt) - (4 if (a>1 or b>1) else 0)
                    if dp[i][j]+s>dp[ni][nj]: dp[ni][nj]=dp[i][j]+s; bp[ni][nj]=(i,j)
    # backtrack
    i,j=n,m; units=[]
    while (i,j)!=(0,0):
        pi,pj=bp[i][j]; units.append((pi,i,pj,j)); i,j=pi,pj
    return units[::-1]
res=[]
for c,r in zip(ws,raw):
    Os=[p['s'] for p in c['paras']]
    Ts=[]
    for t in r['tr']:
        t=re.sub(r'\s','',t)
        if '翻译：' in t: t=t.split('翻译：',1)[1]
        elif '翻译:' in t: t=t.split('翻译:',1)[1]
        Ts.append(t)
    r['tr2']=Ts
    u=align(Os,Ts)
    good=sum(1 for a,b,x,y in u if b>a and y>x)
    print(c['name_s'],len(Os),len(Ts),len(u),good)
    res.append(u)
json.dump(res,open('data/align.json','w'));json.dump([r['tr2'] for r in raw],open('data/tr2.json','w'),ensure_ascii=False)
