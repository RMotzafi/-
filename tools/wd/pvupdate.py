import json,glob,statistics
titles=json.load(open('/tmp/wd/titles.json')); pv=json.load(open('/tmp/wd/pvsum.json'))
need={t.replace(' ','_'):i for i,t in titles.items() if i not in pv}
print('need',len(need),flush=True)
files=sorted(glob.glob('/tmp/hepv*.txt')); per={i:[0]*len(files) for i in need.values()}
for fi,f in enumerate(files):
    with open(f,encoding='utf8',errors='replace') as fh:
        for line in fh:
            p=line.split(' ')
            if len(p)>=5 and p[1] in need:
                try: per[need[p[1]]][fi]+=int(p[4])
                except: pass
    print(f,flush=True)
for i,v in per.items(): pv[i]=statistics.median(v)
json.dump(pv,open('/tmp/wd/pvsum.json','w'))
print('done',sum(1 for i in per if pv[i]>0),'nonzero of',len(per))
