const SIZE = 12;
const TIME_LIMIT = 90; // Ժամանակի սահման՝ խաղը դժվարացնելու համար

const BASE_PIECES = [
  { name: 'Քառակուսի 1×1', color: '#FF6B6B', shape: [[0,0]] },
  { name: 'Դոմինո 1×2',    color: '#16A085', shape: [[0,0],[0,1]] },
  { name: 'Անկյուն',      color: '#1ABC9C', shape: [[0,0],[1,0],[1,1]] },
  { name: 'Գիծ 3',        color: '#9B59B6', shape: [[0,0],[0,1],[0,2]] },
  { name: 'Քառակուսի 2×2', color: '#2ECC71', shape: [[0,0],[0,1],[1,0],[1,1]] },
  { name: 'T ֆիգուր',     color: '#E91E63', shape: [[0,1],[1,0],[1,1],[1,2]] },
  { name: 'L ֆիգուր',     color: '#3498DB', shape: [[0,0],[1,0],[2,0],[2,1]] },
  { name: 'Z ֆիգուր',     color: '#F39C12', shape: [[0,0],[0,1],[1,1],[1,2]] },
  { name: 'Գիծ 4',        color: '#8E44AD', shape: [[0,0],[0,1],[0,2],[0,3]] },
  { name: 'Plus',         color: '#E67E22', shape: [[1,0],[0,1],[1,1],[2,1],[1,2]] }
];

// Ընթացիկ հասանելի ֆիգուրները (փոփոխական՝ ամեն տեղադրումից հետո թարմացվում է)
let PIECES = [BASE_PIECES[0]];

// «Պայուսակ»՝ ապահովում է, որ բոլոր ֆիգուրները հայտնվեն նախքան որևէ մեկը կրկնվի
let pieceBag = [];

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function refillBag() {
  pieceBag = shuffleArray(BASE_PIECES.map(p => ({ ...p })));
}

function drawPiece() {
  if (pieceBag.length === 0) refillBag();
  return pieceBag.pop();
}

function peekNextPiece() {
  if (pieceBag.length === 0) refillBag();
  return pieceBag[pieceBag.length - 1];
}

// Սկզբում տեղադրվող ֆիգուրների տեսակները (ինդեքսներ BASE_PIECES-ում)
// Ամեն «Նոր խաղ»-ի ժամանակ դրանք կստանան ՊԱՏԱՀԱԿԱՆ դիրք և ՊԱՏԱՀԱԿԱՆ պտույտ
const INITIAL_PIECE_TYPES = [4, 6, 5, 3, 2, 9];

// Փորձում է տվյալ ֆիգուրի (արդեն պտտված shape-ի) համար գտնել պատահական,
// դատարկ և տեղավորվող դիրք՝ tempBoard-ի վրա
function findRandomFit(shape, tempBoard) {
  const positions = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      let fits = true;
      for (const [dr, dc] of shape) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || rr >= SIZE || cc < 0 || cc >= SIZE || tempBoard[rr][cc]) {
          fits = false;
          break;
        }
      }
      if (fits) positions.push([r, c]);
    }
  }
  if (positions.length === 0) return null;
  return positions[Math.floor(Math.random() * positions.length)];
}

// Ամեն «Նոր խաղ»-ի ժամանակ պատահականորեն հաշվարկում է սկզբնական ֆիգուրների
// տեղերն ու պտույտները (0°, 90°, 180°, 270°) և վերադարձնում է placement-ների
// ցուցակ (առանց ուղղակի board-ի մեջ գրելու), որպեսզի հետո հնարավոր լինի
// տեսանելի անիմացիայով մեկ առ մեկ «տեղադրել» դրանք
function computeInitialPlacements() {
  const tempBoard = Array(SIZE).fill(null).map(() => Array(SIZE).fill(null));
  const placements = [];

  // Խառնել կարգը, որ ֆիգուրների տեղադրման հերթականությունն էլ չլինի կանխատեսելի
  const order = shuffleArray([...INITIAL_PIECE_TYPES]);

  order.forEach(pieceIdx => {
    const base = BASE_PIECES[pieceIdx];
    // Փորձել մի քանի պատահական պտույտի հերթականություն, մինչև գտնվի տեղ
    const rotationOrder = shuffleArray([0, 1, 2, 3]);
    for (const rotation of rotationOrder) {
      const shape = rotateShape(base.shape, rotation);
      const pos = findRandomFit(shape, tempBoard);
      if (pos) {
        const [row, col] = pos;
        for (const [dr, dc] of shape) {
          tempBoard[row + dr][col + dc] = base.color;
        }
        placements.push({ shape, row, col, color: base.color, rotation });
        break;
      }
    }
    // Եթե չկարողացավ տեղավորվել (հազվադեպ), պարզապես բաց ենք թողնում այդ ֆիգուրը
  });

  return placements;
}

