import json,re,os,math
W='/tmp/wd'
WORLDK=['worldactor','worldactorA','worldactorB','writerA','writerB','painter','composer','worldsinger','scientist']
def load(k):
    if k in OCC and k!='scientist' or k=='scientist':
        if k in OCC:
            seen={}
            for kk in WORLDK:
                p=f'{W}/{kk}.json'
                if os.path.exists(p):
                    for it in json.load(open(p)): seen.setdefault(it['id'],it)
            return list(seen.values())
    out=[]
    for kk in (k,k+'A',k+'B'):
        p=f'{W}/{kk}.json'
        if os.path.exists(p): out+=json.load(open(p))
    return out
STRIP=[r'\s*\([^)]*\)\s*$',]
def clean(s):
    s=re.sub(r'\s*\([^)]*\)','',s).strip()
    s=s.replace('־','-').replace('״','"').replace('׳',"'")
    s=re.sub(r'[\u0591-\u05BD\u05BF-\u05C7]','',s)  # niqqud (בלי המקף העברי)
    return s.replace('״','"').replace('׳',"'").replace('־','-').strip()
BAD_CLUB=re.compile(r"( ב'| ג'|נשים|נוער|U-?\d|עד גיל| B| II)$")
BAD_LOC=re.compile(r'^(עיריית|מועצה|אזור|שכונת|רובע|הקרב|המרכז|מבני|הסנדלריה|קהילת|הגביע|תנועה|מעגל|יישוב|יישובי|כפר בלתי|משבצת|העיר העתיקה|ארבע ערי|הכפר הנאוליתי|הר |חורבת|חירבת|ח\'ירבת|ח\'רבת|תל |מעברת|גוש |מחנה |מצודות|קבוצת השרון)')
CAR_SUFFIX=re.compile(r'\s+(מוטורס|מוטור|AG|אוטומוטיב|אוטומובילי|אוטו|תאגיד|\(.*\))$')
DESC=json.load(open(W+'/desc.json'))
CBSIDS={x['id'] for x in json.load(open(W+'/cbsloc.json'))}
ISRAELI=set()
for kk in ['ilsinger','ilactor','ilwriter','ilfootballer','ilband']:
    p=W+'/'+kk+'.json'
    if os.path.exists(p): ISRAELI|={x['id'] for x in json.load(open(p))}
REDIR=json.load(open(W+'/redir.json')) if os.path.exists(W+'/redir.json') else {}
RDBAD=re.compile(r'^(חוק|חוקי|הריסת|ראש עיריית|שכונת|שכונות|המצאת|מחלוקות|מרד|סיפור|סיפורי|בשורת|פרשת|צנזורה|טקס|מנהגי|מוזיאון|פארק|טכניקות|רובע|היסטוריה|תולדות|רשימת|רשימה|גידול|כלכלת|כלכלה|דמוגרפיה|גאוגרפיה|גיאוגרפיה|ממשל|פוליטיקה|תרבות|מוזיקה של|דגל|סמל|המנון|ערוץ|אוכלוסיית|דיסקוגרפיה|פילמוגרפיה|ביוגרפיה|מותו|רצח|קריירה|חייו|אלבומי|ספרי|יחסי|מחוז|עיריית|תחבורה|אמנות|מדע|טלוויזיה ב|קולנוע ב|ספורט ב|דת ב|חינוך ב)( |$)')
RDOK=lambda r: not re.search(r'[:/]|^\d+$',r) and re.search(r'[א-תA-Za-z]',r) and not RDBAD.search(r)
PV=json.load(open(W+'/pv.json')) if os.path.exists(W+'/pv.json') else {}
if os.path.exists(W+'/pvsum.json'): PV=json.load(open(W+'/pvsum.json'))
OCC={'worldactor':r'שחקן|שחקנית|\bactor|\bactress',
 'writer':r'סופר|משורר|מחזאי|פילוסוף|הוגה|\bwriter|novelist|\bpoet|playwright|\bauthor|philosopher',
 'painter':r'צייר|ציירת|אמן |אמן,|\bpainter',
 'composer':r'מלחין|composer',
 'worldsinger':r'זמר|ראפר|singer|rapper',
 'scientist':r'מדען|פיזיקאי|כימאי|ביולוג|מתמטיקאי|אסטרונום|רופא|ממציא|חוקר|scientist|physicist|chemist|biologist|mathematician|astronomer|inventor|physician|naturalist|engineer|מהנדס'}
