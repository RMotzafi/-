import json,sys,time,urllib.parse,urllib.request,os
sys.path.insert(0,'/tmp/wdscripts'); from topics2 import T
def q(s):
    req=urllib.request.Request('https://query.wikidata.org/sparql?format=json',data=urllib.parse.urlencode({'query':s}).encode(),headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
    for t in range(3):
        try:
            with urllib.request.urlopen(req,timeout=100) as r: return json.load(r)["results"]["bindings"]
        except Exception as e:
            if t==2: raise
            time.sleep(20)
ITEMS=list(T.items())
if "rev" in sys.argv: ITEMS=ITEMS[::-1]
if "mid" in sys.argv: ITEMS=ITEMS[len(ITEMS)//2:]
for k,(name,packs,b,mins) in ITEMS:
    out=f'/tmp/wd/{k}.json'
    if b is None or os.path.exists(out): continue
    t=time.time()
    try:
        lab=q(f'SELECT DISTINCT ?i ?l ?s WHERE {{ {b} ?art schema:about ?i; schema:isPartOf <https://he.wikipedia.org/>. ?i wikibase:sitelinks ?s; rdfs:label ?l. FILTER(LANG(?l)="he") }}')
        items={}
        for x in lab: items[x['i']['value']]={'id':x['i']['value'].split('/')[-1],'l':x['l']['value'],'s':int(x['s']['value']),'a':[]}
        ids=list(items)
        for j in range(0,len(ids),250):
            vals=' '.join('wd:'+u.split('/')[-1] for u in ids[j:j+250])
            try:
                for x in q(f'SELECT ?i ?a WHERE {{ VALUES ?i {{ {vals} }} ?i skos:altLabel ?a. FILTER(LANG(?a)="he") }}'):
                    items[x['i']['value']]['a'].append(x['a']['value'])
            except Exception as e: print(k,'alias fail',e,flush=True)
        json.dump(list(items.values()),open(out,'w'),ensure_ascii=False)
        print(k,name,len(items),int(time.time()-t),'s',flush=True)
    except Exception as e: print(k,'FAIL',str(e)[:80],flush=True)
    time.sleep(3)
print('ALLDONE',flush=True)
