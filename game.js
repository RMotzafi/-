{
// ---------- כלים ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => LETTERS[b % LETTERS.length]).join('');
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k){ try { localStorage.removeItem(k); } catch {} }
};
const PFX = 'nadir-heb-7q-';
const LOCAL = /[?&]local\b/.test(location.search);
const TIERS = window.TIERS, PROMPTS = window.PROMPTS, EXTRA = window.EXTRA || {};
// נושאים שקיימים רק במאגר הגדול נוספים לרשימה
for (const q of [...Object.keys(EXTRA), ...(window.LETTERQ||[])]) if (!PROMPTS.some(p=>p.q===q)) PROMPTS.push({q, t:['','','','','']});
// נושאי אותיות: כל המילים (כולל נטיות וסלנג) ממוינות לפי שכיחות; הנדירות לפי מקום ברשימה
let LEXW = null; const lexCache = {};
const LCUTS = [.08, .2, .4, .7];
function EX(q){
  if (EXTRA[q]) return EXTRA[q];
  const L = q.match(/^מילה ש(מתחילה|נגמרת) ב-(.+)$/); if (!L || !window.LEX) return [];
  if (lexCache[q]) return lexCache[q];
  if (!LEXW) LEXW = window.LEX.split(',');
  const x = L[2], st = L[1]==='מתחילה';
  const ws = LEXW.filter(w => st ? w.startsWith(x) : w.endsWith(x) && w.length > x.length+1);
  const n = ws.length;
  return lexCache[q] = ws.map((w,i)=>[w, LCUTS.filter(c=>i/n>=c).length]);
}
const isLetter = p => /^מילה ש(מתחילה|נגמרת) ב-/.test(p.q);
// התשובות הכי נפוצות בנושא (לדוגמה ול"אף אחד לא כתב")
function common(pi){
  const hand = PROMPTS[pi].t[0].split(',').map(x=>x.split('|')[0].trim()).filter(Boolean);
  const ex = EX(PROMPTS[pi].q).filter(e=>e[1]===0).map(e=>e[0].split('|')[0]);
  return [...new Set([...hand, ...ex])];
}
let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.remove('hide'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.add('hide'),2200); }
function setStatus(s){ $('#status').textContent = s; }

// ---------- התאמת תשובות ----------
function norm(s){
  return String(s).toLowerCase()
    .replace(/[\u0591-\u05C7]/g,'')
    .replace(/["'`׳״’‘“”.,!?()\-_:;\/]/g,'')
    .replace(/\s+/g,'')
    .replace(/ך/g,'כ').replace(/ם/g,'מ').replace(/ן/g,'נ').replace(/ף/g,'פ').replace(/ץ/g,'צ')
    .replace(/יי+/g,'י').replace(/וו+/g,'ו');
}
const strip = k => {
  const out = [k];
  if (k.length > 3 && k[0]==='ה') out.push(k.slice(1));
  for (const x of [...out]) if (x.length > 4 && /(ימ|ות)$/.test(x)) { out.push(x.slice(0,-2)); if (x.endsWith('ות')) out.push(x.slice(0,-2)+'ת'); out.push(x.slice(0,-2)+'ה'); }
  return out;
};
function lev(a,b){
  if (Math.abs(a.length-b.length) > 2) return 9;
  const d = Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++){ let p=d[0]; d[0]=i;
    for (let j=1;j<=b.length;j++){ const t=d[j]; d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1)); p=t; } }
  return d[b.length];
}
const idxCache = {};
// מפתח "צליל": אותיות שנשמעות אותו דבר נחשבות זהות (קארה = קערה)
const vk = k => k.replace(/[וי]/g,'');
const pk = k => k.replace(/ע/g,'א').replace(/[חק]/g,'כ').replace(/ט/g,'ת').replace(/ס/g,'ש').replace(/ו/g,'').replace(/(.)ה$/,'$1א');
const HAND_WINS = new Set(['סגנון מוזיקה','משחק קלפים','משחק לוח','ירק','תבלין','סוג גבינה','סוג לחם','משקה קפה','דמות מהתנ"ך','דמות בדיונית','מקצוע','ספורט','מאכל מכל העולם','מדינה באירופה','מותג רכב']);
function index(pi){
  if (idxCache[pi]) return idxCache[pi];
  const map = {}, pmap = {}, vmap = {}, list = [];
  const later = [];
  const add = (names, tier) => {
    const e = {canon:names[0], tier, names};
    for (const n of names) for (const [j,k] of strip(norm(n)).entries()){
      if (j===0){ if (!map[k]) map[k]=e; } else later.push([k,e]);
      const p = pk(k); if (!pmap[p]) pmap[p]=e; else if (pmap[p].canon!==e.canon) pmap[p]={canon:null};
      const v = vk(k); if (!vmap[v]) vmap[v]=e; else if (vmap[v].canon!==e.canon) vmap[v]={canon:null};
      list.push([k,p,e]);
    }
  };
  // אם השם קיים גם במאגר הגדול, הנדירות נקבעת לפי המאגר (צפיות בוויקיפדיה) ולא לפי הניחוש הידני
  // בנושאים של מושגים כלליים (מקצוע, ספורט...) צפיות בוויקיפדיה לא משקפות מה עולה לאנשים בראש: הדירוג הידני קובע,
  // ותשובה שלא ברשימה הידנית (שכבר מכסה את המוכרות) נחשבת לפחות נדירה
  const handWins = HAND_WINS.has(PROMPTS[pi].q);
  const bt = {}; if (!handWins) for (const [ns,t] of EX(PROMPTS[pi].q)) for (const n of ns.split('|')) { const k=norm(n); if (!(k in bt)) bt[k]=t; }
  PROMPTS[pi].t.forEach((line,tier)=>line.split(',').forEach(ans=>{
    const names = ans.split('|').map(x=>x.trim()).filter(Boolean);
    const b = names.map(n=>bt[norm(n)]).find(x=>x!==undefined);
    if (names.length) add(names, b!==undefined ? b : tier);
  }));
  for (const [names,tier] of EX(PROMPTS[pi].q)){
    const ns = names.split('|'); if (strip(norm(ns[0])).some(k=>map[k])) continue;
    const free = ns.filter(n=>!strip(norm(n)).some(k=>map[k])); if (free.length) add(free, handWins ? Math.max(tier,3) : tier);
  }
  // כתיבים חלופיים מההפניות של ויקיפדיה העברית: רק התאמה מדויקת, ורק אם השם לא תפוס בנושא
  const HR = window.HREDIR || {};
  for (const e of new Set(list.map(x=>x[2]))) for (const n of e.names) for (const r of (HR[n]||[])) for (const k of strip(norm(r))) later.push([k,e]);
  for (const [k,e] of later) if (!map[k]) map[k]=e;
  // שם משפחה שמשותף לכמה אנשים: לא מנחשים מי מהם
  const cnt={}, amb=new Set();
  for (const e of new Set(Object.values(map))) for (const n of e.names||[]){ const w=n.trim().split(/\s+/); if (w.length>1){ const l=norm(w[w.length-1]); (cnt[l]=cnt[l]||new Set()).add(e.canon); } }
  for (const [l,s] of Object.entries(cnt)) if (s.size>1 && !map[l]) amb.add(l);
  return idxCache[pi] = {map,pmap,vmap,list,amb};
}
// מתקנים שגיאת כתיב רק כשיש מועמד אחד ברור
function match(pi, raw){
  const e = match0(pi, raw); if (!e) return e;
  const a = ADJ[pi] && ADJ[pi][e.canon];
  return a===undefined ? e : {...e, tier:a};
}
const dl = s => s.replace(/[^0-9a-z]/g,'');
function match0(pi, raw){
  const k = norm(raw); if (!k) return null;
  const {map,pmap,vmap,list,amb} = index(pi);
  // יחיד ורבים נחשבים אותה תשובה: אם יש צורת יחיד ברשימה, היא מנצחת
  { const vs = strip(k); for (const v of [...vs.slice(1), k]) if (map[v]) return map[v]; }
  if (amb.has(k)) return null;
  // בנושאי אותיות: המילה שנכתבה חייבת בעצמה לעמוד בתנאי, ובלי החלפת אותיות דומות
  const L = PROMPTS[pi].q.match(/^מילה ש(מתחילה|נגמרת) ב-(.+)$/);
  if (L){ const x = norm(L[2]); if (L[1]==='מתחילה' ? !k.startsWith(x) : !k.endsWith(x)) return null; }
  // מילה אמיתית (בעברית או בנושא אחר) לא מתקנים למילה אחרת
  if (knownWord(k)) return null;
  // כתיב חסר/מלא (ו, י)
  for (const v of strip(k)){ const e = vmap[vk(v)]; if (e && e.canon) return e; }
  if (!L) for (const v of strip(k)){ const e = pmap[pk(v)]; if (e) return e.canon ? e : null; }
  const lim = k.length>=7 ? 2 : k.length>=4 ? 1 : 0;
  if (!lim) return null;
  let best=null, bd=9, tie=false;
  for (const [key,pkey,e] of list){
    // מספרים ואותיות לטיניות חייבים להיות זהים (מודל 3 זה לא מודל T)
    if (dl(key)!==dl(k)) continue;
    const raw = lev(k,key); if (raw > lim) continue;
    // עדיפות למועמד שההבדל ממנו הוא רק ו/י חסרה או עודפת
    const d = raw - (vk(key)===vk(k) ? 0.5 : 0);
    if (d<bd){ bd=d; best=e; tie=false; } else if (d===bd && best && e.canon!==best.canon) tie=true;
  }
  return best && !tie ? best : null;
}

