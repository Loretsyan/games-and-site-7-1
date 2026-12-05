const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const levelEl = document.getElementById('level');
const startOverlay = document.getElementById('startOverlay');
const endOverlay = document.getElementById('endOverlay');
const endTitle = document.getElementById('endTitle');
const endMsg = document.getElementById('endMsg');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const hint = document.getElementById('hint');
const shootBtn = document.getElementById('shootBtn');

// roundRect polyfill
CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
  const r = typeof radii === 'number' ? radii : (Array.isArray(radii) ? radii[0] : 0);
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  this.moveTo(x + rr, y);
  this.arcTo(x + w, y, x + w, y + h, rr);
  this.arcTo(x + w, y + h, x, y + h, rr);
  this.arcTo(x, y + h, x, y, rr);
  this.arcTo(x, y, x + w, y, rr);
  this.closePath();
  return this;
};

let W, H, dpr;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (paddle) {
    paddle.y = H - 50;
    paddle.w = Math.min(130, W * 0.30);
    paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));
    targetPaddleX = Math.max(0, Math.min(W - paddle.w, targetPaddleX));
  }
  // Ball is never stuck, no need to force reset here
  createStars();
}

let score = 0;
let lives = 3;
let level = 1;
let running = false;
let animationId = null;
let time = 0;
let baseSpeed = 4.5; // pixels per frame at 60 FPS — always constant
let paddleSpeed = 8;
let targetPaddleX = 0;
let extraAmmo = 0;
let lastTime = 0;
const TARGET_FPS = 60;
const FRAME_TIME = 1 / TARGET_FPS; // ~0.01667 s

// How many seconds a ball stays fire after hitting the paddle
const FIRE_DURATION = 9;

const paddle = { w: 110, h: 16, x: 0, y: 0, color: '#39ff14' };

const ballColors = [
  { core: '#ffffff', mid: '#39ff14', outer: '#00cc00', glow: '#39ff14' },
  { core: '#ffffff', mid: '#ccff00', outer: '#99cc00', glow: '#ccff00' },
  { core: '#ffffff', mid: '#00ffcc', outer: '#00aa88', glow: '#00ffaa' },
  { core: '#ffffff', mid: '#bf00ff', outer: '#8800cc', glow: '#bf00ff' },
  { core: '#ffffff', mid: '#ff00aa', outer: '#cc0088', glow: '#ff00aa' },
  { core: '#ffffff', mid: '#00e5ff', outer: '#00aacc', glow: '#00e5ff' }
];

const fireColors = [
  { core: '#ffffff', mid: '#ff6600', outer: '#ff2200', glow: '#ff4400' },
  { core: '#ffffaa', mid: '#ff8800', outer: '#cc3300', glow: '#ff6600' },
  { core: '#ffffff', mid: '#ffaa00', outer: '#ff5500', glow: '#ff8800' }
];

const monsterColors = [
  { core: '#ffffff', mid: '#ff0044', outer: '#880022', glow: '#ff0066' },
  { core: '#ffaaaa', mid: '#cc00ff', outer: '#660088', glow: '#ff00aa' }
];

let ballColorIndex = 0;

function createBall(stuck) {
  return {
    x: paddle.x + paddle.w / 2,
    y: paddle.y - 9,
    r: 6,
    dx: 0,
    dy: 0,
    speed: baseSpeed,
    stuck: false, // never stuck — ball always free
    color: ballColors[ballColorIndex % ballColors.length],
    trails: [],
    fire: false,
    monster: false,
    fireTimer: 0,
    monsterTimer: 0,
    pierceLeft: 0,
  };
}

let balls = [];
let bricks = [];
let particles = [];
let stars = [];
let floatingScores = [];
let powerUps = [];
let walls = [];
let lasers = [];

const brickColors = [
  ['#39ff14', '#1a9900'],
  ['#ccff00', '#889900'],
  ['#00ffcc', '#009977'],
  ['#bf00ff', '#660099'],
  ['#ff0088', '#990055'],
  ['#00e5ff', '#0088aa']
];

function createStars() {
  stars = [];
  const count = Math.floor((W * H) / 2800);
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      size: Math.random() * 2.0 + 0.25,
      alpha: Math.random() * 0.75 + 0.15,
      twinkle: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.025 + 0.006,
      hue: Math.random() > 0.7 ? (Math.random() > 0.5 ? '#39ff14' : '#ccff00') : '#e0ffe8'
    });
  }
}

