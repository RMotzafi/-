import gzip,re,sys,pickle
tok=re.compile(rb"\((?:[^()'\\]|'(?:[^'\\]|\\.)*')*\)")
fld=re.compile(rb"'((?:[^'\\]|\\.)*)'|([^,]+)")
def un(b): return re.sub(rb"\\(.)",lambda m:{b'n':b'\n',b't':b'\t',b'0':b'\0'}.get(m.group(1),m.group(1)),b)
def rows(fn):
    with gzip.open(fn) as f:
        for line in f:
            if not line.startswith(b'('): continue
            for t in tok.finditer(line):
                yield [un(m.group(1)) if m.group(1) is not None else m.group(2) for m in fld.finditer(t.group(0)[1:-1])]
D='/tmp/hw/hewiki-latest-'
which=sys.argv[1]
if which=='page':
    pg={}
    for r in rows(D+'page.sql.gz'):
        ns=int(r[1])
        if ns in (0,14): pg[int(r[0])]=(ns,r[2].decode('utf8','replace'),r[3]==b'1')
    pickle.dump(pg,open('/tmp/hw/page.pkl','wb')); print('page',len(pg))
elif which=='redirect':
    rd={int(r[0]):r[2].decode('utf8','replace') for r in rows(D+'redirect.sql.gz') if r[1]==b'0'}
    pickle.dump(rd,open('/tmp/hw/redirect.pkl','wb')); print('rd',len(rd))
elif which=='lt':
    lt={int(r[0]):r[2].decode('utf8','replace') for r in rows(D+'linktarget.sql.gz') if r[1]==b'14'}
    pickle.dump(lt,open('/tmp/hw/lt.pkl','wb')); print('lt',len(lt))
elif which=='cl':
    cl=[(int(r[0]),int(r[6]),r[4][0:1]) for r in rows(D+'categorylinks.sql.gz')]
    pickle.dump(cl,open('/tmp/hw/cl.pkl','wb')); print('cl',len(cl))
