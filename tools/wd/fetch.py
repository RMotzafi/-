import json,sys,time,urllib.parse,urllib.request,os
C = {
 'city':'?i wdt:P17 wd:Q801; wdt:P31 ?t. VALUES ?t {wd:Q515 wd:Q1549591 wd:Q3505887}',
 'loc':'?i wdt:P17 wd:Q801; wdt:P31 ?t. VALUES ?t {wd:Q917146 wd:Q161387 wd:Q1288520 wd:Q515 wd:Q532 wd:Q3505887 wd:Q1501046 wd:Q582706 wd:Q1549591 wd:Q486972}',
 'country':'?i wdt:P31 wd:Q6256.',
 'europe':'?i wdt:P31 wd:Q6256; wdt:P30 wd:Q46.',
 'capital':'?c wdt:P31 wd:Q6256; wdt:P36 ?i.',
 'bigcity':'?i wdt:P31 wd:Q1637706.',
 'ilsinger':'?i wdt:P27 wd:Q801; wdt:P106 ?o. VALUES ?o {wd:Q177220 wd:Q488205 wd:Q36834 wd:Q639669 wd:Q2252262}',
 'ilactor':'?i wdt:P27 wd:Q801; wdt:P106 ?o. VALUES ?o {wd:Q33999 wd:Q10800557 wd:Q2405480 wd:Q245068}',
 'ilfootballer':'?i wdt:P27 wd:Q801; wdt:P106 wd:Q937857.',
 'ilband':'?i wdt:P31 wd:Q215380; wdt:P495 wd:Q801.',
 'iltv':'?i wdt:P31 ?t; wdt:P495 wd:Q801. VALUES ?t {wd:Q5398426 wd:Q15416 wd:Q7725310 wd:Q1366112}',
 'ilfilm':'?i wdt:P31 wd:Q11424; wdt:P495 wd:Q801.',
 'ilclub':'?i wdt:P31 wd:Q476028; wdt:P17 wd:Q801.',
 'ilwriter':'?i wdt:P27 wd:Q801; wdt:P106 ?o. VALUES ?o {wd:Q36180 wd:Q49757 wd:Q6625963}',
 'carbrand':'?i wdt:P31 ?t. VALUES ?t {wd:Q786820 wd:Q431289}. ?i wdt:P452 wd:Q190117.',
 'instrument':'?i wdt:P279 ?x. VALUES ?x {wd:Q34379 wd:Q1798603 wd:Q133163 wd:Q1062083 wd:Q11397 wd:Q11398 wd:Q5994 wd:Q1062460}',
 'sport':'?i wdt:P31 wd:Q31629.',
 'dish':'?i wdt:P31 wd:Q746549.',
 'fruit':'{?i wdt:P279 wd:Q1364} UNION {?i wdt:P31 wd:Q1364} UNION {?i wdt:P279/wdt:P279 wd:Q1364} UNION {?i wdt:P279 wd:Q3314483}',
 'vegetable':'{?i wdt:P279 wd:Q11004} UNION {?i wdt:P31 wd:Q11004} UNION {?i wdt:P279/wdt:P279 wd:Q11004}',
 'profession':'?i wdt:P31 ?x. VALUES ?x {wd:Q28640 wd:Q12737077}',
 'cartoon':'?i wdt:P31 ?x. VALUES ?x {wd:Q15711870 wd:Q15773347 wd:Q1114461 wd:Q15773317 wd:Q80447}',
 'river':'?i wdt:P31 wd:Q4022; wikibase:sitelinks ?ss. FILTER(?ss>25)',
 'dogbreed':'?i wdt:P31 wd:Q39367.',
 'pm':'?i wdt:P39 wd:Q193915.',
 'bible':'?i wdt:P31 wd:Q5; wdt:P1441 ?w. VALUES ?w {wd:Q9184 wd:Q19786 wd:Q9190}',
 'flower':'{?i wdt:P1843 [] ; wdt:P171/wdt:P171* wd:Q25314; wdt:P105 wd:Q34740} ',
 'worldsinger':'?i wdt:P106 ?o; wdt:P264 []; wikibase:sitelinks ?ss. VALUES ?o {wd:Q177220 wd:Q488205} FILTER(?ss>=40)',
 'worldactor':'?i wdt:P106 ?o; wikibase:sitelinks ?ss. VALUES ?o {wd:Q33999 wd:Q10800557} FILTER(?ss>=75)',
 'worldfootballer':'?i wdt:P106 wd:Q937857; wikibase:sitelinks ?ss. FILTER(?ss>=45)',
 'nba':'?i wdt:P106 wd:Q3665646; wikibase:sitelinks ?ss. FILTER(?ss>=25)',
 'worldcity':'?i wdt:P31 ?t; wikibase:sitelinks ?ss. VALUES ?t {wd:Q515 wd:Q1549591 wd:Q1637706 wd:Q200250 wd:Q1093829 wd:Q5119} FILTER(?ss>=70)',
 'worldtv':'?i wdt:P31 wd:Q5398426; wikibase:sitelinks ?ss. FILTER(?ss>=15)',
 'worldfilm':'?i wdt:P31 wd:Q11424; wikibase:sitelinks ?ss. FILTER(?ss>=45)',
 'worldband':'?i wdt:P31 ?t; wikibase:sitelinks ?ss. VALUES ?t {wd:Q215380 wd:Q5741069} FILTER(?ss>=30)',
 'brand':'?i wdt:P31 wd:Q431289; wikibase:sitelinks ?ss. FILTER(?ss>=25) FILTER NOT EXISTS {?i wdt:P31 wd:Q5}',
 'animal':'?i wdt:P105 ?r; wikibase:sitelinks ?ss. VALUES ?r {wd:Q7432 wd:Q34740} FILTER(?ss>=90)',
 'worldclub':'?i wdt:P31 wd:Q476028; wikibase:sitelinks ?ss. FILTER(?ss>=40)',
 'painter':'?i wdt:P106 wd:Q1028181; wdt:P135 []; wikibase:sitelinks ?ss. FILTER(?ss>=50) FILTER NOT EXISTS {?i wdt:P39 []}',
 'scientist':'?i wdt:P106 ?o; wikibase:sitelinks ?ss. VALUES ?o {wd:Q169470 wd:Q593644 wd:Q170790 wd:Q864503 wd:Q901} FILTER(?ss>=70)',
 'writer':'?i wdt:P106 ?o; wikibase:sitelinks ?ss. VALUES ?o {wd:Q36180 wd:Q6625963 wd:Q49757} FILTER(?ss>=120)',
 'composer':'?i wdt:P106 wd:Q36834; wdt:P136 []; wikibase:sitelinks ?ss. FILTER(?ss>=55)',
 'mountain':'?i wdt:P31 wd:Q8502; wikibase:sitelinks ?ss. FILTER(?ss>=35)',
 'island':'?i wdt:P31 wd:Q23442; wikibase:sitelinks ?ss. FILTER(?ss>=50)',
 'currency':'?i wdt:P31 wd:Q8142.',
 'language':'?i wdt:P31 ?t; wikibase:sitelinks ?ss. VALUES ?t {wd:Q34770 wd:Q1288568 wd:Q33742} FILTER(?ss>=60)',
 'videogame':'?i wdt:P31 wd:Q7889; wikibase:sitelinks ?ss. FILTER(?ss>=35)',
 'superhero':'?i wdt:P31 ?t. VALUES ?t {wd:Q188784 wd:Q1114461 wd:Q15773317 wd:Q80447}',
 'element':'?i wdt:P31 wd:Q11344.',
 'worldactorA':'?i wdt:P106 wd:Q10800557; wikibase:sitelinks ?ss. FILTER(?ss>=60 && ?ss<90) FILTER NOT EXISTS {?i wdt:P39 []}',
 'worldactorB':'?i wdt:P106 wd:Q10800557; wikibase:sitelinks ?ss. FILTER(?ss>=90) FILTER NOT EXISTS {?i wdt:P39 []}',
 'writerA':'?i wdt:P106 wd:Q36180; wdt:P136 []; wikibase:sitelinks ?ss. FILTER(?ss>=90 && ?ss<140)',
 'writerB':'?i wdt:P106 wd:Q36180; wdt:P136 []; wikibase:sitelinks ?ss. FILTER(?ss>=140)',
}
def q(sparql):
    url='https://query.wikidata.org/sparql?format=json&query='+urllib.parse.quote(sparql)
    req=urllib.request.Request(url,headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
    for t in range(3):
        try:
            with urllib.request.urlopen(req,timeout=90) as r: return json.load(r)["results"]["bindings"]
        except Exception as e:
            if t==2: raise
            time.sleep(15)
for k in (sys.argv[1:] or C):
    out=f'/tmp/wd/{k}.json'
    if os.path.exists(out): continue
    b=C[k]; t=time.time()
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
            except Exception as e: print(k,'alias batch fail',e,flush=True)
        json.dump(list(items.values()),open(out,'w'),ensure_ascii=False)
        print(k,len(items),int(time.time()-t),'s',flush=True)
    except Exception as e: print(k,'FAIL',e,flush=True)
    time.sleep(5)