function createLevel(lvl) {
  bricks = [];
  powerUps = [];
  walls = [];

  // 100 progressively harder levels.
  const difficulty = Math.min(1, (lvl - 1) / 99);
  const cols = Math.min(24, Math.max(9, Math.floor(W / 30) + Math.floor(lvl / 8)));
  const rows = Math.min(15, 6 + Math.floor(lvl / 9));
  const brickW = Math.max(14, Math.floor((W - 20) / cols) - 3);
  const brickH = Math.max(9, Math.min(15, H * 0.014));
  const gap = 3;
  const totalW = cols * (brickW + gap) - gap;
  const offsetX = (W - totalW) / 2;
  const offsetY = Math.max(72, H * 0.105);

  // Deterministic pattern per level, so every level is reproducible.
  const seed = (lvl * 9301 + 49297) % 233280;
  let randState = seed;
  const rand = () => {
    randState = (randState * 9301 + 49297) % 233280;
    return randState / 233280;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let active;
      if (lvl <= 5) {
        active = (r + c + lvl) % 3 !== 0;
      } else {
        const density = 0.72 + difficulty * 0.15;
        active = rand() < density;
        // Keep a few lanes open so the ball can always enter the formation.
        if (r === 0 && c % Math.max(3, 5 - Math.floor(lvl / 30)) === 0) active = false;
      }
      if (!active) continue;

      const colorPair = brickColors[(r + c + lvl) % brickColors.length];
      let hp = 1;
      if (lvl >= 8 && rand() < Math.min(0.25 + lvl * 0.005, 0.72)) hp = 2;
      if (lvl >= 30 && rand() < Math.min(0.08 + lvl * 0.003, 0.32)) hp = 3;
      if (lvl >= 65 && rand() < 0.08) hp = 4;

      bricks.push({
        x: offsetX + c * (brickW + gap),
        y: offsetY + r * (brickH + gap),
        w: brickW,
        h: brickH,
        alive: true,
        color: colorPair[0],
        glow: colorPair[1],
        hp,
        maxHp: hp,
        barrier: hp >= 4
      });
    }
  }

  // Neon walls with real gaps. The ball can ONLY cross a wall through its gaps.
  // More levels = more walls + narrower/more complex gaps.
  const wallCount = Math.min(4, 1 + Math.floor((lvl - 1) / 28));
  const wallThickness = Math.max(8, Math.min(14, H * 0.013));
  // Walls start just below the bricks — much higher than before
  const bricksBottom = offsetY + rows * (brickH + gap);
  const safeTop = Math.max(bricksBottom + 18, H * 0.30);
  const usable = Math.max(140, H * 0.78 - safeTop);
  const gapCount = lvl < 25 ? 2 : (lvl < 60 ? 2 : 1);
  const gapWidth = Math.max(
    90,
    Math.min(W * (0.32 - difficulty * 0.08), W / (gapCount + 1) * 0.85)
  );

  for (let i = 0; i < wallCount; i++) {
    const y = safeTop + usable * ((i + 1) / (wallCount + 1));
    const openings = [];
    const first = ((lvl * 47 + i * 113) % Math.max(1, Math.floor(W - gapWidth - 30))) + 15;
    for (let g = 0; g < gapCount; g++) {
      let gx = first + g * (W / gapCount);
      gx = Math.max(10, Math.min(W - gapWidth - 10, gx));
      // Alternate sides to force the ball to travel between openings.
      if ((lvl + i + g) % 2 === 0) gx = W - gx - gapWidth;
      openings.push({ x: gx, w: gapWidth });
    }
    openings.sort((a, b) => a.x - b.x);
    walls.push({
      x: 0,
      y,
      w: W,
      h: wallThickness,
      openings,
      color: i % 2 ? '#bf00ff' : '#00e5ff',
      glow: i % 2 ? '#ff00aa' : '#00ffaa'
    });
  }

  // Faster paddle and ball from the very beginning, increasing over 100 levels.
  baseSpeed = 4.5; // միշտ նույն արագություն
  paddleSpeed = Math.min(14 + (lvl - 1) * 0.14, 24);
}

function resetBalls() {
  balls = [createBall(false)];
  balls[0].x = paddle.x + paddle.w / 2;
  balls[0].y = paddle.y - balls[0].r - 3;
  balls[0].speed = baseSpeed;
  // Auto-launch immediately so the ball is never stuck
  const angle = (Math.random() * 0.4 - 0.2) - Math.PI / 2;
  balls[0].dx = Math.cos(angle) * balls[0].speed;
  balls[0].dy = Math.sin(angle) * balls[0].speed;
  normalizeBallSpeed(balls[0]);
}

function nextBallColor() {
  ballColorIndex = (ballColorIndex + 1) % ballColors.length;
  return ballColors[ballColorIndex];
}

function getBallVisualColor(ball) {
  if (ball.monster) return monsterColors[Math.floor(time * 8) % monsterColors.length];
  if (ball.fire) return fireColors[Math.floor(time * 10) % fireColors.length];
  return ball.color;
}


function normalizeBallSpeed(ball) {
  const spd = Math.hypot(ball.dx, ball.dy);
  if (spd < 0.01) {
    // emergency relaunch upward
    ball.dx = (Math.random() - 0.5) * ball.speed * 0.4;
    ball.dy = -Math.abs(ball.speed);
    return;
  }
  const factor = ball.speed / spd;
  ball.dx *= factor;
  ball.dy *= factor;
  // never let vertical component die (classic breakout stall)
  const minDy = ball.speed * 0.28;
  if (Math.abs(ball.dy) < minDy) {
    ball.dy = (ball.dy >= 0 ? 1 : -1) * minDy;
    // re-normalize horizontal so total speed stays correct
    const maxDx = Math.sqrt(Math.max(0, ball.speed * ball.speed - ball.dy * ball.dy));
    ball.dx = Math.sign(ball.dx || 1) * maxDx;
  }
}

function launchBall() {
  // Ball is never stuck. Space / click just gives a small speed boost if needed.
  for (const b of balls) {
    if (b.stuck) {
      b.stuck = false;
      b.color = nextBallColor();
      b.speed = baseSpeed;
      const angle = (Math.random() * 0.5 - 0.25) - Math.PI / 2;
      b.dx = Math.cos(angle) * b.speed;
      b.dy = Math.sin(angle) * b.speed;
    }
  }
}

function updateShootBtn() {
  if (!shootBtn) return;
  if (extraAmmo <= 0) {
    shootBtn.classList.add('no-ammo');
    shootBtn.disabled = true;
  } else {
    shootBtn.classList.remove('no-ammo');
    shootBtn.disabled = false;
  }
}

