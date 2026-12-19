import json,urllib.request,urllib.parse,time,os,glob
ids=set()
for f in glob.glob('/tmp/wd/*.json'):
    if f.endswith(('desc.json','titles.json','pv.json')): continue
    try:
        for x in json.load(open(f)): ids.add(x['id'])
    except Exception: pass
out=json.load(open('/tmp/wd/titles.json')) if os.path.exists('/tmp/wd/titles.json') else {}
ids=sorted(i for i in ids if i not in out); print(len(ids),flush=True)
def q(s):
    d=urllib.parse.urlencode({'query':s,'format':'json'}).encode()
    r=urllib.request.Request('https://query.wikidata.org/sparql',data=d,headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
    return json.load(urllib.request.urlopen(r,timeout=90))['results']['bindings']
for j in range(0,len(ids),400):
    vals=' '.join('wd:'+i for i in ids[j:j+400])
    for t in range(4):
        try:
            rs=q(f'SELECT ?i ?t WHERE {{ VALUES ?i {{ {vals} }} ?a schema:about ?i; schema:isPartOf <https://he.wikipedia.org/>; schema:name ?t }}')
            for r in rs: out[r['i']['value'].split('/')[-1]]=r['t']['value']
            break
        except Exception as e: print('retry',e,flush=True); time.sleep(8)
    if j%4000==0: print(j,len(out),flush=True); json.dump(out,open('/tmp/wd/titles.json','w'),ensure_ascii=False)
json.dump(out,open('/tmp/wd/titles.json','w'),ensure_ascii=False); print('done',len(out))
