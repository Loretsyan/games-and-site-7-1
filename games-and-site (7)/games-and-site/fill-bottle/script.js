const CAP = 4;
const EXTRA_PRICE = 40;   // լրացուցիչ շշի գինը
const MAX_EXTRA = 5;      // առավելագույնը քանի լրացուցիչ շիշ մեկ մակարդակում
const PRIZES = [20,50,30,100,20,60,40,200]; // ռուլետկայի սեկտորները

// ---------- ֆոների թեմաներ (երկրներ) ----------
// land = տեսարժան վայրի գույնը, flag = դրոշի CSS-ը խանութի համար, d1/d2 = լեռների/ավազաբլուրների ձևը (ոչ պարտադիր)
const LANDMARKS = {
  armenia:l=>`<path d="M240 600 L540 330 L840 600Z" fill="${l}"/><path d="M540 330 L840 600 L540 600Z" fill="rgba(0,0,0,.18)"/><path d="M640 600 L770 440 L920 600Z" fill="${l}"/><path d="M540 330 L488 392 L515 384 L540 410 L566 384 L592 392Z" fill="#fff" opacity=".92"/><path d="M770 440 L742 476 L762 470 L778 486 L796 468Z" fill="#fff" opacity=".92"/>`,
  japan:l=>`<path d="M330 600 L520 378 Q600 345 680 378 L870 600Z" fill="${l}"/><path d="M520 378 Q600 345 680 378 L655 410 L628 392 L600 420 L572 394 L545 410Z" fill="#fff" opacity=".95"/><rect x="452" y="520" width="10" height="80" fill="#d8112a"/><rect x="528" y="520" width="10" height="80" fill="#d8112a"/><rect x="436" y="510" width="110" height="12" rx="3" fill="#d8112a"/><rect x="448" y="534" width="86" height="7" fill="#d8112a"/>`,
  egypt:l=>`<path d="M330 600 L560 370 L790 600Z" fill="${l}"/><path d="M560 370 L790 600 L560 600Z" fill="rgba(0,0,0,.25)"/><path d="M700 600 L820 485 L940 600Z" fill="${l}"/><path d="M820 485 L940 600 L820 600Z" fill="rgba(0,0,0,.25)"/><path d="M200 600 L290 515 L380 600Z" fill="${l}"/>`,
  france:l=>`<path d="M510 600 Q560 520 586 430 L593 350 L600 300 L607 350 L614 430 Q640 520 690 600 L660 600 Q638 548 600 530 Q562 548 540 600Z" fill="${l}"/><rect x="566" y="466" width="68" height="8" fill="${l}"/><rect x="580" y="398" width="40" height="6" fill="${l}"/><rect x="599" y="262" width="2" height="40" fill="${l}"/>`,
  swiss:l=>`<path d="M300 600 L470 480 L540 430 L620 270 L690 340 L740 420 L820 520 L930 600Z" fill="${l}"/><path d="M620 270 L596 318 L616 310 L634 338 L650 312 L672 322 L690 340 L660 300Z" fill="#fff" opacity=".95"/>`,
  india:l=>`<rect x="380" y="572" width="440" height="28" fill="${l}"/><rect x="480" y="478" width="240" height="94" fill="${l}"/><path d="M520 478 Q600 330 680 478Z" fill="${l}"/><rect x="599" y="370" width="2.5" height="36" fill="${l}"/><path d="M486 478 Q500 442 514 478Z" fill="${l}"/><path d="M686 478 Q700 442 714 478Z" fill="${l}"/><rect x="404" y="430" width="14" height="142" fill="${l}"/><rect x="782" y="430" width="14" height="142" fill="${l}"/><path d="M401 430 Q411 406 421 430Z" fill="${l}"/><path d="M779 430 Q789 406 799 430Z" fill="${l}"/><path d="M570 572 V528 Q600 500 630 528 V572Z" fill="rgba(0,0,0,.28)"/>`
};
const THEMES = [
  {id:"armenia", name:"Հայաստան",  price:0,   flag:"linear-gradient(#d90012 33.3%,#0033a0 33.3% 66.6%,#f2a800 66.6%)",
   sky:["#1b2a5e","#6b3a8e","#ff7a45","#ffc36b"], lake:["#ff9b5c","#1b2a5e"], sun:["#fff4cf","#ffd18a","#ffb870"], disc:"#ffe9b0", m1:"#7a4a6e", m2:"#4a2a52", land:"#3a2146", refl:"#ffe3a8", stars:1},
  {id:"japan",   name:"Ճապոնիա",   price:100, flag:"radial-gradient(circle,#bc002d 0 28%,#fff 30%)",
   sky:["#1a1a3e","#6b2b5e","#e8657a","#ffd0b0"], lake:["#f08a8a","#2a2050"], sun:["#ffffff","#ffd0d0","#ff9aa0"], disc:"#e60026", m1:"#5a3a7a", m2:"#3a2060", land:"#2a1850", refl:"#ffc0c0", stars:1},
  {id:"egypt",   name:"Եգիպտոս",   price:120, flag:"linear-gradient(#ce1126 33.3%,#fff 33.3% 66.6%,#000 66.6%)",
   sky:["#1c3a6e","#e0883a","#f6b653","#ffe6a0"], lake:["#4fb3c8","#0e4a63"], sun:["#fffbe0","#ffe38a","#ffbf3a"], disc:"#fff1b0", m1:"#d9a24f", m2:"#b97a35", land:"#7a4a1c", refl:"#fff1b0", stars:0,
   d1:"M0 560 Q150 500 320 545 T640 540 T1000 530 T1200 550 V600 H0Z", d2:"M0 590 Q200 540 420 575 T800 570 T1200 585 V620 H0Z"},
  {id:"france",  name:"Ֆրանսիա",   price:150, flag:"linear-gradient(90deg,#0055a4 33.3%,#fff 33.3% 66.6%,#ef4135 66.6%)",
   sky:["#233a7a","#7a6bb0","#f2a6b8","#ffe0c8"], lake:["#f4b6c2","#233a7a"], sun:["#ffffff","#ffe6d6","#f9c0c8"], disc:"#fff3e0", m1:"#8a86b8", m2:"#5f5a98", land:"#2a2d5a", refl:"#ffe0e8", stars:0},
  {id:"swiss",   name:"Շվեյցարիա", price:180, flag:"linear-gradient(#fff,#fff) center/62% 18% no-repeat,linear-gradient(#fff,#fff) center/18% 62% no-repeat,#da291c",
   sky:["#5aa0e8","#9ccaf5","#d6ecff","#ffffff"], lake:["#8fd0e8","#1f6a9a"], sun:["#fffbe0","#fff3a0","#ffe066"], disc:"#fff7b0", m1:"#9fb4cf", m2:"#6f8fb4", land:"#4a5f80", refl:"#ffffff", stars:0},
  {id:"india",   name:"Հնդկաստան", price:220, flag:"linear-gradient(#ff9933 33.3%,#fff 33.3% 66.6%,#138808 66.6%)",
   sky:["#3a1a5e","#c2457a","#ff9a3c","#ffd98a"], lake:["#ffb14d","#3a1a5e"], sun:["#fff4cf","#ffd18a","#ff9a3c"], disc:"#ffe9b0", m1:"#8a4a7a", m2:"#5a2a5a", land:"#fff0e0", refl:"#ffe3a8", stars:0}
];

