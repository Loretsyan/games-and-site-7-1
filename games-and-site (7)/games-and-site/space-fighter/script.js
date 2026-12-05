const game = document.getElementById("game");
const player = document.getElementById("player");

const shieldText = document.getElementById("shield");
const scoreText = document.getElementById("score");
const levelText = document.getElementById("level");
const shieldRing = document.getElementById("shieldRing");

const gameOverScreen = document.getElementById("gameOver");
const levelCompleteScreen = document.getElementById("levelComplete");
const finalScore = document.getElementById("finalScore");
const levelMessage = document.getElementById("levelMessage");

let playerX;
let playerY;

let lives = 3;           // իրական 3 կյանք (HP չկա)
const MAX_LIVES = 5;     // բոնուսով / բոսսով կարելի է մինչև 5 կյանք
let score = 0;
let level = 1;

// Defensive shield — թշնամիները հիմնականում միայն վահանն են տանում
const MAX_SHIELD = 100;
let shield = 0; // սկզբում վահան չկա — միայն վերցնելուց հետո
let hasVisualShield = false; // կապույտ շրջանը + պաշտպանությունը միայն վահան վերցնելուց հետո
let lastHitTime = 0;
const SHIELD_REGEN_DELAY = 2200;  // ավելի արագ սկսում է վերականգնվել
const SHIELD_REGEN_RATE = 0.18;   // ավելի արագ regen — հարմար խաղի համար

const MAX_LEVEL = 1000;

let enemies = [];
let playerBullets = [];
let enemyBullets = [];
let powerups = [];
let isRespawning = false;

let keys = {};

let gameRunning = true;
let levelFinished = false;

let lastPlayerShot = 0;
let playerShotDelay = 240; // սովորական կրակ — հատ-հատ, բայց հարմար մարդու համար
// ⚔️ բոնուս վերցնելիս — հզոր ցրվող կրակ (ժամանակավոր)
let weaponPowered = false;
let weaponPowerEndTime = 0;
const WEAPON_POWER_DURATION = 12000; // 12 վայրկյան
let bulletCount = 1;
const MAX_BULLET_COUNT = 1;
let totalKillsForWeapon = 0;

let enemySpawnTimer = null;
let enemyShootTimer = null;

let enemiesToSpawn = 0;   // how many left to spawn this world
let enemiesKilled = 0;    // killed this world
let totalThisWorld = 0;   // total enemies for this world
let worldCleared = false;

let currentPlanet = 0;
let warpCharge = 0;
let isWarping = false;
const WARP_NEEDED = 100;


/* =========================
   INITIALIZATION
========================= */

function init() {

    playerX = window.innerWidth / 2 - 32;
    playerY = window.innerHeight - 160;

    player.style.left = playerX + "px";
    player.style.top = playerY + "px";
    player.style.transform = "translateX(-50%)";

    shieldText.textContent = Math.round(shield);
    updateShieldUI();
    updateLivesUI();

    startLevel();
}

// HP removed — only lives remain

function updateLivesUI() {
    const livesEl = document.getElementById("lives");
    if (livesEl) {
        livesEl.textContent = lives;
    }
}


/* =========================
   LEVEL SETTINGS
========================= */

function getLevelSettings() {

    /*
        Հարմար մարդու համար, բայց մակարդակները գնալով բարդանում են։
        Վաղ լևելներ՝ հեշտ և հաճելի։ Ուշ լևելներ՝ մարտահրավեր, բայց ոչ անարդար։
    */

    // Միաժամանակ էկրանին՝ 4 → ~18 (չի լցնում էկրանը)
    const enemyCount = Math.min(
        4 + Math.floor(level * 0.03),
        18
    );

    // Արագություն՝ սկզբում դանդաղ, հետո աստիճանաբար
    const enemySpeed = Math.min(
        0.75 + level * 0.0018,
        2.4
    );

    // Կրակ՝ առաջին լևելում շատ դանդաղ, հետո աստիճանաբար արագանում է
    // Level 1 ≈ 3000ms, 10 ≈ 2500ms, 50 ≈ 1800ms, 150+ ≈ 900ms մինիմում
    const enemyShootDelay = Math.max(
        3000 - level * 14,
        900
    );

    // Սպաուն՝ աշխարհները չեն լցվում շատ արագ
    const spawnDelay = Math.max(
        1400 - level * 0.5,
        450
    );

    // Հոմինգ՝ թույլ սկիզբ, ուժեղանում է դանդաղ
    const enemyHoming = Math.min(
        0.3 + level * 0.002,
        1.5
    );

    // Թշնամու փամփուշտի արագություն
    const enemyBulletSpeed = Math.min(
        3.8 + level * 0.01,
        7.0
    );

    return {
        enemyCount,
        enemySpeed,
        enemyShootDelay,
        spawnDelay,
        enemyHoming,
        enemyBulletSpeed
    };
}


/* =========================
   START LEVEL
========================= */

const planetNames = [
    "Terra Nova", "Aetheris", "Crimson Reach", "Nebula Prime",
    "Frostveil", "Obsidian Gate", "Lumina IX", "Voidspire",
    "Aurora Minor", "Shadowfall", "Celestia", "Iron Horizon"
];

