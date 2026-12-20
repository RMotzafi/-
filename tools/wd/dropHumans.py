import json,sys,urllib.request,urllib.parse,time
for k in sys.argv[1:]:
    f=f'/tmp/wd/{k}.json'; items=json.load(open(f)); titles=[x['l'] for x in items]; hum=set()
    for j in range(0,len(titles),200):
        vals=' '.join(json.dumps(t,ensure_ascii=False)+'@he' for t in titles[j:j+200])
        q=f'SELECT ?t WHERE {{ VALUES ?t {{ {vals} }} ?a schema:name ?t; schema:isPartOf <https://he.wikipedia.org/>; schema:about ?i. ?i wdt:P31 wd:Q5. }}'
        for t in range(4):
            try:
                r=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':q,'format':'json'}).encode(),headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
                for b in json.load(urllib.request.urlopen(r,timeout=90))['results']['bindings']: hum.add(b['t']['value'])
                break
            except Exception as e: time.sleep(10)
    items=[x for x in items if x['l'] not in hum]; json.dump(items,open(f,'w'),ensure_ascii=False)
    print(k,'dropped',len(hum),'left',len(items))
