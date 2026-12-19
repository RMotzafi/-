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
const TIERS = window.TIERS, PROMPTS = window.PROMPTS;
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
  for (const x of [...out]) if (x.length > 4 && /(ימ|ות)$/.test(x)) out.push(x.slice(0,-2), x.slice(0,-2)+'ה');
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
function index(pi){
  if (idxCache[pi]) return idxCache[pi];
  const map = {}, list = [];
  PROMPTS[pi].t.forEach((line,tier)=>line.split(',').forEach(ans=>{
    const names = ans.split('|').map(x=>x.trim()).filter(Boolean); if(!names.length) return;
    const e = {canon:names[0], tier};
    for (const n of names) for (const k of strip(norm(n))) { if(!map[k]) map[k]=e; list.push([k,e]); }
  }));
  return idxCache[pi] = {map,list};
}
function match(pi, raw){
  const k = norm(raw); if (!k) return null;
  const {map,list} = index(pi);
  for (const v of strip(k)) if (map[v]) return map[v];
  const lim = k.length>=7 ? 2 : k.length>=4 ? 1 : 0;
  if (!lim) return null;
  let best=null, bd=9, tie=false;
  for (const [key,e] of list){ const d=lev(k,key); if (d<bd){bd=d;best=e;tie=false} else if (d===bd && best && e.canon!==best.canon) tie=true; }
  return bd<=lim && !tie ? best : null;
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
if (LOCAL){ try { me.id = sessionStorage.getItem('ndrn-tab') || rid(10); sessionStorage.setItem('ndrn-tab', me.id); } catch { me.id = rid(10); } }
else store.set('ndrn-me', me);
let S = null;          // המצב הציבורי האחרון שהתקבל
let net = null;        // חיבור השחקן
let H = null;          // מצב מלא, רק אצל המארח
let hnet = null;
let clockOff = 0;
let myAns = [];        // התשובות שלי בסבב הנוכחי
let myRound = null;
let split = {};       // מילה -> כמה שחקנים כתבו אותה
function onSplit(m){ if (!S || m.rk!==S.rk) return; const was = JSON.stringify(split); split = m.c||{}; if (JSON.stringify(split)!==was) drawAnswers(); }
let view = '';

// ---------- מארח ----------
const connPid = {};
function hostSave(){ store.set('ndrn-host', {H, at:Date.now()}); }
function pub(){
  const p = {};
  for (const [id,x] of Object.entries(H.players)) p[id] = {name:x.name, joined:x.joined||0, score:x.score, gain:x.gain||0, on:x.on, n:(H.answers[id]||[]).length, done:!!H.done[id]};
  return { t:'state', phase:H.phase, code:H.code, host:H.host, players:p, set:H.set, round:H.round, rk:H.rk, pi:H.order[H.round], endsAt:H.endsAt, now:Date.now(),
    review: H.phase==='review' ? H.review : null, results: (H.phase==='reveal'||H.phase==='final') ? H.results : null };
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
    const name = String(m.name||'').trim().slice(0,16) || 'שחקן';
    const p = H.players[id];
    if (p){ p.on = true; p.name = name; }
    else H.players[id] = {name, score:0, on:true, joined:Date.now()};
    if (cid) connPid[cid] = id;
    if (cid) hnet.send(cid, {t:'mine', rk:H.phase==='round'?H.rk:null, list:H.answers[id]||[]});
    hostPush(); return;
  }
  if (!H.players[id]) return;
  if (m.t==='ans' && H.phase==='round' && m.rk===H.rk && Array.isArray(m.list)){
    H.answers[id] = m.list.slice(0,80).map(x=>String(x).slice(0,40));
    hostPush(); return;
  }
  if (m.t==='done' && H.phase==='round' && m.rk===H.rk){ H.done[id]=true; hostPush(); return; }
  if (id!==H.host) return;
  // פעולות מארח
  if (m.t==='set' && H.phase==='lobby'){ H.set = {...H.set, ...m.set}; hostPush(); }
  if (m.t==='start' && (H.phase==='lobby')) startGame();
  if (m.t==='rule' && H.phase==='review'){ const r=H.review.find(x=>x.k===m.k); if (r){ r.tier = m.tier; hostPush(); } }
  if (m.t==='reviewed' && H.phase==='review') scoreRound();
  if (m.t==='next' && H.phase==='reveal'){ if (H.round+1 >= H.set.rounds){ H.phase='final'; hostPush(); } else startRound(H.round+1); }
  if (m.t==='again' && H.phase==='final'){ for (const p of Object.values(H.players)){ p.score=0; p.gain=0; } H.phase='lobby'; H.round=0; H.results=null; hostPush(); }
  if (m.t==='kick' && H.phase!=='round'){ delete H.players[m.who]; hostPush(); }
}
function hostClose(cid){ const id=connPid[cid]; delete connPid[cid]; if (id && H.players[id] && !Object.values(connPid).includes(id)){ H.players[id].on=false; hostPush(); } }
function pickOrder(n){
  const used = store.get('ndrn-used') || [];
  let pool = PROMPTS.map((_,i)=>i).filter(i=>!used.includes(i));
  if (pool.length < n){ pool = PROMPTS.map((_,i)=>i); store.set('ndrn-used', []); }
  for (let i=pool.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; }
  const out = pool.slice(0,n); store.set('ndrn-used', [...(store.get('ndrn-used')||[]), ...out]); return out;
}
function startGame(){ H.order = pickOrder(H.set.rounds); for (const p of Object.values(H.players)){ p.score=0; p.gain=0; } startRound(0); }
function startRound(r){
  H.round=r; H.rk=rid(6); H.phase='round'; H.answers={}; H.done={}; H.review=[]; H.results=null;
  H.endsAt = Date.now() + H.set.secs*1000 + 1500;
  hostPush();
}
function endRound(){
  const pi = H.order[H.round], unk = {};
  for (const [id,list] of Object.entries(H.answers)) for (const raw of list){
    if (match(pi,raw)) continue; const k=norm(raw); if (!k) continue;
    (unk[k] ||= {k, w:raw, by:[], tier:-1}); if (!unk[k].by.includes(id)) unk[k].by.push(id);
  }
  H.review = [];
  scoreRound();
}
function scoreRound(){
  const pi = H.order[H.round], g = {};
  const rule = Object.fromEntries(H.review.map(r=>[r.k,r.tier]));
  for (const [id,list] of Object.entries(H.answers)) for (const raw of list){
    const m = match(pi,raw); let key, w, tier;
    if (m){ key='m:'+m.canon; w=m.canon; tier=m.tier; }
    else { const k=norm(raw); if (!(rule[k]>=0)) continue; key='u:'+k; w=raw; tier=rule[k]; }
    (g[key] ||= {w, tier, by:[]}); if (!g[key].by.includes(id)) g[key].by.push(id);
  }
  const items = Object.values(g).map(x=>({...x, pts: Math.round(TIERS[x.tier].p / x.by.length)}));
  items.sort((a,b)=>b.pts-a.pts || b.tier-a.tier);
  const top = items.length ? items[0].pts : 0;
  const gain = {};
  for (const it of items){ it.top = it.pts===top && top>0; for (const id of it.by) gain[id]=(gain[id]||0)+it.pts; }
  const topIds = new Set(items.filter(i=>i.top).flatMap(i=>i.by));
  for (const id of topIds) gain[id]=(gain[id]||0)+500;
  for (const [id,p] of Object.entries(H.players)){ p.gain = gain[id]||0; p.score += p.gain; }
  H.results = {items, topIds:[...topIds]};
  H.phase='reveal'; hostPush();
}
setInterval(()=>{
  if (!H) return;
  if (H.phase==='round'){
    const on = Object.entries(H.players).filter(([,p])=>p.on);
    const allDone = on.length && on.every(([id])=>H.done[id]);
    if (Date.now() > H.endsAt + 1200 || allDone){ setTimeout(()=>{ if(H.phase==='round') endRound(); }, allDone?600:0); return; }
    if (H.dirty){ H.dirty=false; hostPush(); }
  }
}, 700);