const planetThemes = [
    "radial-gradient(ellipse at 30% 15%, #1a2a6c 0%, transparent 40%), radial-gradient(ellipse at 70% 80%, #4a0e4e 0%, transparent 45%), radial-gradient(ellipse at 50% 50%, #0a0f2e 0%, #02030a 70%)",
    "radial-gradient(ellipse at 20% 30%, #0a3a4a 0%, transparent 40%), radial-gradient(ellipse at 80% 60%, #1a4a2a 0%, transparent 45%), radial-gradient(ellipse at 50% 50%, #051a15 0%, #020a08 70%)",
    "radial-gradient(ellipse at 40% 10%, #5a1a1a 0%, transparent 40%), radial-gradient(ellipse at 70% 70%, #3a0a2a 0%, transparent 45%), radial-gradient(ellipse at 50% 50%, #1a0505 0%, #0a0202 70%)",
    "radial-gradient(ellipse at 25% 20%, #2a1a5a 0%, transparent 40%), radial-gradient(ellipse at 75% 75%, #1a3a5a 0%, transparent 45%), radial-gradient(ellipse at 50% 50%, #0a0a2a 0%, #02020a 70%)",
    "radial-gradient(ellipse at 30% 25%, #1a3a5a 0%, transparent 40%), radial-gradient(ellipse at 60% 80%, #0a2a4a 0%, transparent 45%), radial-gradient(ellipse at 50% 50%, #051020 0%, #020508 70%)",
    "radial-gradient(ellipse at 35% 15%, #3a2a1a 0%, transparent 40%), radial-gradient(ellipse at 65% 70%, #2a1a0a 0%, transparent 45%), radial-gradient(ellipse at 50% 50%, #1a1005 0%, #0a0802 70%)"
];


function applyPlanet(index) {
    const i = index % planetNames.length;
    const t = index % planetThemes.length;

    const planetNameEl = document.getElementById("planetName");
    if (planetNameEl) {
        planetNameEl.textContent = "Planet: " + planetNames[i];
        planetNameEl.style.opacity = "1";
        setTimeout(() => {
            planetNameEl.style.opacity = "0.7";
        }, 2000);
    }

    game.style.background = planetThemes[t];

    // Restart planet animations so they re-enter from the sides
    const planets = [
        document.getElementById("planetBig"),
        document.getElementById("planetMedium"),
        document.getElementById("planetSmall"),
        document.getElementById("planetRing")
    ];

    planets.forEach((p, idx) => {
        if (!p) return;
        p.style.animation = "none";
        p.style.animationDelay = (-(i * 7 + idx * 11) % 40) + "s";
        void p.offsetWidth;
        p.style.animation = "";
    });
}

function updateWarpUI() {
    const bar = document.getElementById("warpBar");
    const container = document.getElementById("warpBarContainer");
    const hint = document.getElementById("warpHint");

    if (!bar || !container) return;

    const pct = Math.min(100, (warpCharge / WARP_NEEDED) * 100);
    bar.style.width = pct + "%";

    if (warpCharge > 5) {
        container.classList.add("visible");
        if (hint) hint.style.opacity = "0.3";
    } else {
        container.classList.remove("visible");
        if (hint) hint.style.opacity = "0.8";
    }
}

function warpToNextPlanet() {
    if (isWarping) return;

    // Completed current level — if it was the last one, victory
    if (level >= MAX_LEVEL) {
        showVictory();
        return;
    }

    isWarping = true;
    gameRunning = false;

    clearInterval(enemySpawnTimer);
    clearInterval(enemyShootTimer);
    enemySpawnTimer = null;
    enemyShootTimer = null;

    currentPlanet = (currentPlanet + 1) % planetNames.length;
    level++;
    if (level > MAX_LEVEL) level = MAX_LEVEL;
    levelText.textContent = level;

    const overlay = document.getElementById("warpOverlay");
    const nameEl = document.getElementById("warpPlanetName");
    if (overlay) {
        overlay.classList.add("active");
        if (nameEl) {
            nameEl.textContent = "→ " + planetNames[currentPlanet];
        }
    }

    game.classList.add("warping");
    clearObjects();

    setTimeout(() => {
        applyPlanet(currentPlanet);

        score += 250;
        scoreText.textContent = score;
        if (hasVisualShield) {
            shield = Math.min(MAX_SHIELD, shield + 15);
            shieldText.textContent = Math.round(shield);
            updateShieldUI();
        }

        playerY = window.innerHeight - 180;
        player.style.top = playerY + "px";
        player.style.opacity = "1";

        warpCharge = 0;
        if (typeof updateWarpUI === "function") updateWarpUI();

        if (overlay) overlay.classList.remove("active");
        game.classList.remove("warping");

        isWarping = false;
        gameRunning = true;

        startLevel();
    }, 1600);
}

