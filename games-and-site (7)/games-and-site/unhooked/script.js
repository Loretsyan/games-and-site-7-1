(() => {
'use strict';
const D2R = Math.PI/180, TAU = Math.PI*2;
const S = 2.5;                // hex spacing between piece centres
const TUBE = 0.12;            // tube radius
const GAP_HALF = 29*D2R;      // half-width of a ring's opening
const RELEASE = 16*D2R;       // correct approach frees the small ring; wrong way stays blocked
const RING_R = 1.0, SHAPE_R = 0.86;
const BLOCK = 20*D2R;         // a ring's leftover stub can't come closer than this (angle) to a sleeve still hooked on that ring
const PALETTE = ['#FF4D6D','#2EC4B6','#FF9F1C','#7B61FF','#3A86FF','#7DC62B','#F15BB5','#00B4E6','#11C98B','#FFC300','#E8590C','#9B5DE5'];
const COST = {hint:25, hammer:60};

/* ---------- helpers ---------- */
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const wrap2 = a => { a %= TAU; return a < 0 ? a + TAU : a; };
const easeOut = k => 1 - Math.pow(1-k, 3);
const easeInOut = k => k<.5 ? 4*k*k*k : 1 - Math.pow(-2*k+2,3)/2;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch(e){} };
const $ = id => document.getElementById(id);

/* ---------- persistence (best effort) ---------- */
const SAVE_KEY = 'unhooked.v1';
let save = {unlocked:1, stars:{}, coins:150, muted:false};
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) save = Object.assign(save, s); } catch(e){}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch(e){} };

/* ---------- sound ---------- */
const SND = {
  ctx:null,
  init(){ if(!this.ctx){ try{ this.ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
          if(this.ctx && this.ctx.state==='suspended') this.ctx.resume(); },
  tone(f,dur,type='sine',vol=.2,f2,delay=0){
    if(save.muted||!this.ctx) return; const c=this.ctx,t=c.currentTime+delay;
    const o=c.createOscillator(),g=c.createGain(); o.type=type; o.frequency.setValueAtTime(f,t);
    if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t+dur+.02); },
  noise(dur,vol=.2,freq=2000,delay=0){
    if(save.muted||!this.ctx) return; const c=this.ctx,t=c.currentTime+delay;
    const b=c.createBuffer(1,Math.max(1,c.sampleRate*dur|0),c.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    const s=c.createBufferSource(); s.buffer=b; const f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq; f.Q.value=.9;
    const g=c.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(f).connect(g).connect(c.destination); s.start(t); },
  tick(){ this.tone(2600,.022,'triangle',.045); this.noise(.015,.05,5000); },
  pop(){ this.tone(480,.09,'sine',.28,1150); this.noise(.04,.14,3500); },
  fly(){ this.tone(780,.16,'sine',.14,1560); this.tone(1170,.22,'sine',.1,2340,.07); this.noise(.22,.06,1800); },
  lock(){ this.tone(170,.14,'square',.05,120); this.noise(.05,.1,900); },
  smash(){ this.noise(.3,.45,700); this.tone(110,.25,'sine',.45,40); this.noise(.12,.25,4000,.03); },
  win(){ [523,659,784,1047].forEach((f,i)=>this.tone(f,.28,'triangle',.16,null,i*.11)); this.tone(1568,.5,'sine',.08,null,.46); },
  nope(){ this.tone(240,.12,'triangle',.12,180); }
};

/* ---------- three.js scene ---------- */
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, .1, 200);

// soft studio environment for glossy plastic reflections
(() => {
  const pm = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20,32,16), new THREE.MeshBasicMaterial({side:THREE.BackSide, vertexColors:true}));
  const pos = sky.geometry.attributes.position, cols = [];
  for (let i=0;i<pos.count;i++){ const y=pos.getY(i)/20; const c=new THREE.Color().setHSL(.58,.25,.45+.4*y); cols.push(c.r,c.g,c.b); }
  sky.geometry.setAttribute('color', new THREE.Float32BufferAttribute(cols,3)); env.add(sky);
  const lamp = (x,y,z,s,i)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s), new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i)})); m.position.set(x,y,z); m.lookAt(0,0,0); env.add(m); };
  lamp(6,9,8,7,3.2); lamp(-10,3,4,5,1.6); lamp(0,-8,6,9,.9);
  scene.environment = pm.fromScene(env, .03).texture;
})();
scene.add(new THREE.HemisphereLight(0xffffff, 0xf2d9c4, .55));
const sun = new THREE.DirectionalLight(0xffffff, 1.15); sun.position.set(4,7,11);
sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:40}); sun.shadow.radius = 6; sun.shadow.bias = -.0008;
scene.add(sun);
const shadowMat = new THREE.ShadowMaterial({opacity:.12});
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(80,80), shadowMat);
backdrop.position.z = -2.2; backdrop.receiveShadow = true; scene.add(backdrop);
const structure = new THREE.Group(); scene.add(structure);
const fx = new THREE.Group(); scene.add(fx);
function syncTheme(){
  const dark = getComputedStyle(document.documentElement).getPropertyValue('--shadow-a').trim();
  shadowMat.opacity = parseFloat(dark)||.12;
}

