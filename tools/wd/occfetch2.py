import json,urllib.request,urllib.parse,time,sys,os
G={'writer':['Q36180','Q49757','Q6625963','Q214917','Q4853732'],
 'composer':['Q36834'],
 'scientist':['Q901','Q169470','Q593644','Q170790','Q864503','Q11063','Q205375','Q39631','Q1622272'],
 'actor':['Q33999','Q10800557','Q10798782','Q2259451'],
 'sculptor':['Q1281618'],'nba':['Q3665646']}
def run(q):
    for a in range(4):
        try:
            r=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':q,'format':'json'}).encode(),headers={'User-Agent':'chips-game-builder/1.0'})
            return json.load(urllib.request.urlopen(r,timeout=120))['results']['bindings']
        except Exception as ex: print('retry',k,o,str(ex)[:60],file=sys.stderr,flush=True); time.sleep(5)
    return None
only=sys.argv[1:] or list(G)
for ko in only:
    k,_,oo=ko.partition(':')
    p=f'/tmp/wd/occ_{k}.json'
    out={x['id']:x for x in json.load(open(p))} if os.path.exists(p) else {}
    for o in ([oo] if oo else G[k]):
        for th,extra in ([(25,''),(2,'?i wdt:P27 wd:Q801.')] if o not in ('Q36180','Q33999','Q10800557','Q10798782') else [(80,''),(40,'FILTER(?s<80)'),(25,'FILTER(?s<40)')]):
            q=f'SELECT ?i ?l ?s WHERE {{ ?i wdt:P106 wd:{o}. {extra} ?i wikibase:sitelinks ?s. FILTER(?s>={th}) ?i rdfs:label ?l FILTER(lang(?l)="he") }}'
            res=run(q)
            if res is None: print('FAIL',k,o,th,flush=True); continue
            for b in res:
                i=b['i']['value'].split('/')[-1]
                out[i]={'id':i,'l':b['l']['value'],'s':int(b['s']['value']),'a':[]}
            print(k,o,th,len(res),flush=True)
            json.dump(list(out.values()),open(p,'w'),ensure_ascii=False)
    json.dump(list(out.values()),open(p,'w'),ensure_ascii=False)
    print('==',k,len(out),flush=True)
