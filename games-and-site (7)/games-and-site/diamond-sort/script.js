/* ---------- 1. The target picture (an apple) ----------
   Each letter is the color of the BACKGROUND under that cell.
   g = green (surroundings), s = brown (stem),
   r = red, o = orange, w = white
   The apple exists from the very start, hidden underneath the
   diamonds. Diamonds of the wrong color cover it; the player has
   to move them out and drop each one on a background of ITS color. */
const IMAGES = [
  { name: "Apple", rows: [
    "gggggsggggg",
    "gggggsggggg",
    "gggoooooggg",
    "ggrrroooogg",
    "grrrrooooog",
    "grrrwwwooog",
    "grrrwwwooog",
    "grrrwwwooog",
    "grrrrwoooog",
    "ggrrroooogg",
    "ggrrrrooogg",
    "gggrrrroggg",
    "ggggrrrgggg"
  ] },
  { name: "Heart", rows: [
    "ggrrgggrrgg",
    "grrrrgrrrrg",
    "grrwrrrrrrg",
    "grrwrrrrrrg",
    "grrrrrrrrrg",
    "ggrrrrrrrgg",
    "gggrrrrrggg",
    "ggggrrrgggg",
    "gggggrggggg"
  ] },
  { name: "Star", rows: [
    "gggggoggggg",
    "gggggoggggg",
    "gggoooooggg",
    "ooooooooooo",
    "gooooooooog",
    "ggooooooogg",
    "gggoooooggg",
    "gggooggoogg",
    "ggooggggoog"
  ] },
  { name: "Mushroom", rows: [
    "gggrrrrrggg",
    "ggrrwrrrrgg",
    "grrrrrrwrrg",
    "grwwrrrrrrg",
    "grrrrrwrrrg",
    "rrrrrrrrrrr",
    "gggwwwwwggg",
    "gggwswswggg",
    "gggwwwwwggg",
    "gggwwwwwggg",
    "ggwwwwwwwgg"
  ] },
  { name: "Cherries", rows: [
    "gggggsggggg",
    "ggggsgsgggg",
    "gggsgggsggg",
    "ggsgggggsgg",
    "grrrgggrrrg",
    "rrwrggrrwrg",
    "rrrrggrrrrg",
    "grrrgggrrrg"
  ] },
];

/* Level 1 plays several pictures in a row (the apple and other images);
   levels 2-11 each hide a different enemy. */