/* ---------- shape outlines (unit size, closed loops) ---------- */
function normalize(pts){
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; pts.forEach(p=>{x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)});
  const cx=(x0+x1)/2, cy=(y0+y1)/2; let m=0; pts.forEach(p=>{p.x-=cx;p.y-=cy;m=Math.max(m,Math.hypot(p.x,p.y))});
  pts.forEach(p=>{p.x/=m;p.y/=m}); return pts;
}
function roundedPoly(verts, c, steps=7){
  const out=[]; const n=verts.length;
  for(let i=0;i<n;i++){
    const p=verts[(i-1+n)%n], v=verts[i], q=verts[(i+1)%n];
    const a=v.clone().lerp(p,c), b=v.clone().lerp(q,c);
    for(let s=0;s<=steps;s++){ const t=s/steps; const u=1-t;
      out.push(new THREE.Vector3(u*u*a.x+2*u*t*v.x+t*t*b.x, u*u*a.y+2*u*t*v.y+t*t*b.y, 0)); }
  }
  return out;
}
const SHAPES = {
  O(){ const p=[]; for(let i=0;i<120;i++){const t=i/120*TAU; p.push(new THREE.Vector3(Math.cos(t),Math.sin(t),0));} return p; },
  heart(){ const p=[]; for(let i=0;i<160;i++){const t=i/160*TAU;
    p.push(new THREE.Vector3(16*Math.pow(Math.sin(t),3), 13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t),0));} return normalize(p).map(v=>v.multiplyScalar(1.08)); },
  spade(){ return SHAPES.heart().map(v=>new THREE.Vector3(v.x,-v.y,0)).reverse(); },
  club(){ const p=[]; for(let i=0;i<180;i++){const t=i/180*TAU; const r=.7+.3*Math.cos(3*(t-Math.PI/2)); p.push(new THREE.Vector3(r*Math.cos(t),r*Math.sin(t),0));} return normalize(p).map(v=>v.multiplyScalar(1.05)); },
  oct(){ const v=[]; for(let i=0;i<8;i++){const t=i/8*TAU+Math.PI/8; v.push(new THREE.Vector3(Math.cos(t),Math.sin(t),0));} return roundedPoly(v,.16); },
  star(){ const v=[]; for(let i=0;i<10;i++){const t=Math.PI/2+i/10*TAU, r=i%2?.52:1.1; v.push(new THREE.Vector3(r*Math.cos(t),r*Math.sin(t),0));} return roundedPoly(v,.14,6); },
  hex(){ const v=[]; for(let i=0;i<6;i++){const t=i/6*TAU; v.push(new THREE.Vector3(Math.cos(t),Math.sin(t),0));} return roundedPoly(v,.2); }
};
const CLOSED_TYPES = ['O','heart','oct','club','spade','star','hex','O'];

class PolyCurve extends THREE.Curve {
  constructor(pts, closed){ super(); this.pts = closed ? pts.concat([pts[0]]) : pts; this.cum=[0];
    for(let i=1;i<this.pts.length;i++) this.cum.push(this.cum[i-1]+this.pts[i].distanceTo(this.pts[i-1])); this.len=this.cum[this.cum.length-1]; }
  getPoint(t, target = new THREE.Vector3()){
    const L=t*this.len; let lo=0,hi=this.cum.length-1;
    while(hi-lo>1){const m=(lo+hi)>>1; if(this.cum[m]<L) lo=m; else hi=m;}
    const seg=this.cum[hi]-this.cum[lo]||1, k=(L-this.cum[lo])/seg;
    return target.copy(this.pts[lo]).lerp(this.pts[hi],k);
  }
}

/* ---------- levels ---------- */
const hexXY = (c,r) => [(c + (r&1)*.5)*S, -r*S*.8660254];
const HAND = [
  { cells:[[0,0,'C'],[1,0,'heart']], links:[[0,1]],
    tip:'Spin the ring fully either way. When a small ring is still hooked on another, it rattles and won’t turn until freed.' },
  { cells:[[0,0,'C'],[0,1,'C'],[1,1,'O']], links:[[0,1],[1,2]],
    tip:'A ring that is hooked onto another ring can’t turn. Free it first. Drag a free ring to turn it by hand.' },
  { cells:[[1,0,'C'],[0,1,'C'],[1,1,'C'],[0,2,'O'],[1,2,'star'],[2,1,'heart']], links:[[0,1],[0,2],[1,3],[1,4],[2,4],[2,5]],
    tip:'The star hangs from two rings, so both must let go. Drag empty space to tilt the puzzle in 3D.' }
];