function startLevel() {

    gameRunning = true;
    levelFinished = false;

    clearObjects();

    levelText.textContent = level;

    applyPlanet(currentPlanet);

    showLevelMessage();

    const settings = getLevelSettings();

    // Աշխարհի երկարությունը՝ սկզբում կարճ/հաճելի, հետո աստիճանաբար ավելի երկար
    // Level 1 ≈ 12, 50 ≈ 30, 200+ ≈ 70 մինչև
    totalThisWorld = Math.min(12 + Math.floor(level * 0.25) + Math.floor(level / 25), 70);
    enemiesToSpawn = totalThisWorld;
    enemiesKilled = 0;
    worldCleared = false;

    // Ամեն 10-րդ լևելում — ամենամեծ բոսսը (main boss)
    if (level % 10 === 0) {
        createEnemy(true); // ամենամեծ թշնամին
        enemiesToSpawn = Math.max(0, enemiesToSpawn - 1);
        totalThisWorld = Math.max(totalThisWorld, enemiesKilled + enemies.length + enemiesToSpawn);
    }

    // Initial batch
    const initial = Math.min(settings.enemyCount, enemiesToSpawn);
    for (let i = 0; i < initial; i++) {
        createEnemy();
        enemiesToSpawn--;
    }

    // Spawn remaining gradually (but only until quota is done)
    // IMPORTANT: this interval must stay alive for the whole level, even
    // after enemiesToSpawn temporarily hits 0 — an enemy that escapes off
    // the bottom re-adds itself to the queue (see moveEnemies), and if we
    // had killed this interval already, that replacement would never spawn,
    // softlocking the level forever. So we only ever clear it from
    // warpToNextPlanet()/startLevel()/restartGame() once the world is done.
    enemySpawnTimer = setInterval(() => {
        if (!gameRunning || worldCleared) return;
        // Keep a reasonable number on screen at once
        if (enemiesToSpawn > 0 && enemies.length < settings.enemyCount) {
            createEnemy();
            enemiesToSpawn--;
        }
    }, settings.spawnDelay);

    enemyShootTimer = setInterval(() => {
        if (!gameRunning || worldCleared) return;
        enemies.forEach(enemy => {
            if (!enemy.dead) enemyShoot(enemy);
        });
    }, settings.enemyShootDelay);
}


/* =========================
   LEVEL MESSAGE
========================= */

function showLevelMessage() {

    levelMessage.textContent =
        "LEVEL " + level + " — Սպանիր բոլորին";

    levelMessage.style.opacity = "1";

    setTimeout(() => {
        levelMessage.style.opacity = "0";
    }, 1800);
}


/* =========================
   CREATE ENEMY
========================= */

function createEnemy(isBoss = false) {

    const enemy = document.createElement("div");

    enemy.className = isBoss ? "enemy boss" : "enemy";

    const enemyTypes = [
        "👾",
        "👽",
        "🤖",
        "🛸"
    ];

    if (isBoss) {
        enemy.textContent = "👹";
        enemy.style.fontSize = "90px";
        enemy.style.width = "120px";
        enemy.style.height = "120px";
    } else {
        enemy.textContent =
            enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
    }

    const x =
        Math.random() *
        (window.innerWidth - (isBoss ? 130 : 70));

    const y = -70;

    enemy.style.left = x + "px";
    enemy.style.top = y + "px";

    game.appendChild(enemy);

    const settings = getLevelSettings();

    const obj = {
        element: enemy,
        x: x,
        y: y,
        speed: isBoss ? settings.enemySpeed * 0.7 : settings.enemySpeed,
        homing: isBoss ? settings.enemyHoming * 1.4 : settings.enemyHoming,
        dead: false,
        isBoss: isBoss,
        hp: isBoss ? 20 : 1,
        maxHp: isBoss ? 20 : 1
    };

    enemies.push(obj);
}

function createPowerup(x, y, type) {
    // type: "shield" = վահան, "weapon" = ⚔️ հզոր ցրվող կրակ
    const el = document.createElement("div");
    el.className = "powerup " + (type === "weapon" ? "weaponUp" : "shieldUp");
    el.textContent = type === "weapon" ? "⚔️" : "🛡️";
    el.style.left = x + "px";
    el.style.top = y + "px";
    game.appendChild(el);

    powerups.push({
        element: el,
        x: x,
        y: y,
        speed: 2.8,
        type: type || "shield"
    });
}


/* =========================
   ENEMY SHOOT
========================= */

function enemyShoot(enemy) {

    if (enemy.dead) return;

    const bullet = document.createElement("div");

    bullet.className = "enemyBullet";

    let x =
        enemy.x +
        enemy.element.offsetWidth / 2 -
        3;

    let y =
        enemy.y +
        enemy.element.offsetHeight;

    bullet.style.left = x + "px";
    bullet.style.top = y + "px";

    game.appendChild(bullet);

    // Aim the shot at the player's current position, so enemies genuinely
    // attack instead of always firing straight down.
    const targetX = playerX + player.offsetWidth / 2;
    const targetY = playerY + player.offsetHeight / 2;

    const dx = targetX - x;
    const dy = targetY - y;
    const dist = Math.max(1, Math.hypot(dx, dy));

    const bulletSpeed = getLevelSettings().enemyBulletSpeed;

    const vx = (dx / dist) * bulletSpeed;
    const vy = (dy / dist) * bulletSpeed;

    // Rotate the bullet sprite to visually face its travel direction
    const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    bullet.style.transform = "rotate(" + angleDeg + "deg)";

    enemyBullets.push({
        element: bullet,
        x: x,
        y: y,
        vx: vx,
        vy: vy
    });
}


