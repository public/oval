"""Compares each running coordinator's manifest with this repository's template and values.

Reads the ledger only. Prints what the running one has more (+live) or less (-live), without defaults
wicket fills in itself. Run as root on the control host.
"""
import json
import pathlib
import re
import sqlite3
import yaml

O = str(pathlib.Path(__file__).resolve().parent.parent.parent / 'manifests') + '/'
T=yaml.safe_load(open(O+'coordinator.yaml'))['manifest']; T=yaml.safe_dump(T,sort_keys=False,width=100000)
R=open(O+'README.md').read()
c=sqlite3.connect('file:/var/lib/wicket/ledger.db?mode=ro',uri=True)
def norm(x):
    if isinstance(x,dict):
        x={k:v for k,v in x.items() if not (k=='persist' and v=='node') and not (k=='methods' and sorted(v)==['GET','HEAD']) and not (k=='paths' and v==['/**'])}
        return {k:norm(v) for k,v in x.items() if v not in(False,None,[],{}) }
    if isinstance(x,list): return [norm(v) for v in x]
    return x
def J(x): return json.dumps(norm(x),sort_keys=True)
def child(t):
    i=t.index('{"isolation"'); return json.JSONDecoder().raw_decode(t[i:])[0]
def lists(a,b,name):
    A={J(x) for x in a or []}; B={J(x) for x in b or []}
    for x in sorted(B-A): print('   +live',name,x[:300])
    for x in sorted(A-B): print('   -live',name,x[:300])
for p in('wicket','microforge','footprint','ducat','ma','pen'):
    s=R[R.index('### '+p+'\n'):]; s=s[:s.index('```\n',s.index('```sh')+5)]
    v={k:x.strip("'") for k,x in re.findall(r"--set (\w+)=('[^']*'|\S+)",s)}
    t=T
    for k,x in v.items(): t=t.replace('${%s}'%k,x)
    want=yaml.safe_load(t); n=p+'-coordinator'
    live=yaml.safe_load(c.execute("select manifest from agents where zone=? and state='active'",(n,)).fetchone()[0])
    print('==',p)
    for k in('models','model','effort','model_settings','max_children','env','harness'):
        a,b=want['agent'].get(k),live['agent'].get(k)
        if norm(a)!=norm(b) and (a or b): print('   agent.'+k,a,'| live',b)
    zw,zl=want['zone'],live['zone']
    for k in('reach','inject','delegate_inject','volumes','accept_from'): lists(zw.get(k),zl.get(k),'zone.'+k)
    lists(zw['own'].get('reach'),(zl.get('own') or {}).get('reach'),'own.reach')
    a,b=norm(zw['llm']),norm(zl['llm'])
    for k in('models','keys'): 
        if a.get(k)!=b.get(k): print('   llm.'+k,a.get(k),'| live',b.get(k))
    if norm(zw['limits'])!={k:v for k,v in norm(zl['limits']).items() if k in zw['limits']}: print('   limits',zw['limits'],zl['limits'])
    cw,cl=child(want['task']),child(live['task'])
    for k in('reach','inject','delegate_inject','volumes','accept_from'): lists(cw.get(k),cl.get(k),'child.'+k)
    if cw.get('llm')!=cl.get('llm') or cw.get('limits')!=cl.get('limits'): print('   child llm/limits',cl.get('llm'),cl.get('limits'))