function genLevel(n){
  const count = Math.min(4 + Math.floor(n/2), 15);
  for(let attempt=0; attempt<600; attempt++){
    const rng = mulberry32(n*7919 + attempt*104729 + 11);
    const cells=[[1,0]], key=(c,r)=>c+','+r, used=new Set([key(1,0)]);
    const maxRows = Math.ceil(count/2.4)+1;
    let guard=0;
    while(cells.length<count && guard++<500){
      const [c,r]=cells[Math.floor(rng()*cells.length)];
      const odd=r&1, nb=[[c-1,r],[c+1,r],[c-1+odd,r-1],[c+odd,r-1],[c-1+odd,r+1],[c+odd,r+1]];
      const [nc,nr]=nb[Math.floor(rng()*6)];
      if(nc<0||nc>2||nr<0||nr>=maxRows||used.has(key(nc,nr))) continue;
      used.add(key(nc,nr)); cells.push([nc,nr]);
    }
    if(cells.length<count) continue;
    let ringCount=0;
    const spec = cells.map(([c,r])=>{ const ring = rng()<.56; if(ring) ringCount++;
      return [c,r, ring?'C':CLOSED_TYPES[Math.floor(rng()*CLOSED_TYPES.length)]]; });
    if(ringCount<2) continue;
    const xy = spec.map(([c,r])=>hexXY(c,r));
    const nbrs = i => spec.map((_,j)=>j).filter(j=>j!==i && Math.hypot(xy[i][0]-xy[j][0],xy[i][1]-xy[j][1])<S*1.05);
    const rank = spec.map((_,i)=>i); for(let i=rank.length-1;i>0;i--){const j=Math.floor(rng()*(i+1)); [rank[i],rank[j]]=[rank[j],rank[i]];}
    const links=[]; let ok=true;
    for(let i=0;i<spec.length;i++){
      const cand = nbrs(i).filter(j=>spec[j][2]==='C' && rank[j]<rank[i]);
      const isRing = spec[i][2]==='C';
      if(!cand.length){ if(!isRing){ok=false;break;} continue; }
      if(isRing && rng()<.12) continue;           // occasional free root ring
      const want = (rng()<(isRing?.22:.38)) ? 2 : 1;
      for(let k=0;k<Math.min(want,cand.length);k++){ const pick=cand.splice(Math.floor(rng()*cand.length),1)[0]; links.push([pick,i]); }
    }
    if(!ok) continue;
    if(spec.some((_,i)=>!links.some(l=>l[0]===i||l[1]===i))) continue;
    const lvl = {cells:spec, links};
    if(!layoutOK(lvl)) continue;
    return lvl;
  }
  return HAND[2];
}
// Can a ring with these gap/hold/stub angles still free every sleeve hooked on it, now that its own stub can't pass through a sleeve?
// (all sleeves turn together relative to the stub, so the stub fences in the whole group)
function ringFeasible(gap, holds, stubs){
  if(!holds.length || !stubs.length) return true;
  const BLK=BLOCK+3*D2R, REL=RELEASE-2*D2R, st=D2R;
  const clr=(left,t)=>{ let m=Infinity; for(const s of stubs) for(const h of left) m=Math.min(m,Math.abs(wrap(s+t-h))); return m; };
  const dfs=(th,left)=>{
    if(!left.length) return true;
    for(const sign of [1,-1]){
      let t=th, hit=null;
      for(let a=0;a<TAU;a+=st){
        const nx=t+sign*st, c1=clr(left,nx);
        if(c1<BLK && c1<clr(left,t)-1e-9) break;
        t=nx;
        const rel=left.filter(h=>Math.abs(wrap(h-(gap+t)))<REL);
        if(rel.length){ hit=rel; break; }
      }
      if(hit && dfs(t,left.filter(h=>!hit.includes(h)))) return true;
    }
    return false;
  };
  return dfs(0,holds);
}
function chooseGap(level, i, rng){
  const [c,r]=level.cells[i], [x,y]=hexXY(c,r);
  const holds=[], stubs=[], ang=[];
  level.links.forEach(([h,k])=>{ if(h===i||k===i){ const o=level.cells[h===i?k:h], [ox,oy]=hexXY(o[0],o[1]); const a=wrap2(Math.atan2(oy-y,ox-x)); ang.push(a); (h===i?holds:stubs).push(a); }});
  if(!ang.length) return rng()*TAU;
  ang.sort((a,b)=>a-b);
  const need = 2*(GAP_HALF+15*D2R);
  const arcs=[];
  for(let j=0;j<ang.length;j++){ const a=ang[j], b= j+1<ang.length ? ang[j+1] : ang[0]+TAU; arcs.push({a,b,w:b-a}); }
  const big=arcs.slice().sort((p,q)=>q.w-p.w)[0];
  if(big.w<need) return null;
  // original choice: middle of the widest arc, nudged randomly
  const slack=(big.w-need)/2;
  const g0 = big.a + big.w/2 + (rng()*2-1)*slack*.7;
  if(ringFeasible(g0, holds, stubs)) return g0;
  // otherwise search the other positions (widest arcs first, centre outwards) for a gap that keeps the ring solvable
  for(const arc of arcs.slice().sort((p,q)=>q.w-p.w)){
    if(arc.w<need) continue;
    const half=(arc.w-need)/2;
    for(let o=0;o<=half+1e-9;o+=2*D2R){
      for(const sgn of (o?[1,-1]:[1])){
        const g=arc.a+arc.w/2+sgn*o;
        if(ringFeasible(g, holds, stubs)) return g;
      }
    }
  }
  return null;
}
function layoutOK(level){
  const rng=mulberry32(5);
  for(let i=0;i<level.cells.length;i++){ if(level.cells[i][2]==='C' && chooseGap(level,i,rng)===null) return false; }
  return true;
}
function levelSpec(n){ return n<=HAND.length ? HAND[n-1] : genLevel(n); }

/* ---------- game state ---------- */
let G = null;          // current level runtime
let tweens = [];
function tween(dur, fn, done, ease=easeOut){ const t={t:0,dur,fn,done,ease,dead:false}; tweens.push(t); return t; }

function clearStructure(){
  tweens.length = 0;
  while(structure.children.length){ const o=structure.children.pop(); o.traverse(m=>{ if(m.geometry) m.geometry.dispose(); }); }
  while(fx.children.length) fx.remove(fx.children[0]);
  document.querySelectorAll('.pop,.hint-arrow').forEach(e=>e.remove());
}

const geoCap = new THREE.SphereGeometry(TUBE*1.12, 16, 12);
const geoStem = new THREE.CylinderGeometry(TUBE*.78, TUBE*.78, 1, 14);
const geoSleeve = new THREE.CylinderGeometry(TUBE*1.9, TUBE*1.9, .38, 20);
geoStem.rotateZ(-Math.PI/2); // axis along +X

function loadLevel(n){
  clearStructure();
  const spec = levelSpec(n);
  const rng = mulberry32(n*31+7);
  const colorShift = (n*5)%PALETTE.length;
  const pieces = spec.cells.map(([c,r,type],i)=>{
    const [x,y]=hexXY(c,r);
    return {id:i, type, ring:type==='C', x, y, r: type==='C'?RING_R:SHAPE_R, theta:0, gap:0, removed:false, stems:[], holds:[]};
  });
  // colours: avoid matching linked neighbours
  pieces.forEach((p,i)=>{
    const taken = new Set(spec.links.filter(l=>l[0]===i||l[1]===i).map(l=>pieces[l[0]===i?l[1]:l[0]].color).filter(Boolean));
    let k=(colorShift+i*7)%PALETTE.length; for(let s=0;s<PALETTE.length && taken.has(PALETTE[k]);s++) k=(k+1)%PALETTE.length;
    p.color = PALETTE[k];
  });
  pieces.forEach((p,i)=>{ if(p.ring) p.gap = chooseGap(spec,i,rng) ?? 0; });
  // centre
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; pieces.forEach(p=>{x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)});
  const cx=(x0+x1)/2, cy=(y0+y1)/2; pieces.forEach(p=>{p.x-=cx;p.y-=cy;});
  G = {n, pieces, links:[], moves:0, assists:0, undo:[], busy:null, won:false, bw:x1-x0+2.6, bh:y1-y0+2.6};
  pieces.forEach(buildPiece);
  spec.links.forEach(([h,k])=>buildLink(pieces[h], pieces[k]));
  G.par = pieces.filter(p=>p.ring && p.holds.length).length + Math.floor(G.links.length/4);
  fitCamera();
  // intro swoop
  structure.rotation.set(-.55,.7,0);
  tween(1.1,k=>{ structure.rotation.x=-.55+(.55-.14)*k; structure.rotation.y=.7-(.7-.16)*k; }, null, easeInOut);
  orbit.vx=orbit.vy=0;
  $('lvTitle').textContent='Level '+n;
  const tipEl=$('tip'); if(spec.tip){ tipEl.textContent=spec.tip; tipEl.hidden=false; tipEl.style.opacity=1; } else tipEl.hidden=true;
  setHammer(false);
  updateHud();
}

