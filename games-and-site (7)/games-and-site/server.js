const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const START_PORT = Number(process.env.PORT) || 3000;
const MAX_TRIES = 20;
const PUBLIC_DIR = path.join(__dirname, 'public');
const PAGES_DIR = path.join(__dirname, 'pages');

// my-site-ի էջերը՝ /site/ տակ (Զատիկի խաղերը մնում են գլխավոր էջում՝ /)
// Խաղերը բացվում են միայն խաղի անունով՝ /fluffy/index.html (առանց /games/)
const RESERVED = new Set(['games', 'site', 'api', 'css', 'js']);
const ROOT_IGNORED = new Set(['public', 'pages', 'node_modules']);

// Խաղերը փնտրվում են երկու տեղում.
//   1) սերվերի թղթապանակում՝ server.js-ի կողքին  (օր.՝ games-and-site/fluffy/)
//   2) public/games/ մեջ
function gameSources() {
  return [
    { dir: __dirname, isRoot: true },
    { dir: path.join(PUBLIC_DIR, 'games'), isRoot: false },
  ];
}

function isGameDir(src, name) {
  if (name.startsWith('.') || RESERVED.has(name)) return false;
  if (src.isRoot && ROOT_IGNORED.has(name)) return false;
  return fs.existsSync(path.join(src.dir, name, 'index.html'));
}

function findGameDir(id) {
  for (const src of gameSources()) {
    if (isGameDir(src, id)) return path.join(src.dir, id);
  }
  return null;
}

// /fluffy/... -> խաղի թղթապանակի ֆայլ (կամ null)
function resolveGameFile(pathname) {
  const m = pathname.match(/^\/([^/]+)(\/.*)?$/);
  if (!m || RESERVED.has(m[1])) return null;
  const dir = findGameDir(m[1]);
  if (!dir) return null;
  const target = path.join(dir, m[2] || '');
  if (target !== dir && !target.startsWith(dir + path.sep)) return { dir, target: null };
  return { dir, target };
}

const routes = {
  '/site': 'index.html',
  '/site/about': 'about.html',
  '/site/contact': 'contact.html',
  '/site/gallery': 'gallery.html',
};
const AUTO_OPEN = process.argv.includes('--open');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
};

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Սերվերի սխալ');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  });
}

// /games/ - ավտոմատ ցուցակ. սերվերը ամեն անգամ կարդում է public/games թղթապանակը,
// ուստի նոր խաղ (թղթապանակ՝ index.html-ով) ավելացնելիս բավական է թարմացնել էջը։
function listGames() {
  const seen = new Map();
  for (const src of gameSources()) {
    let entries = [];
    try { entries = fs.readdirSync(src.dir, { withFileTypes: true }); } catch { continue; }
    for (const d of entries) {
      if (!d.isDirectory() || seen.has(d.name) || !isGameDir(src, d.name)) continue;
      let title = d.name;
      try {
        const html = fs.readFileSync(path.join(src.dir, d.name, 'index.html'), 'utf-8');
        const m = html.match(/<title>([^<]*)<\/title>/i);
        if (m && m[1].trim()) title = m[1].trim();
      } catch {}
      seen.set(d.name, { id: d.name, title, url: `/${encodeURIComponent(d.name)}/` });
    }
  }
  return [...seen.values()].sort((a, b) => a.title.localeCompare(b.title));
}

