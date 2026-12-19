import pickle,collections,sys,json
pg=pickle.load(open('/tmp/hw/page.pkl','rb')); lt=pickle.load(open('/tmp/hw/lt.pkl','rb')); cl=pickle.load(open('/tmp/hw/cl.pkl','rb'))
mem=collections.defaultdict(list)  # cat title -> [(pid,type)]
for f,t,ty in cl:
    c=lt.get(t)
    if c is not None: mem[c].append((f,ty))
pickle.dump(dict(mem),open('/tmp/hw/mem.pkl','wb'))
print(len(mem))