const ENEMIES = [
  { name: "Slime", rows: [
    "gggoooooggg",
    "ggooooooogg",
    "gooooooooog",
    "gowwooowwog",
    "gowsooowsog",
    "gooooooooog",
    "gooosssooog",
    "gooooooooog",
    "ggrrrrrrrgg"
  ] },
  { name: "Bat", rows: [
    "gsgggggggsg",
    "ssggsgsggss",
    "gssgsssgssg",
    "sssssssssss",
    "sssrsssrsss",
    "sssswswssss",
    "gsssssssssg",
    "ggsssgsssgg",
    "gggsggggsgg"
  ] },
  { name: "Ghost", rows: [
    "gggwwwwwggg",
    "ggwwwwwwwgg",
    "gwwwwwwwwwg",
    "gwwsswwsswg",
    "gwwsswwsswg",
    "gwwwwwwwwwg",
    "gwwwwsswwwg",
    "gwwwwwwwwwg",
    "gwwwwwwwwwg",
    "gwwgwwwgwwg"
  ] },
  { name: "Skull", rows: [
    "ggwwwwwwwgg",
    "gwwwwwwwwwg",
    "gwwwwwwwwwg",
    "gwssswssswg",
    "gwssswssswg",
    "gwwwwswwwwg",
    "gwwwwwwwwwg",
    "ggwwwwwwwgg",
    "ggwswswswgg",
    "ggwwwwwwwgg"
  ] },
  { name: "Spider", rows: [
    "gsgggggggsg",
    "ggsgggggsgg",
    "ggggsssgggg",
    "gggsssssggg",
    "ggsrsssrsgg",
    "sgsssssssgs",
    "ggsssssssgg",
    "gsgsssssgsg",
    "sgggsssgggs"
  ] },
  { name: "Imp", rows: [
    "ogggggggggo",
    "oogggggggoo",
    "gorrrrrrrog",
    "grrrrrrrrrg",
    "grwwrrrwwrg",
    "grwsrrrswrg",
    "grrrrrrrrrg",
    "grrsssssrrg",
    "ggrrrrrrrgg",
    "gggrrrrrggg"
  ] },
  { name: "Fire Beast", rows: [
    "ggggoggoggg",
    "gggoogooggg",
    "ggooooooogg",
    "goorrrrroog",
    "gorrrrrrrog",
    "gorwwrwwrog",
    "gorwsrwsrog",
    "gorrrrrrrog",
    "gorrsssrrog",
    "goorrrrroog",
    "ggooooooogg",
    "gggoooooggg"
  ] },
  { name: "Cyclops", rows: [
    "grgggggggrg",
    "ggooooooogg",
    "gooooooooog",
    "gooooooooog",
    "goowwwwwoog",
    "goowwswwoog",
    "goowwwwwoog",
    "gooooooooog",
    "goosssssoog",
    "gooswswswog",
    "gooooooooog",
    "ggooooooogg"
  ] },
  { name: "Dragon", rows: [
    "orggggggrog",
    "orrgggggrro",
    "grrrrrrrrrg",
    "grrrrrrrrrg",
    "grwwrrrwwrg",
    "grwsrrrswrg",
    "grrrrrrrrrg",
    "grrsrrrsrrg",
    "grrrrrrrrrg",
    "ggrwrwrwrgg",
    "gggrrrrrggg"
  ] },
  { name: "Robot", rows: [
    "gggggsggggg",
    "gggggsggggg",
    "gwwwwwwwwwg",
    "gwwwwwwwwwg",
    "gwrrwwwrrwg",
    "gwrrwwwrrwg",
    "gwwwwwwwwwg",
    "gwwsssssswg",
    "gwwwwwwwwwg",
    "gwwwwwwwwwg",
    "ggwwgggwwgg"
  ] },
];
/* Rows are padded with green background so each picture fills the same 11 x 13 board. */
const COLS = 11;
const ROWS = 13;
let stage = 0;                 // which picture of level 1 is being played
function currentPicture() {
  return currentLevel === 1 ? IMAGES[stage] : ENEMIES[currentLevel - 2];
}
function picturePattern(pic) {
  const rows = pic.rows.slice();
  const top = Math.floor((ROWS - rows.length) / 2);
  const blank = "g".repeat(COLS);
  const out = [];
  for (let i = 0; i < ROWS; i++) out.push(rows[i - top] || blank);
  return out.map(row => row.split(""));
}
let PATTERN = picturePattern(IMAGES[0]);

const COLOR_NAME = { g: "green", r: "red", o: "orange", w: "white", s: "brown" };
const ALL_COLORS = ["green", "red", "orange", "white", "brown"];
const COLOR_LABEL = { green: "Green", red: "Red", orange: "Orange", white: "White", brown: "Brown" };

const TRAY_COLS = COLS;      // tray lines up with the board's column count
const TRAY_ROWS = 3;         // the tray keeps its three rows
const TRAY_SIZE = TRAY_COLS * TRAY_ROWS;
const STAGGER = 45;         // ms between diamonds when a group leaves / lands

const MAX_LEVEL = 11;
let currentLevel = 1;          // the game always starts on level 1
let highestUnlocked = 1;       // Lv.7 / Lv.11 shortcuts unlock as you reach them

/* board[r][c] = { r, c, target, diamond, revealed }
     target   = the background color of that cell (the hidden apple)
     diamond  = color of the diamond lying on it, or null if the cell is empty
     revealed = true once the player has confirmed/placed it (adds the sparkle) */
let board = [];
let tray = {};                 // lifted diamonds waiting in the tray, grouped: { color: count }
let selectedGroup = null;      // color of the tray group the player is holding
let flashCell = null;          // the single wrong diamond the player picked (it flashes)
let flashGroupSet = null;      // Set of cells in the adjacent group of flashCell
let busy = false;              // true while a group animation is running
let partsDone = new Set();     // colors whose whole area of the apple is finished
let coins = 120;
let hintCharges = 1;
let trayCap = TRAY_SIZE;       // how many tray slots are usable on this level (shrinks on harder levels)
let movesLeft = 0;             // every group pick-up / group placement costs one move

