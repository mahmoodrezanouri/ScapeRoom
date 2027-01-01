// سرور خانهٔ معما: یک HTTP سرور + WebSocket روی همان پورت
// - حالت تولید (پیش‌فرض): فایل‌های build شده در dist را سرو می‌کند
// - حالت توسعه (--dev): Vite را به‌صورت middleware روی همین سرور اجرا می‌کند (HMR فعال)

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { createGame } from './game.js';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');
const DIST = path.join(ROOT, 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
};

function lanAddresses() {
  const list = [];
  for (const infos of Object.values(os.networkInterfaces())) {
    for (const info of infos || []) {
      if (info.family === 'IPv4' && !info.internal) list.push(info.address);
    }
  }
  return list;
}

function firstHeader(value) {
  if (Array.isArray(value)) value = value[0];
  if (typeof value !== 'string') return '';
  return value.split(',')[0].trim();
}

function hostnameOf(hostHeader) {
  try {
    return new URL(`http://${hostHeader}`).hostname.replace(/^\[|\]$/g, '');
  } catch {
    return '';
  }
}

function createStaticHandler(distDir) {
  const indexFile = path.join(distDir, 'index.html');
  return async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }
    if (pathname.includes('\0')) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    let filePath = path.normalize(path.join(distDir, pathname));
    if (filePath !== distDir && !filePath.startsWith(distDir + path.sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    let stat = null;
    try {
      stat = await fsp.stat(filePath);
    } catch {
      stat = null;
    }

    if (!stat || !stat.isFile()) {
      const ext = path.extname(pathname);
      // مسیرهای بدون پسوند (SPA) را به index.html برگردان
      if (ext && ext !== '.html') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      filePath = indexFile;
      try {
        stat = await fsp.stat(filePath);
      } catch {
        stat = null;
      }
    }

    if (!stat) {
      res.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(
        '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>ساخته نشده</title>' +
          '<body style="font-family:Tahoma,sans-serif;background:#0b0e1a;color:#eee;padding:40px;text-align:center;line-height:2">' +
          '<h1>هنوز نسخهٔ نهایی ساخته نشده است</h1>' +
          '<p>در پوشهٔ <code>ScapeRoom</code> دستور <code>npm run build</code> را اجرا کن و سپس <code>npm start</code>، ' +
          'یا از حالت توسعه <code>npm run dev</code> استفاده کن.</p></body></html>'
      );
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'X-Content-Type-Options': 'nosniff',
    };
    if (path.basename(filePath) === 'index.html') {
      headers['Cache-Control'] = 'no-cache';
    } else if (pathname.startsWith('/assets/')) {
      headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    }

    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  };
}

/**
 * راه‌اندازی سرور بازی
 * @param {{ port?: number, host?: string, dev?: boolean, silent?: boolean }} options
 */
