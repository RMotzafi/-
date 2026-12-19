// פיקסל ארט מקורי של ציפס: חיות, קופסאות ציפס, מטגנת ורקע עיר בלילה. הכל מצויר בקוד.
(function(){
const K='#1a1423';
function canvasFrom(grid, pal){
  const h=grid.length, w=grid[0].length, c=document.createElement('canvas'); c.width=w; c.height=h;
  const x=c.getContext('2d');
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const ch=grid[j][i]; if(ch==='.'||!pal[ch]) continue; x.fillStyle=pal[ch]; x.fillRect(i,j,1,1); }
  return c;
}
// ---------- חיות ----------
const N=18;
function blank(){ return Array.from({length:N},()=>Array(N).fill('.')); }
const FACE={4:[4,13],5:[3,14],6:[2,15],7:[2,15],8:[2,15],9:[2,15],10:[2,15],11:[2,15],12:[3,14],13:[4,13],14:[6,11]};
function face(g){ for(const r in FACE){ const [a,b]=FACE[r]; for(let i=a;i<=b;i++) g[r][i]='F'; } }
function put(g,pts,ch){ for(const [i,j] of pts) if(g[j]&&g[j][i]!==undefined) g[j][i]=ch; }
function rect(g,i0,j0,i1,j1,ch){ for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++) g[j][i]=ch; }
function outline(g){
  const o=g.map(r=>r.slice());
  for(let j=0;j<N;j++) for(let i=0;i<N;i++) if(g[j][i]==='.'){
    const n=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>g[j+b]&&g[j+b][i+a]&&g[j+b][i+a]!=='.'&&g[j+b][i+a]!=='K');
    if(n) o[j][i]='K';
  }
  return o;
}
const EARS={
  pointy:g=>{ put(g,[[3,1],[3,2],[4,2],[3,3],[4,3],[5,3],[14,1],[14,2],[13,2],[14,3],[13,3],[12,3]],'F'); put(g,[[4,3],[13,3],[4,2],[13,2]],'I'); },
  round:g=>{ rect(g,2,1,5,4,'F'); rect(g,12,1,15,4,'F'); rect(g,3,2,4,3,'I'); rect(g,13,2,14,3,'I'); g[1][2]=g[1][5]=g[1][12]=g[1][15]='.'; },
  long:g=>{ rect(g,4,0,6,4,'F'); rect(g,11,0,13,4,'F'); rect(g,5,1,5,3,'I'); rect(g,12,1,12,3,'I'); g[0][4]=g[0][6]=g[0][11]=g[0][13]='.'; },
  floppy:g=>{ rect(g,1,4,3,10,'E'); rect(g,14,4,16,10,'E'); g[10][1]=g[10][16]='.'; },
  tufts:g=>{ put(g,[[3,2],[4,3],[3,3],[14,2],[13,3],[14,3]],'F'); },
  bumps:g=>{ rect(g,3,2,7,5,'F'); rect(g,10,2,14,5,'F'); g[2][3]=g[2][7]=g[2][10]=g[2][14]='.'; },
  spikes:g=>{ for(let i=2;i<=15;i+=2){ g[3][i]='S'; g[2][i]= i>3&&i<14?'S':'.'; } rect(g,1,5,1,11,'S'); rect(g,16,5,16,11,'S'); for(let j=4;j<=6;j++){ g[j][2]='S'; g[j][15]='S'; } },
  none:g=>{}
};
function eyes(g,y,big){
  if(big){ rect(g,4,y-1,6,y+1,'W'); rect(g,11,y-1,13,y+1,'W'); rect(g,5,y,6,y+1,'K'); rect(g,11,y,12,y+1,'K'); return; }
  rect(g,5,y,6,y+1,'K'); rect(g,11,y,12,y+1,'K'); g[y][5]='W'; g[y][11]='W';
}
const A=[
  {id:'cat',n:'חתולה',ears:'pointy',p:{F:'#f2994a',I:'#ffb3c7',M:'#ffe2c4',N:'#ff6f91'},fx:g=>{ put(g,[[2,8],[3,8],[14,8],[15,8]],'D'); }},
  {id:'dog',n:'כלב',ears:'floppy',p:{F:'#e8c99a',E:'#8a5a3b',M:'#fff3e0',N:'#3b2a2a'}},
  {id:'fox',n:'שועל',ears:'pointy',p:{F:'#ef6c2f',I:'#2b1c1c',M:'#fff7ee',N:'#1a1423'},fx:g=>{ rect(g,2,10,6,13,'M'); rect(g,11,10,15,13,'M'); }},
  {id:'frog',n:'צפרדע',ears:'bumps',big:true,ey:4,p:{F:'#5cc95c',M:'#a8ef8c',N:'#2f7d32'},fx:g=>{ rect(g,6,11,11,11,'N'); g[10][5]='N'; g[10][12]='N'; }, nomuzzle:true},
  {id:'raccoon',n:'דביבון',ears:'round',p:{F:'#9aa0ab',I:'#5b5f68',M:'#f1f1f4',N:'#1a1423',X:'#3a3d46'},fx:g=>{ rect(g,2,7,15,9,'X'); rect(g,7,5,10,6,'M'); }},
  {id:'owl',n:'ינשופה',ears:'tufts',big:true,p:{F:'#8b6b4a',M:'#d9b98c',N:'#f5a623',I:'#8b6b4a'},fx:g=>{ rect(g,3,6,7,10,'M'); rect(g,10,6,14,10,'M'); put(g,[[8,10],[9,10],[8,11],[9,11],[8,12]],'N'); }, nomuzzle:true},
  {id:'hedgehog',n:'קיפוד',ears:'spikes',p:{F:'#f0d2a8',S:'#6b4a33',M:'#fff1dc',N:'#1a1423'}},
  {id:'bunny',n:'ארנבת',ears:'long',p:{F:'#f4f1f6',I:'#ffb3c7',M:'#ffffff',N:'#ff7fa5'},fx:g=>{ put(g,[[3,11],[14,11]],'I'); }},
  {id:'panda',n:'פנדה',ears:'round',p:{F:'#f7f7f7',I:'#1a1423',M:'#ffffff',N:'#1a1423',X:'#2a2430'},fx:g=>{ rect(g,1,1,5,4,'X'); rect(g,12,1,16,4,'X'); rect(g,4,7,7,10,'X'); rect(g,10,7,13,10,'X'); }},
  {id:'pig',n:'חזירה',ears:'pointy',p:{F:'#ffb0c4',I:'#ff7fa5',M:'#ffb0c4',N:'#e0607f',Q:'#ff8fb0'},fx:g=>{ rect(g,6,10,11,12,'Q'); g[11][7]='N'; g[11][10]='N'; }, nomuzzle:true, nonose:true},
  {id:'bear',n:'דוב',ears:'round',p:{F:'#8a5a3b',I:'#c48b63',M:'#d9a77f',N:'#1a1423'}},
  {id:'penguin',n:'פינגווין',ears:'none',p:{F:'#3d5a8c',M:'#ffffff',N:'#ffa630'},fx:g=>{ rect(g,4,6,13,13,'M'); g[6][4]=g[6][13]='F'; put(g,[[8,10],[9,10],[8,11],[9,11]],'N'); }, nomuzzle:true, nonose:true},
];
function animalGrid(a){
  const g=blank(); face(g); EARS[a.ears](g);
  if(!a.nomuzzle){ rect(g,6,10,11,13,'M'); g[13][6]=g[13][11]='F'; }
  a.fx&&a.fx(g);
  eyes(g,a.ey||8,a.big);
  if(!a.nonose&&a.id!=='frog'&&a.id!=='owl'&&a.id!=='penguin'){ rect(g,8,10,9,10,'N'); g[11][8]='N'; g[11][9]='N'; g[12][7]='K'; g[12][10]='K'; }
  // לחיים ורודות
  if(a.id!=='frog'&&a.id!=='penguin'&&a.id!=='owl'){ g[11][4]=g[11][13]='C'; }
  return outline(g);
}
const cache={};
function animal(i){
  i=((i|0)%A.length+A.length)%A.length;
  if(!cache['a'+i]){ const a=A[i]; cache['a'+i]=canvasFrom(animalGrid(a),{K, W:'#ffffff', C:'#ff8fa8', D:'#c46a2a', ...a.p}).toDataURL(); }
  return cache['a'+i];
}
// ---------- קופסת ציפס לכל דרגה ----------
const FRY=[
  {box:'#8a8f98',fry:'#ffe27a',edge:'#e0b84a'},
  {box:'#3aa0ff',fry:'#ffe27a',edge:'#e0b84a'},
  {box:'#22c55e',fry:'#ffd65a',edge:'#d9a531'},
  {box:'#f59e0b',fry:'#ff9a3c',edge:'#d06a1a'},
  {box:'#ef2bd1',fry:'#ffd700',edge:'#fff7a8',spark:true},
];
function fries(t){
  if(cache['f'+t]) return cache['f'+t];
  const f=FRY[t], g=Array.from({length:14},()=>Array(14).fill('.'));
  const sticks=[[3,2],[5,0],[7,1],[9,0],[10,3],[6,3],[8,3],[4,4]];
  for(const [i,top] of sticks) for(let j=top;j<=6;j++){ g[j][i]= j===top?'E':'Y'; }
  for(let j=5;j<=12;j++){ const a=2+Math.floor((j-5)/4), b=11-Math.floor((j-5)/4); for(let i=a;i<=b;i++) g[j][i]= j===5?'K':(i===a||i===b?'K':'B'); }
  for(let i=3;i<=10;i++) g[12][i]='K';
  g[8][5]=g[8][6]=g[8][7]=g[8][8]='L'; g[9][6]=g[9][7]='L';
  if(f.spark){ g[0][1]='S'; g[1][0]=g[1][2]='S'; g[2][1]='S'; g[3][12]='S'; g[2][13]='S'; }
  const out=[]; for(const r of g) out.push(r.join(''));
  // מסגרת שחורה מסביב למקלות
  const gg=out.map(r=>r.split(''));
  for(let j=0;j<14;j++) for(let i=0;i<14;i++) if(out[j][i]==='.'){ if([[1,0],[-1,0],[0,-1]].some(([a,b])=>out[j+b]&&'YE'.includes(out[j+b][i+a]||'.'))) gg[j][i]='K'; }
  return cache['f'+t]=canvasFrom(gg.map(r=>r.join('')),{K,Y:f.fry,E:f.edge,B:f.box,L:'rgba(255,255,255,.55)',S:'#fffbe0'}).toDataURL();
}
// ---------- מטגנת ----------
function fryer(){
  if(cache.fr) return cache.fr;
  const W=40,H=34,c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
  const R=(i,j,w,h,col)=>{x.fillStyle=col;x.fillRect(i,j,w,h);};
  // ידית הסל
  R(26,2,3,12,K); R(27,3,1,10,'#4a4458'); R(24,1,9,3,K); R(25,2,7,1,'#e8423a');
  // גוף
  R(3,12,34,20,K); R(4,13,32,18,'#b9c2d0'); R(4,13,32,2,'#e4e9f1'); R(4,28,32,3,'#7d8697');
  R(6,22,6,4,K); R(7,23,4,2,'#ff5a4f'); R(28,22,4,4,K); R(29,23,2,2,'#5cff7a');
  // שמן וסל
  R(5,10,30,4,K); R(6,11,28,2,'#f2b632');
  R(9,6,18,6,K); R(10,7,16,4,'#6b6f7c');
  for(let i=10;i<26;i+=2) R(i,7,1,4,'#9aa0ab');
  const fy=[[11,3],[13,1],[15,4],[17,2],[19,3],[21,1],[23,4]];
  for(const [i,t] of fy){ R(i,t-1,2,9-t,K); R(i,t,1,8-t,'#ffe27a'); R(i+1,t,1,8-t,'#e0b84a'); }
  // רגליים
  R(6,32,4,2,K); R(30,32,4,2,K);
  return cache.fr=c.toDataURL();
}
// ---------- רקע: עיר בלילה ----------
function city(){
  if(cache.city) return cache.city;
  const W=240,H=120,c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
  let s=7; const rnd=()=> (s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<70;i++){ x.fillStyle= rnd()<.2?'#fff6c8':'#b9b3ff'; x.globalAlpha=.5+rnd()*.5; x.fillRect(Math.floor(rnd()*W),Math.floor(rnd()*70),1,1); }
  x.globalAlpha=1;
  // ירח
  x.fillStyle='#fff3c4'; x.fillRect(196,12,10,10); x.fillRect(195,14,12,6); x.fillRect(198,11,6,12); x.fillStyle='#1d1838'; x.fillRect(200,12,7,8); x.fillRect(199,14,8,5);
  const layer=(col,win,minH,maxH,y0)=>{ let i=-4; while(i<W){ const w=10+Math.floor(rnd()*16), h=minH+Math.floor(rnd()*(maxH-minH)); x.fillStyle=col; x.fillRect(i,H-h-y0,w,h+y0);
      if(win) for(let wy=H-h+4-y0; wy<H-8; wy+=5) for(let wx=i+2; wx<i+w-2; wx+=4) if(rnd()<.35){ x.fillStyle= rnd()<.8?'#ffd36b':'#ff8fd0'; x.fillRect(wx,wy,2,2); }
      if(rnd()<.25){ x.fillStyle=col; x.fillRect(i+Math.floor(w/2),H-h-y0-6,1,6); }
      i+=w+Math.floor(rnd()*3); } };
  layer('#241d45',false,40,80,0); layer('#17122e',true,20,55,0);
  return cache.city=c.toDataURL();
}
window.ART={animal, animals:A.map((a,i)=>({i,n:a.n})), count:A.length, fries, fryer, city};
})();
