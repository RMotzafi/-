import json,urllib.request,urllib.parse,time,concurrent.futures as cf
ids=json.load(open('/tmp/needdesc.json'))
D=json.load(open('/tmp/wd/desc.json'))
def q(batch):
    s='SELECT ?i ?h ?e WHERE { VALUES ?i {'+' '.join('wd:'+x for x in batch)+'} OPTIONAL{?i schema:description ?h FILTER(lang(?h)="he")} OPTIONAL{?i schema:description ?e FILTER(lang(?e)="en")} }'
    for a in range(4):
        try:
            r=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':s,'format':'json'}).encode(),headers={'User-Agent':'chips-game-builder/1.0'})
            return json.load(urllib.request.urlopen(r,timeout=90))['results']['bindings']
        except Exception as ex: time.sleep(5*(a+1))
    return []
B=[ids[i:i+300] for i in range(0,len(ids),300)]
with cf.ThreadPoolExecutor(3) as ex:
    for res in ex.map(q,B):
        for b in res:
            i=b['i']['value'].split('/')[-1]; d=D.setdefault(i,{})
            if 'h' in b: d['he']=b['h']['value']
            if 'e' in b: d['en']=b['e']['value']
json.dump(D,open('/tmp/wd/desc.json','w'),ensure_ascii=False)
print(len(D))