/* =========================
   PLAYER SHOOT
========================= */

function shootPlayer() {

    if (!gameRunning) return;

    const now = Date.now();

    // ⚔️ ռեժիմը ավարտվում է ժամանակի վրա
    if (weaponPowered && now > weaponPowerEndTime) {
        weaponPowered = false;
        showBonusMessage("🔫 Սովորական կրակ");
    }

    // Սովորական = հատ-հատ (դանդաղ), ⚔️ = արագ
    const delay = weaponPowered ? 55 : playerShotDelay;

    if (now - lastPlayerShot < delay) {
        return;
    }

    if (playerBullets.length > 48) {
        return;
    }

    lastPlayerShot = now;

    const baseX = playerX + 28;
    const baseY = playerY - 28;

    if (weaponPowered) {
        // ===== ՍԿԶԲՆԱԿԱՆ ՀԶՈՐ ⚔️ ԿՐԱԿ (1 դեղին + երկու կողմ ցրվում է) =====
        const bullet = document.createElement("div");
        bullet.className = "playerBullet powered";
        bullet.style.left = baseX + "px";
        bullet.style.top = baseY + "px";
        game.appendChild(bullet);

        playerBullets.push({
            element: bullet,
            x: baseX,
            y: baseY,
            speed: 24,
            vx: 0,
            canSplit: true,
            splitDone: false
        });
    } else {
        // ===== ՍՈՎՈՐԱԿԱՆ — թշնամիների պես հատ-հատ, 1 փամփուշտ =====
        const bullet = document.createElement("div");
        bullet.className = "playerBullet";
        bullet.style.left = baseX + "px";
        bullet.style.top = baseY + "px";
        game.appendChild(bullet);

        playerBullets.push({
            element: bullet,
            x: baseX,
            y: baseY,
            speed: 15.5,
            vx: 0,
            canSplit: false,
            splitDone: true
        });
    }
}


/* =========================
   MOVE PLAYER
========================= */

function movePlayer() {

    if (!gameRunning || isWarping) return;

    const speed = 6;

    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) {
        playerX -= speed;
    }

    if (keys["ArrowRight"] || keys["d"] || keys["D"]) {
        playerX += speed;
    }

    if (keys["ArrowUp"] || keys["w"] || keys["W"]) {
        playerY -= speed;
    }

    if (keys["ArrowDown"] || keys["s"] || keys["S"]) {
        playerY += speed;
    }

    const maxX =
        window.innerWidth - player.offsetWidth;

    const maxY =
        window.innerHeight - player.offsetHeight;

    playerX = Math.max(0, Math.min(playerX, maxX));

    // Allow flying higher (closer to top) to charge warp
    playerY = Math.max(25, Math.min(playerY, maxY));

    player.style.left = playerX + "px";
    player.style.top = playerY + "px";

    // Աշխարհը փոխվում է ՄԻԱՅՆ բոլոր թշնամիներին հաղթելուց հետո
    // (տես destroyEnemy → goToNextWorld)
}


/* =========================
   MOVE BULLETS
========================= */

function movePlayerBullets() {

    const midY = window.innerHeight * 0.45; // ճանապարհի կես
    const toAdd = [];

    for (let i = playerBullets.length - 1; i >= 0; i--) {

        const bullet = playerBullets[i];

        bullet.y -= bullet.speed;
        if (bullet.vx) {
            bullet.x += bullet.vx;
            bullet.element.style.left = bullet.x + "px";
        }

        bullet.element.style.top = bullet.y + "px";

        // Կես ճանապարհին՝ կենտրոնական փամփուշտը ցրվում է երկու կողմ
        if (bullet.canSplit && !bullet.splitDone && bullet.y < midY) {
            bullet.splitDone = true;
            const cls = bullet.element.className;
            const spd = bullet.speed;
            const sides = [-2.2, 2.2];
            for (let s = 0; s < 2; s++) {
                const el = document.createElement("div");
                el.className = cls;
                el.style.left = bullet.x + "px";
                el.style.top = bullet.y + "px";
                game.appendChild(el);
                toAdd.push({
                    element: el,
                    x: bullet.x,
                    y: bullet.y,
                    speed: spd,
                    vx: sides[s],
                    canSplit: false,
                    splitDone: true
                });
            }
        }

        if (bullet.y < -40 ||
            bullet.x < -40 ||
            bullet.x > window.innerWidth + 40) {

            bullet.element.remove();
            playerBullets.splice(i, 1);
            continue;
        }

        checkBulletEnemyCollision(bullet, i);
    }

    // ավելացնել ցրված փամփուշտները (հետո, որ loop-ը չխանգարի)
    for (let k = 0; k < toAdd.length; k++) {
        if (playerBullets.length < 48) {
            playerBullets.push(toAdd[k]);
        } else {
            toAdd[k].element.remove();
        }
    }
}


