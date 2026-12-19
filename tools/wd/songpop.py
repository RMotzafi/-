# דירוג שירים לפי האזנות: ספוטיפיי (popularity), יוטיוב (צפיות), טבלת אפל מיוזיק ישראל
import json,os,sys,time,base64,urllib.request,urllib.parse,re
D='/mnt/project-files/nadiron/songs/'
items=json.load(open('/tmp/wd/hw_song.json')); AR=json.load(open(D+'artists.json'))
def load(n): return json.load(open(D+n)) if os.path.exists(D+n) else {}
def get(url,data=None,headers={}):
    r=urllib.request.Request(url,data=data,headers=headers); return json.load(urllib.request.urlopen(r,timeout=30))
nz=lambda s: re.sub(r'[^א-תa-z0-9]','',s.lower())
def spotify():
    sp=load('spotify.json'); cid=os.environ['SPOTIFY_CLIENT_ID']; sec=os.environ['SPOTIFY_CLIENT_SECRET']
    tok=get('https://accounts.spotify.com/api/token',b'grant_type=client_credentials',{'Authorization':'Basic '+base64.b64encode(f'{cid}:{sec}'.encode()).decode(),'Content-Type':'application/x-www-form-urlencoded'})['access_token']
    for n,it in enumerate(items):
        t=it['l']
        if t in sp: continue
        best=None
        for q in ([f'track:{t} artist:{a}' for a in AR.get(t,[])[:2]]+[t]):
            try: res=get('https://api.spotify.com/v1/search?'+urllib.parse.urlencode({'q':q,'type':'track','market':'IL','limit':5}),headers={'Authorization':'Bearer '+tok})['tracks']['items']
            except urllib.error.HTTPError as e:
                if e.code==429: time.sleep(int(e.headers.get('Retry-After','5'))+1); continue
                raise
            m=[x for x in res if nz(x['name']).startswith(nz(t)) or nz(t) in nz(x['name'])]
            if m: best=max(x['popularity'] for x in m); break
        sp[t]=best
        if n%50==0: json.dump(sp,open(D+'spotify.json','w'),ensure_ascii=False); print('sp',n,flush=True)
        time.sleep(.15)
    json.dump(sp,open(D+'spotify.json','w'),ensure_ascii=False)
def youtube(limit=95):
    yt=load('youtube.json'); key=os.environ['YOUTUBE_API_KEY']; done=0
    order=sorted(items,key=lambda it:-(load('spotify.json').get(it['l']) or 0))
    for it in order:
        t=it['l']
        if t in yt: continue
        if done>=limit: break
        q=t+' '+(AR.get(t,[''])[0])
        try: r=get('https://www.googleapis.com/youtube/v3/search?'+urllib.parse.urlencode({'part':'snippet','q':q,'type':'video','maxResults':3,'regionCode':'IL','key':key}))
        except urllib.error.HTTPError as e:
            print('yt stop',e.code,flush=True); break
        ids=[x['id']['videoId'] for x in r.get('items',[])]
        views=0
        if ids:
            s=get('https://www.googleapis.com/youtube/v3/videos?'+urllib.parse.urlencode({'part':'statistics','id':','.join(ids),'key':key}))
            views=max(int(x['statistics'].get('viewCount',0)) for x in s.get('items',[])) if s.get('items') else 0
        yt[t]=views; done+=1
        json.dump(yt,open(D+'youtube.json','w'),ensure_ascii=False)
    print('yt total',len(yt),'of',len(items),flush=True)
if 'spotify' in sys.argv: spotify()
if 'youtube' in sys.argv: youtube()