// הסבר למה מילה נדחתה: בודקים אם היא שייכת לנושא אחר במאגר, או שהיא מילה עברית שלא מתאימה
let lemmaSet = null;
const knownCache = {};
function knownWord(k){
  if (k in knownCache) return knownCache[k];
  if (!lemmaSet){ lemmaSet = new Set(); if (window.LEX) for (const w of window.LEX.split(',')) lemmaSet.add(norm(w)); }
  let r = lemmaSet.has(k);
  for (let j=0; !r && j<PROMPTS.length; j++) if (!isLetter(PROMPTS[j])) r = !!index(j).map[k];
  return knownCache[k] = r;
}
function explain(pi, raw){
  const P = PROMPTS[pi], k = norm(raw), ks = strip(k);
  const L = P.q.match(/^מילה ש(מתחילה|נגמרת) ב-(.+)$/);
  if (L){ const x = norm(L[2]); if (L[1]==='מתחילה' ? !k.startsWith(x) : !k.endsWith(x)) return `"${raw}" לא ${L[1]==='מתחילה'?'מתחילה':'נגמרת'} ב-${L[2]}`; }
  const G = window.GENERIC||{}; for (const [w,why] of Object.entries(G)) if (ks.includes(norm(w))) return why;
  const words = norm(P.q).length ? P.q.split(/\s+/).map(norm) : [];
  if (words.includes(k)) return `"${raw}" זה הנושא עצמו. צריך משהו ספציפי`;
  if (index(pi).amb.has(k)) return `יש אצלנו כמה עם השם "${raw}". תכתבו שם מלא`;
  return `"${raw}" לא ברשימה`;
}