function shootLaser() {
  if (!running || extraAmmo <= 0) return;
  extraAmmo--;
  updateShootBtn();
  const lx = paddle.x + paddle.w / 2;
  lasers.push({
    x: lx,
    y: paddle.y - 4,
    dy: -14,
    w: 4,
    h: 14,
    life: 1
  });
  // small muzzle flash
  spawnParticles(lx, paddle.y - 2, '#39ff14', 6);
}

function spawnExtraBalls(count, fromX, fromY, fire, monster) {
  for (let i = 0; i < count; i++) {
    if (balls.length >= 10) break;
    const nb = createBall(false);
    nb.x = fromX + (Math.random() - 0.5) * 24;
    nb.y = fromY;
    nb.color = nextBallColor();
    nb.speed = baseSpeed;
    if (fire) { nb.fire = true; nb.fireTimer = FIRE_DURATION; nb.r = 7; }
    if (monster) { nb.monster = true; nb.monsterTimer = 10; nb.pierceLeft = 6; nb.r = 9; }
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.3;
    nb.dx = Math.cos(angle) * nb.speed;
    nb.dy = Math.sin(angle) * nb.speed;
    balls.push(nb);
  }
}

function spawnParticles(x, y, color, count) {
  count = count || 14;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 5.5 + 1.5;
    particles.push({
      x, y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      life: 1,
      decay: 0.018 + Math.random() * 0.02,
      color,
      size: Math.random() * 4.2 + 1.2,
      glow: true
    });
  }
}

function spawnFireParticles(x, y, count) {
  count = count || 10;
  const colors = ['#ff4400', '#ff8800', '#ffaa00', '#ff2200', '#ffff00'];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4 + 1;
    particles.push({
      x, y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed - 1.5,
      life: 1,
      decay: 0.025 + Math.random() * 0.03,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 5 + 1.5,
      glow: true
    });
  }
}

function spawnFloatingScore(points, x, label) {
  floatingScores.push({
    x: x || (Math.random() * (W - 80) + 40),
    y: -20,
    dy: 1.8 + Math.random() * 1.2,
    text: label || ('+' + points),
    life: 1,
    decay: 0.008 + Math.random() * 0.004,
    color: label ? '#ff4400' : ballColors[ballColorIndex % ballColors.length].glow,
    size: label ? 16 : (18 + Math.random() * 6)
  });
}

function spawnPowerUp(x, y) {
  const roll = Math.random();
  let type = 'multiball';
  if (roll < 0.30) type = 'fire';
  else if (roll < 0.45) type = 'monster';
  else if (roll < 0.62) type = 'ammo';

  powerUps.push({
    x: x, y: y, r: 13,
    dy: 0.85 + Math.random() * 0.35, // դանդաղ ու հարմար ընկնում
    dx: (Math.random() - 0.5) * 0.6,  // թեթև կողք — ավելի բնական
    type: type,
    pulse: Math.random() * Math.PI * 2
  });
}

function destroyBrick(b, ball) {
  if (!b.alive) return;
  b.alive = false;

  const multiplier = ball.monster ? 2 : (ball.fire ? 1.75 : 1);
  const pts = Math.round(10 * level * multiplier);
  score += pts;
  scoreEl.textContent = score;

  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  spawnParticles(cx, cy, b.color, ball.monster ? 28 : 20);
  if (ball.fire) {
    spawnFireParticles(cx, cy, 24);
    explodeAround(cx, cy, ball, b);
  }
  spawnFloatingScore(pts, cx);

  // Միշտ նույն արագություն
  ball.speed = baseSpeed;
  normalizeBallSpeed(ball);

  const dropChance = 0.50 + Math.min(level * 0.012, 0.25); // lots of bonuses
  if (Math.random() < dropChance) spawnPowerUp(cx, cy);
  // Extra balls ONLY appear when the player picks up the multiball power-up.
}

// Fire destroys/damages several nearby bricks, making FIRE feel like a real weapon.
function explodeAround(x, y, ball, sourceBrick) {
  const radius = Math.max(52, Math.min(92, Math.min(W, H) * 0.075));

  for (const b of bricks) {
    if (!b.alive || b === sourceBrick) continue;
    const bx = b.x + b.w / 2;
    const by = b.y + b.h / 2;
    const dist = Math.hypot(bx - x, by - y);
    if (dist <= radius) {
      const damage = b.barrier ? 1 : 2;
      b.hp -= damage;
      spawnFireParticles(bx, by, b.barrier ? 7 : 12);
      spawnParticles(bx, by, b.color, b.barrier ? 5 : 10);
      if (b.hp <= 0) destroyBrick(b, ball);
    }
  }
}

// Ball is fully inside a gap only when BOTH left and right edges are within it.
// This prevents the ball from clipping through a wall edge.
function isInsideWallOpening(wall, ball) {
  return wall.openings.some(g =>
    ball.x - ball.r >= g.x &&
    ball.x + ball.r <= g.x + g.w
  );
}

