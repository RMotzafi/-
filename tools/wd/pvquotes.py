import json,glob,statistics,pickle
pv=json.load(open('/tmp/wd/pvsum.json')); titles=json.load(open('/tmp/wd/titles.json'))
need={}
for i,t in titles.items():
    if '"' in t: need[t.replace(' ','_')]=i
# hw_* ids (category items) by page id title
pg=pickle.load(open('/tmp/hw/page.pkl','rb'))
for f in glob.glob('/tmp/wd/hw_*.json'):
    for x in json.load(open(f)):
        if '"' in x['l']: need[x['l'].replace(' ','_')]=x['id']
print('need',len(need))
files=sorted(glob.glob('/tmp/hepv*.txt')); per={i:[0]*len(files) for i in need.values()}
for fi,f in enumerate(files):
    with open(f,encoding='utf8',errors='replace') as fh:
        for line in fh:
            if '"' not in line: continue
            p=line.split(' ')
            if len(p)>=5 and p[1].startswith('"'):
                t=p[1][1:-1].replace('\\"','"')
                if t in need:
                    try: per[need[t]][fi]+=int(p[4])
                    except: pass
for i,v in per.items(): pv[i]=statistics.median(v)
json.dump(pv,open('/tmp/wd/pvsum.json','w'))
print('nonzero',sum(1 for i in per if pv[i]>0),'of',len(per))