function moveEnemyBullets() {

    for (let i = enemyBullets.length - 1; i >= 0; i--) {

        const bullet = enemyBullets[i];

        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        bullet.element.style.left =
            bullet.x + "px";

        bullet.element.style.top =
            bullet.y + "px";

        // Aimed bullets can travel sideways or even upward off-screen,
        // so check all four edges, not just the bottom.
        if (
            bullet.y > window.innerHeight + 50 ||
            bullet.y < -80 ||
            bullet.x < -80 ||
            bullet.x > window.innerWidth + 80
        ) {

            bullet.element.remove();

            enemyBullets.splice(i, 1);

            continue;
        }

        checkPlayerBulletCollision(bullet, i);
    }
}


/* =========================
   MOVE ENEMIES
========================= */

function moveEnemies() {

    for (let i = enemies.length - 1; i >= 0; i--) {

        const enemy = enemies[i];

        if (enemy.dead) continue;

        enemy.y += enemy.speed;

        /*
            Հարձակում. թշնամին հորիզոնականորեն
            շեղվում է դեպի ինքնաթիռի ուղղությունը,
            որպեսզի իրականում հետապնդի քեզ,
            այլ ոչ թե պարզապես ուղիղ ներքև թռչի։
        */

        const targetCenterX = playerX + player.offsetWidth / 2;
        const enemyCenterX = enemy.x + enemy.element.offsetWidth / 2;
        const dx = targetCenterX - enemyCenterX;

        if (Math.abs(dx) > 1) {
            const step = Math.min(Math.abs(dx), enemy.homing);
            enemy.x += Math.sign(dx) * step;
        }

        const maxEnemyX = window.innerWidth - enemy.element.offsetWidth;
        enemy.x = Math.max(0, Math.min(enemy.x, maxEnemyX));

        enemy.element.style.left =
            enemy.x + "px";

        enemy.element.style.top =
            enemy.y + "px";

        /*
            Եթե թշնամին իջավ էկրանի ներքև,
            հեռացնում ենք։
        */

        if (enemy.y > window.innerHeight + 80) {

            enemy.element.remove();
            enemies.splice(i, 1);
            // Escaped — spawn a replacement so you still must kill the full quota
            if (!worldCleared) enemiesToSpawn++;
            continue;
        }

        /*
            Թշնամին կարող է բախվել
            ինքնաթիռին։
        */

        const ew2 = enemy.isBoss ? 120 : 55;
        const eh2 = enemy.isBoss ? 120 : 55;
        if (isColliding(
            playerX,
            playerY,
            64,
            72,
            enemy.x,
            enemy.y,
            ew2,
            eh2
        )) {

            // Ramming: damage boss if multi-hit, otherwise destroy
            if (enemy.hp > 1) {
                enemy.hp -= 3;
                if (enemy.hp <= 0) {
                    destroyEnemy(enemy);
                    score += 1000;
                    scoreText.textContent = score;
                } else {
                    enemy.element.style.filter = "brightness(2.2)";
                    setTimeout(() => {
                        if (enemy.element) enemy.element.style.filter = "";
                    }, 100);
                }
            } else {
                destroyEnemy(enemy);
            }

            // Ռեմինգ — վահանին է վնաս տալիս, ոչ շատ կոշտ
            damagePlayer(Math.min(10 + Math.floor(level / 100), 16));
        }
    }
}


/* =========================
   BULLET -> ENEMY
========================= */

function checkBulletEnemyCollision(bullet, bulletIndex) {

    for (let i = enemies.length - 1; i >= 0; i--) {

        const enemy = enemies[i];

        if (enemy.dead) continue;

        // ֆիքսված չափեր — offsetWidth-ը ամեն frame-ում կախում է խաղը
        const ew = enemy.isBoss ? 120 : 55;
        const eh = enemy.isBoss ? 120 : 55;
        if (isColliding(
            bullet.x,
            bullet.y,
            7,
            32,
            enemy.x,
            enemy.y,
            ew,
            eh
        )) {

            bullet.element.remove();

            playerBullets.splice(bulletIndex, 1);

            // Boss / multi-hit enemies — ⚔️-ով ավելի շատ վնաս
            if (enemy.hp > 1) {
                enemy.hp -= weaponPowered ? 8 : 2;
                // Visual feedback
                enemy.element.style.filter = "brightness(2) drop-shadow(0 0 20px #ff0)";
                setTimeout(() => {
                    if (enemy.element) enemy.element.style.filter = "";
                }, 80);
                score += weaponPowered ? 100 : 50;
                scoreText.textContent = score;
            } else {
                destroyEnemy(enemy);
                score += enemy.isBoss ? 1000 : 100;
                scoreText.textContent = score;
            }

            break;
        }
    }
}


/* =========================
   ENEMY BULLET -> PLAYER
========================= */

function checkPlayerBulletCollision(
    bullet,
    bulletIndex
) {

    if (isColliding(
        bullet.x,
        bullet.y,
        7,
        20,
        playerX,
        playerY,
        64,
        72
    )) {

        bullet.element.remove();

        enemyBullets.splice(
            bulletIndex,
            1
        );

        // Թշնամու փամփուշտ — հիմնականում միայն վահանն է տանում
        damagePlayer(
            Math.min(
                8 + Math.floor(level / 120),
                14
            )
        );
    }
}


/* =========================
   COLLISION
========================= */

function isColliding(
    x1,
    y1,
    w1,
    h1,
    x2,
    y2,
    w2,
    h2
) {

    return (
        x1 < x2 + w2 &&
        x1 + w1 > x2 &&
        y1 < y2 + h2 &&
        y1 + h1 > y2
    );
}