export async function startServer({
  port = Number(process.env.PORT) || 8787,
  host = '0.0.0.0',
  dev = false,
  silent = false,
} = {}) {
  /** @type {Map<string, import('ws').WebSocket>} */
  const sockets = new Map();

  const send = (clientId, payload) => {
    const ws = sockets.get(clientId);
    if (!ws || ws.readyState !== 1) return;
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // اتصال در حال بسته شدن است
    }
  };

  let serverUrls = [];
  /** @type {Set<string>} */
  let lanHosts = new Set();
  const game = createGame({ send, getUrls: () => serverUrls });

  /**
   * آدرس‌هایی که به بازیکن‌ها نمایش داده می‌شود:
   * - اگر بازی از localhost یا یکی از IPهای شبکهٔ محلی باز شده باشد → آدرس‌های LAN (برای دوستانِ همان شبکه)
   * - اگر از دامنهٔ عمومی/پروکسی (مثل Render، تونل یا دامنهٔ اختصاصی) باز شده باشد → همان آدرس عمومی
   */
  function urlsForRequest(req) {
    const forwardedHost = firstHeader(req.headers['x-forwarded-host']);
    const host = forwardedHost || firstHeader(req.headers.host);
    const hostname = hostnameOf(host);
    const isLocal =
      !hostname ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '0.0.0.0' ||
      hostname.endsWith('.local') ||
      lanHosts.has(hostname);
    if (isLocal) return serverUrls;
    // جلوگیری از تزریق هدر در لینک نمایش‌داده‌شده
    if (!/^[a-zA-Z0-9.\-:[\]]+$/.test(host)) return serverUrls;
    const protoHeader = firstHeader(req.headers['x-forwarded-proto']).toLowerCase();
    const proto = protoHeader === 'https' || protoHeader === 'http' ? protoHeader : req.socket && req.socket.encrypted ? 'https' : 'http';
    return [`${proto}://${host}`];
  }

  let requestHandler = null;
  let vite = null;

  const httpServer = http.createServer((req, res) => {
    let pathname = '';
    try {
      pathname = new URL(req.url, 'http://localhost').pathname;
    } catch {
      pathname = '';
    }
    if (pathname === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: true, dev, ...game.stats() }));
      return;
    }
    if (requestHandler) {
      Promise.resolve(requestHandler(req, res)).catch((err) => {
        console.error('[escape-house] request error:', err);
        if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
      });
      return;
    }
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Server is starting...');
  });

  if (dev) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      root: ROOT,
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    requestHandler = (req, res) => vite.middlewares(req, res, () => {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    });
  } else {
    requestHandler = createStaticHandler(DIST);
  }

  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });

  httpServer.on('upgrade', (req, socket, head) => {
    let pathname = '';
    try {
      pathname = new URL(req.url, 'http://localhost').pathname;
    } catch {
      return;
    }
    if (pathname !== '/ws') return; // مسیرهای دیگر (مثل HMR ویت) دست‌نخورده می‌مانند
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  wss.on('connection', (ws, req) => {
    const clientId = randomUUID();
    sockets.set(clientId, ws);
    ws.isAlive = true;

    ws.on('pong', () => {
      ws.isAlive = true;
    });
    ws.on('message', (data) => {
      const text = Buffer.isBuffer(data) ? data.toString('utf8') : Array.isArray(data) ? Buffer.concat(data).toString('utf8') : String(data);
      game.onMessage(clientId, text);
    });
    ws.on('close', () => {
      sockets.delete(clientId);
      game.onDisconnect(clientId);
    });
    ws.on('error', () => {
      // خطای اتصال؛ رویداد close خودش صدا زده می‌شود
    });

    game.onConnect(clientId, urlsForRequest(req));
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      try {
        ws.ping();
      } catch {
        // ignore
      }
    }
  }, 30000);
  heartbeat.unref?.();

  await new Promise((resolve, reject) => {
    const onError = (err) => reject(err);
    httpServer.once('error', onError);
    httpServer.listen(port, host, () => {
      httpServer.off('error', onError);
      resolve();
    });
  });

  const actualPort = httpServer.address().port;
  const lanIps = lanAddresses();
  lanHosts = new Set(lanIps);
  const urls = lanIps.map((ip) => `http://${ip}:${actualPort}`);
  serverUrls = urls.length > 0 ? urls : [`http://localhost:${actualPort}`];

  if (!silent) {
    console.log('');
    console.log('🏚️  خانهٔ معما — Escape House');
    console.log(`   حالت: ${dev ? 'توسعه (Vite + HMR)' : 'تولید (dist)'}`);
    console.log(`   محلی:    http://localhost:${actualPort}`);
    for (const url of urls) console.log(`   شبکه:   ${url}`);
    console.log('');
    console.log('   بازیکن‌ها از دستگاه‌های متصل به همین شبکه، آدرس «شبکه» را باز کنند.');
    console.log('   برای توقف: Ctrl+C');
    console.log('');
  }

  async function close() {
    clearInterval(heartbeat);
    for (const ws of wss.clients) {
      try {
        ws.terminate();
      } catch {
        // ignore
      }
    }
    await new Promise((resolve) => wss.close(() => resolve()));
    // ابتدا سرور HTTP بسته می‌شود، سپس Vite (در حالت توسعه، vite.close منتظر بسته شدن سرور HTTP می‌ماند)
    await new Promise((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        resolve();
      };
      httpServer.close(finish);
      httpServer.closeAllConnections?.();
      // اگر اتصال ارتقایافته‌ای (مثل HMR) هنوز باز بود، بستن را بی‌نهایت معطل نکن
      setTimeout(finish, 1500).unref?.();
    });
    if (vite) {
      try {
        // vite.close گاهی (مثلاً وقتی بهینه‌ساز وابستگی‌ها هنوز در حال اجراست) تمام نمی‌شود؛
        // پس بیشتر از یک ثانیه منتظرش نمی‌مانیم.
        await Promise.race([
          Promise.resolve(vite.close()).catch(() => {}),
          new Promise((resolve) => {
            setTimeout(resolve, 1000).unref?.();
          }),
        ]);
      } catch {
        // ignore
      }
    }
  }

  return { httpServer, wss, game, port: actualPort, urls, close };
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  const dev = process.argv.includes('--dev');
  let port = Number(process.env.PORT) || 8787;
  const portFlag = process.argv.indexOf('--port');
  if (portFlag >= 0 && process.argv[portFlag + 1]) port = Number(process.argv[portFlag + 1]);

  startServer({ dev, port }).catch((err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.error(`\n❌ پورت ${port} در حال استفاده است. یا برنامهٔ دیگری را ببند یا با --port شمارهٔ دیگری بده.\n`);
    } else {
      console.error('\n❌ خطا در شروع سرور:', err, '\n');
    }
    process.exit(1);
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      process.exit(0);
    });
  }
}
