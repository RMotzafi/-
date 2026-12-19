import json,urllib.request,urllib.parse,time,glob,threading
from concurrent.futures import ThreadPoolExecutor
out=json.load(open('/tmp/wd/titles.json')); ids=set()
for f in glob.glob('/tmp/wd/*.json'):
    if f.endswith(('desc.json','titles.json','pv.json','pvsum.json')): continue
    try:
        for x in json.load(open(f)): ids.add(x['id'])
    except Exception: pass
ids=sorted(i for i in ids if i not in out); print('need',len(ids),flush=True)
lock=threading.Lock(); done=[0]
def q(s):
    d=urllib.parse.urlencode({'query':s,'format':'json'}).encode()
    r=urllib.request.Request('https://query.wikidata.org/sparql',data=d,headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
    return json.load(urllib.request.urlopen(r,timeout=90))['results']['bindings']
def job(ch):
    vals=' '.join('wd:'+i for i in ch)
    for t in range(6):
        try:
            res=q(f'SELECT ?i ?t WHERE {{ VALUES ?i {{ {vals} }} ?a schema:about ?i; schema:isPartOf <https://he.wikipedia.org/>; schema:name ?t }}')
            with lock:
                for r in res: out[r['i']['value'].split('/')[-1]]=r['t']['value']
                done[0]+=len(ch)
                if done[0]%1500<len(ch):
                    json.dump(out,open('/tmp/wd/titles.json','w'),ensure_ascii=False); print(done[0],len(out),flush=True)
            return
        except Exception as e: print('retry',str(e)[:60],flush=True); time.sleep(10*(t+1))
chs=[ids[j:j+150] for j in range(0,len(ids),150)]
with ThreadPoolExecutor(4) as ex: list(ex.map(job,chs))
json.dump(out,open('/tmp/wd/titles.json','w'),ensure_ascii=False); print('done',len(out),flush=True)