// Տեսանելիորեն, մեկ առ մեկ, պտտվելով ու հայտնվելով տեղադրում է սկզբնական
// ֆիգուրները դաշտում (board-ը արդեն պետք է դատարկ լինի)
function animateInitialPlacements(placements) {
  const cells = document.querySelectorAll('.cell');
  placements.forEach((placement, idx) => {
    setTimeout(() => {
      const { shape, row, col, color } = placement;

      // Գրանցել board տվյալների մեջ
      for (const [dr, dc] of shape) {
        board[row + dr][col + dc] = color;
      }

      // Տեսանելի պտտվող-հայտնվող անիմացիա (նույն placePop էֆեկտը, ինչ
      // սովորական տեղադրման ժամանակ)
      shape.forEach(([dr, dc], i) => {
        const r = row + dr;
        const c = col + dc;
        const cell = cells[r * SIZE + c];
        if (!cell) return;
        cell.style.backgroundColor = color;
        cell.classList.add('filled', 'placing');
        cell.style.animationDelay = `${i * 40}ms`;
      });

      const animDuration = 550 + shape.length * 40;
      setTimeout(() => {
        shape.forEach(([dr, dc]) => {
          const r = row + dr;
          const c = col + dc;
          const cell = cells[r * SIZE + c];
          if (cell) {
            cell.classList.remove('placing');
            cell.style.animationDelay = '';
          }
        });
        updateProgress();
      }, animDuration);
    }, idx * 260); // ամեն ֆիգուրը հայտնվում է հերթով, մեկը մյուսից հետո
  });
}

let board = Array(SIZE).fill(null).map(() => Array(SIZE).fill(null));
let selectedPieceIndex = 0;
let currentRotation = 0;
// history stores { board, placedPiece, placedRotation } so undo restores both board and the piece that was used
let history = [];
let timeLeft = TIME_LIMIT;
let timerId = null;
let gameOver = false;
let hintTimerId = null;
// Վերջին վանդակը, որի վրայով անցել է մկնիկը (որպեսզի պտտելուց հետո
// դաշտի պրևյուն էլ անմիջապես թարմացվի, առանց մկնիկը կրկին շարժելու)
let lastHoverCell = null;

function rotateShape(shape, times = 1) {
  let s = shape.map(([r, c]) => [r, c]);
  for (let t = 0; t < times; t++) {
    s = s.map(([r, c]) => [c, -r]);
    const minR = Math.min(...s.map(p => p[0]));
    const minC = Math.min(...s.map(p => p[1]));
    s = s.map(([r, c]) => [r - minR, c - minC]);
  }
  return s;
}

function getCurrentShape() {
  return rotateShape(PIECES[selectedPieceIndex].shape, currentRotation);
}

function createBoard() {
  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.row = r;
      cell.dataset.col = c;
      cell.addEventListener('click', () => placePiece(r, c));
      cell.addEventListener('mouseenter', () => previewPiece(r, c));
      cell.addEventListener('mouseleave', clearHoverState);
      boardEl.appendChild(cell);
    }
  }
}

function renderBoard() {
  const cells = document.querySelectorAll('.cell');
  cells.forEach(cell => {
    // Չխանգարել ընթացիկ placing անիմացիային
    if (cell.classList.contains('placing')) return;
    const r = +cell.dataset.row;
    const c = +cell.dataset.col;
    cell.classList.remove('filled', 'preview', 'invalid', 'hint');
    cell.style.backgroundColor = '';
    if (board[r][c]) {
      cell.style.backgroundColor = board[r][c];
      cell.classList.add('filled');
    }
  });
  updateProgress();
}