const boardEl = document.getElementById("board");
const trayEl = document.getElementById("tray");
const coinCountEl = document.getElementById("coinCount");
const levelLabelEl = document.getElementById("levelLabel");
const hintBadge = document.getElementById("hintBadge");
const toastEl = document.getElementById("toast");
const winOverlay = document.getElementById("winOverlay");
const winThumbEl = document.getElementById("winThumb");
const rewardAmountEl = document.getElementById("rewardAmount");
const lock7Btn = document.getElementById("lock7Btn");
const lock11Btn = document.getElementById("lock11Btn");
const movesEl = null; // Moves counter removed from UI
const loseOverlay = document.getElementById("loseOverlay");
const loseBanner = document.getElementById("loseBanner");
const loseMsg = document.getElementById("loseMsg");

/* ---------- 2. Difficulty curve ---------- */
// After level 1, every level gets progressively harder:
//   - more diamonds sit in the wrong place (35% -> 92% of the board)
//   - the tray shrinks (full -> 6 slots)
//   - fewer wand hints (2 -> 1 -> 0)
// (pictures also get more detailed, see ENEMIES)
function difficultyForLevel(level) {
  return {
    wrongShare: Math.min(0.92, 0.35 + (level - 1) * 0.057),
    trayCap: Math.max(6, Math.round(TRAY_SIZE - (level - 1) * 2.7)),
    slack: 99, // move limit disabled (no Moves counter)
    hints: level <= 2 ? 2 : (level <= 5 ? 1 : 0),
  };
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function allCells() { return board.flat(); }
function isCorrect(cell) { return cell.diamond === cell.target; }

/* ---------- 3. Build a solvable board ----------
   There are exactly as many diamonds of each color as there are
   background cells of that color, so the finished picture is always
   reachable: every diamond ends up on a background of its own color. */
function buildBoard() {
  const { wrongShare, trayCap: cap, slack, hints } = difficultyForLevel(currentLevel);

  PATTERN = picturePattern(currentPicture());
  trayCap = cap;

  // build + scramble; re-roll if a board turns out to be a dead end for the solver
  let best = null, attempt = 0;
  do {
    board = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) {
        const target = COLOR_NAME[PATTERN[r][c]];
        row.push({ r, c, target, diamond: target, revealed: false });
      }
      board.push(row);
    }

    // 1) scramble until the wanted share of diamonds is really in the wrong place
    scrambleBoard(wrongShare);

    best = null;
    for (let run = 0; run < 8; run++) {
      const e = estimateMoves(trayCap);
      if (e !== null && (best === null || e < best)) best = e;
    }
    attempt++;
  } while (best === null && attempt < 30);

  // 2) the move budget: what a solver needs, plus some slack that shrinks every level
  movesLeft = best === null ? allCells().length : Math.ceil(best * slack) + 1;

  // 3) the tray starts completely empty
  tray = {};

  selectedGroup = null;
  flashCell = null;
  flashGroupSet = null;
  busy = false;
  partsDone = new Set(ALL_COLORS.filter(isColorComplete));
  hintCharges = hints;
  hintBadge.textContent = hintCharges;
  hintBadge.style.display = hintCharges > 0 ? "flex" : "none";
  loseOverlay.classList.add("hidden");
  updateLevelUI();
  updateMovesUI();
  renderAll();
}

/* Swap diamonds of random cells until `share` of the board is wrong.
   Counting the wrong diamonds (instead of just shuffling) makes every level
   really harder than the one before, whatever the picture looks like. */
function scrambleBoard(share) {
  const cells = allCells();
  const want = Math.round(cells.length * share);
  let wrong = 0;
  for (let tries = 0; tries < 40000 && wrong < want; tries++) {
    const a = cells[Math.floor(Math.random() * cells.length)];
    const b = cells[Math.floor(Math.random() * cells.length)];
    if (a === b || a.diamond === b.diamond) continue;
    const before = (a.diamond !== a.target) + (b.diamond !== b.target);
    const after = (b.diamond !== a.target) + (a.diamond !== b.target);
    if (after > before || (after === before && Math.random() < 0.3)) {
      [a.diamond, b.diamond] = [b.diamond, a.diamond];
      wrong += after - before;
    }
  }
}