SD='/mnt/project-files/nadiron/songs/'
def _ld(n): return json.load(open(SD+n)) if os.path.exists(SD+n) else {}
def _rank(d):
    v=sorted((x,t) for t,x in d.items() if x); n=max(len(v)-1,1)
    return {t:i/n for i,(x,t) in enumerate(v)}
SING=_ld('singers_yt.json'); SINGK={'ilsinger','hw_ilsinger','worldsinger'}
SP=_rank({clean(t):x for t,x in _ld('spotify.json').items()}); YT=_rank({clean(t):math.log1p(x) for t,x in _ld('youtube.json').items() if x})
APPLE=[x['name'] for x in _ld('apple_il.json').get('feed',{}).get('results',[])]
def songscore(t):
    r=[d[t] for d in (SP,YT) if t in d]
    return sum(r)/len(r) if r else None
def entries(k, minsl=0, filt=None, fix=None):
    out=[]
    for it in load(k):
        if it['s']<minsl: continue
        if (k in OCC or k.startswith('world') or k=='nba') and it['id'] in ISRAELI: continue
        if k in OCC:
            d=DESC.get(it['id'],{}); t=d.get('he','')+' | '+d.get('en','').lower()
            if not re.search(OCC[k],t): continue
        names=[clean(it['l'])]+[clean(a) for a in it.get('a',[])]+[clean(r) for r in REDIR.get(it['id'],[]) if RDOK(r)]
        if fix: names=[fix(n) for n in names]
        # "לינוס הקדוש" -> גם "לינוס"
        names+= [re.sub(r'\s+(הקדוש|הקדושה|הגדול|הגדולה)$','',n) for n in names if re.search(r'\s+(הקדוש|הקדושה|הגדול|הגדולה)$',n)]
        names=[n for n in dict.fromkeys(names) if n and len(n)<=40 and re.search(r'[א-ת]',n)]
        if not names: continue
        if 'club' in k and BAD_CLUB.search(names[0]): continue
        if k in ('moshav','kibbutz') and it['id'] not in CBSIDS: continue
        if k=='website' and (':' in names[0] or names[0].startswith('ויקי') or names[0].startswith('ויקימדיה')): continue
        if filt and not filt(names[0]): continue
        # מקפים: גם החלק הראשון ("מודיעין-מכבים-רעות" -> "מודיעין")
        if k in('capital','worldcity','bigcity','europe','country'):
            for n in list(names):
                for v in (n.split(',')[0].strip(), re.sub(r'\s+די\.?\s*סי\.?$','',n)):
                    if v and v!=n and v not in names: names.append(v)
        if k in('city','loc','cbsloc') and '-' in names[0]:
            names.append(names[0].split('-')[0].strip())
        if k=='loc' and it['id'] in CBSIDS: continue
        if k=='cbsloc': sc = math.log1p(it.get('pop',0)) + 0.5*math.log1p(PV.get(it['id'],0))
        elif k=='loc': sc = 0.5*math.log1p(PV.get(it['id'],0))
        else: sc = math.log1p(PV.get(it['id'],0)) + 0.15*math.log1p(it['s']) if PV else it['s']
        out.append((names, sc))
    if k=='hw_song':
        # שירים: לפי צפיות ביוטיוב (אחוזון); שיר שעוד לא נבדק נשאר לפי ויקיפדיה עד שייבדק
        pv=_rank({i:sc for i,(n,sc) in enumerate(out)})
        out=[(n, songscore(n[0]) if songscore(n[0]) is not None else pv.get(i,0)) for i,(n,sc) in enumerate(out)]
    if k in SINGK:
        # כל קבוצה (ישראלים / זרים) מדורגת בנפרד ורק אז מתאחדת לפי אחוזון
        pv=_rank({i:sc for i,(n,sc) in enumerate(out)})
        yt=_rank({i:math.log1p(SING[n[0]]) for i,(n,sc) in enumerate(out) if SING.get(n[0])})
        out=[(n, (pv.get(i,0)+yt[i])/2 if i in yt else pv.get(i,0)) for i,(n,sc) in enumerate(out)]
        json.dump([n[0] for n,_ in out],open(SD+f'singers_{k}.json','w'),ensure_ascii=False)
    if k=='hw_song' and APPLE:
        have={n for ns,_ in out for n in ns}
        for t in APPLE:
            c=clean(t)
            if c and c not in have: out.append(([c],99))
        out=[(ns,99 if (ns[0] in APPLE) else sc) for ns,sc in out]
    # איחוד לפי שם ראשי
    seen={}
    for n,s in out:
        if n[0] in seen: seen[n[0]]=(list(dict.fromkeys(seen[n[0]][0]+n)),max(seen[n[0]][1],s))
        else: seen[n[0]]=(n,s)
    return list(seen.values())
