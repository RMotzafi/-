import json,urllib.request,urllib.parse,time,os
ks=['worldactorA','worldactorB','writerA','writerB','painter','composer','worldsinger','scientist']
ids=set()
for k in ks:
    for x in json.load(open(f'/tmp/wd/{k}.json')): ids.add(x['id'])
ids=sorted(ids); out={}
if os.path.exists('/tmp/wd/desc.json'): out=json.load(open('/tmp/wd/desc.json'))
ids=[i for i in ids if i not in out]
print(len(ids),flush=True)
def q(s):
    d=urllib.parse.urlencode({'query':s,'format':'json'}).encode()
    r=urllib.request.Request('https://query.wikidata.org/sparql',data=d,headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
    return json.load(urllib.request.urlopen(r,timeout=90))['results']['bindings']
for j in range(0,len(ids),200):
    vals=' '.join('wd:'+i for i in ids[j:j+200])
    for t in range(4):
        try:
            rs=q(f'SELECT ?i ?d WHERE {{ VALUES ?i {{ {vals} }} ?i schema:description ?d. FILTER(LANG(?d)="he" || LANG(?d)="en") }}')
            for r in rs:
                i=r['i']['value'].split('/')[-1]; out.setdefault(i,{})[r['d']['xml:lang']]=r['d']['value']
            for i in ids[j:j+200]: out.setdefault(i,{})
            print(j,len(rs),flush=True); break
        except Exception as e: print('retry',e,flush=True); time.sleep(8)
    json.dump(out,open('/tmp/wd/desc.json','w'),ensure_ascii=False)