/* A quick greedy solver that plays by the same rules as the player (group pick-ups,
   group moves, group placements). It tells us how many moves a board needs, so the
   move limit is always winnable. Returns null if it got stuck. */
function estimateMoves(cap) {
  const cells = allCells();
  const t = cells.map(c => c.target);
  const d = cells.map(c => c.diamond);
  const tr = {};
  let trN = 0, moves = 0;
  const wrongOf = col => { const o = []; d.forEach((v, i) => { if (v === col && v !== t[i]) o.push(i); }); return o; };
  const freeOf = col => { const o = []; d.forEach((v, i) => { if (!v && t[i] === col) o.push(i); }); return o; };

  for (let guard = 0; guard < 300; guard++) {
    if (d.every((v, i) => v === t[i])) return moves;
    let acted = false;

    // a) put a tray group onto the free spots of its color
    for (const col of shuffle(ALL_COLORS.slice())) {
      if (!(tr[col] > 0)) continue;
      const f = freeOf(col);
      if (!f.length) continue;
      const n = Math.min(tr[col], f.length);
      for (let k = 0; k < n; k++) d[f[k]] = col;
      tr[col] -= n; trN -= n; moves++; acted = true; break;
    }
    if (acted) continue;

    // b) carry a wrong group straight onto free spots of its color
    for (const col of shuffle(ALL_COLORS.slice())) {
      const w = wrongOf(col), f = freeOf(col);
      if (!w.length || !f.length) continue;
      const n = Math.min(w.length, f.length);
      for (let k = 0; k < n; k++) { d[w[k]] = null; d[f[k]] = col; }
      moves++; acted = true; break;
    }
    if (acted) continue;

    // c) lift a wrong group into the tray - prefer the one that frees spots somebody needs
    const needed = new Set(ALL_COLORS.filter(col => wrongOf(col).length || tr[col] > 0));
    let pick = null, pickScore = -1, pickIdx = null;
    for (const col of ALL_COLORS) {
      const w = wrongOf(col);
      const n = Math.min(w.length, cap - trN);
      if (n <= 0) continue;
      let score = Math.random() * 0.5;
      for (let k = 0; k < n; k++) if (t[w[k]] !== col && needed.has(t[w[k]])) score++;
      if (score > pickScore) { pickScore = score; pick = col; pickIdx = w.slice(0, n); }
    }
    if (!pick) return null;
    pickIdx.forEach(i => { d[i] = null; });
    tr[pick] = (tr[pick] || 0) + pickIdx.length;
    trN += pickIdx.length; moves++;
  }
  return null;
}

/* ---------- 4. Rendering ---------- */
function renderAll() { renderBoard(); renderTray(); }

// a misplaced diamond belongs to a GROUP: same diamond color lying on the same apple section
function groupKey(cell) { return `${cell.diamond}|${cell.target}`; }
function groupMembers(key) {
  return allCells().filter(cell => cell.diamond && !isCorrect(cell) && groupKey(cell) === key);
}
function emptyCellsOf(color) {
  return allCells().filter(cell => !cell.diamond && cell.target === color);
}
function trayColors() { return ALL_COLORS.filter(col => tray[col] > 0); }

/* Adjacent (side-by-side) group: 4-directional connected component of
   misplaced diamonds of the same color. Only these move together.
   Place only as many as fit into empty space (or tray), and no more. */
function adjacentGroup(start) {
  if (!start || !start.diamond || isCorrect(start)) return [];
  const color = start.diamond;
  const visited = new Set();
  const out = [];
  const key = (r, c) => r + "," + c;
  const q = [start];
  visited.add(key(start.r, start.c));
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (q.length) {
    const cell = q.shift();
    out.push(cell);
    for (const [dr, dc] of dirs) {
      const nr = cell.r + dr, nc = cell.c + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      const k = key(nr, nc);
      if (visited.has(k)) continue;
      const n = board[nr][nc];
      if (n.diamond === color && !isCorrect(n)) {
        visited.add(k);
        q.push(n);
      }
    }
  }
  return out;
}

// a color "twinkles" when it has a free spot waiting: only twinkling diamonds can be put in their place
function colorHasSpace(color) { return emptyCellsOf(color).length > 0; }