// ---------- מסד נתונים: לומדים נדירות ממשחקים אמיתיים ----------
const ADJ = {};          // נושא -> {תשובה: רמה מעודכנת}
// במצב בדיקה מקומי (?local) לא שומרים כלום, חוץ מ-?local&db לבדיקות
const DB = window.CHIPS_DB && (!LOCAL || /[?&]db\b/.test(location.search)) ? window.CHIPS_DB : null;
const fsURL = p => `https://firestore.googleapis.com/v1/projects/${DB.project}/databases/(default)/documents${p}?key=${DB.key}`;
const fv = v => typeof v==='number' ? {integerValue:String(v)} : Array.isArray(v) ? {arrayValue:{values:v.map(fv)}} : v && typeof v==='object' ? {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,fv(x)]))}} : {stringValue:String(v)};
const unfv = v => 'integerValue' in v ? +v.integerValue : 'stringValue' in v ? v.stringValue : 'arrayValue' in v ? (v.arrayValue.values||[]).map(unfv) : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,unfv(x)])) : null;
function dbAdd(col, obj){
  if (!DB) return Promise.resolve(false);
  const fields = Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,fv(v)]));
  fields.at = {timestampValue:new Date().toISOString()};
  return fetch(fsURL('/'+col), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({fields})}).then(r=>r.ok).catch(()=>false);
}
const dbRounds = q => dbQuery('rounds', q);
async function dbQuery(col, q){
  if (!DB) return [];
  const body = {structuredQuery:{from:[{collectionId:col}], where:{fieldFilter:{field:{fieldPath:'q'}, op:'EQUAL', value:{stringValue:q}}}, limit:1000}};
  const r = await fetch(fsURL(':runQuery'), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  if (!r.ok) return [];
  return (await r.json()).filter(x=>x.document).map(x=>unfv({mapValue:{fields:x.document.fields}}));
}
// כמה מהשחקנים כתבו את התשובה -> רמה. כמו ב-Jinxed: תשובה שכותבים הרבה יותר או הרבה פחות ממה שהרמה שלה אומרת זזה
const RATE = [.30, .15, .07, .03];
const rateTier = r => RATE.filter(c=>r<c).length;
const MIN_N = 12;
// פידבק של שחקנים: כל שחקן בוחר את הרמה שלדעתו מתאימה. נספר רק הקול האחרון של כל שחקן
function votesOf(fb){
  const last = {};
  for (const d of fb) if (d.u && d.w && d.s>=0 && d.s<=4){ const k = d.u+'|'+d.w; if (!last[k] || String(d.at)>String(last[k].at)) last[k] = d; }
  const V = {}; for (const d of Object.values(last)) (V[d.w] ||= []).push(d.s|0);
  return V;
}
function learn(pi, rounds, fb){
  let N = 0; const c = {};
  for (const d of rounds){ N += d.n|0; for (const o of d.ok||[]) c[o.w] = (c[o.w]||0) + (o.c|0); }
  const V = votesOf(fb||[]);
  const adj = {};
  const seen = new Set();
  for (const e of Object.values(index(pi).map)){
    if (!e.canon || seen.has(e.canon)) continue; seen.add(e.canon);
    const k = c[e.canon]||0, base = e.tier;
    let t = base;
    if (N >= MIN_N){
      if (k >= 2) t = rateTier(k/N);
      else if (base <= 1 && N >= 25) t = Math.max(base+1, rateTier(k/N)); // "מתבקש" שכמעט אף אחד לא כותב
    }
    // שני שחקנים לפחות, ורובם חושבים שהרמה צריכה לזוז לאותו כיוון: זזה צעד אחד לשם
    const v = V[e.canon];
    if (v && v.length >= 2){
      const up = v.filter(x=>x>t).length, dn = v.filter(x=>x<t).length;
      if (up >= 2 && up > v.length/2) t++; else if (dn >= 2 && dn > v.length/2) t--;
    }
    t = Math.max(0, Math.min(4, Math.max(base-2, Math.min(base+2, t))));
    if (t !== base) adj[e.canon] = t;
  }
  return adj;
}
async function loadLearned(pis){
  await Promise.all(pis.map(async pi => { try { const q = PROMPTS[pi].q; const [r, f] = await Promise.all([dbRounds(q), dbQuery('feedback', q)]); ADJ[pi] = learn(pi, r, f); } catch {} }));
}
function logRound(pi){
  const ids = Object.keys(H.players).filter(id=>(H.answers[id]||[]).length || (H.rej?.[id]||[]).length);
  if (!ids.length) return;
  const ok = {}, rej = new Set();
  for (const id of ids){ const got = new Set(); for (const raw of H.answers[id]||[]){ const m = match0(pi,raw); if (m) got.add(m.canon); } for (const w of got) ok[w]=(ok[w]||0)+1; }
  for (const id of Object.keys(H.rej||{})) for (const w of H.rej[id]) rej.add(w);
  dbAdd('rounds', {q:PROMPTS[pi].q, n:ids.length, ok:Object.entries(ok).map(([w,c])=>({w,c})), rej:[...rej].slice(0,300)});
}

// ---------- רשת ----------
// המארח מחזיק את כל מצב המשחק. השחקנים שולחים פעולות ומקבלים מצב מלא.
function hostNet(code, onMsg, onClose, onReady, onFail){
  if (LOCAL){
    const ch = new BroadcastChannel('ndrn-'+code);
    ch.onmessage = e => { const m=e.data; if (m.to==='host') onMsg(m.from, m.d); };
    setTimeout(onReady, 50);
    return { send:(cid,d)=>ch.postMessage({to:cid,d}), all:d=>ch.postMessage({to:'*',d}) };
  }
  const conns = {}; let tries = 0, peer;
  const start = () => {
    peer = new Peer(PFX+code, {debug:0});
    peer.on('open', onReady);
    peer.on('connection', c => {
      const cid = c.connectionId; conns[cid] = c;
      c.on('data', d => onMsg(cid, d));
      c.on('close', () => { delete conns[cid]; onClose(cid); });
      c.on('error', () => {});
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch {} });
    peer.on('error', err => {
      if (err.type==='unavailable-id' && tries++ < 8){ peer.destroy(); setTimeout(start, 2500); }
      else if (err.type==='unavailable-id') onFail('הקוד תפוס. נסה חדר חדש.');
      else if (['network','server-error','socket-error','socket-closed'].includes(err.type)) setStatus('בעיית רשת…');
    });
  };
  start();
  return {
    send:(cid,d)=>{ const c=conns[cid]; if (c&&c.open) try{c.send(d)}catch{} },
    all:d=>{ for (const c of Object.values(conns)) if (c.open) try{c.send(d)}catch{} }
  };
}
function clientNet(code, onMsg, onOpen, onDrop, onFail){
  if (LOCAL){
    const cid = 'c'+rid(6), ch = new BroadcastChannel('ndrn-'+code);
    ch.onmessage = e => { const m=e.data; if (m.to==='*'||m.to===cid) onMsg(m.d); };
    const api = { send:d=>ch.postMessage({to:'host',from:cid,d}) };
    setTimeout(()=>onOpen(api), 50);
    return api;
  }
  let peer, conn, dead=false, everOpen=false, fails=0;
  const api = { send:d=>{ if (conn&&conn.open) try{conn.send(d)}catch{} } };
  const connect = () => {
    if (dead) return;
    conn = peer.connect(PFX+code, {reliable:true});
    conn.on('open', () => { everOpen=true; fails=0; onOpen(api); });
    conn.on('data', onMsg);
    conn.on('close', () => { onDrop(); setTimeout(connect, 2000); });
  };
  peer = new Peer({debug:0});
  peer.on('open', connect);
  peer.on('disconnected', () => { try { peer.reconnect(); } catch {} });
  peer.on('error', err => {
    if (err.type==='peer-unavailable'){
      if (!everOpen && ++fails>=3){ dead=true; onFail('לא מצאתי חדר עם הקוד הזה. בדוק את הקוד או שהמארח עדיין פותח את החדר.'); }
      else { onDrop(); setTimeout(connect, 2500); }
    } else if (['network','server-error','socket-error'].includes(err.type)) { onDrop(); }
  });
  return api;
}

// ---------- מצב ----------
const me = store.get('ndrn-me') || { id: rid(10), name:'' };
if (typeof me.av!=='number') me.av = Math.floor(Math.random()*ART.count);
if (LOCAL){ try { me.id = sessionStorage.getItem('ndrn-tab') || rid(10); sessionStorage.setItem('ndrn-tab', me.id); } catch { me.id = rid(10); } }
else store.set('ndrn-me', me);
let S = null;          // המצב הציבורי האחרון שהתקבל
let net = null;        // חיבור השחקן
let H = null;          // מצב מלא, רק אצל המארח
let hnet = null;
let clockOff = 0;
let myAns = [];        // התשובות שלי בסבב הנוכחי
let myRej = [];        // מילים שנדחו לי בסבב (אפשר לדווח עליהן)
let myRound = null;
let split = {};       // מילה -> כמה שחקנים כתבו אותה
function onSplit(m){ if (!S || m.rk!==S.rk) return; const was = JSON.stringify(split); split = m.c||{}; if (JSON.stringify(split)!==was) drawAnswers(); }
let view = '';

// ---------- מארח ----------
const connPid = {};
function hostSave(){ store.set('ndrn-host', {H, at:Date.now()}); }
function pub(){
  const p = {};
  for (const [id,x] of Object.entries(H.players)) p[id] = {name:x.name, av:x.av|0, joined:x.joined||0, score:x.score, gain:x.gain||0, on:x.on, n:(H.answers[id]||[]).length, done:!!H.done[id]};
  return { t:'state', phase:H.phase, code:H.code, host:H.host, players:p, set:H.set, round:H.round, rk:H.rk, pi:H.order[H.round], adj:ADJ[H.order[H.round]]||null, startsAt:H.startsAt, endsAt:H.endsAt, nextAt:H.nextAt, now:Date.now(), best:H.phase==='final'?H.best:null, hist:H.phase==='final'?H.hist:null, results: (H.phase==='reveal'||H.phase==='final') ? H.results : null };
}
function hostPush(){ hostSave(); const s=pub(); hnet && hnet.all(s); onState(s); if (H.phase==='round') pushSplits(); }
// כמה שחקנים כתבו כל מילה, נשלח לכל שחקן רק על המילים שלו
function pushSplits(){
  const pi = H.order[H.round], cnt = {}, mine = {};
  for (const [id,list] of Object.entries(H.answers)){
    const set = new Set(list.map(a=>match(pi,a)?.canon).filter(Boolean)); mine[id] = set;
    for (const c of set) cnt[c] = (cnt[c]||0) + 1;
  }
  const per = id => Object.fromEntries([...(mine[id]||[])].map(c=>[c,cnt[c]]));
  for (const [cid,pid] of Object.entries(connPid)) hnet.send(cid, {t:'split', rk:H.rk, c:per(pid)});
  onSplit({rk:H.rk, c:per(me.id)});
}
function hostMsg(cid, m){
  if (!m || typeof m!=='object' || typeof m.id!=='string') return;
  const id = m.id.slice(0,20);
  if (m.t==='join'){
    const name = String(m.name||'').trim().slice(0,16) || 'שחקן', av = (m.av|0)%ART.count;
    const p = H.players[id];
    if (p){ p.on = true; p.name = name; p.av = av; }
    else H.players[id] = {name, av, score:0, on:true, joined:Date.now()};
    if (cid) connPid[cid] = id;
    if (cid) hnet.send(cid, {t:'mine', rk:H.phase==='round'?H.rk:null, list:H.answers[id]||[]});
    hostPush(); return;
  }
  if (!H.players[id]) return;
  if (m.t==='ans' && H.phase==='round' && m.rk===H.rk && Array.isArray(m.list) && Date.now() < H.endsAt + 1500){
    const pi = H.order[H.round];
    H.answers[id] = m.list.slice(0,120).map(x=>String(x).slice(0,40)).filter(x=>match(pi,x));
    if (Array.isArray(m.rej)) (H.rej ||= {})[id] = m.rej.slice(0,60).map(x=>String(x).slice(0,40));
    hostPush(); return;
  }
  if (m.t==='done' && H.phase==='round' && m.rk===H.rk){ H.done[id]=true; hostPush(); return; }
  if (id!==H.host) return;
  // פעולות מארח
  if (m.t==='set' && H.phase==='lobby'){
    const x = {...m.set};
    if ('packs' in x){ x.packs = Array.isArray(x.packs) ? [...new Set(x.packs.filter(k=>PACKS[k]))] : ['classic']; if (!x.packs.length) x.packs = ['classic']; }
    H.set = {...H.set, ...x}; hostPush(); }
  if (m.t==='start' && (H.phase==='lobby')) startGame();
  if (m.t==='next' && H.phase==='reveal') nextRound();
  if (m.t==='again' && H.phase==='final'){ for (const p of Object.values(H.players)){ p.score=0; p.gain=0; } H.phase='lobby'; H.round=0; H.results=null; hostPush(); }
  if (m.t==='kick' && H.phase!=='round'){ delete H.players[m.who]; hostPush(); }
}
function hostClose(cid){ const id=connPid[cid]; delete connPid[cid]; if (id && H.players[id] && !Object.values(connPid).includes(id)){ H.players[id].on=false; hostPush(); } }
// חבילות נושאים, כמו ב-Jinxed: המארח בוחר אחת או כמה
// חבילות נושאים, כמו ב-Jinxed: המארח בוחר אחת או כמה. נושאים מהמאגר מגיעים עם חבילות (TOPIC_PACK), ונושאים ידניים מוגדרים כאן
const TP = window.TOPIC_PACK || {};
const HANDP = {
  classic: ['מדינה','עיר בירה','חיה','עיר בעולם','שפה','גזע כלב','זמר או זמרת','שחקן או שחקנית','סרט','כדורגלן','סדרה או תוכנית טלוויזיה'],
  israel: ['עיר בישראל','יישוב בישראל','מאכל ישראלי','חג או מועד'],
  geo: ['מדינה','מדינה באירופה','עיר בירה','עיר בעולם','נהר','הר','אי','שפה','מטבע (כסף)','עיר בישראל','יישוב בישראל'],
  music: ['זמר או זמרת','להקה','מלחין','כלי נגינה'],
  screen: ['סדרה או תוכנית טלוויזיה','סרט','שחקן או שחקנית','דמות בדיונית'],
  sport: ['ספורט','כדורגלן','שחקן כדורסל','קבוצת כדורגל'],
  food: ['פרי','מאכל ישראלי','מאכל מכל העולם','מאכל שאוכלים עם הידיים','משהו שאפשר למצוא בסופר','משהו שיש במטבח'],
  nature: ['חיה','חיה שיש לה ארבע רגליים','גזע כלב','דבר שעף','משהו שיש בים','נהר','הר','אי','פרי'],
  culture: ['צייר מפורסם','מדען מפורסם','סופר או משורר','מלחין'],
  science: ['יסוד כימי','מדען מפורסם'],
  brands: ['מותג','מותג רכב','שם של אפליקציה','משחק מחשב או קונסולה'],
  gaming: ['משחק מחשב או קונסולה'],
  religion: ['דמות מהתנ"ך','חג או מועד'],
  kids: ['פרי','חיה','צבע','דמות בדיונית','משהו שיש בכיתה','דבר שלוקחים לים','משהו שיש בים'],
};
const PACKS = {
  classic: {n:'קלאסי', d:'נושאים קלים שכולם מכירים'},
  israel: {n:'ישראל'}, geo: {n:'גיאוגרפיה וטיולים'}, history: {n:'היסטוריה ופוליטיקה'}, music: {n:'מוזיקה'},
  screen: {n:'קולנוע וטלוויזיה'}, sport: {n:'ספורט'}, food: {n:'אוכל ושתייה'}, nature: {n:'חיות וטבע'},
  science: {n:'מדע, חלל וגוף'}, culture: {n:'אמנות וספרות'}, religion: {n:'דת ומיתולוגיה'}, brands: {n:'מותגים וטכנולוגיה'},
  gaming: {n:'משחקים'}, kids: {n:'ילדים ומשפחה'}, letters: {n:'אותיות', d:'מילה שמתחילה או נגמרת ב...'}, all: {n:'הכל'},
};
const ALIASP = {travel:'geo', usa:'geo', body:'science'};
function inPack(k, p){
  if (k==='all') return true;
  if (k==='letters') return isLetter(p);
  if (isLetter(p)) return false;
  if (k==='classic' && p.t[0] && !TP[p.q]) return true;  // כל הנושאים הידניים הם קלאסיים
  return (HANDP[k]||[]).includes(p.q) || (TP[p.q]||[]).some(x=>(ALIASP[x]||x)===k);
}
const packOf = packs => { const ks = (packs||[]).filter(k=>PACKS[k]); return PROMPTS.map((p,i)=>i).filter(i=>(ks.length?ks:['classic']).some(k=>inPack(k, PROMPTS[i]))); };
function pickOrder(n){
  const allowed = packOf(H.set.packs);
  const used = store.get('ndrn-used') || [];
  let pool = allowed.filter(i=>!used.includes(i));
  if (pool.length < n+3){ pool = allowed.slice(); store.set('ndrn-used', used.filter(i=>!allowed.includes(i))); }
  for (let i=pool.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; }
  // לכל היותר נושא אותיות אחד בכל 5 סבבים, כדי שלא ישתלטו
  const onlyL = pool.every(i=>isLetter(PROMPTS[i]));
  const maxL = onlyL ? n : Math.max(1, Math.floor(n/5)), out = []; let nl = 0;
  for (const i of pool){ if (out.length>=n) break; if (isLetter(PROMPTS[i])){ if (nl>=maxL) continue; nl++; } out.push(i); } store.set('ndrn-used', [...(store.get('ndrn-used')||[]), ...out]); return out;
}
async function startGame(){
  if (H.starting) return; H.starting = true;
  H.order = pickOrder(H.set.rounds); H.best=null; H.hist=[]; for (const p of Object.values(H.players)){ p.score=0; p.gain=0; }
  await Promise.race([loadLearned(H.order), new Promise(r=>setTimeout(r,2500))]);
  H.starting = false; startRound(0);
}
const READY = 3500, NEXT = 20000;
function startRound(r){
  H.round=r; H.rk=rid(6); H.phase='round'; H.answers={}; H.rej={}; H.done={}; H.results=null;
  H.startsAt = Date.now() + READY;
  H.endsAt = H.startsAt + H.set.secs*1000 + 800;
  hostPush();
}
function nextRound(){ if (H.round+1 >= H.set.rounds){ H.phase='final'; hostPush(); } else startRound(H.round+1); }
function scoreRound(){
  const pi = H.order[H.round], g = {};
  for (const [id,list] of Object.entries(H.answers)) for (const raw of list){
    const m = match(pi,raw); if (!m) continue;
    (g[m.canon] ||= {w:m.canon, tier:m.tier, by:[]}); if (!g[m.canon].by.includes(id)) g[m.canon].by.push(id);
  }
  const items = Object.values(g).map(x=>({...x, pts: Math.round(TIERS[x.tier].p / x.by.length)}));
  items.sort((a,b)=>b.pts-a.pts || b.tier-a.tier);
  const top = items.length ? items[0].pts : 0;
  const gain = {}, solo = {}, jinx = {};
  for (const it of items){ it.top = it.pts===top && top>0;
    for (const id of it.by){ gain[id]=(gain[id]||0)+it.pts; if (it.by.length>1) jinx[id]=(jinx[id]||0)+1; else solo[id]=(solo[id]||0)+1; } }
  for (const it of items.filter(i=>i.top)) for (const id of it.by) gain[id]=(gain[id]||0)+500;
  for (const [id,p] of Object.entries(H.players)){ p.gain = gain[id]||0; p.score += p.gain; }
  // מילים נפוצות שאף אחד לא כתב
  const missed = common(pi).filter(w=>!g[w]);
  for (let i=missed.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [missed[i],missed[j]]=[missed[j],missed[i]]; }
  // תארים
  const awards = [];
  const most = (o,min) => { const e=Object.entries(o).sort((a,b)=>b[1]-a[1]); return e.length && e[0][1]>=min && (e.length<2 || e[0][1]>e[1][1]) ? e[0] : null; };
  const s1 = most(solo,2); if (s1) awards.push({id:s1[0], t:'זאב בודד', d:`${s1[1]} תשובות בלי ג'ינקס`});
  const j1 = most(jinx,2); if (j1) awards.push({id:j1[0], t:'חושב כמו כולם', d:`${j1[1]} ג'ינקסים`});
  const mine = {};
  for (const id of Object.keys(H.players)) mine[id] = items.filter(i=>i.by.includes(id)).map(i=>({w:i.w,tier:i.tier,pts:i.pts,n:i.by.length}));
  if (items[0] && (!H.best || items[0].pts > H.best.pts)) H.best = {...items[0], q:PROMPTS[pi].q};
  H.results = {items, missed:missed.slice(0,3), awards, mine};
  (H.hist ||= []).push({q:PROMPTS[pi].q, items:items.map(i=>({w:i.w, tier:i.tier}))});
  H.nextAt = Date.now() + NEXT;
  H.phase='reveal'; hostPush();
  try { logRound(pi); } catch {}
}
setInterval(()=>{
  if (!H) return;
  if (H.phase==='round'){
    const on = Object.entries(H.players).filter(([,p])=>p.on);
    const allDone = on.length && on.every(([id])=>H.done[id]);
    if (Date.now() > H.endsAt + 600 || allDone){ setTimeout(()=>{ if(H.phase==='round') scoreRound(); }, allDone?600:0); }
  } else if (H.phase==='reveal' && Date.now() > H.nextAt) nextRound();
}, 700);

function becomeHost(code, resume){
  H = resume || { code, host:me.id, phase:'lobby', players:{}, set:{rounds:5, secs:45, packs:['classic']}, round:0, order:[], answers:{}, done:{}, results:null };
  for (const p of Object.values(H.players)) p.on = false;
  setStatus('פותח חדר…');
  hnet = hostNet(code, hostMsg, hostClose, () => {
    setStatus('מארח · '+code);
    location.hash = code;
    net = { send: d => hostMsg(null, d) };
    hostMsg(null, {t:'join', id:me.id, name:me.name, av:me.av});
  }, err => { H=null; hnet=null; showHome(err); });
}

// ---------- שחקן ----------
function joinRoom(code){
  setStatus('מתחבר…');
  if (!LOCAL) store.set('ndrn-me', me);
  net = clientNet(code, m => {
    if (m.t==='state') onState(m);
    if (m.t==='split') onSplit(m);
    if (m.t==='mine' && m.rk){ myRound = m.rk; myAns = m.list.slice(); drawAnswers(); }
  }, api => { setStatus('מחובר · '+code); location.hash = code; api.send({t:'join', id:me.id, name:me.name, av:me.av}); },
  () => setStatus('מתחבר מחדש…'),
  err => { net=null; showHome(err); });
}
function act(t, extra){ net && net.send({t, id:me.id, ...extra}); }

// ---------- מסכים ----------
const app = () => $('#app');
const isHost = () => S && S.host===me.id;
const fryImg = t => `<img class="px" src="${ART.fries(t)}" alt="">`;
const tierChip = t => `<span class="chip" style="--c:${TIERS[t].c}">${fryImg(t)}${TIERS[t].n}</span>`;
const tierCard = t => `<div class="tc">${fryImg(t)}<span>${TIERS[t].n}</span><span class="num">${TIERS[t].p}</span></div>`;
const avImg = (av, cls='ava') => `<img class="px ${cls}" src="${ART.animal(av|0)}" alt="">`;
const pAv = id => avImg(S.players[id]?.av|0);

function showHome(err){
  view='home'; S=null;
  const code = (location.hash.slice(1)||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
  const saved = store.get('ndrn-host');
  const canResume = saved && saved.H && Date.now()-saved.at < 3*3600e3 && saved.H.host===me.id;
  setStatus(LOCAL ? 'מצב בדיקה מקומי' : 'לא מחובר');
  app().innerHTML = `
  <div class="hero"><div class="parade">${[0,2,4,3,7,8].map(i=>avImg(i,'')).join('')}</div><h1>התשובה הכי <b>נדירה</b> מנצחת</h1>
  <p>מקבלים נושא, כותבים כמה שיותר תשובות לפני שהזמן נגמר. תשובה שכולם חושבים עליה שווה מעט, תשובה נדירה שווה הרבה. וכתבתם אותו דבר כמו חבר? <b>ג'ינקס</b>, מתחלקים בנקודות.</p>
  <div class="tiers">${TIERS.map((_,i)=>tierCard(i)).join('')}</div></div>
  <div class="card">
    <label for="nm">איך קוראים לך?</label>
    <input type="text" id="nm" maxlength="16" autocomplete="nickname" value="${esc(me.name)}" placeholder="השם שיופיע לחברים">
    <label>בחרו דמות</label>
    <div class="avs" id="avs">${ART.animals.map(a=>`<button type="button" class="av ${a.i===me.av?'on':''}" data-i="${a.i}" aria-label="${a.n}" title="${a.n}">${avImg(a.i,'')}</button>`).join('')}</div>
    <label for="cd">קוד חדר</label>
    <input type="text" id="cd" maxlength="4" autocomplete="off" value="${esc(code)}" placeholder="ABCD" style="direction:ltr;text-align:center;letter-spacing:6px;text-transform:uppercase">
    <button class="btn y" id="bj">הצטרף לחדר</button>
    <div class="or">או</div>
    <button class="btn" id="bh">פתח חדר חדש</button>
    ${canResume ? `<button class="btn ghost" id="br">חזור לחדר ${esc(saved.H.code)} כמארח</button>` : ''}
    <div class="err" id="er">${esc(err||'')}</div>
  </div>
  <div class="card"><h3>איך משחקים</h3>
  <p class="mut" style="margin:8px 0 0">אחד פותח חדר ושולח לכולם את הקישור. כל סבב מופיע נושא, נגיד "פרי". יש דקה לכתוב כמה תשובות שרוצים, טעויות כתיב קטנות בסדר. כל תשובה מקבלת ניקוד קבוע לפי כמה היא נדירה, ורואים אותו מיד. תשובה שלא ברשימה שווה 0. התשובה הכי שווה בסבב מקבלת עוד 500 נקודות.</p></div>`;
  const name = () => { const n=$('#nm').value.trim(); if(!n){ $('#er').textContent='צריך שם'; $('#nm').focus(); return null; } me.name=n.slice(0,16); if(!LOCAL) store.set('ndrn-me',me); return n; };
  $('#bj').onclick = () => { if(!name()) return; const c=$('#cd').value.toUpperCase().replace(/[^A-Z]/g,''); if(c.length!==4){ $('#er').textContent='קוד החדר הוא 4 אותיות'; return; } showWait(); joinRoom(c); };
  $('#bh').onclick = () => { if(!name()) return; showWait(); becomeHost(newCode()); };
  if (canResume) $('#br').onclick = () => { if(!name()) return; showWait(); becomeHost(saved.H.code, saved.H); };
  app().querySelectorAll('.av').forEach(b=>b.onclick=()=>{ me.av=+b.dataset.i; if(!LOCAL) store.set('ndrn-me',me); app().querySelectorAll('.av').forEach(x=>x.classList.toggle('on',x===b)); });
  $('#cd').addEventListener('keydown', e=>{ if(e.key==='Enter') $('#bj').click(); });
}
function showWait(){ view='wait'; app().innerHTML = `<div class="card" style="text-align:center"><h2>מתחבר…</h2><p class="mut">זה לוקח כמה שניות</p></div>`; }

function onState(s){
  clockOff = s.now - Date.now();
  S = s;
  if (s.pi!=null && s.adj!==undefined && !isHost()) ADJ[s.pi] = s.adj || {};
  if (s.phase==='round' && myRound!==s.rk){ myRound=s.rk; myAns=[]; myRej=[]; split={}; }
  const key = s.phase + ':' + s.round + ':' + (s.rk||'');
  if (key !== view){ view = key; draw(); } else update();
}
function draw(){
  const f = {lobby:drawLobby, round:drawRound, reveal:drawReveal, final:drawFinal}[S.phase];
  f && f();
}
function update(){
  if (S.phase==='lobby') drawLobby();
  else if (S.phase==='round') updRound();
}
const players = () => Object.entries(S.players).map(([id,p])=>({id,...p}));
function plistHTML(extra){
  return `<ul class="plist">${players().sort((a,b)=>a.joined-b.joined).map(p=>`<li class="${p.id===me.id?'me':''}"><span class="${p.on?'':'off'}">${avImg(p.av)}<span class="dot" style="${p.on?'':'background:#777'}"></span>${esc(p.name)}${p.id===S.host?'<span class="host">מארח</span>':''}</span>${extra?extra(p):''}</li>`).join('')}</ul>`;
}
function drawLobby(){
  const link = location.origin + location.pathname + location.search + '#' + S.code;
  const opt = (k,v,l) => `<button class="opt ${S.set[k]===v?'on':''}" data-k="${k}" data-v="${v}" ${isHost()?'':'disabled'}>${l}</button>`;
  app().innerHTML = `
  <div class="card"><div class="mut" style="text-align:center">קוד החדר</div><div class="code">${esc(S.code)}</div>
    <div class="share"><input type="text" readonly value="${esc(link)}" id="lnk"><button class="btn y" id="cp">העתק קישור</button></div>
    <p class="hint">שלחו את הקישור לחברים בוואטסאפ. מי שנכנס דרכו רק כותב שם ונכנס.</p></div>
  <div class="card"><h3>שחקנים (${players().length})</h3>${plistHTML()}</div>
  <div class="card"><h3>הגדרות</h3>
    <label>מספר סבבים</label><div class="opts">${opt('rounds',3,'3')}${opt('rounds',5,'5')}${opt('rounds',7,'7')}${opt('rounds',10,'10')}</div>
    <label>זמן לכל סבב</label><div class="opts">${opt('secs',30,'30 שנ׳')}${opt('secs',45,'45 שנ׳')}${opt('secs',60,'דקה')}${opt('secs',90,'דקה וחצי')}</div>
    <label>חבילות נושאים <span class="mut" style="font-weight:400">(אפשר כמה)</span></label><div class="opts packs">${Object.entries(PACKS).map(([k,P])=>{ const on=(S.set.packs||['classic']).includes(k); return `<button class="opt pk ${on?'on':''}" data-p="${k}" ${isHost()?'':'disabled'} title="${esc(P.d||'')}">${esc(P.n)} <span class="mut">${packOf([k]).length}</span></button>`; }).join('')}</div>
    <p class="hint">${packOf(S.set.packs).length} נושאים במשחק</p>
    ${isHost() ? `<button class="btn y" id="go" ${players().length<1?'disabled':''}>התחל משחק</button><p class="hint">אפשר להתחיל גם לבד כדי לנסות.</p>` : `<p class="hint">מחכים שהמארח יתחיל…</p>`}
  </div>`;
  $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('הקישור הועתק'); } catch { $('#lnk').select(); toast('סמן והעתק ידנית'); } };
  if (isHost()){
    app().querySelectorAll('.opt:not(.pk)').forEach(b=>b.onclick=()=>act('set',{set:{[b.dataset.k]:+b.dataset.v}}));
    app().querySelectorAll('.pk').forEach(b=>b.onclick=()=>{ const k=b.dataset.p; let ps=[...(S.set.packs||['classic'])];
      if (k==='all') ps=['all']; else { ps=ps.filter(x=>x!=='all'); ps = ps.includes(k) ? ps.filter(x=>x!==k) : [...ps,k]; if(!ps.length) ps=['classic']; }
      act('set',{set:{packs:ps}}); });
    $('#go').onclick = () => act('start');
  }
}
let timerT;
const fmt = n => Math.round(n).toLocaleString('he-IL');
const hnow = () => Date.now() + clockOff;
const left = () => S ? Math.max(0, (S.endsAt - hnow())/1000) : 0;
const started = () => S && hnow() >= S.startsAt;
function drawRound(){
  const P = PROMPTS[S.pi], hint = common(S.pi)[0];
  app().innerHTML = `
  <div class="card">
    <div class="rnd">סבב ${S.round+1} מתוך ${S.set.rounds}</div>
    <h1 class="prompt">${esc(P.q)}</h1>
    <div class="rnd">(למשל: ${esc(hint)}…)</div>
    <div id="cd" class="cdown"></div>
    <div id="play" class="hide">
      <div class="timer" id="tm"><i></i></div><div class="tnum" id="tn"></div>
      <form id="af" class="row" autocomplete="off"><input type="text" id="ai" maxlength="40" placeholder="כתוב תשובה ולחץ Enter" enterkeyhint="send" autocomplete="off" autocorrect="off" spellcheck="false"><button class="btn y" style="flex:0 0 auto;width:auto;margin:0;padding:0 18px">שלח</button></form>
      <div class="msg" id="am"></div>
      <ul class="mine" id="al"></ul>
      <button class="btn ghost" id="dn">סיימתי</button>
    </div>
  </div>
  <div class="card"><h3>מי כותב</h3><div id="pp"></div></div>`;
  $('#af').onsubmit = e => {
    e.preventDefault(); const inp=$('#ai'), msg=$('#am'); const v=inp.value.trim(); inp.focus();
    if (!v || left()<=0 || !started()) return;
    const m = match(S.pi, v);
    if (!m){ msg.textContent = explain(S.pi, v); msg.className='msg bad'; if (!myRej.includes(v) && myRej.length<60){ myRej.push(v); act('ans',{rk:S.rk, list:myAns, rej:myRej}); } return; }
    if (myAns.some(a => match(S.pi,a)?.canon===m.canon)){ inp.value=''; msg.textContent=`כבר כתבת ${m.canon}`; msg.className='msg'; return; }
    inp.value=''; msg.className='msg';
    msg.textContent = m.canon!==v ? `נספר כ: ${m.canon}. אם התכוונת למשהו אחר, אפשר לבטל ברשימה למטה` : '';
    myAns.push(v); drawAnswers(); act('ans',{rk:S.rk, list:myAns, rej:myRej});
  };
  $('#ai').oninput = () => { $('#am').textContent=''; };
  $('#dn').onclick = () => { act('done',{rk:S.rk}); $('#dn').disabled=true; $('#dn').textContent='מחכים לשאר…'; };
  drawAnswers(); updRound();
  clearInterval(timerT); timerT = setInterval(tick, 200); tick();
}
function tick(){
  if (!S || S.phase!=='round'){ clearInterval(timerT); return; }
  const cd=$('#cd'), play=$('#play'); if(!play) return;
  if (!started()){ if(cd) cd.textContent = Math.ceil((S.startsAt-hnow())/1000) || 1; return; }
  if (play.classList.contains('hide')){ if(cd) cd.remove(); play.classList.remove('hide'); $('#ai').focus(); }
  const l = Math.min(left(), S.set.secs), tot = S.set.secs, el=$('#tm');
  el.firstChild.style.width = Math.min(100, l/tot*100) + '%';
  el.classList.toggle('low', l<10);
  $('#tn').textContent = l>0 ? Math.ceil(l) : 'נגמר הזמן!';
  if (l<=0) $('#ai').disabled = true;
}
function drawAnswers(){
  const al = $('#al'); if (!al || !S) return;
  al.innerHTML = myAns.map(a=>[a,match(S.pi,a)]).filter(x=>x[1]).reverse().map(([raw,m])=>{
    const n = split[m.canon]||1, P = TIERS[m.tier].p, fixed = !(m.names||[m.canon]).some(x=>norm(x)===norm(raw)) && !strip(norm(raw)).includes(norm(m.canon));
    return `<li style="--c:${TIERS[m.tier].c}">${fryImg(m.tier)}<span class="w">${esc(m.canon)}${n>1?`<span class="jinx">ג'ינקס ×${n}</span>`:''}${fixed?`<span class="fixd">כתבת: ${esc(raw)} <button type="button" class="undo" data-raw="${esc(raw)}">לא לזה התכוונתי</button></span>`:''}</span><span class="chip" style="--c:${TIERS[m.tier].c}">${TIERS[m.tier].n}</span><span class="p">${n>1?`<s>${fmt(P)}</s> `:''}${fmt(P/n)}</span></li>`; }).join('');
  al.querySelectorAll('.undo').forEach(btn => btn.onclick = () => {
    // מבטלים את התשובה ומדווחים שהתיקון לא נכון
    const v = btn.dataset.raw, m = match(S.pi, v), k = myAns.lastIndexOf(v); if (k<0) return;
    myAns.splice(k,1); if (!myRej.includes(v)) myRej.push(v); reported.add(S.pi+'|'+v);
    act('ans',{rk:S.rk, list:myAns, rej:myRej}); drawAnswers();
    dbAdd('reports', {q:PROMPTS[S.pi].q, w:v, got:m?m.canon:''});
    const msg=$('#am'); if (msg){ msg.textContent = `בוטל. "${v}" לא נספר, ונשלח דיווח כדי שנתקן`; msg.className='msg bad'; }
  });
}
function updRound(){
  const pp=$('#pp'); if(!pp) return;
  pp.innerHTML = plistHTML(p=>`<span class="mut">${p.done?'סיים ✓':p.n+' תשובות'}</span>`);
}
function boardHTML(withGain){
  return `<ol class="board">${players().sort((a,b)=>b.score-a.score).map(p=>`<li class="${p.id===me.id?'me':''}">${avImg(p.av)}<span class="n">${esc(p.name)}</span>${withGain&&p.gain?`<span class="g">+${fmt(p.gain)}</span>`:''}<span class="s">${fmt(p.score)}</span></li>`).join('')}</ol>`;
}
const PLACES = ['ראשון','שני','שלישי'];
let nextT;
const reported = new Set();
const myVotes = {};
// פידבק (רשות): לכל תשובה אפשר לבחור את הרמה שהיא לדעתך שווה
function fbHTML(q, items){
  if (!DB || !items.length) return '';
  return `<ul class="fb">${items.map(it=>{ const k=q+'|'+it.w, v=myVotes[k];
    return `<li style="--c:${TIERS[it.tier].c}">${fryImg(it.tier)}<span class="w">${esc(it.w)}</span><select class="fbs" data-q="${esc(q)}" data-w="${esc(it.w)}" data-t="${it.tier}" aria-label="כמה ${esc(it.w)} שווה לדעתך">
      <option value="">${TIERS[it.tier].n}</option>${TIERS.map((T,i)=>i===it.tier?'':`<option value="${i}" ${v===i?'selected':''}>צריך להיות ${T.n}</option>`).join('')}</select>${v!=null?'<span class="ok">✓</span>':''}</li>`; }).join('')}</ul>`;
}
function bindFb(){
  document.querySelectorAll('.fbs').forEach(sel => sel.onchange = async () => {
    if (sel.value==='') return;
    const q = sel.dataset.q, w = sel.dataset.w, s = +sel.value; myVotes[q+'|'+w] = s;
    const li = sel.parentNode; li.querySelector('.ok')?.remove();
    const ok = await dbAdd('feedback', {q, w, t:+sel.dataset.t, s, u:me.id});
    li.insertAdjacentHTML('beforeend', ok ? '<span class="ok">✓</span>' : '<span class="ok bad">נכשל</span>');
  });
}
function drawReveal(){
  const R = S.results, name = id => esc(S.players[id]?.name||'?'), last = S.round+1>=S.set.rounds;
  const mine = R.mine[me.id] || [], myGain = S.players[me.id]?.gain || 0;
  app().innerHTML = `
  <div class="card"><div class="rnd">סבב ${S.round+1} מתוך ${S.set.rounds} · ${esc(PROMPTS[S.pi].q)}</div>
  ${R.awards.map(a=>`<div class="award">${pAv(a.id)}<div><b>${esc(a.t)}</b> · ${name(a.id)}<br><span class="mut">${esc(a.d)}</span></div></div>`).join('')}
  <h2 style="margin:10px 0">התשובות הכי שוות</h2>
  ${R.items.length ? `<ul class="res">${R.items.slice(0,3).map((it,i)=>`<li style="--c:${TIERS[it.tier].c}"><div class="h"><span class="w">${fryImg(it.tier)}<span class="mut" style="font-weight:500">${PLACES[i]} · </span>${esc(it.w)}${it.by.length>1?`<span class="jinx">ג'ינקס ×${it.by.length}</span>`:''}${it.top?'<span class="top1">+500 הכי שווה</span>':''}</span><span class="p">${fmt(it.pts)}</span></div><div class="who">${TIERS[it.tier].n} · ${it.by.map(id=>pAv(id)+name(id)).join(' ')}</div></li>`).join('')}</ul>` : '<p class="mut">המטגנת נשארה ריקה. אף אחד לא כתב כלום!</p>'}
  ${R.missed.length ? `<p class="hint">אף אחד לא כתב: <b>${R.missed.map(esc).join(', ')}</b></p>` : ''}
  </div>
  <div class="card"><h3>טבלה</h3>${boardHTML(true)}</div>
  <div class="card"><h3>התשובות שלך</h3>
  ${mine.length ? `<ul class="mine">${mine.map(m=>`<li style="--c:${TIERS[m.tier].c}">${fryImg(m.tier)}<span class="w">${esc(m.w)}${m.n>1?`<span class="jinx">ג'ינקס ×${m.n}</span>`:''}</span><span class="chip" style="--c:${TIERS[m.tier].c}">${TIERS[m.tier].n}</span><span class="p">${fmt(m.pts)}</span></li>`).join('')}${R.items.some(i=>i.top&&i.by.includes(me.id))?'<li><span class="w">בונוס הכי שווה</span><span class="p">+500</span></li>':''}</ul><p class="hint">סה"כ בסבב: <b>${fmt(myGain)}</b></p>` : '<p class="mut">אין לך תשובות בסבב הזה.</p>'}
  </div>
  ${DB && R.items.length ? `<div class="card"><h3>מה דעתך על הרמות? <span class="mut" style="font-weight:400">(רשות)</span></h3><p class="mut">חושב שתשובה קיבלה רמה לא נכונה? תבחר מה היא צריכה להיות. אפשר גם בסוף המשחק.</p>${fbHTML(PROMPTS[S.pi].q, R.items)}</div>` : ''}
  ${myRej.length && DB ? `<div class="card"><h3>נדחו לך</h3><p class="mut">חושב שתשובה נכונה נדחתה? דווח, ונוסיף אותה לרשימה.</p><ul class="rej">${myRej.map((w,i)=>`<li><span class="w">${esc(w)}</span><button class="btn ghost rp" data-i="${i}">${reported.has(S.pi+'|'+w)?'דווח ✓':'נדחה בטעות'}</button></li>`).join('')}</ul></div>` : ''}
  <div class="bar"><span id="nx-t" class="mut"></span>${isHost()?`<button class="btn y" id="nx">${last?'לתוצאות הסופיות':'לסבב הבא'}</button>`:''}</div>`;
  if (isHost()) $('#nx').onclick = () => act('next');
  bindFb();
  document.querySelectorAll('.rp').forEach(b => { const w = myRej[+b.dataset.i], key = S.pi+'|'+w; b.disabled = reported.has(key);
    b.onclick = async () => { b.disabled = true; b.textContent = 'שולח…'; const ok = await dbAdd('reports', {q:PROMPTS[S.pi].q, w}); if (ok){ reported.add(key); b.textContent='דווח ✓'; } else { b.disabled=false; b.textContent='נכשל, נסה שוב'; } }; });
  clearInterval(nextT); const t = () => { const el=$('#nx-t'); if(!el||S.phase!=='reveal'){clearInterval(nextT);return} el.textContent = `${last?'תוצאות סופיות':'הסבב הבא'} בעוד ${Math.max(0,Math.ceil((S.nextAt-hnow())/1000))} שנ׳`; };
  nextT = setInterval(t, 250); t();
}
function drawFinal(){
  const ps = players().sort((a,b)=>b.score-a.score), w = ps[0];
  const winners = ps.filter(p=>p.score===w.score), B = S.best, name = id => esc(S.players[id]?.name||'?');
  app().innerHTML = `
  <div class="card" style="text-align:center"><div class="mut">המשחק נגמר</div><div class="winav">${winners.map(p=>avImg(p.av,'')).join('')}</div><h1 class="win">${winners.map(p=>esc(p.name)).join(' ו')} ${winners.length>1?'ניצחו':'ניצח'}!</h1><div class="tnum">${fmt(w.score)} נקודות</div></div>
  ${B ? `<div class="card"><h3>תשובת המשחק</h3><ul class="res" style="margin-top:8px"><li style="--c:${TIERS[B.tier].c}"><div class="h"><span class="w">${fryImg(B.tier)}${esc(B.w)}</span><span class="p">${fmt(B.pts)}</span></div><div class="who">${TIERS[B.tier].n} · ${B.by.map(id=>pAv(id)+name(id)).join(' ')} · ${esc(B.q)}</div></li></ul></div>` : ''}
  <div class="card"><h3>טבלה סופית</h3>${boardHTML(false)}
  ${isHost()?'<button class="btn y" id="ag">עוד משחק</button>':'<p class="hint">המארח יכול לפתוח משחק נוסף.</p>'}</div>
  ${DB && (S.hist||[]).some(h=>h.items.length) ? `<div class="card"><h3>מה דעתך על הרמות? <span class="mut" style="font-weight:400">(רשות)</span></h3><p class="mut">כל התשובות מהמשחק. תשנה רק את מה שנראה לך לא נכון.</p>${S.hist.filter(h=>h.items.length).map(h=>`<h4 class="fbq">${esc(h.q)}</h4>${fbHTML(h.q, h.items)}`).join('')}</div>` : ''}`;
  if (isHost()) $('#ag').onclick = () => act('again');
  bindFb();
}

// ---------- התחלה ----------
window.__chips = { norm, match, match0, ADJ, PROMPTS, EX };
document.body.style.setProperty('--city', `url(${ART.city()})`);
$('#fryimg').src = ART.fryer(); $('#mascot').src = ART.animal(4); $('#logoimg').src = ART.fries(4);
showHome();
}