function becomeHost(code, resume){
  H = resume || { code, host:me.id, phase:'lobby', players:{}, set:{rounds:5, secs:60}, round:0, order:[], answers:{}, done:{}, review:[], results:null };
  for (const p of Object.values(H.players)) p.on = false;
  setStatus('פותח חדר…');
  hnet = hostNet(code, hostMsg, hostClose, () => {
    setStatus('מארח · '+code);
    location.hash = code;
    net = { send: d => hostMsg(null, d) };
    hostMsg(null, {t:'join', id:me.id, name:me.name});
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
  }, api => { setStatus('מחובר · '+code); location.hash = code; api.send({t:'join', id:me.id, name:me.name}); },
  () => setStatus('מתחבר מחדש…'),
  err => { net=null; showHome(err); });
}
function act(t, extra){ net && net.send({t, id:me.id, ...extra}); }

// ---------- מסכים ----------
const app = () => $('#app');
const isHost = () => S && S.host===me.id;
const tierChip = t => `<span class="chip" style="background:${TIERS[t].c}">${TIERS[t].n} · ${TIERS[t].p.toLocaleString('he-IL')}</span>`;

function showHome(err){
  view='home'; S=null;
  const code = (location.hash.slice(1)||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
  const saved = store.get('ndrn-host');
  const canResume = saved && saved.H && Date.now()-saved.at < 3*3600e3 && saved.H.host===me.id;
  setStatus(LOCAL ? 'מצב בדיקה מקומי' : 'לא מחובר');
  app().innerHTML = `
  <div class="hero"><h1>התשובה הכי <b>נדירה</b> מנצחת</h1>
  <p>מקבלים נושא, כותבים כמה שיותר תשובות לפני שהזמן נגמר. תשובה שכולם חושבים עליה שווה מעט, תשובה נדירה שווה הרבה. וכתבתם אותו דבר כמו חבר? <b>ג'ינקס</b>, מתחלקים בנקודות.</p>
  <div class="tiers">${TIERS.map((_,i)=>tierChip(i)).join('')}</div></div>
  <div class="card">
    <label for="nm">איך קוראים לך?</label>
    <input type="text" id="nm" maxlength="16" autocomplete="nickname" value="${esc(me.name)}" placeholder="השם שיופיע לחברים">
    <label for="cd">קוד חדר</label>
    <input type="text" id="cd" maxlength="4" autocomplete="off" value="${esc(code)}" placeholder="4 אותיות באנגלית" style="direction:ltr;text-align:center;letter-spacing:6px;text-transform:uppercase">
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
  $('#cd').addEventListener('keydown', e=>{ if(e.key==='Enter') $('#bj').click(); });
}
function showWait(){ view='wait'; app().innerHTML = `<div class="card" style="text-align:center"><h2>מתחבר…</h2><p class="mut">זה לוקח כמה שניות</p></div>`; }

function onState(s){
  clockOff = s.now - Date.now();
  S = s;
  if (s.phase==='round' && myRound!==s.rk){ myRound=s.rk; myAns=[]; split={}; }
  const key = s.phase + ':' + s.round + ':' + (s.rk||'');
  if (key !== view){ view = key; draw(); } else update();
}
function draw(){
  const f = {lobby:drawLobby, round:drawRound, review:drawReview, reveal:drawReveal, final:drawFinal}[S.phase];
  f && f();
}
function update(){
  if (S.phase==='lobby') drawLobby();
  else if (S.phase==='round') updRound();
  else if (S.phase==='review') drawReview();
}
const players = () => Object.entries(S.players).map(([id,p])=>({id,...p}));
function plistHTML(extra){
  return `<ul class="plist">${players().sort((a,b)=>a.joined-b.joined).map(p=>`<li class="${p.id===me.id?'me':''}"><span class="${p.on?'':'off'}"><span class="dot" style="${p.on?'':'background:#bbb'}"></span>${esc(p.name)}${p.id===S.host?' · מארח':''}</span>${extra?extra(p):''}</li>`).join('')}</ul>`;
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
    ${isHost() ? `<button class="btn y" id="go" ${players().length<1?'disabled':''}>התחל משחק</button><p class="hint">אפשר להתחיל גם לבד כדי לנסות.</p>` : `<p class="hint">מחכים שהמארח יתחיל…</p>`}
  </div>`;
  $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('הקישור הועתק'); } catch { $('#lnk').select(); toast('סמן והעתק ידנית'); } };
  if (isHost()){
    app().querySelectorAll('.opt').forEach(b=>b.onclick=()=>act('set',{set:{[b.dataset.k]:+b.dataset.v}}));
    $('#go').onclick = () => act('start');
  }
}
let timerT;
function drawRound(){
  const P = PROMPTS[S.pi];
  app().innerHTML = `
  <div class="card">
    <div class="rnd">סבב ${S.round+1} מתוך ${S.set.rounds}</div>
    <h1 class="prompt">${esc(P.q)}</h1>
    <div class="timer" id="tm"><i></i></div><div class="tnum" id="tn"></div>
    <form id="af" class="row" autocomplete="off"><input type="text" id="ai" maxlength="40" placeholder="כתוב תשובה ולחץ Enter" enterkeyhint="send" autocomplete="off" autocorrect="off" spellcheck="false"><button class="btn y" style="flex:0 0 auto;width:auto;margin:0;padding:0 18px">הוסף</button></form>
    <ul class="alist" id="al"></ul>
    <p class="hint">אם עוד מישהו כתב את אותה מילה, הניקוד מתחלק ומתעדכן כאן מיד.</p>
    <button class="btn ghost" id="dn">סיימתי</button>
  </div>
  <div class="card"><h3>מי כותב</h3><div id="pp"></div></div>`;
  $('#af').onsubmit = e => {
    e.preventDefault(); const inp=$('#ai'); const v=inp.value.trim(); inp.value=''; inp.focus();
    if (!v || left()<=0) return;
    const k = norm(v), m = match(S.pi, v);
    if (myAns.some(a => norm(a)===k || (m && match(S.pi,a)?.canon===m.canon))){ toast(m?`כבר כתבת ${m.canon}`:'כבר כתבת את זה'); return; }
    myAns.push(v); drawAnswers(); act('ans',{rk:S.rk, list:myAns});
  };
  $('#dn').onclick = () => { act('done',{rk:S.rk}); $('#dn').disabled=true; $('#dn').textContent='מחכים לשאר…'; };
  drawAnswers(); updRound();
  setTimeout(()=>$('#ai')?.focus(), 50);
  clearInterval(timerT); timerT = setInterval(tick, 250); tick();
}
const left = () => S ? Math.max(0, (S.endsAt - (Date.now()+clockOff))/1000) : 0;
function tick(){
  if (!S || S.phase!=='round'){ clearInterval(timerT); return; }
  const l = left(), tot = S.set.secs, el=$('#tm'); if(!el) return;
  el.firstChild.style.width = Math.min(100, l/tot*100) + '%';
  el.classList.toggle('low', l<10);
  $('#tn').textContent = l>0 ? Math.ceil(l) : 'נגמר הזמן!';
  if (l<=0){ $('#ai').disabled = true; }
}
function drawAnswers(){
  const al = $('#al'); if (!al || !S) return;
  al.innerHTML = myAns.map((a,i)=>{ const m=match(S.pi,a);
    const n = split[m?.canon]||1, P = m ? TIERS[m.tier].p : 0;
    return m ? `<li style="background:${TIERS[m.tier].c};color:#fff">${esc(m.canon)} · ${n>1?`<s style="opacity:.7">${P.toLocaleString('he-IL')}</s> ${Math.round(P/n).toLocaleString('he-IL')} <span class="jinx">ג'ינקס ×${n}</span>`:P.toLocaleString('he-IL')}<button data-i="${i}" aria-label="מחק" style="color:#fff">×</button></li>`
             : `<li class="no">${esc(a)} · לא ברשימה<button data-i="${i}" aria-label="מחק">×</button></li>`; }).join('');
  al.querySelectorAll('button').forEach(b=>b.onclick=()=>{ if(left()<=0) return; myAns.splice(+b.dataset.i,1); drawAnswers(); act('ans',{rk:S.rk,list:myAns}); });
}
function updRound(){
  const pp=$('#pp'); if(!pp) return;
  pp.innerHTML = plistHTML(p=>`<span class="mut">${p.done?'סיים ✓':p.n+' תשובות'}</span>`);
}
function drawReview(){
  const name = id => esc(S.players[id]?.name||'?');
  const host = isHost();
  const opts = r => [[-1,'לא מתקבל'],[1,'מוכר'],[3,'נדיר']].map(([t,l])=>`<button class="opt ${r.tier===t?'on':''}" data-k="${esc(r.k)}" data-t="${t}" ${host?'':'disabled'}>${l}</button>`).join('');
  app().innerHTML = `
  <div class="card"><h2>תשובות שלא במאגר</h2>
  <p class="mut">${host?'תחליט אם כל תשובה נכונה, ואם כן, כמה היא נדירה.':'המארח בודק אותן עכשיו…'}</p>
  <ul class="res rev">${S.review.map(r=>`<li><div><div class="w">${esc(r.w)}</div><div class="who">${r.by.map(name).join(', ')}</div></div><div class="opts">${opts(r)}</div></li>`).join('')}</ul>
  ${host?'<button class="btn y" id="ok">סיימתי לבדוק, תראה תוצאות</button>':''}</div>`;
  if (host){
    app().querySelectorAll('.opt').forEach(b=>b.onclick=()=>act('rule',{k:b.dataset.k,tier:+b.dataset.t}));
    $('#ok').onclick = () => act('reviewed');
  }
}
function boardHTML(withGain){
  return `<ol class="board">${players().sort((a,b)=>b.score-a.score).map(p=>`<li class="${p.id===me.id?'me':''}"><span class="n">${esc(p.name)}</span>${withGain&&p.gain?`<span class="g">+${p.gain.toLocaleString('he-IL')}</span>`:''}<span class="s">${p.score.toLocaleString('he-IL')}</span></li>`).join('')}</ol>`;
}
function drawReveal(){
  const R = S.results, name = id => esc(S.players[id]?.name||'?'), last = S.round+1>=S.set.rounds;
  app().innerHTML = `
  <div class="card"><div class="rnd">סבב ${S.round+1} · ${esc(PROMPTS[S.pi].q)}</div><h2 style="text-align:center;margin:4px 0 12px">התשובות</h2>
  ${R.items.length ? `<ul class="res">${R.items.map(it=>`<li style="--c:${TIERS[it.tier].c}"><div class="h"><span class="w">${esc(it.w)}${it.by.length>1?'<span class="jinx">ג\'ינקס ×'+it.by.length+'</span>':''}${it.top?'<span class="top1">הכי שווה +500</span>':''}</span><span class="p">${it.pts.toLocaleString('he-IL')}</span></div><div class="who">${TIERS[it.tier].n} · ${it.by.map(name).join(', ')}</div></li>`).join('')}</ul>` : '<p class="mut">אף אחד לא כתב תשובה שהתקבלה.</p>'}
  </div>
  <div class="card"><h3>טבלה</h3>${boardHTML(true)}
  ${isHost()?`<button class="btn y" id="nx">${last?'לתוצאות הסופיות':'לסבב הבא'}</button>`:'<p class="hint">מחכים למארח…</p>'}</div>`;
  if (isHost()) $('#nx').onclick = () => act('next');
}
function drawFinal(){
  const ps = players().sort((a,b)=>b.score-a.score), w = ps[0];
  const winners = ps.filter(p=>p.score===w.score);
  app().innerHTML = `
  <div class="card" style="text-align:center"><div class="mut">המנצח${winners.length>1?'ים':''}</div><h1 class="win">${winners.map(p=>esc(p.name)).join(' ו')}</h1><div class="tnum">${w.score.toLocaleString('he-IL')} נקודות</div></div>
  <div class="card"><h3>טבלה סופית</h3>${boardHTML(false)}
  ${isHost()?'<button class="btn y" id="ag">עוד משחק עם אותם שחקנים</button>':'<p class="hint">המארח יכול לפתוח משחק נוסף.</p>'}</div>`;
  if (isHost()) $('#ag').onclick = () => act('again');
}

// ---------- התחלה ----------
window.__chips = { norm, match, PROMPTS };
showHome();
}