function escapeHtml(t) {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function sendGamesPage(res) {
  const items = listGames()
    .map((g) => `<li><a href="${g.url}">${escapeHtml(g.title)}</a><small>${escapeHtml(g.id)}</small></li>`)
    .join('') || '<li>Խաղեր չեն գտնվել</li>';
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(`<!doctype html><html lang="hy"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Խաղեր</title>
<style>
body{margin:0;font-family:Arial,sans-serif;background:#1b1330;color:#fff;padding:32px 16px}
main{max-width:560px;margin:0 auto}h1{margin:0 0 20px}
ul{list-style:none;padding:0;margin:0;display:grid;gap:10px}
li a{display:block;padding:16px 18px;border-radius:12px;background:#2d2150;color:#fff;text-decoration:none;font-size:18px}
li a:hover{background:#4a3590}li{position:relative}
li small{position:absolute;right:16px;top:50%;transform:translateY(-50%);opacity:.5}
.back{display:inline-block;margin-top:20px;color:#bbb}
</style></head><body><main><h1>🎮 Խաղեր</h1><ul>${items}</ul>
<a class="back" href="/">← Գլխավոր էջ</a></main></body></html>`);
}

// Գլխավոր էջ. եթե games/ թղթապանակում կա խաղ, որի քարտը index.html-ում չկա,
// սերվերը այն ավտոմատ ավելացնում է (նույն զատիկյան բզեզի դիզայնով)։
function ladybugCard(game, n) {
  const gid = 'gAuto' + n;
  const title = escapeHtml(game.title);
  return `
      <a class="pure-ladybug" href="${game.url}" aria-label="${title}">
        <div class="ladybug-svg-wrap">
          <svg class="ladybug-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="${gid}" cx="50%" cy="40%" r="60%">
                <stop offset="0%" stop-color="#ff4d6d"/><stop offset="55%" stop-color="#e63946"/><stop offset="100%" stop-color="#c1121f"/>
              </radialGradient>
            </defs>
            <g stroke="#1a1a1a" stroke-width="3.2" stroke-linecap="round" fill="none">
              <path d="M48 34 Q36 14 26 10"/><path d="M72 34 Q84 14 94 10"/>
            </g>
            <circle cx="26" cy="10" r="4.5" fill="#1a1a1a"/><circle cx="94" cy="10" r="4.5" fill="#1a1a1a"/>
            <ellipse cx="60" cy="70" rx="40" ry="36" fill="#fff4f6"/>
            <g class="game-icon"><text x="60" y="84" font-size="36" text-anchor="middle">🎮</text></g>
            <g class="wing-left">
              <path d="M60 34 A40 36 0 0 0 60 106 Z" fill="url(#${gid})"/>
              <circle class="spot" cx="42" cy="68" r="8" fill="#1a1a1a"/>
              <circle class="spot" cx="50" cy="88" r="6.5" fill="#1a1a1a"/>
            </g>
            <g class="wing-right">
              <path d="M60 34 A40 36 0 0 1 60 106 Z" fill="url(#${gid})"/>
              <circle class="spot" cx="78" cy="68" r="8" fill="#1a1a1a"/>
              <circle class="spot" cx="70" cy="88" r="6.5" fill="#1a1a1a"/>
            </g>
            <line class="center-line" x1="60" y1="52" x2="60" y2="105" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round"/>
            <ellipse cx="60" cy="42" rx="26" ry="20" fill="#1a1a1a"/>
            <ellipse cx="48" cy="40" rx="10" ry="12" fill="#fff"/><ellipse cx="72" cy="40" rx="10" ry="12" fill="#fff"/>
            <circle cx="50" cy="42" r="5.5" fill="#1a1a1a"/><circle cx="74" cy="42" r="5.5" fill="#1a1a1a"/>
            <circle cx="47" cy="37" r="2.5" fill="#fff"/><circle cx="71" cy="37" r="2.5" fill="#fff"/>
            <path d="M52 50 Q60 56 68 50" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
          </svg>
        </div>
        <span>${title}</span>
      </a>`;
}

function sendHomePage(res) {
  fs.readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf-8', (err, html) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Սերվերի սխալ');
    }
    const missing = listGames().filter(
      (g) => !html.includes(`href="${g.id}/`) && !html.includes(`href="/${g.id}/`) && !html.includes(`games/${g.id}/`)
    );
    if (missing.length) {
      const cards = missing.map((g, i) => ladybugCard(g, i)).join('');
      html = html.replace(/(\s*<\/div>\s*<\/main>)/, cards + '$1');
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(html);
  });
}

function sendNotFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<h1>404 - Էջը չի գտնվել</h1><a href="/">Վերադառնալ գլխավոր էջ</a>');
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Method Not Allowed');
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }

  if (pathname === '/games' || pathname === '/games/') {
    if (pathname === '/games') { res.writeHead(301, { Location: '/games/' }); return res.end(); }
    return sendGamesPage(res);
  }
  if (pathname === '/' || pathname === '/index.html') {
    return sendHomePage(res);
  }
  if (pathname === '/api/games') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    return res.end(JSON.stringify(listGames()));
  }

  if (pathname === '/site/games' || pathname === '/site/games/') {
    return fs.readFile(path.join(PAGES_DIR, 'games.html'), 'utf-8', (err, html) => {
      if (err) { res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Սերվերի սխալ'); }
      const cards = listGames()
        .map((g) => `      <a href="${g.url}">${escapeHtml(g.title)}</a>`)
        .join('\n') || '      <p>Խաղեր չեն գտնվել</p>';
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(html.replace('<!--GAMES-->', cards));
    });
  }

  const routeKey = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (routes[routeKey]) {
    return sendFile(res, path.join(PAGES_DIR, routes[routeKey]));
  }

  // /fluffy/index.html -> /fluffy/ (հասցեում index.html չերևա)
  const idx = pathname.match(/^\/([^/]+)\/index\.html$/);
  if (idx && !RESERVED.has(idx[1]) && findGameDir(idx[1])) {
    res.writeHead(301, { Location: '/' + idx[1] + '/' });
    return res.end();
  }

  // հին ձև՝ /games/fluffy/... -> /fluffy/...
  const lookupPath = pathname.startsWith('/games/') ? pathname.slice('/games'.length) : pathname;
  let target;
  const game = resolveGameFile(lookupPath);
  if (game) {
    if (!game.target) return sendNotFound(res);
    target = game.target;
  } else {
    target = path.join(PUBLIC_DIR, pathname);
    if (target !== PUBLIC_DIR && !target.startsWith(PUBLIC_DIR + path.sep)) {
      return sendNotFound(res);
    }
  }

  fs.stat(target, (err, stats) => {
    if (err) return sendNotFound(res);
    if (stats.isDirectory()) {
      // /games/fluffy -> /games/fluffy/ (որպեսզի հարաբերական ուղիները աշխատեն)
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { Location: pathname + '/' });
        return res.end();
      }
      const indexFile = path.join(target, 'index.html');
      return fs.stat(indexFile, (e, s) => (e || !s.isFile() ? sendNotFound(res) : sendFile(res, indexFile)));
    }
    sendFile(res, target);
  });
});

function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"`
    : process.platform === 'darwin' ? `open "${url}"`
    : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

function start(port, attempt = 1) {
  const onError = (err) => {
    if (err.code === 'EADDRINUSE' && attempt < MAX_TRIES) {
      console.log(`Պորտ ${port}-ը զբաղված է, փորձում եմ ${port + 1}...`);
      start(port + 1, attempt + 1);
    } else if (err.code === 'EADDRINUSE') {
      console.error('Ազատ պորտ չգտնվեց։ Փակիր նախորդ սերվերը (Ctrl+C) և փորձիր նորից։');
      process.exit(1);
    } else {
      console.error('Սերվերի սխալ:', err.message);
      process.exit(1);
    }
  };
  server.once('error', onError);
  server.listen(port, () => {
    server.removeListener('error', onError);
    const url = `http://localhost:${port}`;
    console.log(`Զատիկի խաղերը՝ ${url}`);
    console.log(`Խաղերի ավտոմատ ցուցակ՝ ${url}/games/`);
    console.log(`Խաղ բացել՝ ${url}/fluffy/index.html`);
    console.log(`Իմ կայքը (my-site)՝ ${url}/site/`);
    console.log('Կանգնեցնելու համար՝ Ctrl+C');
    if (AUTO_OPEN) openBrowser(url);
  });
}

process.on('uncaughtException', (err) => console.error('Չսպասված սխալ:', err.message));
process.on('SIGINT', () => { console.log('\nՍերվերը կանգնեցվեց։'); process.exit(0); });

start(START_PORT);