function createPiecesUI() {
  const container = document.getElementById('pieces');
  container.innerHTML = '';

  // Պատուհանում միշտ ցուցադրել միայն մեկ՝ ընթացիկ ֆիգուրը (իր ընթացիկ պտույտով)
  const piece = PIECES[0];
  if (!piece) return;
  const shape = getCurrentShape();

  const div = document.createElement('div');
  div.className = 'piece selected';
  div.onclick = () => selectPiece(0);

  const maxR = Math.max(...shape.map(p => p[0])) + 1;
  const maxC = Math.max(...shape.map(p => p[1])) + 1;
  const grid = document.createElement('div');
  grid.className = 'piece-grid';
  // Չափը վերցնում ենք CSS-ից, որ բջիջները ճշգրիտ լինեն և իրար մեջ չմտնեն
  grid.style.gridTemplateColumns = `repeat(${maxC}, var(--piece-cell, 36px))`;
  grid.style.gridTemplateRows = `repeat(${maxR}, var(--piece-cell, 36px))`;

  for (let r = 0; r < maxR; r++) {
    for (let c = 0; c < maxC; c++) {
      const cell = document.createElement('div');
      cell.className = 'piece-cell';
      if (shape.some(([pr, pc]) => pr === r && pc === c)) {
        cell.style.backgroundColor = piece.color;
        cell.classList.add('filled');
      }
      grid.appendChild(cell);
    }
  }

  div.appendChild(grid);
  container.appendChild(div);

  // Կողքից՝ նախապես ցուցադրել նաև հաջորդ ֆիգուրը (միայն նախադիտում,
  // չընտրվող, չպտտվող. պատրաստի իր հիմնական՝ 0° տեսքով)
  renderNextPiecePreview();
}

// Ցույց է տալիս, թե ինչ ֆիգուր կգա ընթացիկից հետո (առանց այն «քաշելու»
// պայուսակից, պարզապես նայում է դրա գագաթը)
function renderNextPiecePreview() {
  const nextEl = document.getElementById('next-piece');
  if (!nextEl) return;
  nextEl.innerHTML = '';

  // Ճշգրիտ հաշվարկ. նույն «ամենադժվարը» ալգորիթմը, ինչ getNextPlayablePiece-ը
  // իրականում կկիրառի, բայց առանց իրական պայուսակը փոփոխելու (զուտ նախադիտում)
  const preview = computeNextPiecePreview();
  if (!preview) return;
  const { piece, shape } = preview;

  const maxR = Math.max(...shape.map(p => p[0])) + 1;
  const maxC = Math.max(...shape.map(p => p[1])) + 1;
  nextEl.style.gridTemplateColumns = `repeat(${maxC}, 20px)`;
  nextEl.style.gridTemplateRows = `repeat(${maxR}, 20px)`;

  for (let r = 0; r < maxR; r++) {
    for (let c = 0; c < maxC; c++) {
      const cell = document.createElement('div');
      cell.className = 'piece-cell';
      if (shape.some(([pr, pc]) => pr === r && pc === c)) {
        cell.style.backgroundColor = piece.color;
        cell.classList.add('filled');
      }
      nextEl.appendChild(cell);
    }
  }
}

// Հաշվարկում է, թե կոնկրետ ո՞ր ֆիգուրը (և ո՞ր պտույտով) կտրվի հաջորդիվ՝
// գործածելով նույն «ամենադժվարը գտիր» տրամաբանությունը, ինչ
// getNextPlayablePiece()-ը, բայց միայն կարդում է վիճակը, ոչինչ չի փոփոխում
// (իրական պայուսակին ձեռք չի տալիս), որ նախադիտումը միշտ 100% ճիշտ լինի
function computeNextPiecePreview() {
  // Հաջորդ ֆիգուրը պարզապես պատահական հաջորդ ֆիգուրն է,
  // առանց դաշտին համապատասխանեցնելու։
  if (pieceBag.length === 0) {
    refillBag();
  }

  if (pieceBag.length === 0) return null;

  const piece = pieceBag[pieceBag.length - 1];
  return {
    piece,
    rotation: 0,
    shape: rotateShape(piece.shape, 0)
  };
}

function shufflePieces() {
  if (gameOver) return;

  // Փոխել ընթացիկ ֆիգուրը պատահական նոր ֆիգուրով
  getNextPlayablePiece();
  selectedPieceIndex = 0;
  currentRotation = 0;
  createPiecesUI();
  document.getElementById('selected-info').textContent =
    `Ընտրված՝ ${PIECES[0].name}`;
}