function renderBoard(landing) {
  boardEl.innerHTML = "";
  boardEl.style.gridTemplateColumns = `repeat(${COLS}, minmax(0, 1fr))`;
  boardEl.style.gridTemplateRows = `repeat(${ROWS}, 1fr)`;

  allCells().forEach(cell => {
    const cellEl = document.createElement("div");
    cellEl.className = "cell";
    cellEl.dataset.r = cell.r;
    cellEl.dataset.c = cell.c;

    // the hidden apple: a background tile in the color this cell must end up as
    const bg = document.createElement("div");
    bg.className = `bg bg-${cell.target}`;
    cellEl.appendChild(bg);

    if (cell.diamond) {
      const d = document.createElement("div");
      d.className = `diamond color-${cell.diamond}`;
      if (isCorrect(cell)) {
        if (cell.revealed) d.classList.add("locked");   // already home: no twinkle
      } else {
        d.classList.add("misplaced");
        d.dataset.group = groupKey(cell);
        // only the adjacent (side-by-side) group of the tapped diamond flashes
        if (flashCell && flashGroupSet && flashGroupSet.has(cell)) d.classList.add("group-hl");
        if (colorHasSpace(cell.diamond)) d.classList.add("twinkle");                // space is open: can be moved now
      }
      if (landing && landing.has(cell)) {
        d.classList.add("landing");
        d.style.animationDelay = `${landing.get(cell)}ms`;
      }
      cellEl.appendChild(d);
    } else if ((flashCell ? flashCell.diamond : selectedGroup) === cell.target) {
      cellEl.classList.add("drop-target");   // free spots that the picked diamond can go to light up
    }

    cellEl.addEventListener("click", () => onCellTap(cell));
    boardEl.appendChild(cellEl);
  });
}

function trayTotal() { return ALL_COLORS.reduce((n, col) => n + (tray[col] || 0), 0); }

// three rows of slots; diamonds wait in the tray sorted by color, so each group sits together
function renderTray() {
  trayEl.innerHTML = "";
  trayEl.style.gridTemplateColumns = `repeat(${TRAY_COLS}, minmax(0, 1fr))`;
  const queue = [];
  ALL_COLORS.forEach(col => { for (let i = 0; i < (tray[col] || 0); i++) queue.push(col); });
  for (let i = 0; i < TRAY_SIZE; i++) {
    const slot = document.createElement("div");
    slot.className = "tray-slot";
    if (i >= trayCap) slot.classList.add("blocked");   // harder levels: this slot can't be used
    const color = queue[i];
    if (color) {
      const d = document.createElement("div");
      d.className = `diamond color-${color}`;
      if (colorHasSpace(color)) d.classList.add("twinkle");   // a free spot is waiting: can be put in place now
      slot.appendChild(d);
      if (color === selectedGroup) slot.classList.add("selected");
      slot.addEventListener("click", () => onTrayTap(color));
    }
    trayEl.appendChild(slot);
  }
}

/* the first tap on a wrong diamond makes its whole group flash (see onCellTap) */
function clearGroupHighlight() {
  boardEl.querySelectorAll(".group-hl").forEach(el => el.classList.remove("group-hl"));
}

/* ---------- 5. Core mechanic: diamonds move in adjacent colour groups ----------
   Every action takes a side-by-side (connected) group of the same color and costs ONE move.
   - Tap a wrong diamond: its adjacent same-color group flashes (tap one again to let go).
   - While they flash, tap a free spot of that color: the group moves onto free spots
     of that color (nearest to your tap first) — only as many as fit, no more.
     Or tap the tray: the group is lifted into the tray (only as many as fit).
   - Diamonds in the tray twinkle when a free spot of their color is open. Tap one to hold the
     group, then tap a free spot of that color: every held diamond that fits is placed. */
const wait = ms => new Promise(r => setTimeout(r, ms));

function misplacedOf(color) {
  return allCells().filter(cell => cell.diamond === color && !isCorrect(cell));
}
function byDistance(list, ref) {
  const dist = cell => (cell.r - ref.r) ** 2 + (cell.c - ref.c) ** 2;
  return list.slice().sort((a, b) => dist(a) - dist(b));
}
function stepFor(n) { return Math.min(STAGGER, 600 / Math.max(1, n)); }

