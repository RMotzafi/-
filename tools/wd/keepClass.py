import json,sys,urllib.request,urllib.parse,time
CL={'hw_song':'wd:Q2188189 wd:Q7366 wd:Q134556 wd:Q105543609','hw_anime':'wd:Q11424 wd:Q5398426 wd:Q15416 wd:Q63952888 wd:Q1107','hw_ilsinger':'wd:Q5 wd:Q215380','hw_rapper':'wd:Q5 wd:Q215380','hw_ilactor':'wd:Q5','hw_ilfoot':'wd:Q5','hw_ilfilm':'wd:Q11424','hw_iltv':'wd:Q15416 wd:Q5398426','hw_prof':'wd:Q12737077 wd:Q28640 wd:Q4164871 wd:Q66715801','hw_genre':'wd:Q188451','hw_party':'wd:Q7278 wd:Q1393724 wd:Q848197 wd:Q2367225'}
for k in sys.argv[1:]:
    f=f'/tmp/wd/{k}.json'; items=json.load(open(f)); titles=[x['l'] for x in items]; keep=set()
    for j in range(0,len(titles),100):
        vals=' '.join(json.dumps(t,ensure_ascii=False)+'@he' for t in titles[j:j+100])
        q=f'SELECT DISTINCT ?t WHERE {{ VALUES ?t {{ {vals} }} VALUES ?c {{ {CL[k]} }} ?a schema:name ?t; schema:isPartOf <https://he.wikipedia.org/>; schema:about ?i. {{ ?i wdt:P31/wdt:P279* ?c }} UNION {{ ?i wdt:P279+ ?c }} }}'
        for t in range(5):
            try:
                r=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':q,'format':'json'}).encode(),headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
                for b in json.load(urllib.request.urlopen(r,timeout=120))['results']['bindings']: keep.add(b['t']['value'])
                break
            except Exception as e: print('retry',str(e)[:50]); time.sleep(10*(t+1))
    drop=[x['l'] for x in items if x['l'] not in keep]
    json.dump([x for x in items if x['l'] in keep],open(f,'w'),ensure_ascii=False)
    json.dump(drop,open(f'/tmp/drop_{k}.json','w'),ensure_ascii=False)
    print(k,'kept',len(keep),'dropped',len(drop))