function makeMat(color){
  return new THREE.MeshPhysicalMaterial({color:new THREE.Color(color).convertSRGBToLinear(), roughness:.32, metalness:0, clearcoat:1, clearcoatRoughness:.14, envMapIntensity:.9});
}
function addMesh(parent, geo, mat, pid){ const m=new THREE.Mesh(geo,mat); m.castShadow=true; m.userData.pid=pid; parent.add(m); return m; }

function buildPiece(p){
  p.group = new THREE.Group(); p.group.position.set(p.x,p.y,0); structure.add(p.group);
  p.spin = new THREE.Group(); p.group.add(p.spin);
  p.mat = makeMat(p.color);
  if(p.ring){
    const pts=[]; const N=110;
    for(let i=0;i<=N;i++){ const t=p.gap+GAP_HALF+(TAU-2*GAP_HALF)*i/N; pts.push(new THREE.Vector3(Math.cos(t)*p.r,Math.sin(t)*p.r,0)); }
    addMesh(p.spin, new THREE.TubeGeometry(new PolyCurve(pts,false), 140, TUBE, 16, false), p.mat, p.id);
    [pts[0], pts[N]].forEach(v=>{ const c=addMesh(p.spin, geoCap, p.mat, p.id); c.position.copy(v); });
    p.outline = SHAPES.O().map(v=>v.multiplyScalar(p.r));
  } else {
    const pts = SHAPES[p.type]().map(v=>v.multiplyScalar(p.r));
    p.outline = pts;
    addMesh(p.spin, new THREE.TubeGeometry(new PolyCurve(pts,true), 220, TUBE, 16, true), p.mat, p.id);
  }
}

function buildLink(H, K){
  const phi = Math.atan2(K.y-H.y, K.x-H.x);
  const P = new THREE.Vector3(H.x+Math.cos(phi)*H.r, H.y+Math.sin(phi)*H.r, 0);
  const Pl = P.clone().sub(new THREE.Vector3(K.x,K.y,0));      // in K local frame (theta = 0)
  const dir = Pl.clone().normalize();
  let anchor = K.outline[0], best=-1e9;
  K.outline.forEach(v=>{ const d=v.dot(dir); if(d>best){best=d;anchor=v;} });
  const v = Pl.clone().sub(anchor); const L = v.length(); const ang = Math.atan2(v.y,v.x);
  const g = new THREE.Group(); g.position.copy(anchor); g.rotation.z = ang; K.spin.add(g);
  const cyl = addMesh(g, geoStem, K.mat, K.id); cyl.scale.y = 1; cyl.scale.x = L; cyl.position.x = L/2;
  const sleeve = addMesh(g, geoSleeve, K.mat, K.id);
  const tanAng = phi + Math.PI/2;
  sleeve.rotation.z = (tanAng - ang) - Math.PI/2; sleeve.position.x = L;
  const link = {holder:H, held:K, phi, stubA:Math.atan2(anchor.y,anchor.x), active:true, stem:{g,cyl,sleeve,L0:L}, tw:null};
  G.links.push(link); H.holds.push(link); K.stems.push(link);
}

function setStem(link, retracted, animate){
  const s=link.stem, from=s.cyl.scale.x, to=retracted?.24:s.L0;
  const fromS=s.sleeve.scale.y, toS=retracted?.42:1;
  const apply=k=>{ const L=from+(to-from)*k; s.cyl.scale.x=L; s.cyl.position.x=L/2; s.sleeve.position.x=L;
    const sc=fromS+(toS-fromS)*k; s.sleeve.scale.set(.82+.18*sc, sc, .82+.18*sc); };
  if(link.tw) link.tw.dead=true;
  if(animate) link.tw = tween(.28, apply, null, easeOut); else apply(1);
}

/* ---------- rules ---------- */
const isLocked = p => p.stems.some(l=>l.active);
const activeHolds = p => p.holds.filter(l=>l.active);

// smallest angle between a ring's leftover stub(s) and any sleeve still hooked on its rim, if the ring were turned to th
function stubClearance(p, th){
  let m=Infinity;
  for(const st of p.stems){ if(st.active) continue;
    for(const l of p.holds){ if(!l.active) continue; m=Math.min(m, Math.abs(wrap(st.stubA + th - l.phi))); } }
  return m;
}
// would turning p by d from its current angle push a stub into a sleeve? (moving away from an overlap is always allowed)
function stubBlocked(p, th, d){
  const nxt=stubClearance(p, th+d);
  return nxt<BLOCK && nxt<stubClearance(p, th)-1e-9;
}
function bump(p, dir=0){
  // Gentle "I'm stuck against it" signal: a small recoil opposite to the way you were turning,
  // plus a soft pulse on the sleeve that is blocking the ring's leftover stub.
  const now=performance.now();
  if(now-(p.lastBump||0)<260) return; p.lastBump=now;
  SND.lock(); vib(18);
  if(now-(p.lastPop||0)>900){ p.lastPop=now; popupAt(p.group,'Blocked',true); }
  if(p.shaking) return; p.shaking=true;
  const sgn = dir>=0 ? 1 : -1;
  const RECOIL = 3.5*D2R;                       // how far it springs back (degrees)
  // sleeves still hooked on this ring that are close to the stub
  const blockers = p.holds.filter(l=>l.active && stubClearance(p,p.theta) < BLOCK+8*D2R && Math.abs(wrap(l.phi - (p.stems.find(st=>!st.active)||{stubA:0}).stubA - p.theta)) < BLOCK+8*D2R);
  const pulse = (blockers.length ? blockers : p.holds.filter(l=>l.active)).map(l=>l.stem.sleeve);
  const base = pulse.map(m=>m.scale.clone());
  tween(.32, k=>{
    const env = (1-k)*(1-k);
    p.jit = -sgn*RECOIL*Math.sin(k*Math.PI*3)*env;   // spring back, then settle
    p.spin.rotation.z = p.theta + p.jit;
    const g = 1 + .22*Math.sin(k*Math.PI);           // sleeve swells slightly and relaxes
    pulse.forEach((m,i)=> m.scale.set(base[i].x*g, base[i].y, base[i].z*g));
  }, ()=>{
    p.jit=0; p.spin.rotation.z=p.theta; p.shaking=false;
    pulse.forEach((m,i)=> m.scale.copy(base[i]));
  }, k=>k);
}