function collideBallWithWalls(ball) {
  for (const wall of walls) {
    const hitY = ball.y + ball.r > wall.y && ball.y - ball.r < wall.y + wall.h;
    if (!hitY) continue;

    // If ball fits cleanly inside a gap → let it pass freely
    if (isInsideWallOpening(wall, ball)) continue;

    // Ball is hitting a solid segment → bounce
    const fromTop    = ball.dy > 0 && ball.y - ball.r <= wall.y + wall.h * 0.6;
    const fromBottom = ball.dy < 0 && ball.y + ball.r >= wall.y + wall.h * 0.4;

    if (fromTop) {
      ball.y  = wall.y - ball.r - 0.5;
      ball.dy = -Math.abs(ball.dy);
      normalizeBallSpeed(ball);
      spawnParticles(ball.x, wall.y, wall.glow, 6);
      return true;
    }
    if (fromBottom) {
      ball.y  = wall.y + wall.h + ball.r + 0.5;
      ball.dy = Math.abs(ball.dy);
      normalizeBallSpeed(ball);
      spawnParticles(ball.x, wall.y + wall.h, wall.glow, 6);
      return true;
    }
    // Side / stuck inside solid segment — push out vertically by nearest edge
    const distTop = Math.abs(ball.y - wall.y);
    const distBot = Math.abs(ball.y - (wall.y + wall.h));
    if (distTop <= distBot) {
      ball.y = wall.y - ball.r - 0.5;
      ball.dy = -Math.abs(ball.dy || ball.speed * 0.5);
    } else {
      ball.y = wall.y + wall.h + ball.r + 0.5;
      ball.dy = Math.abs(ball.dy || ball.speed * 0.5);
    }
    normalizeBallSpeed(ball);
    spawnParticles(ball.x, ball.y, wall.glow, 4);
    return true;
  }
  return false;
}

