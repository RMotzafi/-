import pickle,json,re
mem=pickle.load(open('/tmp/hw/mem.pkl','rb')); pg=pickle.load(open('/tmp/hw/page.pkl','rb'))
titles=json.load(open('/tmp/wd/titles.json')); t2q={t.replace(' ','_'):q for q,t in titles.items()}
cats=[k for k in mem if re.match(r'^חברי_הכנסת_ה(?!.*מטעם)',k)]
pids=set()
for c in cats:
    for pid,ty in mem[c]:
        p=pg.get(pid)
        if p and ty==b'p' and p[0]==0 and not p[2]: pids.add(pid)
items=[{'id':t2q.get(pg[p][1]) or 'hw%d'%p,'l':pg[p][1].replace('_',' '),'s':0,'a':[]} for p in pids]
json.dump(items,open('/tmp/wd/hw_mk.json','w'),ensure_ascii=False)
print(len(cats),len(items),[c for c in cats][:5])