function rotatePiece(p, delta){
  // held piece (still touching another ring) never spins
  if((p.removed && !p.flying) || isLocked(p)) return 0;
  const steps = Math.max(1, Math.ceil(Math.abs(delta)/(2*D2R)));
  const d = delta/steps;
  let applied = 0, blocked = false;
  for(let s=0;s<steps;s++){
    // the ring's own stub hits the sleeve hooked on its rim → it stops dead
    if(stubBlocked(p, p.theta, d)){ blocked = true; break; }
    p.theta += d; applied += d;
    p.tickAcc = (p.tickAcc||0) + Math.abs(d);
    if(p.tickAcc > 18*D2R){ p.tickAcc=0; SND.tick(); }
    const gw = p.gap + p.theta;
    // either direction: when gap lines up with the small ring, it slides off
    for(const l of p.holds){ if(l.active && Math.abs(wrap(l.phi - gw)) < RELEASE) release(l); }
  }
  p.spin.rotation.z = p.theta + (p.jit||0);
  if(blocked) bump(p, delta);
  return applied;
}

function release(l){
  l.active=false; setStem(l,true,true);
  SND.pop(); vib(12);
  checkFree(l.held); checkFree(l.holder);
}
function checkFree(p){
  if(p.removed) return;
  if(!p.stems.some(l=>l.active) && !p.holds.some(l=>l.active)) flyAway(p);
}

function centroid(){
  const live=G.pieces.filter(p=>!p.removed); if(!live.length) return new THREE.Vector3();
  const c=new THREE.Vector3(); live.forEach(p=>c.add(p.group.position)); return c.divideScalar(live.length);
}
const CHEERS=['Nice!','Free!','Good!','Smooth!','Unhooked!','Clean!'];
function flyAway(p){
  p.removed=true; p.flying=true;
  const start=p.group.position.clone();
  const c=centroid(); const dir=start.clone().sub(c); dir.z=0; if(dir.lengthSq()<.01) dir.set(0,1,0); dir.normalize();
  const spinX=(Math.random()-.5)*5, spinY=(Math.random()-.5)*5;
  p.mat.transparent=true;
  burst(p, 14, .9);
  popupAt(p.group, CHEERS[Math.floor(Math.random()*CHEERS.length)]);
  SND.fly(); vib([8,30,14]);
  G.coinsEarned=(G.coinsEarned||0)+2;
  p.flyTw = tween(.85, k=>{
    p.group.position.set(start.x+dir.x*k*7, start.y+dir.y*k*7+k*k*1.5, start.z+k*5);
    p.group.rotation.set(spinX*k, spinY*k, 0);
    const s=1-.45*k; p.group.scale.set(s,s,s); p.mat.opacity=1-k*k;
  }, ()=>{ p.group.visible=false; p.flying=false; }, k=>k);
  checkWin();
}
function smash(p){
  if(p.removed) return;
  pushUndo(true);
  p.removed=true; p.group.visible=false;
  burst(p, 46, 1.6); SND.smash(); vib([30,20,40]);
  popupAt(p.group,'Smash!');
  [...p.stems, ...p.holds].forEach(l=>{ if(l.active){ l.active=false; setStem(l,true,true); } });
  G.pieces.forEach(checkFree);
  checkWin();
}
function checkWin(){
  if(G.won || G.pieces.some(p=>!p.removed)) return;
  G.won=true; const g=G;
  setTimeout(()=>{ if(G===g) showWin(); }, 750);
}