// ---------- պահպանում (մետաղադրամներ, գնված ֆոներ) ----------
let coins = 50, owned = ["armenia"], themeId = "armenia";
try{
  const sv = JSON.parse(localStorage.getItem("ftb_save")||"null");
  if(sv){
    coins = sv.coins|0;
    owned = (sv.owned||[]).filter(id=>THEMES.some(t=>t.id===id));
    if(!owned.includes("armenia")) owned.unshift("armenia");
    themeId = owned.includes(sv.theme) ? sv.theme : "armenia";
  }
}catch(e){}
function save(){ try{ localStorage.setItem("ftb_save", JSON.stringify({coins,owned,theme:themeId})); }catch(e){} }
const COLORS = ["#e63946","#f4a261","#f1c40f","#2ecc71","#1abc9c","#3498db","#6c5ce7","#e84393","#8d5524","#95a5a6"];
let level = 1, bottles = [], initial = [], selected = null, history = [], moves = 0, extra = 0;
// bottles = տրամաբանական վիճակը (թարմանում է հենց սեղմելիս), displayed = այն, ինչ հիմա երևում է էկրանին
let displayed = [], tails = [], pending = 0;
const active = new Set(); // շշեր, որոնք հենց հիմա անիմացիայի մեջ են
const isBusy = () => pending > 0;