def tiers(items, cuts=(.15,.35,.6,.85)):
    items=sorted(items,key=lambda x:-x[1]); n=len(items); res=[]
    for i,(names,s) in enumerate(items):
        r=i/max(n,1); t=sum(r>=c for c in cuts); res.append(('|'.join(names),t))
    return res
CATS={ # key: (prompt, minsitelinks, filter, fix, merge-with-existing-prompt)
 'city':('עיר בישראל',0,lambda n:not n.startswith('עיריית'),None),
 'loc':('יישוב בישראל',1,lambda n:not BAD_LOC.match(n),None),
 'cbsloc':('יישוב בישראל',0,lambda n:not n.startswith('מועצה'),None),
 'fict_raw':('דמות בדיונית',0,None,None),
 'country':('מדינה',0,None,None),
 'europe':('מדינה באירופה',0,None,None),
 'capital':('עיר בירה',40,None,None),
 'ilsinger':('זמר או זמרת',0,None,None),
 'ilactor':('שחקן או שחקנית',0,None,None),
 'ilfootballer':('כדורגלן',3,None,None),
 'ilband':('להקה',0,None,None),
 'iltv':('סדרה או תוכנית טלוויזיה',0,None,None),
 'ilfilm':('סרט',2,None,None),
 'ilclub':('קבוצת כדורגל',2,None,None),
 'ilwriter':('סופר או משורר',0,None,None),
 'carbrand':('מותג רכב',20,lambda n:not re.match(r'^(קבוצת|חברת|תאגיד)',n),lambda n:CAR_SUFFIX.sub('',n)),
 'sport':('ספורט',0,None,None),
 'dish':('מאכל מכל העולם',3,None,None),
 'profession':('מקצוע',0,None,None),
 'cartoon':('דמות בדיונית',0,None,None),
 'river':('נהר',0,None,None),
 'dogbreed':('גזע כלב',0,None,None),
 'pm':('ראש ממשלה של ישראל',0,None,None),
 'bible':('דמות מהתנ"ך',0,None,None),
 'worldsinger':('זמר או זמרת',0,None,None),
 'worldactor':('שחקן או שחקנית',0,None,None),
 'worldfootballer':('כדורגלן',0,None,None),
 'nba':('שחקן כדורסל',0,None,None),
 'worldcity':('עיר בעולם',0,None,None),
 'worldtv':('סדרה או תוכנית טלוויזיה',0,None,None),
 'worldfilm':('סרט',0,None,None),
 'worldband':('להקה',0,None,None),
 'brand':('מותג',0,None,None),
 'animal':('חיה',0,None,None),
 'worldclub':('קבוצת כדורגל',0,None,None),
 'painter':('צייר מפורסם',0,None,None),
 'scientist':('מדען מפורסם',0,None,None),
 'writer':('סופר או משורר',0,None,None),
 'composer':('מלחין',0,None,None),
 'mountain':('הר',0,None,None),
 'island':('אי',0,None,None),
 'currency':('מטבע (כסף)',0,None,None),
 'language':('שפה',0,None,None),
 'videogame':('משחק מחשב או קונסולה',0,None,None),
 'superhero':('דמות בדיונית',0,None,None),
 'element':('יסוד כימי',0,None,None),
}
import sys; sys.path.insert(0,'/tmp/wdscripts'); from topics2 import T as T2
TP={}
for k,(name,packs,b,mins) in T2.items():
    kk = 'vegetable' if k=='veg' else k
    if os.path.exists(f'{W}/{kk}.json'): CATS[kk]=(name,mins,None,None); TP[name]=packs
