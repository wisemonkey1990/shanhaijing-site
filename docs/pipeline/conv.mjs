import fs from 'fs'
import * as OpenCC from 'opencc-js'
const t2s=OpenCC.Converter({from:'t',to:'cn'})
const d=JSON.parse(fs.readFileSync('data/ws.json','utf8'))
for(const c of d){c.name_s=t2s(c.name);c.heads_s=c.heads.map(t2s)
 for(const p of c.paras){p.s=t2s(p.t);p.notes=p.notes.map(([i,n])=>[i,n,t2s(n)])}}
fs.writeFileSync('data/ws_s.json',JSON.stringify(d))
console.log(d.map(c=>c.name_s+c.paras.length).join(' '))