const $ = id => document.getElementById(id);
const board = $("board");
const wait = ms => new Promise(r => setTimeout(r, ms));

function newLevel(){
  extra = 0;
  const n = Math.min(3 + level, COLORS.length);
  const pool = [];
  for(let c=0;c<n;c++) for(let i=0;i<CAP;i++) pool.push(c);
  do { for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];} }
  while(isSolved(chunk(pool)));
  bottles = chunk(pool);
  bottles.push([],[]);
  initial = bottles.map(b=>b.slice());
  reset();
}
function chunk(arr){const r=[];for(let i=0;i<arr.length;i+=CAP)r.push(arr.slice(i,i+CAP));return r;}
function reset(){
  if(isBusy()) return;
  bottles = initial.map(b=>b.slice());
  for(let k=0;k<extra;k++) bottles.push([]);   // գնված լրացուցիչ շշերը մնում են մակարդակի ընթացքում
  displayed = bottles.map(b=>b.slice()); tails = [];
  selected = null; history = []; moves = 0;
  $("win").classList.remove("show");
  render();
}
function isFull(b){return b.length===CAP && b.every(c=>c===b[0]);}
function isSolved(bs){return bs.every(b=>b.length===0 || isFull(b));}

function makeBottle(b,i){
  const el = document.createElement("div");
  el.className = "bottle" + (i===selected?" sel":"") + (isFull(b)?" done":"");
  b.forEach(c=>{const s=document.createElement("div");s.className="seg";s.style.background=COLORS[c];el.appendChild(s);});
  el.onclick = ()=>tap(i);
  return el;
}
function render(){
  while(board.children.length < bottles.length) board.appendChild(document.createElement("div"));
  while(board.children.length > bottles.length) board.lastChild.remove();
  displayed.forEach((b,i)=>{
    if(active.has(i)) return;   // անիմացիայի մեջ գտնվող շշերին չենք դիպչում
    board.children[i].replaceWith(makeBottle(b,i));
  });
  $("lvl").textContent = level;
  $("mv").textContent = moves;
  $("undo").disabled = history.length===0 || isBusy();
  $("restart").disabled = isBusy();
  $("addb").disabled = isBusy() || extra>=MAX_EXTRA;
  $("addb").textContent = "＋ Լրացուցիչ շիշ (🪙" + EXTRA_PRICE + ")";
  $("coins").textContent = coins;
  $("coins2").textContent = coins;
}

function topRun(b){
  if(!b.length) return 0;
  const c=b[b.length-1]; let n=0;
  for(let i=b.length-1;i>=0&&b[i]===c;i--) n++;
  return n;
}
function canPour(from,to){
  if(from===to) return false;
  const a=bottles[from], b=bottles[to];
  if(!a.length || b.length===CAP) return false;
  if(isFull(a)) return false;
  return b.length===0 || b[b.length-1]===a[a.length-1];
}
function pourOn(arr,from,to){
  const a=arr[from], b=arr[to];
  const c=a[a.length-1];
  let n=Math.min(topRun(a), CAP-b.length);
  while(n--){a.pop();b.push(c);}
}
function applyPour(from,to){
  history.push({bottles:bottles.map(b=>b.slice()),moves});
  pourOn(bottles,from,to);
  moves++;
}

// Սեղմելիս վիճակը թարմանում է ԱՆՄԻՋԱՊԵՍ, իսկ անիմացիան դրվում է հերթի մեջ։
// Տարբեր շշերի լցնելները ընթանում են միաժամանակ, նույն շշին վերաբերողները՝ իրար հետևից։
function animatePour(from,to){
  selected = null;
  applyPour(from,to);
  pending++;
  const prev = Promise.all([tails[from]||Promise.resolve(), tails[to]||Promise.resolve()]);
  const p = prev.then(()=>runPour(from,to)).catch(console.error);
  tails[from] = p; tails[to] = p;
  render();
}