for k,q,packs in [('hw_song','שיר ישראלי',['music','israel']),('hw_anime','אנימה',['screen']),('hw_ilsinger','זמר או זמרת',None),('hw_ilactor','שחקן או שחקנית',None),('hw_ilfilm','סרט',None),('hw_iltv','סדרה או תוכנית טלוויזיה',None),('hw_ilfoot','כדורגלן',None),('hw_rapper','ראפר או ראפרית',None),('hw_prof','מקצוע',None),('hw_genre','סגנון מוזיקה',None),('hw_party','מפלגה ישראלית',None)]:
    if os.path.exists(f'{W}/{k}.json'):
        CATS[k]=(q,0,None,None)
        if packs: TP[q]=packs
CATS.pop('pm',None); CATS.pop('bible',None)
extra={}; pool={}
for k,(q,mins,f,fix) in CATS.items():
    e=entries(k,mins,f,fix)
    if len(e)<8: print('skip',k,len(e)); continue
    pool.setdefault(q,[]).extend(e)
    print(k,q,len(e))
# ערי בירה וערים בישראל הן גם ערים בעולם
for k in ['capital','city']:
    if k in CATS: pool.setdefault('עיר בעולם',[]).extend([(list(n),sc) for n,sc in entries(k,*CATS[k][1:])])
PEOPLE={'ilsinger','ilactor','ilfootballer','ilwriter','worldsinger','worldactor','worldfootballer','nba','painter','scientist','writer','composer'}
PQ={CATS[k][0] for k in PEOPLE if k in CATS}
STOPT={"ג'וניור",'הבן','האב','השני','השלישי','הראשון','הצעיר','הזקן','ג\'וניור'}
for q in PQ:
    e=pool.get(q,[])
    last=lambda n: n.split()[-1] if len(n.split())>1 else None
    cnt={}
    full={n for names,_ in e for n in names}
    for names,_ in e:
        for t in {last(n) for n in names if last(n)}: cnt[t]=cnt.get(t,0)+1
    added=0
    for names,_ in e:
        for t in {last(n) for n in names if last(n)}:
            if cnt[t]==1 and len(t)>=3 and t not in STOPT and t not in full and not t.endswith('.'):
                names.append(t); added+=1
    print('surnames',q,added)
for q,e in pool.items():
    seen=set(); d=[]
    for x in sorted(e,key=lambda x:-x[1]):
        if any(n in seen for n in x[0][:2]): continue
        seen.update(x[0]); d.append(x)
    extra[q]=tiers(d)
# אותיות: כל הצורות לפי שכיחות
LEX=json.load(open('/tmp/lex.json',encoding='utf8'))
LETTERQ=['מילה שמתחילה ב-'+L for L in 'אבגדהחטכלמנסעפצקרשת']+['מילה שנגמרת ב-'+s for s in ['ון','ית','ות','ה']]
letters={}
HR=json.load(open(W+'/handredir.json')) if os.path.exists(W+'/handredir.json') else {}
js_tp='window.HREDIR='+json.dumps(HR,ensure_ascii=False,separators=(',',':'))+';\nwindow.TOPIC_PACK='+json.dumps(TP,ensure_ascii=False,separators=(',',':'))+';\n'
js='// נוצר אוטומטית מוויקינתונים (CC0) ומ-Hspell (AGPL) עם שכיחויות CC100. לא לערוך ידנית.\nwindow.EXTRA='+json.dumps(extra,ensure_ascii=False,separators=(',',':'))+';\nwindow.LETTERQ='+json.dumps(LETTERQ,ensure_ascii=False)+';\n'+js_tp+'window.LEX='+json.dumps(','.join(LEX),ensure_ascii=False)+';\n'
open('/home/user/-/bank.js','w',encoding='utf8').write(js)
print('bytes',len(js.encode()))