/* ---------- effects ---------- */
const geoBit = new THREE.IcosahedronGeometry(.09, 0);
function burst(p, count, power){
  const wp = new THREE.Vector3(); p.group.getWorldPosition(wp);
  for(let i=0;i<count;i++){
    const m=new THREE.Mesh(geoBit, new THREE.MeshStandardMaterial({color:i%3? p.mat.color : new THREE.Color(0xffffff), roughness:.4, transparent:true}));
    const a=Math.random()*TAU, ra=Math.random()*p.r;
    m.position.set(wp.x+Math.cos(a)*ra, wp.y+Math.sin(a)*ra, wp.z+.2);
    const v=new THREE.Vector3(Math.cos(a),Math.sin(a),Math.random()*1.2).multiplyScalar((1.5+Math.random()*3)*power);
    const s0=.6+Math.random()*1.2; m.scale.setScalar(s0); fx.add(m);
    const p0=m.position.clone();
    tween(.7+Math.random()*.3, k=>{ m.position.set(p0.x+v.x*k, p0.y+v.y*k-3*k*k, p0.z+v.z*k); m.rotation.set(k*9,k*7,0); m.material.opacity=1-k; m.scale.setScalar(s0*(1-k*.6)); },
      ()=>{ fx.remove(m); m.material.dispose(); }, easeOut);
  }
}
function toScreen(obj, offY=0){
  const v=new THREE.Vector3(); obj.getWorldPosition(v); v.y+=offY; v.project(camera);
  return {x:(v.x+1)/2*innerWidth, y:(1-v.y)/2*innerHeight};
}
function popupAt(obj, text, small){
  const s=toScreen(obj, .4); const d=document.createElement('div');
  d.className='pop'+(small?' small':''); d.textContent=text; d.style.left=s.x+'px'; d.style.top=s.y+'px';
  document.body.appendChild(d); setTimeout(()=>d.remove(), 950);
}
function flashMat(mat, color=0xffffff, dur=.5){
  const base=mat.emissive.clone();
  tween(dur, k=>{ const a=Math.sin(k*Math.PI*3)*(1-k); mat.emissive.setRGB(base.r+(new THREE.Color(color).r)*a*.6, base.g+(new THREE.Color(color).g)*a*.6, base.b+(new THREE.Color(color).b)*a*.6); },
    ()=>mat.emissive.copy(base), k=>k);
}
function lockFeedback(p){
  // still touching the other ring (hooked) → rattle, don't spin
  SND.lock(); vib(30);
  const x0 = p.group.position.x;
  tween(.3, k=>{ p.group.position.x = x0 + Math.sin(k*Math.PI*6)*.07*(1-k); }, ()=>{ p.group.position.x = x0; }, k=>k);
  p.stems.filter(l=>l.active).forEach(l=>{ flashMat(l.holder.mat, 0xffffff, .6); });
  popupAt(p.group, p.ring ? 'Hooked' : 'Held', true);
}
function wrongWayFeedback(p){
  // wrong way while small ring still hooked → bumps it and rattles
  SND.nope(); vib(35);
  const x0 = p.group.position.x, y0 = p.group.position.y;
  tween(.32, k=>{
    const w = Math.sin(k*Math.PI*7)*(1-k);
    p.group.position.x = x0 + w*.07;
    p.group.position.y = y0 + w*.03;
  }, ()=>{ p.group.position.x = x0; p.group.position.y = y0; }, k=>k);
}

/* ---------- undo ---------- */
function snapshot(){ return {th:G.pieces.map(p=>p.theta), rm:G.pieces.map(p=>p.removed), ln:G.links.map(l=>l.active)}; }
function pushUndo(hard){ if(hard){ G.undo.length=0; return; } G.undo.push(snapshot()); if(G.undo.length>30) G.undo.shift(); }
function undo(){
  if(G.won) return;
  if(G.busy){ G.busy.dead=true; G.busy=null; }
  const s=G.undo.pop(); if(!s){ SND.nope(); $('btnUndo').classList.add('shake'); setTimeout(()=>$('btnUndo').classList.remove('shake'),400); return; }
  G.pieces.forEach((p,i)=>{
    p.theta=s.th[i]; p.spin.rotation.z=p.theta;
    if(p.removed && !s.rm[i]){
      if(p.flyTw) p.flyTw.dead=true; p.flying=false;
      p.removed=false; p.group.visible=true; p.group.position.set(p.x,p.y,0); p.group.rotation.set(0,0,0); p.group.scale.set(1,1,1);
      p.mat.opacity=1; p.mat.transparent=false;
    }
  });
  G.links.forEach((l,i)=>{ if(l.active!==s.ln[i]){ l.active=s.ln[i]; setStem(l,!l.active,true); } });
  SND.tick(); updateHud();
}

/* ---------- camera ---------- */
function fitCamera(){
  const w=innerWidth, h=innerHeight; renderer.setSize(w,h); camera.aspect=w/h;
  if(!G){ camera.updateProjectionMatrix(); return; }
  const usableH = h - 210, usableW = w - 24;   // leave room for HUD bars
  const t=Math.tan(camera.fov*D2R/2);
  const dH = (G.bh/2) / t * (h/usableH);
  const dW = (G.bw/2) / (t*camera.aspect) * (w/usableW);
  const D = Math.max(dH, dW, 9);
  camera.position.set(0, -.15, D); camera.lookAt(0,-.15,0); camera.updateProjectionMatrix();
}
addEventListener('resize', fitCamera);