function update(dt) {
  if (!running) return;
  // dt is in seconds. Scale so that at 60 FPS the numbers match the original design.
  const scale = dt / FRAME_TIME; // ~1.0 at 60 FPS
  time += dt;

  // Պադլը ամեն ֆրեյմ սահուն հետևում է target-ին
  paddle.x += (targetPaddleX - paddle.x) * Math.min(1, 0.55 * scale);
  paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));

  // Միշտ նույն արագություն — ամեն ֆրեյմ (baseSpeed is constant, independent of level)
  baseSpeed = 4.5;
  for (const b of balls) {
    if (!b.stuck) {
      b.speed = baseSpeed;
      normalizeBallSpeed(b);
    }
  }

  for (const b of balls) {
    if (b.stuck) {
      b.x = paddle.x + paddle.w / 2;
      b.y = paddle.y - b.r - 3;
    }
    if (b.fire && b.fireTimer > 0) {
      b.fireTimer -= dt;
      if (b.fireTimer <= 0) {
        // Fire expired — back to normal neon ball
        b.fire = false;
        b.r = 6;
        b.color = nextBallColor();
        spawnParticles(b.x, b.y, b.color.glow, 10);
      }
    }
    if (b.monster && b.monsterTimer > 0) {
      b.monsterTimer -= dt;
      if (b.monsterTimer <= 0) { b.monster = false; b.pierceLeft = 0; b.r = 6; }
    }
  }

  for (let i = balls.length - 1; i >= 0; i--) {
    const ball = balls[i];
    if (ball.stuck) continue;

    ball.trails = ball.trails || [];
    const vc = getBallVisualColor(ball);
    ball.trails.push({ x: ball.x, y: ball.y, life: 1, color: vc.glow });
    if (ball.trails.length > (ball.monster ? 16 : 12)) ball.trails.shift();

    if (ball.fire && Math.random() < 0.4) spawnFireParticles(ball.x, ball.y, 2);
    if (ball.monster && Math.random() < 0.3) spawnParticles(ball.x, ball.y, '#ff0066', 2);

    // Use small physics steps so the fast ball cannot tunnel through bricks.
    // This also makes the hit side (top/bottom/left/right) much more reliable.
    // scale makes movement frame-rate independent (correct speed on any device).
    const moveDx = ball.dx * scale;
    const moveDy = ball.dy * scale;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(moveDx), Math.abs(moveDy)) / 4));
    let removed = false;

    for (let sub = 0; sub < steps; sub++) {
      const prevX = ball.x;
      const prevY = ball.y;
      ball.x += moveDx / steps;
      ball.y += moveDy / steps;

      collideBallWithWalls(ball);

      if (ball.x - ball.r < 0) { ball.x = ball.r; ball.dx = Math.abs(ball.dx); normalizeBallSpeed(ball); }
      if (ball.x + ball.r > W) { ball.x = W - ball.r; ball.dx = -Math.abs(ball.dx); normalizeBallSpeed(ball); }
      if (ball.y - ball.r < 0) { ball.y = ball.r; ball.dy = Math.abs(ball.dy); normalizeBallSpeed(ball); }

      if (ball.y - ball.r > H) {
        balls.splice(i, 1);
        removed = true;
        break;
      }

      // Paddle collision: use the previous position too, preventing edge misses.
      if (
        ball.dy > 0 &&
        ball.x + ball.r > paddle.x - 8 &&
        ball.x - ball.r < paddle.x + paddle.w + 8 &&
        ball.y + ball.r >= paddle.y - 4 &&
        prevY + ball.r <= paddle.y + Math.max(6, paddle.h + 4)
      ) {
        const hitPos = Math.max(0, Math.min(1, (ball.x - paddle.x) / paddle.w));
        const angle = (hitPos - 0.5) * Math.PI * 0.72;
        ball.dx = Math.sin(angle) * ball.speed;
        ball.dy = -Math.cos(angle) * ball.speed;
        ball.y = paddle.y - ball.r - 0.1;
        normalizeBallSpeed(ball);

        // Fire is NOT activated by hitting the paddle.
        // The ball becomes fire only after the player catches the FIRE power-up.
        if (ball.monster) {
          spawnParticles(ball.x, ball.y, getBallVisualColor(ball).glow, 8);
        } else {
          spawnParticles(ball.x, ball.y, getBallVisualColor(ball).glow, 5);
        }
      }

      let hitBrick = false;
      for (const b of bricks) {
        if (!b.alive) continue;

        const hit =
          ball.x + ball.r >= b.x &&
          ball.x - ball.r <= b.x + b.w &&
          ball.y + ball.r >= b.y &&
          ball.y - ball.r <= b.y + b.h;

        if (!hit) continue;

        const vc2 = getBallVisualColor(ball);
        b.color = vc2.mid;
        b.glow = vc2.outer;

        if (ball.monster && ball.pierceLeft > 0) {
          b.hp = 0;
          destroyBrick(b, ball);
          ball.pierceLeft--;
          if (ball.pierceLeft <= 0) {
            // Push the ball outside the brick before reversing it.
            ball.dy = -ball.dy;
          }
          hitBrick = true;
          break;
        }

        // Determine the collision side from the previous position.
        const fromTop = prevY + ball.r <= b.y && ball.dy > 0;
        const fromBottom = prevY - ball.r >= b.y + b.h && ball.dy < 0;
        const fromLeft = prevX + ball.r <= b.x && ball.dx > 0;
        const fromRight = prevX - ball.r >= b.x + b.w && ball.dx < 0;

        if (fromTop) {
          ball.y = b.y - ball.r - 0.2;
          ball.dy = -Math.abs(ball.dy);
        } else if (fromBottom) {
          ball.y = b.y + b.h + ball.r + 0.2;
          ball.dy = Math.abs(ball.dy);
        } else if (fromLeft) {
          ball.x = b.x - ball.r - 0.2;
          ball.dx = -Math.abs(ball.dx);
        } else if (fromRight) {
          ball.x = b.x + b.w + ball.r + 0.2;
          ball.dx = Math.abs(ball.dx);
        } else {
          // Corner/overlap fallback: reverse the axis with the smaller penetration.
          const penX = Math.min(
            Math.abs(ball.x + ball.r - b.x),
            Math.abs(b.x + b.w - (ball.x - ball.r))
          );
          const penY = Math.min(
            Math.abs(ball.y + ball.r - b.y),
            Math.abs(b.y + b.h - (ball.y - ball.r))
          );
          if (penX < penY) ball.dx = -ball.dx;
          else ball.dy = -ball.dy;
        }

        if (!ball.fire && !ball.monster) ball.color = nextBallColor();

        const dmg = ball.fire ? 2 : 1;
        b.hp -= dmg;

        if (b.hp <= 0) {
          destroyBrick(b, ball);
        } else {
          spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color, b.barrier ? 12 : 8);
          if (ball.fire) spawnFireParticles(b.x + b.w / 2, b.y + b.h / 2, b.barrier ? 12 : 8);
          if (b.barrier) spawnFloatingScore(0, b.x + b.w / 2, 'BARRIER ' + b.hp);
        }

        normalizeBallSpeed(ball);
        hitBrick = true;
        break;
      }

      // Stop this physics frame after a normal brick hit so the ball cannot
      // damage several adjacent bricks from one overlap.
      if (hitBrick && !ball.fire && !ball.monster) break;
    }

    if (removed) continue;
  }

  if (balls.length === 0) {
    lives--;
    livesEl.textContent = lives;
    if (lives <= 0) { gameOver(false); return; }
    resetBalls();
  }

  for (let i = powerUps.length - 1; i >= 0; i--) {
    const p = powerUps[i];

    // Բոնուսը այլևս չի հետևում պադլին և չի ձգվում դեպի խաղացողը։
    // Այն ընկնում է իր բնական ուղղությամբ, իսկ խաղացողը պետք է
    // ցանկությամբ հասցնի պադլը բոնուսի տակ՝ այն վերցնելու համար։
    if (p.dx) {
      p.x += p.dx * scale;
      p.dx *= Math.pow(0.98, scale);
    }
    // Էկրանի սահմաններում պահել
    p.x = Math.max(p.r + 4, Math.min(W - p.r - 4, p.x));

    p.y += p.dy * scale;
    p.pulse += 0.12 * scale;
    if (p.y > H + 30) { powerUps.splice(i, 1); continue; }
    if (
      p.y + p.r > paddle.y &&
      p.y - p.r < paddle.y + paddle.h &&
      p.x + p.r > paddle.x &&
      p.x - p.r < paddle.x + paddle.w
    ) {
      if (p.type === 'multiball') {
        // ONLY this power-up increases the number of balls (spawned already flying).
        spawnExtraBalls(2, paddle.x + paddle.w / 2, paddle.y - 10, false, false);
        extraAmmo += 3;
        updateShootBtn();
        spawnParticles(p.x, p.y, '#39ff14', 20);
        spawnFloatingScore(0, p.x, '+BALLS');
      } else if (p.type === 'fire') {
        // ONLY catching this FIRE bonus can activate fire mode.
        // Does NOT add extra balls.
        for (const b of balls) {
          b.fire = true;
          b.fireTimer = FIRE_DURATION;
          b.r = 7.5;
        }
        extraAmmo += 4;
        updateShootBtn();
        spawnFireParticles(p.x, p.y, 25);
        spawnFloatingScore(0, p.x, 'FIRE!');
      } else if (p.type === 'monster') {
        // Does NOT add extra balls.
        for (const b of balls) {
          if (!b.stuck) {
            b.monster = true;
            b.monsterTimer = 12;
            b.pierceLeft = 5 + Math.floor(level / 2);
            b.r = 10;
          }
        }
        extraAmmo += 5;
        updateShootBtn();
        spawnParticles(p.x, p.y, '#ff0066', 28);
        spawnFloatingScore(0, p.x, 'MONSTER!');
      } else if (p.type === 'ammo') {
        extraAmmo += 8;
        updateShootBtn();
        spawnParticles(p.x, p.y, '#00e5ff', 18);
        spawnFloatingScore(0, p.x, '+AMMO');
      }
      powerUps.splice(i, 1);
    }
  }

  // Update lasers (paddle shots)
  for (let i = lasers.length - 1; i >= 0; i--) {
    const L = lasers[i];
    L.y += L.dy * scale;
    if (L.y < -20) {
      lasers.splice(i, 1);
      continue;
    }
    // Check brick hits
    let hit = false;
    for (const b of bricks) {
      if (!b.alive) continue;
      if (
        L.x + L.w / 2 > b.x &&
        L.x - L.w / 2 < b.x + b.w &&
        L.y < b.y + b.h &&
        L.y + L.h > b.y
      ) {
        b.hp -= 1;
        spawnParticles(L.x, L.y, '#39ff14', 10);
        if (b.hp <= 0) {
          // Use a fake ball for destroyBrick scoring
          const fakeBall = { fire: false, monster: false, speed: baseSpeed, dx: 0, dy: 0 };
          destroyBrick(b, fakeBall);
        } else {
          spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color, 6);
          if (b.barrier) spawnFloatingScore(0, b.x + b.w / 2, 'BARRIER ' + b.hp);
        }
        lasers.splice(i, 1);
        hit = true;
        break;
      }
    }
    if (hit) continue;
  }

  if (bricks.length && bricks.every(b => !b.alive)) {
    if (level >= 100) {
      gameOver(true);
      return;
    }
    level++;
    levelEl.textContent = level;
    lasers = [];
    powerUps = [];
    particles = [];
    floatingScores = [];
    createLevel(level);
    resetBalls();
    // Նոր մակարդակը այլևս անվճար փամփուշտներ չի տալիս.
    // Space-ով կրակել կարելի է միայն բոնուս վերցնելուց հետո։
    updateShootBtn();
  }

  particles = particles.filter(p => {
    p.x += p.dx * scale; p.y += p.dy * scale; p.dy += 0.14 * scale; p.dx *= Math.pow(0.985, scale);
    p.life -= p.decay * scale; p.size *= Math.pow(0.97, scale);
    return p.life > 0;
  });

  for (const ball of balls) {
    if (!ball.trails) continue;
    ball.trails = ball.trails.filter(t => { t.life -= 0.09 * scale; return t.life > 0; });
  }

  floatingScores = floatingScores.filter(fs => {
    fs.y += fs.dy * scale; fs.dy += 0.04 * scale; fs.life -= fs.decay * scale;
    return fs.life > 0 && fs.y < H + 40;
  });

  for (const s of stars) s.twinkle += s.speed * scale;
}