function selectPiece(idx) {
  if (gameOver) return;
  selectedPieceIndex = idx;
  currentRotation = 0;
  createPiecesUI();
  document.getElementById('selected-info').textContent = `Ընտրված՝ ${PIECES[idx].name}`;
}

function rotatePiece() {
  if (gameOver) return;

  const pieceEl = document.querySelector('#pieces .piece');
  if (!pieceEl || pieceEl.classList.contains('rotating')) return;

  // Տեսանելի պտտման անիմացիա (90°)
  pieceEl.classList.add('rotating');

  // Անիմացիայի կեսում արդեն թարմացնել տվյալները, վերջում՝ նոր տեսքը
  setTimeout(() => {
    currentRotation = (currentRotation + 1) % 4;
    createPiecesUI();
    document.getElementById('selected-info').textContent =
      `Ընտրված՝ ${PIECES[selectedPieceIndex].name} (${currentRotation * 90}°)`;

    // Նոր ֆիգուրի վրա թեթև «պուլս» + մաքրել rotating դասը
    const newPieceEl = document.querySelector('#pieces .piece');
    if (newPieceEl) {
      newPieceEl.classList.add('just-rotated');
      setTimeout(() => newPieceEl.classList.remove('just-rotated'), 420);
    }

    // Եթե մկնիկը արդեն դաշտի վրայով է, անմիջապես թարմացնել պրևյուն էլ,
    // որ պտտված ֆիգուրը երևա հենց դաշտում՝ առանց մկնիկը շարժելու
    if (lastHoverCell) {
      previewPiece(lastHoverCell.row, lastHoverCell.col);
    }
  }, 320); // համընկնում է CSS անիմացիայի հետ
}

// Հաշվում է, թե տվյալ shape-ը (կոնկրետ պտույտով) դաշտի քանի տարբեր
// դիրքում կարող է տեղավորվել ընթացիկ վիճակում
function getPlacementOptionsCount(shape) {
  let count = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (canPlace(shape, r, c)) count++;
    }
  }
  return count;
}

// Փորձարկում է ֆիգուրի 4 պտույտները և վերադարձնում է ամենասահմանափակը՝
// այն պտույտը, որը ունի ամենաքիչ (բայց 0-ից մեծ) հնարավոր տեղադրում։
// Սա նշանակում է, որ ֆիգուրը դեռ տեղավորելի է, բայց ամենադժվար ձևով։
function getHardestRotationStats(piece) {
  let best = null; // { rotation, shape, options }
  for (let rot = 0; rot < 4; rot++) {
    const shape = rotateShape(piece.shape, rot);
    const options = getPlacementOptionsCount(shape);
    if (options > 0 && (best === null || options < best.options)) {
      best = { rotation: rot, shape, options };
    }
  }
  return best; // null, եթե ոչ մի պտույտով տեղ չկա
}

function hasAnyValidPlacement(shape) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (canPlace(shape, r, c)) return true;
    }
  }
  return false;
}

function getNextPlayablePiece() {
  // Ֆիգուրները տրվում են պատահական հերթականությամբ (շաղված պայուսակից)։
  // Խաղը չի ընտրում հատուկ «մեզ հարմար» ֆիգուր՝ կարող է գալ նաև
  // այնպիսին, որի համար տվյալ պահին դաշտում տեղ չկա։
  // Օգտագործում ենք pop(), որպեսզի «Հաջորդը» նախադիտումը միշտ
  // ճիշտ համընկնի իրական հաջորդ ֆիգուրի հետ։
  if (pieceBag.length === 0) refillBag();

  const chosen = pieceBag.pop();

  PIECES[0] = chosen;
  currentRotation = 0;
  return chosen;
}

function canPlace(shape, row, col) {
  for (const [dr, dc] of shape) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return false;
    if (board[r][c]) return false;
  }
  return true;
}

