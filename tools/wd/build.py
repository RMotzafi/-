import json,re,os,math
W='/tmp/wd'
POOLK={'worldactor','writer','painter','composer','worldsinger','scientist'}
WORLDK=['worldactor','worldactorA','worldactorB','writerA','writerB','painter','composer','worldsinger','scientist','occ_writer','occ_painter','occ_composer','occ_scientist','occ_actor','occ_sculptor']
def load(k):
    if k in POOLK:
        if True:
            seen={}
            for kk in WORLDK:
                p=f'{W}/{kk}.json'
                if os.path.exists(p):
                    for it in json.load(open(p)): seen.setdefault(it['id'],it)
            return list(seen.values())
    out=[]
    for kk in (k,k+'A',k+'B','occ_'+k):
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
_S=r'זמר|ראפר|singer|rapper|musician|מוזיקאי|songwriter|פזמונאי|vocalist|יוצר|להקת|band|כנר|גיטריסט|מתופף|פסנתרן|נגן|guitarist|drummer|pianist|DJ|די ג\'יי|פייטן|חזן|cantor'
_A=r'שחקן|שחקנית|actor|actress|קומיקאי|comedian|בדרן|entertainer|stand-up|סטנדאפ'
OCC={'worldactor':_A,'worldactorB':_A,'ilactor':_A,'oscaractor':_A,
 'writer':r'סופר|משורר|מחזאי|פילוסוף|הוגה|\bwriter|novelist|\bpoet|playwright|\bauthor|philosopher|מסאי|essayist|מתרגם|translator',
 'painter':r'צייר|(^|[\s,])אמן(?! לחימה)|(^|[\s,])אמנית|\bpainter|visual artist|(?<!martial )(?<!recording )(?<!mime )(?<!performance )\bartist|מאייר|illustrator|קריקטוריסט|cartoonist|printmaker|חרט|engraver',
 'composer':r'מלחין|מלחינה|composer|מנצח|conductor|פסנתרן|pianist|film score',
 'worldsinger':_S,'ilsinger':_S,
 'ilfootballer':r'כדורגל|football|soccer|שוער|goalkeeper','worldfootballer':r'כדורגל|football|soccer|שוער|goalkeeper',
 'nba':r'כדורסל|basketball','ilbball':r'כדורסל|basketball',
 'ilcomic':_A+r'|סאטיר|satir|humor|הומור|תסריטאי|screenwriter|מגיש|מנחה|host',
 'ilhost':r'מגיש|מנחה|\bhost|presenter|איש תקשורת|אשת תקשורת|broadcaster|עיתונא|journalist|personality|אישיות|שדרן|קריין|announcer|anchor',
 'ilmodel':r'דוגמ|\bmodel|מלכת יופי|beauty',
 'ilchef':r'שף|טבח|\bchef|\bcook|קולינר|culinar|מסעד|restaurat|אוכל|food|קונדיטור|pastry|baker|אופה',
 'ilrabbi':r'(^|[\s,ה])רב($|[\s,])|הרב|rabbi|אדמו|rebbe|ראש ישיב|פוסק|דיין|talmudist|posek|rosh yeshiva|מקובל|kabbal|רבנית|rebbetzin',
 'ildirector':r'במאי|במאית|\bdirector|filmmaker|יוצר|תסריטאי|screenwriter',
 'explorer':r'חוקר|מגלה|נווט|explorer|navigator|sailor|ימאי|traveler|traveller|נוסע|conquistador|כובש|seafarer|admiral|אדמירל|cartographer|קרטוגרף|הרפתקן|adventurer|privateer|pirate|פיראט|מטפס|mountaineer',
 'philosopher':r'פילוסוף|הוגה|philosoph|thinker|theolog|תאולוג|מיסטיק|mystic|logician|לוגיקן',
 'rapper':r'ראפר|rapper|hip hop|היפ הופ|\bMC\b|זמר|singer|musician|מוזיקאי',
 'dj':r'די ג\'יי|תקליטן|\bDJ|disc jockey|producer|מפיק|musician|מוזיקאי',
 'youtuber':r'יוטיוב|youtube|streamer|twitch|influencer|משפיע|blogger|בלוגר|vlogger|content creator|יוצר תוכן|tiktok|טיקטוק|gamer|internet personality|אישיות אינטרנט|podcaster|פודקאסט',
 'tennis':r'טניס|tennis','f1':r'נהג|racing|driver|מרוצ','boxer':r'מתאגרף|אגרוף|boxer|boxing','chess':r'שחמט|chess',
 'wrestler':r'מתאבק|wrestl|היאבקות','astronaut':r'אסטרונאוט|קוסמונאוט|טייקונאוט|astronaut|cosmonaut|taikonaut|טייס|pilot|aviator|space|חלל',
 'sculptor':r'פסל|sculpt|(^|[\s,])אמן(?! לחימה)|(^|[\s,])אמנית|(?<!martial )(?<!recording )(?<!mime )\bartist|polymath|איש אשכולות','architect':r'אדריכל|architect|מתכנן ערים|urban',
 'hw_ilactor':_A,'hw_ilfoot':r'כדורגל|football|soccer|שוער|goalkeeper','hw_rapper':r'ראפר|rapper|hip hop|היפ הופ|\bMC\b|זמר|singer|musician|מוזיקאי',
 'oscarfilm':r'film|סרט|movie',
 'scientist':r'מדען|מדענית|פיזיקאי|כימאי|ביולוג|מתמטיקאי|אסטרונום|ממציא|חוקר טבע|חוקרת טבע|scientist|physicist|chemist|biologist|mathematician|astronomer|inventor|naturalist|engineer|מהנדס|גאולוג|geolog|economist|כלכלן|זואולוג|בוטנאי|botanist|zoolog|גנטיקאי|genetic|neuro|נוירו|psycholog|פסיכולוג|psychoanaly|פסיכואנליטיק|computer scien|מדעי המחשב|אסטרופיזיק|astrophysic|ביוכימאי|biochemist|פיזיולוג|physiolog|מיקרוביולוג|microbiolog|קריסטלוגרפ|crystallograph|אימונולוג|immunolog|אפידמיולוג|epidemiolog'}