function drawBackground() {
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#020208');
  bgGrad.addColorStop(0.35, '#05100a');
  bgGrad.addColorStop(0.65, '#0a0818');
  bgGrad.addColorStop(1, '#030308');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const nebulae = [
    { x: W * 0.18, y: H * 0.22, r: Math.max(W, H) * 0.5, c1: 'rgba(20, 120, 30, 0.22)', c2: 'rgba(0, 40, 20, 0.03)' },
    { x: W * 0.78, y: H * 0.18, r: Math.max(W, H) * 0.4, c1: 'rgba(80, 0, 140, 0.18)', c2: 'rgba(20, 0, 50, 0.03)' },
    { x: W * 0.55, y: H * 0.72, r: Math.max(W, H) * 0.45, c1: 'rgba(0, 100, 80, 0.16)', c2: 'rgba(0, 30, 40, 0.03)' },
    { x: W * 0.35, y: H * 0.45, r: Math.max(W, H) * 0.3, c1: 'rgba(140, 180, 0, 0.1)', c2: 'rgba(40, 60, 0, 0.02)' }
  ];
  for (const n of nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.c1);
    g.addColorStop(1, n.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const pulse = 0.5 + 0.5 * Math.sin(time * 0.7);
  ctx.globalAlpha = 0.04 + pulse * 0.03;
  ctx.strokeStyle = '#39ff14';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const rr = 80 + i * 90 + pulse * 20;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.35, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  for (const s of stars) {
    const a = s.alpha * (0.5 + 0.5 * Math.sin(s.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = s.hue;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
    if (s.size > 1.4) {
      ctx.globalAlpha = a * 0.25;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.8);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

// ── Draw all neon walls with visible gaps ──────────────────────────────────
function drawWalls() {
  for (const wall of walls) {
    const pulse = 0.6 + 0.4 * Math.sin(time * 3.5 + wall.y * 0.02);

    // ── Solid segments (the actual wall, bounces ball) ──
    ctx.save();
    ctx.shadowColor = wall.glow;
    ctx.shadowBlur = 22 * pulse;

    const grad = ctx.createLinearGradient(0, wall.y, 0, wall.y + wall.h);
    grad.addColorStop(0,   wall.color);
    grad.addColorStop(0.5, wall.glow);
    grad.addColorStop(1,   wall.color);
    ctx.fillStyle = grad;

    let cursor = 0;
    for (const gap of wall.openings) {
      if (gap.x > cursor) {
        ctx.fillRect(cursor, wall.y, gap.x - cursor, wall.h);
      }
      cursor = gap.x + gap.w;
    }
    if (cursor < W) ctx.fillRect(cursor, wall.y, W - cursor, wall.h);

    // Top shine
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    cursor = 0;
    for (const gap of wall.openings) {
      if (gap.x > cursor) ctx.fillRect(cursor + 1, wall.y + 1, gap.x - cursor - 2, 2);
      cursor = gap.x + gap.w;
    }
    if (cursor < W) ctx.fillRect(cursor + 1, wall.y + 1, W - cursor - 2, 2);
    ctx.globalAlpha = 1;

    ctx.shadowBlur = 0;
    ctx.restore();

    // ── Gap openings — clearly visible arrows + glow ──
    for (const gap of wall.openings) {
      const gx = gap.x;
      const gw = gap.w;
      const gy = wall.y;
      const gh = wall.h;

      // Gap floor (subtle tinted ground)
      ctx.save();
      const gapGrad = ctx.createLinearGradient(gx, gy, gx + gw, gy);
      gapGrad.addColorStop(0,   'rgba(0,0,0,0)');
      gapGrad.addColorStop(0.5, `rgba(${wall.color === '#00e5ff' ? '0,229,255' : '191,0,255'},0.08)`);
      gapGrad.addColorStop(1,   'rgba(0,0,0,0)');
      ctx.fillStyle = gapGrad;
      ctx.fillRect(gx, gy, gw, gh);
      ctx.restore();

      // Left edge glow line
      ctx.strokeStyle = wall.glow;
      ctx.lineWidth = 2;
      ctx.shadowColor = wall.glow;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 5);
      ctx.lineTo(gx, gy + gh + 5);
      ctx.stroke();

      // Right edge glow line
      ctx.beginPath();
      ctx.moveTo(gx + gw, gy - 5);
      ctx.lineTo(gx + gw, gy + gh + 5);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Arrows and GAP label removed as requested
    }
  }
}

function draw() {
  drawBackground();

  for (const ball of balls) {
    if (!ball.trails) continue;
    for (const t of ball.trails) {
      const r = ball.r * (0.35 + t.life * 0.5);
      ctx.globalAlpha = t.life * 0.35;
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // ── Draw walls with gaps ──
  drawWalls();

  for (const b of bricks) {
    if (!b.alive) continue;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 18;
    const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    grad.addColorStop(0, b.color);
    grad.addColorStop(0.55, b.glow);
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 4);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(b.x + 2, b.y + 1.5, b.w - 4, 2.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 3);
    ctx.stroke();

    if (b.barrier) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#ff5a00';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(b.x + 4, b.y + b.h / 2);
      ctx.lineTo(b.x + b.w - 4, b.y + b.h / 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    if (b.hp > 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.font = 'bold 11px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 6;
      ctx.fillText(b.hp, b.x + b.w / 2, b.y + b.h / 2 + 4);
      ctx.shadowBlur = 0;
    }
  }

  for (const p of powerUps) {
    const pulse = 0.75 + 0.25 * Math.sin(p.pulse);
    let col = '#39ff14';
    let label = 'BB';
    if (p.type === 'fire') { col = '#ff4400'; label = 'FR'; }
    else if (p.type === 'monster') { col = '#ff0066'; label = 'MS'; }
    else if (p.type === 'ammo') { col = '#00e5ff'; label = 'AM'; }
    ctx.shadowColor = col;
    ctx.shadowBlur = 18 * pulse;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * pulse + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, p.x, p.y + 3.5);
  }

  // Draw lasers
  for (const L of lasers) {
    ctx.shadowColor = '#39ff14';
    ctx.shadowBlur = 12;
    const lg = ctx.createLinearGradient(L.x, L.y, L.x, L.y + L.h);
    lg.addColorStop(0, '#ffffff');
    lg.addColorStop(0.4, '#39ff14');
    lg.addColorStop(1, '#00aa44');
    ctx.fillStyle = lg;
    ctx.fillRect(L.x - L.w / 2, L.y, L.w, L.h);
    ctx.shadowBlur = 0;
  }

  ctx.shadowColor = '#39ff14';
  ctx.shadowBlur = 24;
  const pGrad = ctx.createLinearGradient(paddle.x, paddle.y, paddle.x, paddle.y + paddle.h);
  pGrad.addColorStop(0, '#a8ff78');
  pGrad.addColorStop(0.4, '#39ff14');
  pGrad.addColorStop(1, '#00aa44');
  ctx.fillStyle = pGrad;
  ctx.beginPath();
  ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 8);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.roundRect(paddle.x + 6, paddle.y + 2, paddle.w - 12, 3.5, 2);
  ctx.fill();

  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#39ff14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(paddle.x + 8, paddle.y + paddle.h + 4);
  ctx.lineTo(paddle.x + paddle.w - 8, paddle.y + paddle.h + 4);
  ctx.stroke();
  ctx.globalAlpha = 1;

  for (const ball of balls) {
    // Fire countdown arc — shrinks as timer runs out
    if (ball.fire && ball.fireTimer > 0) {
      const ratio = Math.min(1, ball.fireTimer / FIRE_DURATION);
      const arcR = ball.r + 5;
      const startA = -Math.PI / 2;
      const endA = startA + Math.PI * 2 * ratio;
      ctx.save();
      ctx.strokeStyle = ratio > 0.4 ? '#ffcc00' : '#ff2200';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#ff6600';
      ctx.shadowBlur = 8;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, arcR, startA, endA);
      ctx.stroke();
      ctx.restore();
    }

    const bc = getBallVisualColor(ball);
    const glowSize = ball.monster ? 36 : (ball.fire ? 32 : 28);
    ctx.shadowColor = bc.glow;
    ctx.shadowBlur = glowSize;
    const bGrad = ctx.createRadialGradient(ball.x - 2.5, ball.y - 2.5, 0.5, ball.x, ball.y, ball.r);
    bGrad.addColorStop(0, bc.core);
    bGrad.addColorStop(0.4, bc.mid);
    bGrad.addColorStop(1, bc.outer);
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.globalAlpha = ball.monster ? 0.35 : 0.22;
    ctx.fillStyle = bc.glow;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r * (ball.monster ? 2.4 : 1.9), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (ball.monster) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ball.x - 3, ball.y - 1, 2.2, 0, Math.PI * 2);
      ctx.arc(ball.x + 3, ball.y - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#220011';
      ctx.beginPath();
      ctx.arc(ball.x - 3, ball.y - 1, 1, 0, Math.PI * 2);
      ctx.arc(ball.x + 3, ball.y - 1, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const p of particles) {
    ctx.globalAlpha = p.life * 0.95;
    if (p.glow) { ctx.shadowColor = p.color; ctx.shadowBlur = 10; }
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, p.size), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;

  for (const fs of floatingScores) {
    ctx.globalAlpha = Math.min(1, fs.life * 1.4);
    ctx.font = 'bold ' + fs.size + 'px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = fs.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = fs.color;
    ctx.fillText(fs.text, fs.x, fs.y);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = Math.min(0.7, fs.life);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold ' + (fs.size * 0.85) + 'px Orbitron, sans-serif';
    ctx.fillText(fs.text, fs.x, fs.y);
  }
  ctx.globalAlpha = 1;

  if (running) {
    let by = H - 24;
    const hasFire = balls.some(b => b.fire);
    const hasMonster = balls.some(b => b.monster);
    ctx.font = 'bold 12px Orbitron, sans-serif';
    ctx.textAlign = 'right';
    if (hasMonster) {
      ctx.fillStyle = '#ff0066';
      ctx.shadowColor = '#ff0066';
      ctx.shadowBlur = 8;
      ctx.fillText('MONSTER', W - 14, by);
      by -= 18;
    }
    if (hasFire) {
      ctx.fillStyle = '#ff4400';
      ctx.shadowColor = '#ff4400';
      ctx.shadowBlur = 8;
      ctx.fillText('FIRE', W - 14, by);
      by -= 18;
    }
    // Ammo counter
    ctx.fillStyle = extraAmmo > 0 ? '#00e5ff' : '#666666';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = extraAmmo > 0 ? 8 : 0;
    ctx.fillText('AMMO ' + extraAmmo, W - 14, by);

  }

  // No stuck ball anymore — nothing to show
}

function loop(now) {
  if (!lastTime) lastTime = now || performance.now();
  const current = now || performance.now();
  let dt = (current - lastTime) / 1000;
  lastTime = current;
  // Clamp to avoid spiral of death on lag spikes / tab switch
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = FRAME_TIME;

  update(dt);
  draw();
  animationId = requestAnimationFrame(loop);
}

function startGame() {
  score = 0;
  lives = 5;
  level = 1;
  baseSpeed = 4.5;
  paddleSpeed = 14;
  ballColorIndex = 0;
  extraAmmo = 0; // կրակել կարելի է միայն բոնուս վերցնելուց հետո
  floatingScores = [];
  powerUps = [];
  lasers = [];
  lastTime = 0; // reset timing so first frame is clean
  scoreEl.textContent = score;
  livesEl.textContent = lives;
  levelEl.textContent = level;
  paddle.w = Math.min(130, W * 0.30);
  paddle.x = (W - paddle.w) / 2;
  targetPaddleX = paddle.x;
  paddle.y = H - 50;
  createLevel(1);
  resetBalls();
  running = true;
  startOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  hint.style.opacity = '0';
  if (shootBtn) {
    shootBtn.classList.remove('hidden');
    updateShootBtn();
  }
  if (!animationId) loop();
}

function gameOver(won) {
  running = false;
  endTitle.textContent = won ? '\u0540\u0531\u0542\u0539\u0531\u0546\u0531\u053F!' : 'GAME OVER';
  endMsg.textContent = '\u0554\u0578 \u0570\u0561\u0577\u056B\u057E\u0568\u0559 ' + score;
  endOverlay.classList.remove('hidden');
  if (shootBtn) shootBtn.classList.add('hidden');
}

function movePaddle(clientX) {
  targetPaddleX = Math.max(0, Math.min(W - paddle.w, clientX - paddle.w / 2));
}

canvas.setAttribute('tabindex', '0');
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  movePaddle(e.clientX);
  canvas.focus();
  // Կրակը հանված է այստեղից — շարժելիս այլևս ammo չի վատնում
});

canvas.addEventListener('pointermove', e => {
  e.preventDefault();
  movePaddle(e.clientX);
});

window.addEventListener('mousemove', e => {
  if (running) movePaddle(e.clientX);
});

document.addEventListener('keydown', e => {
  if (!running) return;
  // Space-ը կրակում է միայն այն ժամանակ, երբ բոնուսից ammo է ստացվել։
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) shootLaser();
    return;
  }
  const step = paddleSpeed * 8;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    targetPaddleX = Math.max(0, targetPaddleX - step);
    paddle.x = Math.max(0, paddle.x - step);
  }
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    targetPaddleX = Math.min(W - paddle.w, targetPaddleX + step);
    paddle.x = Math.min(W - paddle.w, paddle.x + step);
  }
});

document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

// Հարմար կրակ — կոճակով
if (shootBtn) {
  shootBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    if (running) shootLaser();
  });
  shootBtn.addEventListener('pointermove', e => e.stopPropagation());
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

resize();
window.addEventListener('resize', () => {
  resize();
  // Միայն պադլի դիրքը ճշտել — մակարդակը չվերաստեղծել (այլապես խաղը կոտրվում է)
});
paddle.x = (W - paddle.w) / 2;
paddle.y = H - 50;
createLevel(1);
resetBalls();
draw();
