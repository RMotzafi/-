import json,urllib.request,urllib.parse,time
items=json.load(open('/tmp/wd/hw_song.json'))
ids=[x['l'] for x in items]
out={}
def q(s):
    d=urllib.parse.urlencode({'query':s,'format':'json'}).encode()
    r=urllib.request.Request('https://query.wikidata.org/sparql',data=d,headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
    return json.load(urllib.request.urlopen(r,timeout=90))['results']['bindings']
for j in range(0,len(ids),250):
    vals=' '.join(json.dumps(i,ensure_ascii=False)+'@he' for i in ids[j:j+250])
    for t in range(5):
        try:
            for r in q(f'SELECT ?t ?pl WHERE {{ VALUES ?t {{ {vals} }} ?a schema:name ?t; schema:isPartOf <https://he.wikipedia.org/>; schema:about ?i. ?i wdt:P175 ?p. ?p rdfs:label ?pl. FILTER(LANG(?pl)="he") }}'):
                out.setdefault(r['t']['value'],[]).append(r['pl']['value'])
            break
        except Exception as e: print('retry',e,flush=True); time.sleep(10*(t+1))
json.dump(out,open('/mnt/project-files/nadiron/songs/artists.json','w'),ensure_ascii=False)
print(len(ids),'with qid;',len(out),'with artist')
