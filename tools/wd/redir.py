import pickle,json,collections
pg=pickle.load(open('/tmp/hw/page.pkl','rb')); rd=pickle.load(open('/tmp/hw/redirect.pkl','rb'))
titles=json.load(open('/tmp/wd/titles.json'))
t2q={t.replace(' ','_'):q for q,t in titles.items()}
out=collections.defaultdict(list)
for pid,tgt in rd.items():
    p=pg.get(pid)
    if not p or p[0]!=0: continue
    tgt=tgt.split('#')[0]
    q=t2q.get(tgt)
    if q: out[q].append(p[1].replace('_',' '))
json.dump(out,open('/tmp/wd/redir.json','w'),ensure_ascii=False)
print(len(out),sum(map(len,out.values())))
for q in ['Q142','Q41421','Q8023','Q170','Q312','Q1001']:
    print(titles.get(q),out.get(q,[])[:25])