function placePiece(row, col) {
  if (gameOver) return;
  const shape = getCurrentShape();
  if (!canPlace(shape, row, col)) return;

  // Պահել board-ը և տեղադրվող ֆիգուրը (որ undo-ն վերականգնի երկուսն էլ)
  const placedPiece = { ...PIECES[selectedPieceIndex] };
  const placedRotation = currentRotation;
  history.push({
    board: JSON.parse(JSON.stringify(board)),
    placedPiece,
    placedRotation
  });

  const color = PIECES[selectedPieceIndex].color;
  const cells = document.querySelectorAll('.cell');

  // Նախ լրացնել board-ը
  for (const [dr, dc] of shape) {
    board[row + dr][col + dc] = color;
  }

  // Ցույց տալ շարժման/հայտնվելու պրոցեսը դաշտում (աստիճանաբար)
  shape.forEach(([dr, dc], i) => {
    const r = row + dr;
    const c = col + dc;
    const cell = cells[r * SIZE + c];
    if (!cell) return;
    cell.style.backgroundColor = color;
    cell.classList.add('filled', 'placing');
    // Փոքր delay, որ երևա հերթականությամբ «շարժվելու» էֆեկտը
    cell.style.animationDelay = `${i * 45}ms`;
  });

  // Անիմացիայի ավարտից հետո մաքրել temporary դասերը
  const animDuration = 550 + shape.length * 45;
  setTimeout(() => {
    shape.forEach(([dr, dc]) => {
      const r = row + dr;
      const c = col + dc;
      const cell = cells[r * SIZE + c];
      if (cell) {
        cell.classList.remove('placing');
        cell.style.animationDelay = '';
      }
    });
  }, animDuration);

  // Տեղադրված ֆիգուրի փոխարեն անմիջապես ցուցադրել միայն մեկ նոր ֆիգուր
  getNextPlayablePiece();
  selectedPieceIndex = 0;
  currentRotation = 0;
  createPiecesUI();
  document.getElementById('selected-info').textContent =
    `Ընտրված՝ ${PIECES[0].name}`;

  updateProgress();
  checkWin();
}

function previewPiece(row, col) {
  if (gameOver) return;
  lastHoverCell = { row, col };
  clearPreview();
  const shape = getCurrentShape();
  const valid = canPlace(shape, row, col);
  const cells = document.querySelectorAll('.cell');
  for (const [dr, dc] of shape) {
    const r = row + dr;
    const c = col + dc;
    if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) {
      const cell = cells[r * SIZE + c];
      cell.classList.add(valid ? 'preview' : 'invalid');
      if (valid) cell.style.backgroundColor = PIECES[selectedPieceIndex].color;
    }
  }
}

function clearPreview() {
  renderBoard();
}

function clearHoverState() {
  lastHoverCell = null;
  clearPreview();
}

function undo() {
  if (gameOver || history.length === 0) return;
  const entry = history.pop();
  board = entry.board;

  // Վերադարձնել տեղադրված ֆիգուրը որպես ընթացիկ, իսկ ընթացիկը հետ դնել պայուսակ
  if (entry.placedPiece) {
    if (PIECES[0]) {
      pieceBag.push(PIECES[0]);
    }
    PIECES[0] = entry.placedPiece;
    currentRotation = entry.placedRotation || 0;
    selectedPieceIndex = 0;
    createPiecesUI();
    document.getElementById('selected-info').textContent =
      `Ընտրված՝ ${PIECES[0].name}` +
      (currentRotation ? ` (${currentRotation * 90}°)` : '');
  }

  renderBoard();
}

function clearBoard() {
  if (gameOver) return;
  // clearBoard-ը չի պահում ֆիգուր, միայն board (undo-ն կվերադարձնի միայն դաշտը)
  history.push({ board: JSON.parse(JSON.stringify(board)), placedPiece: null, placedRotation: 0 });
  board = Array(SIZE).fill(null).map(() => Array(SIZE).fill(null));
  renderBoard();
}

function showHint() {
  if (gameOver || hintTimerId) return;
  const shape = getCurrentShape();
  let found = false;
  outer:
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (canPlace(shape, r, c)) {
        const cells = document.querySelectorAll('.cell');
        for (const [dr, dc] of shape) {
          const cell = cells[(r + dr) * SIZE + (c + dc)];
          cell.classList.add('hint');
        }
        found = true;
        break outer;
      }
    }
  }
  if (!found) return;

  document.getElementById('hintBtn').disabled = true;
  hintTimerId = setTimeout(() => {
    renderBoard();
    hintTimerId = null;
    document.getElementById('hintBtn').disabled = false;
  }, 1600);
}

