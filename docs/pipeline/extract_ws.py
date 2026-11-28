import re,html,json
names="南山經 西山經 北山經 東山經 中山經 海外南經 海外西經 海外北經 海外東經 海內南經 海內西經 海內北經 海內東經 大荒東經 大荒南經 大荒西經 大荒北經 海內經".split()
out=[]
for n in names:
    h=open(f'/tmp/shj/ws/{n}.html',encoding='utf-8').read()
    s=h.find('<div class="mw-heading mw-heading2">')
    e=h.find('<div class="printfooter"',s)
    seg=h[s:e]
    # sections
    secs=re.split(r'<div class="mw-heading mw-heading2"><h2 id="[^"]*">.*?</h2>.*?</div>',seg,flags=re.S)
    heads=re.findall(r'<div class="mw-heading mw-heading2"><h2 id="[^"]*"><span[^>]*></span>(.*?)</h2>',seg,flags=re.S)
    paras=[]
    pieces=re.split(r'(<div class="mw-heading mw-heading2"><h2 id="[^"]*"><span[^>]*></span>.*?</h2>)',seg,flags=re.S)
    items=[]
    hi=-1
    for pc in pieces:
        if pc.startswith('<div class="mw-heading mw-heading2">'): hi+=1; continue
        for p in re.findall(r'<p>(.*?)</p>',pc,flags=re.S): items.append((max(hi,0),p))
    for sec,p in items:
        p=re.sub(r'<style.*?</style>','',p,flags=re.S)
        p=re.sub(r'<link[^>]*>','',p)
        p=re.sub(r'<sup[^>]*>.*?</sup>','',p,flags=re.S)
        p=re.sub(r'<span class="variant-text"[^>]*>(.*?)<span class="variant-tooltip">(.*?)</span></span>',lambda m:m.group(1),p,flags=re.S)
        # notes
        parts=[];buf=''
        pos=0
        notes=[]
        text=''
        for m in re.finditer(r'<small[^>]*>(.*?)</small>',p,flags=re.S):
            text+=re.sub(r'<[^>]+>','',p[pos:m.start()])
            note=re.sub(r'<[^>]+>','',m.group(1)).replace('〈','').replace('〉','')
            notes.append((len(re.sub(r'\s','',html.unescape(text).replace('　',''))),html.unescape(note).strip()))
            pos=m.end()
        text+=re.sub(r'<[^>]+>','',p[pos:])
        text=html.unescape(text).replace('　','').strip()
        if not text: continue
        paras.append(dict(sec=sec,t=re.sub(r'\s','',text),notes=notes))
    out.append(dict(name=n,heads=[re.sub(r'<[^>]+>','',x) for x in heads],paras=paras))
    print(n,heads,len(paras),sum(len(x['notes']) for x in paras))
json.dump(out,open('data/ws.json','w'),ensure_ascii=False)