function spendMove() {
  // Move counter removed — no limit enforced
}
function updateMovesUI() {
  // Moves UI removed
}

// tapping anywhere on the three-row tray (even an empty slot) lifts the flashing group into it
document.querySelector(".tray-frame").addEventListener("click", () => {
  if (busy || !flashCell) return;
  takeGroup();
});

function onTrayTap(color) {
  if (busy) return;
  if (flashCell) { takeGroup(); return; }
  // only twinkling diamonds (those with a free spot waiting) can be picked up and put in place
  if (!colorHasSpace(color)) {
    selectedGroup = null;
    playBeep(200);
    showToast(`No free ${color} spot yet - only twinkling diamonds can be placed`);
    renderAll();
    return;
  }
  selectedGroup = (selectedGroup === color) ? null : color;   // tap again to put it down
  playBeep(520);
  renderAll();
}

function onCellTap(cell) {
  if (busy) return;

  // a wrong diamond: its adjacent (side-by-side) same-color group flashes; tap one again to let go
  if (cell.diamond && !isCorrect(cell)) {
    selectedGroup = null;
    if (flashCell && flashGroupSet && flashGroupSet.has(cell)) {
      flashCell = null;
      flashGroupSet = null;
      renderAll();
      return;
    }
    flashCell = cell;
    const group = adjacentGroup(cell);
    flashGroupSet = new Set(group);
    playBeep(520);
    renderAll();
    const n = group.length;
    showToast(colorHasSpace(cell.diamond)
      ? `${n} ${cell.diamond} side-by-side - tap a free ${cell.diamond} spot (places only as many as fit)`
      : `${n} ${cell.diamond} side-by-side - no space yet, tap the tray to lift them (as many as fit)`);
    return;
  }

  // an already-correct diamond: just confirm it (and let go of anything picked)
  if (cell.diamond) {
    flashCell = null;
    flashGroupSet = null;
    cell.revealed = true;
    renderAll();
    playBeep(520);
    showToast("Already in the right place ✓");
    return;
  }

  // a free spot, while a wrong group flashes: carry the group there
  if (flashCell) {
    if (flashCell.diamond !== cell.target) {
      playBeep(200);
      showToast(`That spot needs ${cell.target}, these diamonds are ${flashCell.diamond}`);
      return;
    }
    moveFlashed(cell);
    return;
  }

  // a free spot, while holding a group from the tray: put them there
  if (selectedGroup) {
    if (selectedGroup !== cell.target) {
      playBeep(200);
      showToast(`That spot needs ${cell.target}, you hold ${selectedGroup}`);
      return;
    }
    placeFromTray(cell);
    return;
  }

  playBeep(200);
  showToast("Tap a wrong diamond first, or a twinkling one in the tray");
}

function leaveAnimation(cell, delay = 0) {
  const d = boardEl.children[cell.r * COLS + cell.c].querySelector(".diamond");
  if (d) {
    d.classList.add("leaving");
    d.style.animationDelay = `${delay}ms`;
  }
}

// the flashing adjacent group is lifted off the board into the tray (only as many as fit)
async function takeGroup() {
  const src = flashCell;
  if (busy || !src || !src.diamond) return;
  const room = trayCap - trayTotal();
  if (room <= 0) { showToast("Tray is full - place some diamonds first"); return; }
  busy = true;
  selectedGroup = null;
  const color = src.diamond;
  const group = byDistance(adjacentGroup(src), src);
  const taken = group.slice(0, room); // place only as many as fit, no more
  const step = stepFor(taken.length);
  taken.forEach((cell, i) => leaveAnimation(cell, i * step));
  playBeep(440);
  await wait(300 + taken.length * step);
  taken.forEach(cell => { cell.diamond = null; });
  tray[color] = (tray[color] || 0) + taken.length;
  flashCell = null;
  flashGroupSet = null;
  spendMove();
  busy = false;
  renderAll();
  if (taken.length < group.length) showToast(`Tray only had room for ${taken.length} of ${group.length}`);
  checkWin();
}

