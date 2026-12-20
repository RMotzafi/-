# צפיות (חציון 4 חודשים) לכל פריט שעוד אין לו: לפי כותרת מוויקינתונים, ולפריטי קטגוריה (hw...) לפי שם הדף
import json,glob,statistics
titles=json.load(open('/tmp/wd/titles.json')); pv=json.load(open('/tmp/wd/pvsum.json'))
need={}
for f in glob.glob('/tmp/wd/*.json'):
    if f.endswith(('desc.json','titles.json','pv.json','pvsum.json','redir.json','handredir.json')): continue
    try: d=json.load(open(f))
    except Exception: continue
    if not isinstance(d,list): continue
    for x in d:
        if not isinstance(x,dict) or 'id' not in x or x['id'] in pv: continue
        t=titles.get(x['id']) or (x['l'] if x['id'].startswith('hw') else None)
        if t:
            t=t.replace(' ','_')
            need[t]=x['id']
            if '"' in t: need['"'+t.replace('"','\\"')+'"']=x['id']
print('need',len(need),flush=True)
files=sorted(glob.glob('/tmp/hepv*.txt')); per={i:[0]*len(files) for i in need.values()}
for fi,f in enumerate(files):
    with open(f,encoding='utf8',errors='replace') as fh:
        for line in fh:
            p=line.split(' ')
            if len(p)>=5 and p[1] in need:
                try: per[need[p[1]]][fi]+=int(p[4])
                except: pass
for i,v in per.items(): pv[i]=statistics.median(v)
json.dump(pv,open('/tmp/wd/pvsum.json','w'))
print('done',sum(1 for i in per if pv[i]>0),'nonzero of',len(per))