/* ---------- input ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const orbit = {vx:0, vy:0};
let ptr = null, lastBgTap = 0;
function pick(e){
  ndc.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(structure.children, true);
  for(const h of hits){ const pid=h.object.userData.pid; if(pid!==undefined && !G.pieces[pid].removed) return G.pieces[pid]; }
  return null;
}
function planeAngle(e, p){
  ndc.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1);
  ray.setFromCamera(ndc, camera);
  const n=new THREE.Vector3(0,0,1).applyQuaternion(structure.quaternion);
  const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(n, structure.getWorldPosition(new THREE.Vector3()));
  const hit=new THREE.Vector3(); if(!ray.ray.intersectPlane(plane, hit)) return null;
  structure.worldToLocal(hit);
  return Math.atan2(hit.y-p.y, hit.x-p.x);
}
const cvs = renderer.domElement;
cvs.addEventListener('pointerdown', e=>{
  e.preventDefault();
  SND.init(); if(!G || G.won) return;
  cvs.setPointerCapture(e.pointerId);
  const p = pick(e);
  ptr = {id:e.pointerId, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, t0:performance.now(), piece:p, mode:null, ang:null, rotated:0, snap:null, lockShown:false};
  if(p && !hammerOn && p.ring && !isLocked(p) && !G.busy){ ptr.ang = planeAngle(e,p); ptr.snap = snapshot(); }
  orbit.vx=orbit.vy=0;
});
cvs.addEventListener('pointermove', e=>{
  if(!ptr || e.pointerId!==ptr.id) return;
  e.preventDefault();
  const dx=e.clientX-ptr.x, dy=e.clientY-ptr.y; ptr.x=e.clientX; ptr.y=e.clientY;
  const moved = Math.hypot(e.clientX-ptr.x0, e.clientY-ptr.y0) > 7;
  if(!ptr.mode && moved){
    if(ptr.piece && !hammerOn){ ptr.mode='ring'; } else ptr.mode='orbit';
  }
  if(ptr.mode==='orbit'){
    structure.rotation.y += dx*.0075; structure.rotation.x += dy*.0075;
    structure.rotation.x = Math.max(-1.25, Math.min(1.25, structure.rotation.x));
    orbit.vx = dx*.0075; orbit.vy = dy*.0075;
  } else if(ptr.mode==='ring'){
    const p=ptr.piece;
    // still hooked to another ring (small ring attached / held) → rattle, can't spin this piece
    if(!p.ring || isLocked(p) || p.removed || G.busy){
      if(!ptr.lockShown && !p.removed){ ptr.lockShown=true; lockFeedback(p); }
      return;
    }
    if(ptr.ang===null){ ptr.ang=planeAngle(e,p); ptr.snap=snapshot(); return; }
    const a=planeAngle(e,p); if(a===null) return;
    // full free spin both ways (360°)
    const d = wrap(a - ptr.ang); ptr.ang = a;
    if(Math.abs(d) < 1e-6) return;
    ptr.rotated += Math.abs(rotatePiece(p, d));
  }
});
function endPtr(e){
  if(!ptr || e.pointerId!==ptr.id) return;
  const p=ptr.piece, quick = !ptr.mode && performance.now()-ptr.t0 < 450;
  // Manual drag only — short tap no longer auto-spins; you turn the ring yourself by dragging
  if(ptr.mode==='ring' && ptr.rotated > 3*D2R){ G.undo.push(ptr.snap); G.moves++; hideTip(); updateHud(); }
  else if(quick && p){
    if(hammerOn) useHammer(p);
    else if(p.ring && isLocked(p)) lockFeedback(p);
    // free rings: do nothing on tap — drag to rotate by hand
  } else if(quick && !p){
    const now=performance.now();
    if(now-lastBgTap<320){ const rx=structure.rotation.x, ry=structure.rotation.y;
      tween(.5,k=>{structure.rotation.x=rx+(-.14-rx)*k; structure.rotation.y=ry+(.16-ry)*k;},null,easeInOut); }
    lastBgTap=now;
  }
  ptr=null;
}
cvs.addEventListener('pointerup', endPtr);
cvs.addEventListener('pointercancel', endPtr);
cvs.addEventListener('wheel', e=>{ e.preventDefault(); camera.position.z=Math.max(6,Math.min(60,camera.position.z*(1+Math.sign(e.deltaY)*.08))); }, {passive:false});

function nextReleaseCW(p){
  // positive angle: how far to turn CW (decreasing theta) to hit nearest hold
  const gw=p.gap+p.theta; let best=null;
  activeHolds(p).forEach(l=>{ const d=wrap2(gw - l.phi); if(best===null||d<best) best=d; });
  return best;
}
function allowedDelta(p, delta){
  // free ring (nothing on it): both directions spin
  const holds = activeHolds(p);
  if(!holds.length) return delta;
  // small ring hooked on it: only spin toward it (gap gets closer); other way bumps & rattles
  const gw0 = p.gap + p.theta;
  let dist0 = Infinity;
  holds.forEach(l=>{ dist0 = Math.min(dist0, Math.abs(wrap(l.phi - gw0))); });
  const gw1 = gw0 + delta;
  let dist1 = Infinity;
  holds.forEach(l=>{ dist1 = Math.min(dist1, Math.abs(wrap(l.phi - gw1))); });
  if(dist1 <= dist0 + 1e-9) return delta; // closer → spin
  return 0; // farther → hit the small ring
}
function tapRotate(p){
  if(G.busy) return;
  let d = nextReleaseCW(p); if(d===null) d = Math.PI/2;
  if(d < 1*D2R) d += TAU;
  G.undo.push(snapshot()); G.moves++; hideTip(); updateHud();
  const start=p.theta; let last=0;
  G.busy = tween(.25 + d/TAU*.65, k=>{ const target=-d*k; rotatePiece(p, target-last); last=target; }, ()=>{ G.busy=null; }, easeInOut);
}

/* ---------- tools ---------- */
let hammerOn=false;
function setHammer(on){ hammerOn=on; $('btnHammer').classList.toggle('on',on);
  if(on){ showTipText('Tap any piece to smash it. Tap the hammer again to cancel.'); } }
function spend(cost, btn){
  if(save.coins<cost){ SND.nope(); btn.classList.add('shake'); setTimeout(()=>btn.classList.remove('shake'),400);
    showTipText('Not enough coins. Clear levels to earn more.'); return false; }
  save.coins-=cost; persist(); updateHud(); return true;
}
function useHammer(p){
  if(!spend(COST.hammer, $('btnHammer'))) { setHammer(false); return; }
  G.assists++; setHammer(false); hideTip(); smash(p); updateHud();
}
// how far (radians) p must turn in direction sign (+1 ccw / -1 cw) to free a hooked ring without its stub hitting a sleeve; Infinity if it can't
function reach(p, sign){
  let th=p.theta; const st=1*D2R;
  for(let a=0; a<TAU; a+=st){
    if(stubBlocked(p, th, sign*st)) return Infinity;
    th += sign*st;
    for(const l of activeHolds(p)) if(Math.abs(wrap(l.phi - (p.gap+th))) < RELEASE) return a+st;
  }
  return Infinity;
}
function hint(){
  if(!G||G.won) return;
  const cands = G.pieces.filter(p=>!p.removed && p.ring && !isLocked(p) && activeHolds(p).length);
  if(!cands.length){ showTipText('No ring can turn right now. Try the hammer.'); return; }
  const info = cands.map(p=>({p, ccw:reach(p,1), cw:reach(p,-1)})).filter(o=>isFinite(o.ccw)||isFinite(o.cw));
  if(!info.length){ showTipText('Every ring is blocked by its own stub. Try the hammer.'); return; }
  if(!spend(COST.hint, $('btnHint'))) return;
  G.assists++; updateHud();
  // prefer the ring whose release unlocks the most
  info.sort((a,b)=>score(b.p)-score(a.p));
  const {p, ccw, cw} = info[0];
  const s=toScreen(p.group);
  const a=document.createElement('div'); a.className='hint-arrow'+(ccw<cw?' ccw':'');
  a.innerHTML='<svg viewBox="0 0 120 120" fill="none"><path d="M60 14a46 46 0 1 1-40 23" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M60 14a46 46 0 1 1-40 23" stroke="'+p.color+'" stroke-width="7" stroke-linecap="round"/><path d="M8 30l14 12 8-17z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg>';
  a.style.left=s.x+'px'; a.style.top=s.y+'px'; document.body.appendChild(a);
  setTimeout(()=>a.remove(), 2600);
  flashMat(p.mat, 0xffffff, 1.6);
}
function score(p){ return activeHolds(p).reduce((s,l)=> s + 1 + (l.held.stems.filter(x=>x.active).length===1 ? 2 : 0), 0); }