function autoSolve() {
  if (gameOver) return;
  document.getElementById('solveBtn').disabled = true;

  function step() {
    if (gameOver) return;
    const shape = getCurrentShape();
    let placed = false;
    outer:
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (canPlace(shape, r, c)) {
          const placedPiece = { ...PIECES[selectedPieceIndex] };
          const placedRotation = currentRotation;
          history.push({
            board: JSON.parse(JSON.stringify(board)),
            placedPiece,
            placedRotation
          });
          const color = PIECES[selectedPieceIndex].color;
          for (const [dr, dc] of shape) {
            board[r + dr][c + dc] = color;
          }
          getNextPlayablePiece();
          selectedPieceIndex = 0;
          currentRotation = 0;
          createPiecesUI();
          document.getElementById('selected-info').textContent =
            `Ընտրված՝ ${PIECES[0].name}`;
          renderBoard();
          placed = true;
          break outer;
        }
      }
    }
    if (placed) {
      setTimeout(step, 100);
    } else {
      document.getElementById('solveBtn').disabled = false;
      checkWin();
    }
  }
  step();
}

function checkWin() {
  let filled = 0;
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++)
      if (board[r][c]) filled++;

  if (filled === SIZE * SIZE) {
    gameOver = true;
    stopTimer();
    document.getElementById('win').style.display = 'flex';
  }
}

function updateProgress() {
  let filled = 0;
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++)
      if (board[r][c]) filled++;
  const percent = Math.round((filled / (SIZE * SIZE)) * 100);
  document.getElementById('progress').style.width = percent + '%';
  document.getElementById('fill-info').textContent = `Լրացված՝ ${percent}%`;
}

function startTimer() {
  timeLeft = TIME_LIMIT;
  updateTimerDisplay();
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (gameOver) return;
    timeLeft--;
    updateTimerDisplay();
    if (timeLeft <= 0) {
      clearInterval(timerId);
      loseGame();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerId);
}

function updateTimerDisplay() {
  const el = document.getElementById('timer');
  el.textContent = '⏱ ' + timeLeft;
  el.classList.toggle('warn', timeLeft <= 15);
}

function loseGame() {
  if (gameOver) return;
  gameOver = true;
  stopTimer();
  document.getElementById('lose-reason').textContent = '⏰ Ժամանակը վերջացավ։ Պարտվեցիր';
  document.getElementById('lose').style.display = 'flex';
}

function newGame() {
  board = Array(SIZE).fill(null).map(() => Array(SIZE).fill(null));
  refillBag();
  PIECES = [drawPiece()];
  history = [];
  currentRotation = 0;
  selectedPieceIndex = 0;
  gameOver = false;
  clearTimeout(hintTimerId);
  hintTimerId = null;

  document.getElementById('win').style.display = 'none';
  document.getElementById('lose').style.display = 'none';
  document.getElementById('hintBtn').disabled = false;
  document.getElementById('solveBtn').disabled = false;

  // Հաշվարկել սկզբնական ֆիգուրների պատահական դիրքերն ու պտույտները
  // (առայժմ միայն հաշվարկ, դեռ դաշտում չեն երևում)
  const initialPlacements = computeInitialPlacements();

  // Դատարկ դաշտ սկզբում
  renderBoard();

  // Կողքի «Ընթացիկ ֆիգուր» պատուհանում էլ ցույց տալ պտտվող-հայտնվող
  // անիմացիա (նույն էֆեկտը, ինչ սովորական Պտտել կոճակի ժամանակ)
  createPiecesUI();
  const pieceEl = document.querySelector('#pieces .piece');
  if (pieceEl) {
    pieceEl.classList.add('rotating');
    setTimeout(() => pieceEl.classList.remove('rotating'), 400);
  }
  document.getElementById('selected-info').textContent = `Ընտրված՝ ${PIECES[0].name}`;

  // Դաշտում՝ սկզբնական ֆիգուրները հայտնվում են մեկը մյուսից հետո՝
  // իրական պտտվող-«ֆոֆֆի» անիմացիայով
  animateInitialPlacements(initialPlacements);

  startTimer();
}

document.addEventListener('keydown', e => {
  // Space — պտտել ընթացիկ ֆիգուրը
  if (e.code === 'Space') {
    e.preventDefault();
    rotatePiece();
    return;
  }

  // Shift — ցույց տալ հուշում
  if (e.key === 'Shift') {
    e.preventDefault();
    showHint();
    return;
  }

  // R — նույնպես պտտել
  if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    rotatePiece();
    return;
  }

  // Ctrl/Cmd + Z — հետ քայլ
  if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    undo();
  }
});

createBoard();
newGame();
