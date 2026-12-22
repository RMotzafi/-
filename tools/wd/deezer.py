# פופולריות ב-Deezer: מספר עוקבים לזמר, rank לשיר. python3 deezer.py labels singers songs
# צריך /tmp/wd (ראו BUILD.md). התוצאות נשמרות ב-SD ונמשכות מאיפה שנעצרו. מגבלת Deezer: 50 בקשות ב-5 שניות.
import json,os,sys,time,re,threading,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from difflib import SequenceMatcher
SD='/mnt/project-files/nadiron/songs/'; W='/tmp/wd/'
def load(n): return json.load(open(SD+n)) if os.path.exists(SD+n) else {}
def save(n,d): json.dump(d,open(SD+n,'w'),ensure_ascii=False)
_l=threading.Lock(); _next=[0.0]
def api(p,**q):
    for t in range(8):
        with _l:
            now=time.time(); at=max(now,_next[0]); _next[0]=at+.115
        time.sleep(max(0,at-now))
        try:
            r=json.load(urllib.request.urlopen('https://api.deezer.com/'+p+('?'+urllib.parse.urlencode(q) if q else ''),timeout=25))
            c=(r.get('error') or {}).get('code') if isinstance(r,dict) else None
            if c==4: time.sleep(5); continue
            return r if not c else {}
        except Exception: time.sleep(2*(t+1))
    raise RuntimeError('deezer '+p+str(q))
def clean(s): return re.sub(r'\s*\([^)]*\)','',s).strip()
nz=lambda s: re.sub(r'[^א-תa-z0-9]','',s.lower().replace('é','e').replace('ö','o').replace('ó','o').replace('á','a').replace('í','i'))
# שלד עיצורים להשוואת שם עברי לשם לועזי
H=dict(zip('אבגדהוזחטיכךלמםנןסעפףצץקרשת',['','b','g','d','','','z','h','t','','k','k','l','m','m','n','n','s','','p','p','z','z','k','r','s','t']))
def skh(s): return re.sub(r'(.)\1+',r'\1',''.join(H.get(c,'') for c in s))
def skl(s):
    s=s.lower()
    for a,b in (('tz','z'),('ts','z'),('sh','s'),('ch','h'),('kh','h'),('ph','p'),('th','t'),('ck','k'),('c','k'),('q','k'),('f','p'),('v','b'),('w','b'),('j','g'),('x','ks')): s=s.replace(a,b)
    s=re.sub(r'[^bgdzhtklmnsprz]','',s); return re.sub(r'(.)\1+',r'\1',s)
def same(heb,name,en=None):
    if nz(name)==nz(heb) or (en and nz(name)==nz(en)): return True
    if re.search('[א-ת]',name): return False
    if en: return SequenceMatcher(None,nz(name),nz(en)).ratio()>=.88 and [skl(x) for x in name.split()]==[skl(x) for x in en.split()]
    if len(heb.split())!=len(name.split()) or len(heb.split())<2: return False
    return all(SequenceMatcher(None,skh(a).replace('h',''),skl(b).replace('h','')).ratio()>=.75 for a,b in zip(heb.split(),name.split()))
def run(todo,fn,out,fname):
    n=0
    with ThreadPoolExecutor(12) as ex:
        for i in range(0,len(todo),240):
            for k,v in ex.map(fn,todo[i:i+240]): out[k]=v
            save(fname,out); print(fname,len(out),'found',sum(v is not None for v in out.values()),flush=True)
def labels():
    ids=[x[0] for x in json.load(open(W+'singer_items.json')) if x[0].startswith('Q')]; out={}
    for j in range(0,len(ids),400):
        q='SELECT ?i ?l ?d WHERE { VALUES ?i { '+' '.join('wd:'+i for i in ids[j:j+400])+' } OPTIONAL{?i rdfs:label ?l FILTER(LANG(?l)="en")} OPTIONAL{?i wdt:P2722 ?d} }'
        for t in range(5):
            try:
                r=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':q,'format':'json'}).encode(),headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
                for b in json.load(urllib.request.urlopen(r,timeout=90))['results']['bindings']:
                    e=out.setdefault(b['i']['value'].split('/')[-1],[None,[]])
                    if 'l' in b: e[0]=b['l']['value']
                    if 'd' in b and b['d']['value'] not in e[1]: e[1].append(b['d']['value'])
                break
            except Exception as x: print('retry',x,flush=True); time.sleep(8*(t+1))
        else: raise RuntimeError('wikidata')
    json.dump(out,open(W+'singer_labels.json','w'),ensure_ascii=False); print('labels',len(out),'with deezer id',sum(bool(v[1]) for v in out.values()))