/* =========================
   DESTROY ENEMY
========================= */

function destroyEnemy(enemy) {

    if (enemy.dead) return;

    enemy.dead = true;

    createExplosion(enemy.x, enemy.y);
    if (enemy.isBoss) {
        // Extra big explosion for boss
        createExplosion(enemy.x + 30, enemy.y + 20);
        createExplosion(enemy.x - 20, enemy.y + 40);

        // Գլխավոր թշնամին → ՄԻԱՅՆ գլխավոր կյանք (վահան չի տալիս)
        lives++;
        if (lives > MAX_LIVES + 2) lives = MAX_LIVES + 2;
        updateLivesUI();
        showBonusMessage("👹 ԲՈՍՍ ՀԱՂԹԱԾ! 💖 ԳԼԽԱՎՈՐ ԿՅԱՆՔ");
    } else {
        // Ոչ գլխավոր թշնամին → վահան կամ ⚔️ հզոր կրակ
        if (Math.random() < 0.40) {
            const kind = Math.random() < 0.5 ? "shield" : "weapon";
            createPowerup(enemy.x + 10, enemy.y + 10, kind);
        }
    }

    enemy.element.remove();

    const index = enemies.indexOf(enemy);
    if (index !== -1) {
        enemies.splice(index, 1);
    }

    enemiesKilled++;
    totalKillsForWeapon++;

    // Սովորական կրակը միշտ 1 փամփուշտ է (հատ-հատ)

    // All enemies of this world destroyed → go to next world
    if (!worldCleared && enemiesKilled >= totalThisWorld && enemies.length === 0 && enemiesToSpawn <= 0) {
        worldCleared = true;
        setTimeout(() => {
            if (gameRunning) {
                goToNextWorld();
            }
        }, 800);
    }
}

function goToNextWorld() {
    if (!gameRunning || isWarping) return;

    // Extra reward for clearing the world by killing all
    score += 500;
    scoreText.textContent = score;
    if (hasVisualShield) {
        shield = Math.min(MAX_SHIELD, shield + 20);
        shieldText.textContent = Math.round(shield);
        updateShieldUI();
    }

    // Visual warp + next planet + next level
    warpToNextPlanet();
}


/* =========================
   PLAYER DAMAGE
========================= */

function damagePlayer(amount) {

    if (!gameRunning || isRespawning) return;

    lastHitTime = Date.now();

    let remaining = amount;

    // Պաշտպանության վահանը աշխատում է միայն երբ վերցրել ես (hasVisualShield)
    // Թշնամիների կրակը վահանը կլանում է
    if (hasVisualShield && shield > 0) {
        const absorbed = Math.min(shield, remaining);
        shield -= absorbed;
        remaining -= absorbed;
        shieldText.textContent = Math.round(shield);
        updateShieldUI();
        flashShieldHit();

        // Եթե վահանը ամբողջ վնասը կլանեց — կյանքը չի կորում
        if (remaining <= 0) {
            return;
        }
    }

    // Վահան չկա կամ վերջացավ → կորցնում ես 1 կյանք
    if (remaining > 0) {
        player.style.transform = "translateX(-50%) scale(1.15)";
        player.style.filter = "drop-shadow(0 0 20px #ff2200) brightness(1.8)";
        setTimeout(() => {
            player.style.transform = "translateX(-50%) scale(1)";
            player.style.filter = "";
        }, 120);

        explodePlayer(); // կորցնում է 1 կյանք և respawn է անում
    }
}


/* =========================
   SHIELD
========================= */

function updateShieldUI() {
    if (!shieldRing) return;

    // Կապույտ շրջանը երևում է ՄԻԱՅՆ երբ վահանը վերցրել ես
    if (hasVisualShield && shield > 0) {
        shieldRing.classList.add("active");
        shieldRing.classList.toggle("low", shield < MAX_SHIELD * 0.3);
        shieldRing.style.opacity = "";
    } else {
        shieldRing.classList.remove("active");
        shieldRing.classList.remove("low");
        shieldRing.style.opacity = "0";
    }
}

function flashShieldHit() {
    if (!shieldRing) return;
    shieldRing.classList.remove("hit");
    // Force reflow so the animation can restart if it's already mid-flash
    void shieldRing.offsetWidth;
    shieldRing.classList.add("hit");
    setTimeout(() => shieldRing.classList.remove("hit"), 250);
}

function regenShield() {
    if (!gameRunning || isWarping) return;
    // Վահանը վերականգնվում է միայն երբ վերցրել ես (hasVisualShield)
    if (!hasVisualShield) return;
    if (shield >= MAX_SHIELD) return;

    if (Date.now() - lastHitTime > SHIELD_REGEN_DELAY) {
        shield = Math.min(MAX_SHIELD, shield + SHIELD_REGEN_RATE);
        shieldText.textContent = Math.round(shield);
        updateShieldUI();
    }
}