/* ---------- HUD ---------- */
const STAR = f => `<svg viewBox="0 0 24 24"><path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.5L12 16.9 6.2 20.2l1.4-6.5L2.7 9.3l6.5-.7z" fill="${f?'#FFC300':'currentColor'}" opacity="${f?1:.25}" stroke="${f?'#D08A00':'none'}" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
function starsNow(){
  if(!G) return 3;
  let s = G.moves<=G.par ? 3 : G.moves<=Math.ceil(G.par*1.8) ? 2 : 1;
  if(G.assists) s=Math.min(s,2);
  return s;
}
function updateHud(){
  $('coinTxt').textContent=save.coins;
  if(!G) return;
  const s=starsNow(); $('hudStars').innerHTML=STAR(s>=1)+STAR(s>=2)+STAR(s>=3);
  $('hudMoves').textContent = `${G.moves} / ${G.par} moves`;
  $('btnHint').disabled = save.coins<COST.hint; $('btnHammer').disabled = save.coins<COST.hammer && !hammerOn;
}
let tipTimer=null;
function showTipText(t){ const el=$('tip'); el.textContent=t; el.hidden=false; el.style.opacity=1; clearTimeout(tipTimer); tipTimer=setTimeout(hideTip, 2600); }
function hideTip(){ const el=$('tip'); if(el.hidden) return; el.style.opacity=0; clearTimeout(tipTimer); tipTimer=setTimeout(()=>{el.hidden=true;},300); }
function soundIcon(){ $('sndIcon').innerHTML = save.muted
  ? '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/>'
  : '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'; }

/* ---------- menus ---------- */
function buildMenu(){
  const grid=$('lvGrid'); grid.innerHTML='';
  const total=Math.max(30, Math.ceil((save.unlocked+5)/5)*5);
  for(let i=1;i<=total;i++){
    const b=document.createElement('button'); b.className='lv'+(i===save.unlocked?' cur':''); b.disabled=i>save.unlocked;
    const st=save.stars[i]||0;
    b.innerHTML=`<span>${i}</span>${st?`<span class="s">${STAR(st>=1)+STAR(st>=2)+STAR(st>=3)}</span>`:''}`;
    b.setAttribute('aria-label','Level '+i+(st?`, ${st} stars`:''));
    b.onclick=()=>{ SND.init(); $('menu').hidden=true; loadLevel(i); };
    grid.appendChild(b);
  }
  $('btnPlay').textContent='Play level '+save.unlocked;
}
function showWin(){
  const s=starsNow();
  const earned = 10 + s*10 + (G.coinsEarned||0);
  save.coins += earned; save.stars[G.n]=Math.max(save.stars[G.n]||0,s); save.unlocked=Math.max(save.unlocked,G.n+1); persist();
  SND.win(); vib([20,40,20,40,60]);
  $('winKicker').textContent='Level '+G.n+' cleared';
  $('winStars').innerHTML=STAR(s>=1)+STAR(s>=2)+STAR(s>=3);
  $('winStats').innerHTML=`<span class="stat"><b>${G.moves}</b>moves (par ${G.par})</span><span class="stat"><b>+${earned}</b>coins</span>`;
  $('winBox').hidden=false; updateHud();
}

$('btnPlay').onclick=()=>{ SND.init(); $('menu').hidden=true; if(!G||G.n!==save.unlocked) loadLevel(save.unlocked); };
$('btnMenu').onclick=()=>{ buildMenu(); $('menu').hidden=false; };
$('menu').addEventListener('pointerdown', e=>{ if(e.target.id==='menu' && G){ $('menu').hidden=true; } });
$('btnRestart').onclick=()=>{ SND.init(); loadLevel(G.n); };
$('btnNext').onclick=()=>{ $('winBox').hidden=true; loadLevel(G.n+1); };
$('btnReplay').onclick=()=>{ $('winBox').hidden=true; loadLevel(G.n); };
$('btnUndo').onclick=()=>{ SND.init(); undo(); };
$('btnHint').onclick=()=>{ SND.init(); hint(); };
$('btnHammer').onclick=()=>{ SND.init(); if(!hammerOn && save.coins<COST.hammer){ spend(COST.hammer,$('btnHammer')); return; } setHammer(!hammerOn); if(!hammerOn) hideTip(); };
$('btnSound').onclick=()=>{ save.muted=!save.muted; persist(); soundIcon(); SND.init(); SND.tick(); };

/* ---------- loop ---------- */
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000); last=now;
  for(const t of tweens){ if(t.dead) continue; t.t+=dt; const k=Math.min(1,t.t/t.dur); t.fn(t.ease(k),k); if(k>=1){ t.dead=true; t.done&&t.done(); } }
  tweens = tweens.filter(t=>!t.dead);
  if(!ptr && (Math.abs(orbit.vx)>1e-4||Math.abs(orbit.vy)>1e-4)){
    structure.rotation.y+=orbit.vx; structure.rotation.x=Math.max(-1.25,Math.min(1.25,structure.rotation.x+orbit.vy));
    orbit.vx*=.92; orbit.vy*=.92;
  }
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
syncTheme();
try{ matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme); }catch(e){}
new MutationObserver(syncTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
soundIcon();
fitCamera();
loadLevel(Math.min(save.unlocked, 999));
buildMenu();
requestAnimationFrame(frame);

// test hook
window.__unhooked = {get G(){return G}, loadLevel, rotatePiece, tapRotate, isLocked, genLevel};
})();