def singers():
    L=json.load(open(W+'singer_labels.json')); out=load('deezer_singers.json')
    def one(it):
        i,n=it; en,ds=L.get(i,[None,[]]); best=None
        for d in ds:
            v=api('artist/'+d).get('nb_fan')
            if v is not None: best=max(best or 0,v)
        if best is None:
            for q in dict.fromkeys([n]+([en] if en else [])):
                m=[x['nb_fan'] for x in api('search/artist',q=q,limit=5).get('data',[]) if same(n,x['name'],en)]
                if m: best=max(best or 0,max(m))
        return n,best
    run([x for x in json.load(open(W+'singer_items.json')) if out.get(x[1]) is None],one,out,'deezer_singers.json')  # מי שלא נמצא נבדק שוב
def songs():
    AR=load('artists.json'); out=load('deezer_songs.json')
    def one(l):
        t=clean(l); m=[]
        for q in [t]+[f'{t} {clean(a)}' for a in AR.get(l,[])[:2]]:
            for x in api('search',q=q,limit=25).get('data',[]):
                if nz(re.split(r'\s[-–(\[]',x['title'])[0])==nz(t) and nz(t): m.append(0 if x['rank']==100000 else x['rank'])  # 100000 = ברירת מחדל, אין נתון
        return l,max(m) if m else None
    run([x['l'] for x in json.load(open(W+'hw_song.json')) if x['l'] not in out],one,out,'deezer_songs.json')
def latin():
    # שירים שמופיעים ב-Deezer רק בשם לועזי (Tudo Bom, Diva): שם אנגלי מוויקינתונים + אותו מבצע
    out=load('deezer_songs.json'); T=[x['l'] for x in json.load(open(W+'hw_song.json')) if (out.get(x['l']) or 0)<100000]; L={}
    def wd(ts):
        q='SELECT ?t ?l ?p WHERE { VALUES ?t { '+' '.join(json.dumps(t,ensure_ascii=False)+'@he' for t in ts)+' } ?a schema:name ?t; schema:isPartOf <https://he.wikipedia.org/>; schema:about ?i. ?i rdfs:label ?l FILTER(LANG(?l)="en") ?i wdt:P175 ?x. ?x rdfs:label ?p FILTER(LANG(?p)="en") }'
        for t in range(5):
            try:
                r=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':q,'format':'json'}).encode(),headers={'User-Agent':'hebrew-party-game-wordlists/0.1'})
                return json.load(urllib.request.urlopen(r,timeout=60))['results']['bindings']
            except Exception as x: print('retry',x,flush=True); time.sleep(5*(t+1))
        raise RuntimeError('wikidata')
    for j in range(0,len(T),300):
        for b in wd(T[j:j+300]): L.setdefault(b['t']['value'],set()).add((clean(b['l']['value']),b['p']['value']))
    def one(t):
        m=[]
        for l,p in L[t]:
            for x in api('search',q=f'{l} {p}',limit=15).get('data',[]):
                if nz(re.split(r'\s[-–(\[]',x['title'])[0])==nz(l) and SequenceMatcher(None,nz(x['artist']['name']),nz(p)).ratio()>=.7: m.append(0 if x['rank']==100000 else x['rank'])
        return t,max(m) if m else None
    n=0
    with ThreadPoolExecutor(12) as ex:
        for t,v in ex.map(one,list(L)):
            if v and v>(out.get(t) or 0): print(t,out.get(t),'->',v); out[t]=v; n+=1
    save('deezer_songs.json',out); print('latin',len(L),'checked',n,'raised')
for f in sys.argv[1:]: globals()[f]()