function explodePlayer() {
    if (isRespawning) return;
    gameRunning = false;

    // Several explosions on the ship
    createExplosion(playerX - 10, playerY);
    createExplosion(playerX + 20, playerY + 15);
    createExplosion(playerX + 5, playerY - 10);

    // Big central blast
    const big = document.createElement("div");
    big.className = "explosion playerBoom";
    big.style.left = (playerX - 20) + "px";
    big.style.top = (playerY - 20) + "px";
    game.appendChild(big);
    setTimeout(() => big.remove(), 700);

    // Hide the plane
    player.style.opacity = "0";
    player.style.pointerEvents = "none";

    lives--;
    updateLivesUI();

    setTimeout(() => {
        if (lives > 0) {
            // Still have lives → respawn
            respawnPlayer();
        } else {
            endGame();
        }
    }, 650);
}

function respawnPlayer() {
    isRespawning = true;

    // Clear dangerous bullets near player
    enemyBullets.forEach(b => b.element.remove());
    enemyBullets = [];

    // Respawn — վահանը և ⚔️-ը վերադառնում են սովորական
    shield = 0;
    hasVisualShield = false;
    weaponPowered = false;
    weaponPowerEndTime = 0;
    shieldText.textContent = Math.round(shield);
    updateShieldUI();
    lastHitTime = Date.now();

    playerX = window.innerWidth / 2 - 32;
    playerY = window.innerHeight - 160;
    player.style.left = playerX + "px";
    player.style.top = playerY + "px";
    player.style.opacity = "1";
    player.style.pointerEvents = "auto";
    player.style.filter = "";
    player.style.transform = "translateX(-50%) scale(1)";

    // Brief invulnerability flash
    let flashes = 0;
    const invuln = setInterval(() => {
        player.style.opacity = player.style.opacity === "0.3" ? "1" : "0.3";
        flashes++;
        if (flashes > 10) {
            clearInterval(invuln);
            player.style.opacity = "1";
            isRespawning = false;
            gameRunning = true;
        }
    }, 120);
}


/* =========================
   EXPLOSION
========================= */

function createExplosion(x, y) {

    const explosion =
        document.createElement("div");

    explosion.className = "explosion";

    explosion.style.left =
        x + "px";

    explosion.style.top =
        y + "px";

    game.appendChild(explosion);

    setTimeout(() => {
        explosion.remove();
    }, 400);
}


/* =========================
   LEVEL COMPLETE
========================= */

function checkLevelComplete() {
    // Թշնամիները անսահման են, ուստի level-ը
    // ավտոմատ չի ավարտվում։
}


/* =========================
   NEXT LEVEL
========================= */

function nextLevel() {

    if (level >= MAX_LEVEL) {
        showVictory();
        return;
    }

    level++;
    if (level > MAX_LEVEL) level = MAX_LEVEL;

    levelCompleteScreen.style.display = "none";

    if (hasVisualShield) {
        shield = Math.min(MAX_SHIELD, shield + 10);
        shieldText.textContent = Math.round(shield);
        updateShieldUI();
    }

    startLevel();
}

function showVictory() {
    gameRunning = false;
    clearInterval(enemySpawnTimer);
    clearInterval(enemyShootTimer);
    enemySpawnTimer = null;
    enemyShootTimer = null;
    clearObjects();

    const go = document.getElementById("gameOver");
    if (go) {
        go.style.display = "block";
        const h1 = go.querySelector("h1");
        const p = go.querySelector("p");
        if (h1) h1.textContent = "🎉 ՀԱՂԹԱՆԱԿ! 🎉";
        if (p) p.textContent = "Դու անցար բոլոր 1000 level-ները!";
        const fs = document.getElementById("finalScore");
        if (fs) fs.textContent = score;
        const btn = go.querySelector("button");
        if (btn) btn.textContent = "Նորից խաղալ";
    }
}


/* =========================
   GAME OVER
========================= */

function endGame() {

    gameRunning = false;

    clearInterval(enemySpawnTimer);
    clearInterval(enemyShootTimer);

    enemySpawnTimer = null;

    finalScore.textContent = score;

    gameOverScreen.style.display =
        "block";
}


/* =========================
   RESTART
========================= */

function restartGame() {

    clearObjects();

    clearInterval(enemySpawnTimer);
    clearInterval(enemyShootTimer);

    enemySpawnTimer = null;

    lives = 3;
    score = 0;
    level = 1;
    currentPlanet = 0;
    warpCharge = 0;
    isWarping = false;
    isRespawning = false;
    enemiesToSpawn = 0;
    enemiesKilled = 0;
    totalThisWorld = 0;
    worldCleared = false;
    shield = 0;
    hasVisualShield = false;
    weaponPowered = false;
    weaponPowerEndTime = 0;
    bulletCount = 1;
    totalKillsForWeapon = 0;
    lastHitTime = 0;

    scoreText.textContent = score;
    levelText.textContent = level;
    shieldText.textContent = Math.round(shield);
    updateShieldUI();
    updateLivesUI();

    // Restore plane after explosion
    player.style.opacity = "1";
    player.style.pointerEvents = "auto";
    player.style.filter = "";
    player.style.transform = "translateX(-50%) scale(1)";
    playerX = window.innerWidth / 2 - 32;
    playerY = window.innerHeight - 160;
    player.style.left = playerX + "px";
    player.style.top = playerY + "px";

    gameOverScreen.style.display = "none";
    levelCompleteScreen.style.display = "none";

    // Reset game over text (in case it was victory)
    const h1 = gameOverScreen.querySelector("h1");
    const p = gameOverScreen.querySelector("p");
    if (h1) h1.textContent = "GAME OVER";
    if (p) p.textContent = "Դու ոչնչացվեցիր 😢";
    const btn = gameOverScreen.querySelector("button");
    if (btn) btn.textContent = "Նորից խաղալ";

    startLevel();
}