// the flashing adjacent group is carried onto free spots of its color (only as many as fit)
async function moveFlashed(dest) {
  const src = flashCell;
  if (!src || !src.diamond || dest.diamond) return;
  busy = true;
  const color = src.diamond;
  const spots = byDistance(emptyCellsOf(color), dest);
  const movers = byDistance(adjacentGroup(src), src).slice(0, spots.length); // only as many as fit
  const step = stepFor(movers.length);
  movers.forEach((cell, i) => leaveAnimation(cell, i * step));
  playBeep(440);
  await wait(300 + movers.length * step);
  const landing = new Map();
  movers.forEach((cell, i) => {
    cell.diamond = null;
    spots[i].diamond = color;
    spots[i].revealed = true;
    landing.set(spots[i], i * step);
  });
  flashCell = null;
  flashGroupSet = null;
  coins += movers.length;
  coinCountEl.textContent = coins;
  playBeep(660);
  spendMove();
  checkParts();
  renderBoard(landing);
  renderTray();
  await wait(340 + movers.length * step);
  busy = false;
  renderAll();
  checkWin();
}

// the held tray group goes onto the free spots of its color (nearest to the tap first)
async function placeFromTray(dest) {
  const color = selectedGroup;
  if (!color || !tray[color] || dest.diamond) return;
  busy = true;
  const spots = byDistance(emptyCellsOf(color), dest);
  const n = Math.min(tray[color], spots.length);
  const step = stepFor(n);
  const landing = new Map();
  for (let i = 0; i < n; i++) {
    spots[i].diamond = color;
    spots[i].revealed = true;
    landing.set(spots[i], i * step);
  }
  tray[color] -= n;
  if (tray[color] <= 0) delete tray[color];
  selectedGroup = null;
  coins += n;
  coinCountEl.textContent = coins;
  playBeep(660);
  spendMove();
  checkParts();
  renderBoard(landing);
  renderTray();
  await wait(340 + n * step);
  busy = false;
  renderAll();
  checkWin();
}

/* Whole areas of the apple (all red, all white, the stem...) give a bonus chime */
function isColorComplete(color) {
  return allCells().every(cell => cell.target !== color || isCorrect(cell));
}

function checkParts() {
  ALL_COLORS.forEach(col => {
    if (!partsDone.has(col) && isColorComplete(col)) {
      partsDone.add(col);
      coins += 10;
      coinCountEl.textContent = coins;
      chime();
      showToast(`${COLOR_LABEL[col]} part complete! +10`);
    }
  });
}

/* ---------- 6. Win condition & level progression ---------- */
// no legal action left: nothing in the tray can be placed, no wrong group has a free spot,
// and there is no room in the tray to lift anything
function isStuck() {
  if (trayColors().some(colorHasSpace)) return false;
  const wrong = allCells().filter(cell => cell.diamond && !isCorrect(cell));
  if (wrong.some(cell => colorHasSpace(cell.diamond))) return false;
  if (wrong.length && trayTotal() < trayCap) return false;
  return true;
}

function showLose(title, msg) {
  loseBanner.textContent = title;
  loseMsg.textContent = msg;
  setTimeout(() => loseOverlay.classList.remove("hidden"), 400);
}

function checkWin() {
  if (!allCells().every(isCorrect)) {
    if (isStuck()) showLose("Tray jammed!", "No diamond can move any more - try again.");
    return;
  }

  const reward = 10 + currentLevel;             // later levels pay a bit more
  rewardAmountEl.textContent = `x${reward}`;
  coins += reward;
  coinCountEl.textContent = coins;

  renderWinThumb();

  const banner = document.querySelector(".win-card .banner");
  const morePictures = currentLevel === 1 && stage < IMAGES.length - 1;
  banner.textContent = currentLevel >= MAX_LEVEL ? "All enemies defeated!" : `${currentPicture().name} revealed!`;

  const nextBtn = document.getElementById("nextBtn");
  nextBtn.textContent = morePictures ? "Next picture" : (currentLevel >= MAX_LEVEL ? "Play again" : "Next");

  setTimeout(() => winOverlay.classList.remove("hidden"), 300);
}

/* The Congrats card shows the finished apple as a small mosaic */
function renderWinThumb() {
  winThumbEl.innerHTML = "";
  winThumbEl.style.gridTemplateColumns = `repeat(${COLS}, minmax(0, 1fr))`;
  winThumbEl.style.gridTemplateRows = `repeat(${ROWS}, 1fr)`;
  PATTERN.forEach(row => row.forEach(ch => {
    const px = document.createElement("i");
    px.className = `mini-${COLOR_NAME[ch]}`;
    winThumbEl.appendChild(px);
  }));
}