OCC['ilwriter']=OCC['writer']
SD='/mnt/project-files/nadiron/songs/'
def _ld(n): return json.load(open(SD+n)) if os.path.exists(SD+n) else {}
def _rank(d):
    v=sorted((x,t) for t,x in d.items() if x); n=max(len(v)-1,1)
    return {t:i/n for i,(x,t) in enumerate(v)}
SINGERS=[]; SINGK={'ilsinger','hw_ilsinger','worldsinger'}
DZS=_ld('deezer_singers.json'); DZT=_ld('deezer_songs.json')
APPLE=[x['name'] for x in _ld('apple_il.json').get('feed',{}).get('results',[])]
DROPPED=[]
def entries(k, minsl=0, filt=None, fix=None):
    out=[]
    for it in load(k):
        if it['s']<minsl: continue
        if (k in ('worldactor','worldsinger','writer') or k.startswith('world')) and it['id'] in ISRAELI: continue
        if k in OCC:
            d=DESC.get(it['id'],{}); t=d.get('he','')+' | '+d.get('en','')
            if (d or k in POOLK) and not re.search(OCC[k],t,re.I): DROPPED.append((k,it['l'],t)); continue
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
    if k in SINGK:
        ids={clean(it['l']):it['id'] for it in load(k)}
        SINGERS.extend([ids[n[0]],n[0]] for n,_ in out if n[0] in ids)
        json.dump(SINGERS,open(W+'/singer_items.json','w'),ensure_ascii=False)
        # כל קבוצה (ישראלים / זרים) מדורגת בנפרד ורק אז מתאחדת לפי אחוזון
        pv=_rank({i:sc for i,(n,sc) in enumerate(out)})
        # עוקבים ב-Deezer קובעים, ויקיפדיה רק מאזנת; מי שלא נמצא ב-Deezer (שחקנים שגם שרו) יורד
        dz=_rank({i:1+DZS[n[0]] for i,(n,sc) in enumerate(out) if DZS.get(n[0]) is not None})
        out=[(n, .75*dz[i]+.25*pv.get(i,0) if i in dz else .4*pv.get(i,0)) for i,(n,sc) in enumerate(out)]
    if k=='hw_song' and DZT:
        pv=_rank({i:sc for i,(n,sc) in enumerate(out)})
        dzt={clean(t):x for t,x in DZT.items()}
        dz=_rank({i:1+dzt[n[0]] for i,(n,sc) in enumerate(out) if dzt.get(n[0]) is not None})
        out=[(n, .75*dz[i]+.25*pv.get(i,0) if i in dz else .4*pv.get(i,0)) for i,(n,sc) in enumerate(out)]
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
for k,q,packs in [('hw_song','שיר ישראלי',['music','israel']),('hw_anime','אנימה',['screen']),('hw_ilsinger','זמר או זמרת',None),('hw_ilactor','שחקן או שחקנית',None),('hw_ilfilm','סרט',None),('hw_iltv','סדרה או תוכנית טלוויזיה',None),('hw_ilfoot','כדורגלן',None),('hw_rapper','ראפר או ראפרית',None),('hw_prof','מקצוע',None),('hw_genre','סגנון מוזיקה',None),('hw_party','מפלגה ישראלית',None),('hw_mk','חבר או חברת כנסת',None)]:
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
# שחקני כדורסל ישראלים הם גם שחקני כדורסל
if 'ilbball' in CATS: pool.setdefault('שחקן כדורסל',[]).extend([(list(n),sc) for n,sc in entries('ilbball',*CATS['ilbball'][1:])])
for k in ['capital','city']:
    if k in CATS: pool.setdefault('עיר בעולם',[]).extend([(list(n),sc) for n,sc in entries(k,*CATS[k][1:])])
