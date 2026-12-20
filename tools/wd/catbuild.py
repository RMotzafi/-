import pickle,json,glob,statistics,collections,re
mem=pickle.load(open('/tmp/hw/mem.pkl','rb')); pg=pickle.load(open('/tmp/hw/page.pkl','rb'))
titles=json.load(open('/tmp/wd/titles.json')); t2q={t.replace(' ','_'):q for q,t in titles.items()}
SL={}
for f in glob.glob('/tmp/wd/*.json'):
    try:
        for x in json.load(open(f)):
            if isinstance(x,dict) and 'id' in x and 's' in x: SL[x['id']]=x['s']
    except Exception: pass
CT={
 'hw_song':(['שירים_בעברית'],2),
 'hw_ilsinger':(['זמרים_ישראלים','זמרות_ישראליות','ראפרים_ישראלים'],1),
 'hw_ilactor':(['שחקני_תיאטרון_ישראלים','שחקנים_ישראלים'],1),
 'hw_ilfilm':(['סרטים_ישראליים'],2),
 'hw_iltv':(['תוכניות_טלוויזיה_ישראליות','סדרות_טלוויזיה_ישראליות'],2),
 'hw_ilfoot':(['כדורגלנים_ישראלים'],1),
 'hw_anime':(['סדרות_אנימה','סרטי_אנימה'],2),
 'hw_prof':(['מקצועות'],1),
 'hw_genre':(['סגנונות_מוזיקליים'],1),
 'hw_party':(['ישראל:_מפלגות','ישראל:_מפלגות_היסטוריות','מפלגות_בישראל_שמעולם_לא_עברו_את_אחוז_החסימה'],1),
 'hw_rapper':(['ראפרים_אמריקאים','ראפרים_ישראלים','ראפרים_בריטים','ראפרים'],1),


}
BAD=re.compile(r'באירוויזיון|^(ישראל ב|רשימת|רשימה|מצעד|דיסקוגרפיה|פרס |שנות ה)|פירושונים|\(אלבום\)|\(עונה')
need={}
for k,(roots,depth) in CT.items():
    pids=set(); seen=set(); fr=[(r,0) for r in roots]
    while fr:
        c,d=fr.pop()
        if c in seen: continue
        seen.add(c)
        for pid,ty in mem.get(c,[]):
            p=pg.get(pid)
            if not p: continue
            if ty==b'p' and p[0]==0 and not p[2]: pids.add(pid)
            elif ty==b's' and p[0]==14 and d<depth: fr.append((p[1],d+1))
    items=[]
    for pid in pids:
        t=pg[pid][1]
        if BAD.search(t.replace('_',' ')): continue
        q=t2q.get(t) or 'hw%d'%pid
        items.append({'id':q,'l':t.replace('_',' '),'s':SL.get(q,0),'a':[]})
        need[t]=q
    json.dump(items,open(f'/tmp/wd/{k}.json','w'),ensure_ascii=False)
    print(k,len(items),'cats',len(seen))
pv=json.load(open('/tmp/wd/pvsum.json'))
need={t:q for t,q in need.items() if q not in pv}
files=sorted(glob.glob('/tmp/hepv*.txt')); per={q:[0]*len(files) for q in need.values()}
for fi,f in enumerate(files):
    with open(f,encoding='utf8',errors='replace') as fh:
        for line in fh:
            p=line.split(' ')
            if len(p)>=5 and p[1] in need:
                try: per[need[p[1]]][fi]+=int(p[4])
                except: pass
for q,v in per.items(): pv[q]=statistics.median(v)
json.dump(pv,open('/tmp/wd/pvsum.json','w')); print('pv added',len(per))