/* =========================
   CLEAR OBJECTS
========================= */

function clearObjects() {

    enemies.forEach(enemy => {
        enemy.element.remove();
    });

    playerBullets.forEach(bullet => {
        bullet.element.remove();
    });

    enemyBullets.forEach(bullet => {
        bullet.element.remove();
    });

    powerups.forEach(p => {
        p.element.remove();
    });

    enemies = [];
    playerBullets = [];
    enemyBullets = [];
    powerups = [];
}


/* =========================
   KEYBOARD
========================= */

document.addEventListener(
    "keydown",
    e => {

        keys[e.key] = true;

        /*
            Prevent page scrolling
        */

        if (
            [
                "ArrowUp",
                "ArrowDown",
                "ArrowLeft",
                "ArrowRight",
                " "
            ].includes(e.key)
        ) {
            e.preventDefault();
        }
    }
);


document.addEventListener(
    "keyup",
    e => {

        keys[e.key] = false;
    }
);


/* =========================
   MOBILE BUTTONS
========================= */

document
    .querySelectorAll("#controls button")
    .forEach(button => {

        const key =
            button.dataset.key;

        button.addEventListener(
            "pointerdown",
            e => {

                e.preventDefault();

                keys[key] = true;
            }
        );

        button.addEventListener(
            "pointerup",
            e => {

                e.preventDefault();

                keys[key] = false;
            }
        );

        button.addEventListener(
            "pointerleave",
            () => {

                keys[key] = false;
            }
        );
    });


/* =========================
   POWERUPS (BONUSES)
========================= */

function movePowerups() {
    for (let i = powerups.length - 1; i >= 0; i--) {
        const p = powerups[i];
        p.y += p.speed;
        p.element.style.top = p.y + "px";

        // Collect if player touches it
        if (isColliding(
            playerX,
            playerY,
            64,
            72,
            p.x,
            p.y,
            40,
            40
        )) {
            if (p.type === "weapon") {
                // ===== ⚔️ ՀԶՈՐ ՑՐՎՈՂ ԿՐԱԿ (սկզբնական ձև) =====
                weaponPowered = true;
                weaponPowerEndTime = Date.now() + WEAPON_POWER_DURATION;
                score += 150;
                scoreText.textContent = score;
                showBonusMessage("⚔️ ՀԶՈՐ ԿՐԱԿ (12վ)");
            } else {
                // ===== ՊԱՇՏՊԱՆԻՉ ՎԱՀԱՆ =====
                hasVisualShield = true;
                shield = Math.max(MAX_SHIELD, 120);
                shieldText.textContent = Math.round(shield);
                updateShieldUI();
                if (shieldRing) {
                    shieldRing.classList.add("active");
                    shieldRing.classList.remove("low");
                    shieldRing.style.opacity = "1";
                    shieldRing.classList.remove("hit");
                    void shieldRing.offsetWidth;
                    shieldRing.classList.add("hit");
                    setTimeout(() => shieldRing.classList.remove("hit"), 300);
                }
                score += 150;
                scoreText.textContent = score;
                showBonusMessage("🛡️ ՊԱՇՏՊԱՆԻՉ ՎԱՀԱՆ");
            }

            // Visual pop
            p.element.style.transform = "scale(1.8)";
            p.element.style.opacity = "0";
            setTimeout(() => p.element.remove(), 250);

            powerups.splice(i, 1);
            continue;
        }

        // Remove if off screen
        if (p.y > window.innerHeight + 50) {
            p.element.remove();
            powerups.splice(i, 1);
        }
    }
}

function showBonusMessage(text) {
    const msg = document.createElement("div");
    msg.className = "bonusMsg";
    msg.textContent = text;
    msg.style.left = (playerX - 40) + "px";
    msg.style.top = (playerY - 50) + "px";
    game.appendChild(msg);
    setTimeout(() => {
        msg.style.opacity = "0";
        msg.style.transform = "translateY(-40px) scale(1.2)";
    }, 50);
    setTimeout(() => msg.remove(), 1200);
}

/* =========================
   MAIN GAME LOOP
========================= */

function gameLoop() {

    if (gameRunning) {

        movePlayer();

        /*
            Ինքնաթիռը անընդհատ կրակում է
        */

        shootPlayer();

        movePlayerBullets();

        moveEnemyBullets();

        moveEnemies();

        movePowerups();

        regenShield();
    }

    requestAnimationFrame(gameLoop);
}


/* =========================
   RESIZE
========================= */

window.addEventListener(
    "resize",
    () => {

        playerX = Math.min(
            playerX,
            window.innerWidth -
            player.offsetWidth
        );

        playerY = Math.min(
            playerY,
            window.innerHeight -
            player.offsetHeight
        );
    }
);


/* =========================
   START
========================= */

init();

gameLoop();