PEOPLE={'sculptor','architect','philosopher','explorer','ildirector','tennis','f1','boxer','chess','wrestler','astronaut','rapper','dj','ilcomic','ilchef','ilbball','ilrabbi','uspres','ukpm','emperor','nobel','israelprize','mk','hw_mk','oscaractor','youtuber','ilsinger','ilactor','ilfootballer','ilwriter','worldsinger','worldactor','worldfootballer','nba','painter','scientist','writer','composer'}
PQ={CATS[k][0] for k in PEOPLE if k in CATS}
STOPT={"ג'וניור",'הבן','האב','השני','השלישי','הראשון','הצעיר','הזקן','ג\'וניור'}
SURN={'סופר או משורר':{'ביאליק':'חיים נחמן ביאליק'}}
for q in PQ:
    e=pool.get(q,[])
    last=lambda n: n.split()[-1] if len(n.split())>1 else None
    cnt={}
    full={n for names,_ in e for n in names}
    sc_by={}
    for names,sc in e:
        for t in {last(n) for n in names if last(n)}: cnt[t]=cnt.get(t,0)+1; sc_by.setdefault(t,[]).append(sc)
    # שם משפחה משותף: שייך למפורסם אם הוא מפורסם בהרבה מכל השאר (ביאליק, רודן)
    owner={t:max(v) for t,v in sc_by.items() if len(v)>1 and sorted(v)[-1]-sorted(v)[-2]>=1.6}
    for t,full_name in SURN.get(q,{}).items():
        for names,sc in e:
            if names[0]==full_name: owner[t]=sc
    added=0
    for names,sc in e:
        for t in {last(n) for n in names if last(n)}:
            if (cnt[t]==1 or owner.get(t)==sc) and len(t)>=3 and t not in STOPT and t not in full and not t.endswith('.'):
                names.append(t); added+=1
    print('surnames',q,added)
# רשימות סגורות וקטנות: אחוזון צפיות לא הגיוני (בן-גוריון לא "מוכר")
TIEROV={'ראש ממשלה של ישראל':{'בנימין נתניהו':0,'דוד בן-גוריון':0,'יצחק רבין':0,'מנחם בגין':0,'גולדה מאיר':0,'אריאל שרון':0,'שמעון פרס':0,
  'אהוד ברק':1,'אהוד אולמרט':1,'נפתלי בנט':1,'יאיר לפיד':1,'יצחק שמיר':1,'גדי איזנקוט':1,'לוי אשכול':2,'משה שרת':2,'יגאל אלון':3},
 'נשיא מדינת ישראל':{'יצחק הרצוג':0,'שמעון פרס':0,'ראובן ריבלין':0,'חיים ויצמן':0,'משה קצב':1,'יצחק נבון':1,'חיים הרצוג':1,
  'יצחק בן צבי':2,'זלמן שזר':2,'אפרים קציר':3}}
XDROP={'מותג':{'חברת תקליטים'},
 'אוניברסיטה או מכללה בישראל':{'יחידת הלוט"ר','קורס חובלים','בית הספר לטיסה','האקדמיה ללשון העברית'},
 'שכונה בירושלים':{'הר הבית'},'מושב':{'זכרון יעקב'},
 'זרם באמנות':{'סאטירה','הומור','שירה אפית','בוהמה'},'קינוח':{'קרקר'}}
for q,e in pool.items():
    e=[x for x in e if x[0][0] not in XDROP.get(q,())]
    seen=set(); d=[]
    for x in sorted(e,key=lambda x:-x[1]):
        hit=[n for n in x[0][:2] if n in seen]
        if hit:
            if q=='זמר או זמרת': # אותו אדם משתי רשימות: לשמור את כל הכינויים שלו
                y=next(y for y in d if hit[0] in y[0]); new=[n for n in x[0] if n not in seen]
                y[0].extend(new); seen.update(new)
            continue
        seen.update(x[0]); d.append(x)
    extra[q]=tiers(d)
    if q in TIEROV: extra[q]=[(n,TIEROV[q].get(n.split('|')[0],t)) for n,t in extra[q]]
# אותיות: כל הצורות לפי שכיחות
LEX=json.load(open('/tmp/lex.json',encoding='utf8'))
LETTERQ=['מילה שמתחילה ב-'+L for L in 'אבגדהחטכלמנסעפצקרשת']+['מילה שנגמרת ב-'+s for s in ['ון','ית','ות','ה']]
letters={}
HR=json.load(open(W+'/handredir.json')) if os.path.exists(W+'/handredir.json') else {}
js_tp='window.HREDIR='+json.dumps(HR,ensure_ascii=False,separators=(',',':'))+';\nwindow.TOPIC_PACK='+json.dumps(TP,ensure_ascii=False,separators=(',',':'))+';\n'
js='// נוצר אוטומטית מוויקינתונים (CC0) ומ-Hspell (AGPL) עם שכיחויות CC100. לא לערוך ידנית.\nwindow.EXTRA='+json.dumps(extra,ensure_ascii=False,separators=(',',':'))+';\nwindow.LETTERQ='+json.dumps(LETTERQ,ensure_ascii=False)+';\n'+js_tp+'window.LEX='+json.dumps(','.join(LEX),ensure_ascii=False)+';\n'
open('/home/user/-/bank.js','w',encoding='utf8').write(js)
print('bytes',len(js.encode()))
json.dump(DROPPED,open('/tmp/dropped.json','w'),ensure_ascii=False)