async function runPour(from,to){
  const a = board.children[from], b = board.children[to];
  active.add(from); active.add(to);
  const A = displayed[from], Bd = displayed[to];
  const n = Math.min(topRun(A), CAP-Bd.length);
  const color = COLORS[A[A.length-1]];
  const toLen = Bd.length;

  a.style.transition = "none"; b.style.transition = "none";
  b.classList.remove("sel");
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  const lift = a.classList.contains("sel") ? 18 : 0;
  b.style.transition = "";
  const cx = ra.left+ra.width/2, cy = ra.top+ra.height/2+lift;   // natural center (undo the 18px lift)
  const tx = rb.left+rb.width/2, ty = rb.top;
  const dir = tx >= cx ? 1 : -1;
  const dx = (tx-89*dir)-cx, dy = (ty-3.5)-cy;
  a.classList.remove("sel");
  a.style.zIndex = 10;
  a.style.transition = "transform .4s ease";
  a.style.transform = `translate(${dx}px,${dy}px) rotate(${60*dir}deg)`;
  await wait(450);

  const top = ty-25, surface = rb.bottom-3-toLen*44;
  const s = document.createElement("div");
  s.className = "stream";
  s.style.cssText = `background:${color};left:${tx-3}px;top:${top}px;height:${Math.max(10,surface-top)}px`;
  document.body.appendChild(s);
  requestAnimationFrame(()=>s.classList.add("on"));
  await wait(220);

  const dur = Math.max(450, n*260);
  const segs = a.querySelectorAll(".seg");
  for(let i=segs.length-n;i<segs.length;i++){
    segs[i].style.transition = `height ${dur}ms linear`;
    segs[i].style.animation = "none";
    segs[i].style.height = "0";
  }
  const added = [];
  for(let i=0;i<n;i++){
    const g = document.createElement("div");
    g.className = "seg grow";
    g.style.background = color;
    g.style.transition = `height ${dur/n}ms linear ${i*dur/n}ms`;
    b.appendChild(g); added.push(g);
  }
  requestAnimationFrame(()=>requestAnimationFrame(()=>added.forEach(g=>g.style.height="25%")));
  await wait(dur+60);

  s.style.transformOrigin = "bottom";
  s.classList.remove("on");
  await wait(220);
  a.style.transform = "rotate(0deg)";
  await wait(420);
  s.remove();

  pourOn(displayed,from,to);
  active.delete(from); active.delete(to);
  pending--;
  render();
  if(pending===0 && isSolved(bottles)) setTimeout(win,350);
}