function goToLevel(level) {
  stage = 0;
  currentLevel = Math.max(1, Math.min(MAX_LEVEL, level));
  highestUnlocked = Math.max(highestUnlocked, currentLevel);
  buildBoard();
}

function updateLevelUI() {
  levelLabelEl.textContent = currentLevel === 1
    ? `Level 1 · ${currentPicture().name} (${stage + 1}/${IMAGES.length})`
    : `Level ${currentLevel} · ${currentPicture().name}`;

  lock7Btn.classList.toggle("locked", highestUnlocked < 7);
  lock11Btn.classList.toggle("locked", highestUnlocked < 11);
  lock7Btn.querySelector(".icon").textContent = highestUnlocked >= 7 ? "▶️" : "🔒";
  lock11Btn.querySelector(".icon").textContent = highestUnlocked >= 11 ? "▶️" : "🔒";
}

/* ---------- 7. Buttons ---------- */
// the magic wand performs one correct GROUP move for the player
document.getElementById("hintBtn").addEventListener("click", () => {
  if (busy) return;
  if (hintCharges <= 0) { showToast(currentLevel > 7 ? "No hints on this level" : "No hints left"); return; }

  // the wand only POINTS at a good next move; the player still makes it
  const ready = trayColors().find(col => colorHasSpace(col));
  if (ready) {
    selectedGroup = null;
    flashCell = null;
    flashGroupSet = null;
    renderAll();
    showToast(`Hint: tap a twinkling ${ready} diamond in the tray, then a free ${ready} spot`);
  } else {
    const movable = allCells().find(cell => cell.diamond && !isCorrect(cell) && colorHasSpace(cell.diamond));
    const wrong = movable || allCells().find(cell => cell.diamond && !isCorrect(cell));
    if (!wrong) return;
    selectedGroup = null;
    flashCell = wrong;
    flashGroupSet = new Set(adjacentGroup(wrong));
    renderAll();
    showToast(movable
      ? `Hint: tap a free ${wrong.diamond} spot to place the flashing side-by-side diamonds`
      : "Hint: tap the tray to lift the flashing side-by-side diamonds and free their spots");
  }
  hintCharges--;
  hintBadge.textContent = hintCharges;
  if (hintCharges <= 0) hintBadge.style.display = "none";
});

lock7Btn.addEventListener("click", () => {
  if (highestUnlocked < 7) { showToast("Reach Level 7 to unlock"); return; }
  goToLevel(7);
});

lock11Btn.addEventListener("click", () => {
  if (highestUnlocked < 11) { showToast("Reach Level 11 to unlock"); return; }
  goToLevel(11);
});

document.getElementById("retryBtn").addEventListener("click", () => {
  loseOverlay.classList.add("hidden");
  buildBoard();
});

document.getElementById("restartBtn").addEventListener("click", () => {
  winOverlay.classList.add("hidden");
  loseOverlay.classList.add("hidden");
  buildBoard();          // reshuffles the SAME level, doesn't change progress
});

document.getElementById("nextBtn").addEventListener("click", () => {
  winOverlay.classList.add("hidden");
  if (currentLevel === 1 && stage < IMAGES.length - 1) {   // next picture of level 1
    stage++;
    buildBoard();
    return;
  }
  if (currentLevel >= MAX_LEVEL) {
    goToLevel(1);         // finished level 11 - loop back to the start
  } else {
    goToLevel(currentLevel + 1);
  }
});

document.getElementById("moreCoinsBtn").addEventListener("click", () => {
  coins += 120;
  coinCountEl.textContent = coins;
  showToast("+120 coins!");
});

/* ---------- 8. Small helpers ---------- */
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove("show"), 1200);
}

let audioCtx;
function playBeep(freq) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.18);
  } catch (e) { /* audio not available, ignore */ }
}

function chime() {
  playBeep(660);
  setTimeout(() => playBeep(880), 120);
  setTimeout(() => playBeep(1100), 240);
}

/* ---------- 9. Boot ---------- */
// the game always starts fresh on Level 1
currentLevel = 1;
highestUnlocked = 1;
buildBoard();