function tap(i){
  if(selected===null){
    if(bottles[i].length){ selected=i; render(); }
    return;
  }
  if(selected===i){ selected=null; render(); return; }
  if(canPour(selected,i)){
    animatePour(selected,i);
  } else {
    const el = board.children[i];
    if(!active.has(i)) el.classList.add("bad");
    selected = bottles[i].length ? i : null;
    setTimeout(render,300);
  }
}
function toast(msg){
  const t=$("toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove("show"),1800);
}

// ---------- ռուլետկա ----------
const SEG = 360/PRIZES.length;
let rot = 0, spinning = false, spun = false;
(function buildWheel(){
  const cols=["#e5557d","#f4a261","#3498db","#2ecc71","#9b59b6","#f1c40f","#1abc9c","#e74c3c"];
  const P=(deg,r)=>{const t=deg*Math.PI/180;return (r*Math.sin(t)).toFixed(2)+" "+(-r*Math.cos(t)).toFixed(2);};
  let svg="";
  PRIZES.forEach((p,i)=>{
    const a0=i*SEG, a1=(i+1)*SEG, mid=a0+SEG/2;
    svg+=`<path d="M0 0 L${P(a0,96)} A96 96 0 0 1 ${P(a1,96)} Z" fill="${cols[i%cols.length]}" stroke="#fff" stroke-width="2"/>`;
    svg+=`<text transform="rotate(${mid}) translate(0,-66)" text-anchor="middle" dominant-baseline="middle" font-size="15" font-weight="700" fill="#fff" stroke="rgba(0,0,0,.35)" stroke-width=".6">${p}</text>`;
  });
  svg+=`<circle r="14" fill="#fff"/><circle r="8" fill="#e5557d"/>`;
  $("wheel").innerHTML=svg;
})();
function win(){
  $("winTxt").textContent = "Քայլեր՝ " + moves;
  spun = false; spinning = false;
  $("prize").textContent = "Պտտիր ռուլետկան և շահիր մետաղադրամներ";
  $("spin").disabled = false; $("spin").hidden = false; $("next").hidden = true;
  $("win").classList.add("show");
}
$("spin").onclick = ()=>{
  if(spinning || spun) return;
  spinning = true; $("spin").disabled = true;
  const k = Math.floor(Math.random()*PRIZES.length);
  const c = k*SEG + SEG/2 + (Math.random()-.5)*(SEG-10);   // կետ k-րդ սեկտորի ներսում
  rot += 1800 + ((((-(rot+c))%360)+360)%360);               // այդ կետը կանգնում է սլաքի տակ
  $("wheel").style.transform = `rotate(${rot}deg)`;
  setTimeout(()=>{
    coins += PRIZES[k]; save(); spinning = false; spun = true;
    $("prize").textContent = "🪙 +" + PRIZES[k] + " մետաղադրամ!";
    $("spin").hidden = true; $("next").hidden = false;
    render();
  }, 4800);
};

// ---------- ֆոնի խանութ ----------
function applyTheme(id){
  const t = THEMES.find(x=>x.id===id) || THEMES[0];
  const set=(el,attr,v)=>$(el).setAttribute(attr,v);
  t.sky.forEach((c,i)=>set("sk"+i,"stop-color",c));
  t.lake.forEach((c,i)=>set("lk"+i,"stop-color",c));
  t.sun.forEach((c,i)=>set("sn"+i,"stop-color",c));
  set("disc","fill",t.disc); set("m1","fill",t.m1); set("m2","fill",t.m2); set("refl","fill",t.refl);
  if(!applyTheme.def) applyTheme.def = {d1:$("m1").getAttribute("d"), d2:$("m2").getAttribute("d")};
  set("m1","d",t.d1||applyTheme.def.d1); set("m2","d",t.d2||applyTheme.def.d2);
  const lm = LANDMARKS[t.id] ? LANDMARKS[t.id](t.land) : "";
  $("landmark").innerHTML = lm; $("lmr").innerHTML = lm;   // երկրորդը՝ արտացոլումը լճում
  $("stars").style.display = t.stars ? "" : "none";
  document.body.style.background = t.sky[0];
}
function renderShop(){
  $("themes").innerHTML = "";
  THEMES.forEach(t=>{
    const has = owned.includes(t.id), cur = t.id===themeId;
    const row = document.createElement("div"); row.className = "theme"+(cur?" cur":"");
    row.innerHTML = `<div class="sw" style="background:linear-gradient(${t.sky.join(",")})"></div><div class="flag" style="background:${t.flag}"></div><div class="nm">${t.name}</div>`;
    const btn = document.createElement("button");
    btn.textContent = cur ? "✓ Ընտրված" : has ? "Ընտրել" : "🪙 " + t.price;
    if(cur) btn.disabled = true; else if(has) btn.className = "alt";
    btn.onclick = ()=>{
      if(!has){
        if(coins < t.price){ toast("Բավարար մետաղադրամ չկա"); return; }
        coins -= t.price; owned.push(t.id);
      }
      themeId = t.id; applyTheme(themeId); save(); render(); renderShop();
    };
    row.appendChild(btn); $("themes").appendChild(row);
  });
  $("coins2").textContent = coins;
}
$("shopb").onclick = ()=>{ renderShop(); $("shop").classList.add("show"); };
$("closeShop").onclick = ()=>$("shop").classList.remove("show");
$("shop").onclick = e=>{ if(e.target===$("shop")) $("shop").classList.remove("show"); };

$("undo").onclick = ()=>{
  if(isBusy()) return;
  const h = history.pop(); if(!h) return;
  bottles = h.bottles; while(bottles.length < initial.length+extra) bottles.push([]); displayed = bottles.map(b=>b.slice()); moves = h.moves; selected = null; render();
};
$("restart").onclick = reset;
$("addb").onclick = ()=>{
  if(isBusy()) return;
  if(extra>=MAX_EXTRA){ toast("Այս մակարդակում այլևս չի կարելի"); return; }
  if(coins < EXTRA_PRICE){ toast("Բավարար մետաղադրամ չկա (պետք է 🪙" + EXTRA_PRICE + ")"); return; }
  coins -= EXTRA_PRICE; extra++; save();
  bottles.push([]); displayed.push([]); render();
};
$("next").onclick = ()=>{ level++; newLevel(); };

applyTheme(themeId);
newLevel();
