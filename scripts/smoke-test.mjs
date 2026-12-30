// تست دود سرتاسری سرور: چند کلاینت WebSocket واقعی را وصل می‌کند،
// یک بازی کامل را از ساخت تیم تا فرار طی می‌کند و قوانین امنیتی را بررسی می‌کند.
// اجرا: npm test  (نیازی به build و مرورگر ندارد)

import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { startServer } from '../server/index.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function connect(url, options = {}) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url, options);
    const waiters = [];
    let clientId = null;
    let welcome = null;

    ws.on('message', (data) => {
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (msg.type === 'welcome' && !clientId) {
        clientId = msg.clientId;
        welcome = msg;
        resolve(api);
      }
      for (let i = 0; i < waiters.length; i++) {
        if (waiters[i].pred(msg)) {
          const w = waiters.splice(i, 1)[0];
          clearTimeout(w.timer);
          w.resolve(msg);
          break;
        }
      }
    });
    ws.once('error', reject);

    const api = {
      ws,
      get clientId() {
        return clientId;
      },
      get welcome() {
        return welcome;
      },
      send(obj) {
        ws.send(JSON.stringify(obj));
      },
      waitFor(pred, label = 'message', timeout = 3000) {
        return new Promise((res, rej) => {
          const waiter = {
            pred,
            resolve: res,
            timer: setTimeout(() => {
              const idx = waiters.indexOf(waiter);
              if (idx >= 0) waiters.splice(idx, 1);
              rej(new Error(`Timeout waiting for: ${label}`));
            }, timeout),
          };
          waiters.push(waiter);
        });
      },
      team(pred = () => true, label = 'team state') {
        return api.waitFor((m) => m.type === 'team' && pred(m.team), label);
      },
      error(label = 'error') {
        return api.waitFor((m) => m.type === 'error', label);
      },
      lobby(pred = () => true, label = 'lobby') {
        return api.waitFor((m) => m.type === 'lobby' && pred(m), label);
      },
      close() {
        ws.close();
      },
    };
  });
}

let passed = 0;
function ok(condition, message) {
  assert.ok(condition, message);
  passed += 1;
}

async function main() {
  const server = await startServer({ port: 0, host: '127.0.0.1', silent: true });
  const base = `http://127.0.0.1:${server.port}`;
  const wsUrl = `ws://127.0.0.1:${server.port}/ws`;

  try {
    // ── healthz ──
    const health = await (await fetch(`${base}/healthz`)).json();
    ok(health.ok === true, '/healthz باید ok باشد');
    ok(health.clients === 0, 'در ابتدا کلاینتی نباید وصل باشد');

    // ── آدرس دعوت: پشت دامنهٔ عمومی/پروکسی باید همان دامنه برگردد ──
    const proxied = await connect(wsUrl, {
      headers: { Host: 'test-service.onrender.com', 'X-Forwarded-Proto': 'https' },
    });
    ok(
      Array.isArray(proxied.welcome.urls) &&
        proxied.welcome.urls.length === 1 &&
        proxied.welcome.urls[0] === 'https://test-service.onrender.com',
      'برای دامنهٔ هاست‌شده باید آدرس عمومی (https) به‌عنوان لینک دعوت برگردد'
    );
    proxied.close();
    await sleep(60);
    const tunnel = await connect(wsUrl, { headers: { Host: 'demo-123.trycloudflare.com' } });
    ok(
      tunnel.welcome.urls[0] === 'http://demo-123.trycloudflare.com',
      'برای دامنهٔ بدون X-Forwarded-Proto باید http همان دامنه برگردد'
    );
    tunnel.close();
    await sleep(60);

    const a = await connect(wsUrl);
    const b = await connect(wsUrl);
    const c = await connect(wsUrl);
    ok(
      Array.isArray(a.welcome.urls) && a.welcome.urls.length > 0 && a.welcome.urls.every((u) => /^http:\/\//.test(u)),
      'برای اتصال محلی باید آدرس‌های شبکهٔ محلی برگردد'
    );
    ok(a.clientId && b.clientId && c.clientId, 'هر کلاینت باید شناسه بگیرد');
    ok(a.clientId !== b.clientId, 'شناسه‌ها باید یکتا باشند');

    // ── ساخت تیم توسط A ──
    let pTeamA = a.team((t) => t.name === 'عقاب‌ها', 'team A created');
    let pLobby = a.lobby((l) => l.teams.some((t) => t.name === 'عقاب‌ها'), 'lobby with team A');
    a.send({ type: 'team:create', playerName: 'علی', teamName: 'عقاب‌ها' });
    let teamA = (await pTeamA).team;
    await pLobby;
    const teamId = teamA.id;
    ok(teamA.status === 'waiting' && teamA.room === 0, 'تیم تازه باید در حالت انتظار باشد');
    ok(teamA.members.length === 1 && teamA.leaderId === a.clientId, 'سازندهٔ تیم باید سرگروه باشد');
    ok(teamA.run.room3.lights.length === 9 && teamA.run.room3.lights.every(Boolean), 'چراغ‌های اتاق ۳ در ابتدا همه روشن‌اند');

    // نام تکراری رد شود
    let pErr = b.error('duplicate team name');
    b.send({ type: 'team:create', playerName: 'سارا', teamName: 'عقاب‌ها' });
    let err = await pErr;
    ok(/وجود دارد/.test(err.message), 'نام تیم تکراری نباید پذیرفته شود');

    // ── پیوستن B به تیم A ──
    const pTeamB = b.team((t) => t.id === teamId, 'team state for B');
    const pTeamA2 = a.team((t) => t.members.length === 2, 'team A with 2 members');
    pLobby = c.lobby((l) => l.teams.find((t) => t.id === teamId)?.memberCount === 2, 'lobby with 2 members');
    const pJoined = b.waitFor((m) => m.type === 'joined' && m.teamId === teamId, 'joined ack');
    b.send({ type: 'team:join', teamId, playerName: 'سارا' });
    await pTeamB;
    teamA = (await pTeamA2).team;
    await pLobby;
    await pJoined;
    ok(teamA.members.length === 2 && teamA.leaderId === a.clientId, 'سرگروه نباید با پیوستن عضو جدید عوض شود');
    ok(new Set(teamA.members.map((m) => m.color)).size === 2, 'رنگ اعضا باید متفاوت باشد');

    // ── تیم دوم توسط C ──
    const pTeamC = c.team((t) => t.name === 'شاهین‌ها', 'team C created');
    pLobby = a.lobby((l) => l.teams.length === 2, 'lobby with 2 teams');
    c.send({ type: 'team:create', playerName: 'رضا', teamName: 'شاهین‌ها' });
    const teamC = (await pTeamC).team;
    await pLobby;

    // ── قوانین: فقط سرگروه شروع می‌کند ──
    pErr = b.error('non-leader start');
    b.send({ type: 'team:start' });
    err = await pErr;
    ok(/سرگروه/.test(err.message), 'عضو عادی نباید بتواند بازی را شروع کند');

    // ── قوانین: قبل از شروع، معما قابل حل نیست ──
    pErr = b.error('guess before start');
    b.send({ type: 'room1:guess', code: '5742' });
    err = await pErr;
    ok(/شروع نشده/.test(err.message), 'قبل از شروع بازی حدس زدن نباید ممکن باشد');
    ok(server.game.stats().teams === 2, 'باید دو تیم فعال وجود داشته باشد');

    // ── شروع بازی توسط A ──
    const pStartA = a.team((t) => t.status === 'playing', 'A started');
    const pStartB = b.team((t) => t.status === 'playing', 'B sees started');
    pLobby = c.lobby((l) => l.teams.find((t) => t.id === teamId)?.status === 'playing', 'lobby playing');
    a.send({ type: 'team:start' });
    const started = (await pStartA).team;
    await pStartB;
    await pLobby;
    ok(started.room === 1 && started.run.room1.solved === false, 'بازی از اتاق ۱ شروع می‌شود');
    ok(typeof started.startAt === 'number' && started.startAt <= Date.now(), 'زمان شروع باید ثبت شود');
    ok(started.lastEvent.kind === 'started', 'رویداد شروع باید ثبت شود');

    // ── اتاق ۱: کد اشتباه، محدودیت نرخ، سپس کد درست با ارقام فارسی ──
    let pTeam = b.team((t) => t.lastEvent?.kind === 'r1-wrong', 'room1 wrong');
    b.send({ type: 'room1:guess', code: '1111' });
    let snap = (await pTeam).team;
    ok(snap.room === 1 && snap.run.room1.attempts === 1, 'کد اشتباه نباید اتاق را عوض کند');
    ok(/۱۱۱۱/.test(snap.lastEvent.text), 'کد اشتباه باید در رویداد نمایش داده شود');

    // حدس سریع پشت‌سرهم باید throttle شود
    pErr = b.error('room1 throttle');
    b.send({ type: 'room1:guess', code: '5742' });
    err = await pErr;
    ok(/صبر/.test(err.message), 'حدس‌های پشت‌سرهم باید محدود شوند');

    // تیم C نباید بتواند در اتاق ۱ تیم A دخالت کند (تیم جدا و هنوز شروع نشده)
    pErr = c.error('C cannot play');
    c.send({ type: 'room1:guess', code: '5742' });
    err = await pErr;
    ok(/شروع نشده/.test(err.message), 'تیم شروع‌نشده نباید بتواند معما حل کند');

    // کد دارای فرمت اشتباه
    await sleep(480);
    pErr = b.error('bad code format');
    b.send({ type: 'room1:guess', code: '12' });
    err = await pErr;
    ok(/۴ رقم/.test(err.message), 'کد کوتاه باید رد شود');

    await sleep(480);
    pTeam = a.team((t) => t.room === 2, 'room1 solved');
    b.send({ type: 'room1:guess', code: '۵۷۴۲' }); // ارقام فارسی
    snap = (await pTeam).team;
    ok(snap.room === 2 && snap.run.room1.solved === true, 'کد درست باید اتاق ۱ را حل کند');
    ok(snap.lastEvent.kind === 'r1-solved', 'رویداد حل اتاق ۱ ثبت شود');

    // ── اتاق ۲: ترکیب اشتباه، سپس روشن کردن آبی و زرد ──
    pTeam = a.team((t) => t.lastEvent?.kind === 'r2-wrong', 'room2 wrong');
    b.send({ type: 'room2:test' });
    snap = (await pTeam).team;
    ok(snap.room === 2 && snap.run.room2.attempts === 1, 'ترکیب پیش‌فرض نباید درست باشد');

    // اکشن مربوط به اتاق دیگر نباید کار کند
    pErr = a.error('room3 click in room2');
    a.send({ type: 'room3:click', index: 0 });
    err = await pErr;
    ok(/اتاق دیگری/.test(err.message), 'کلیک چراغ در اتاق ۲ باید رد شود');

    pTeam = a.team((t) => t.run.room2.switches.blue === true, 'blue on');
    a.send({ type: 'room2:toggle', color: 'blue' });
    await pTeam;

    // کلید نامعتبر نادیده گرفته می‌شود (بدون تغییر)
    a.send({ type: 'room2:toggle', color: 'purple' });

    pTeam = b.team((t) => t.run.room2.switches.yellow === true, 'yellow on');
    b.send({ type: 'room2:toggle', color: 'yellow' });
    snap = (await pTeam).team;
    ok(
      snap.run.room2.switches.blue === true &&
        snap.run.room2.switches.yellow === true &&
        snap.run.room2.switches.red === false &&
        snap.run.room2.switches.green === false,
      'فقط آبی و زرد باید روشن باشند'
    );

    await sleep(480);
    pTeam = a.team((t) => t.room === 3, 'room2 solved');
    pLobby = c.lobby((l) => l.teams.find((t) => t.id === teamId)?.room === 3, 'lobby room 3');
    a.send({ type: 'room2:test' });
    snap = (await pTeam).team;
    await pLobby;
    ok(snap.room === 3 && snap.run.room2.solved === true, 'ترکیب درست باید اتاق ۲ را حل کند');
    ok(snap.lastEvent.kind === 'r2-solved', 'رویداد حل اتاق ۲ ثبت شود');

    // ── اتاق ۳: بازی چراغ‌ها ──
    ok(snap.run.room3.lights.every(Boolean), '۹ چراغ باید روشن باشند');
    // کلیک ۰: چراغ‌های ۰، ۱ و ۳ خاموش می‌شوند
    pTeam = b.team((t) => t.run.room3.clicks === 1, 'room3 click 1');
    b.send({ type: 'room3:click', index: 0 });
    snap = (await pTeam).team;
    ok(
      snap.run.room3.lights.map((v) => (v ? 1 : 0)).join('') === '001011111',
      `پس از کلیک روی خانهٔ ۰ باید چراغ‌های ۰،۱،۳ خاموش شوند (وضعیت: ${snap.run.room3.lights})`
    );
    // کلیک دوباره روی ۰ همه را به حالت اول برمی‌گرداند
    pTeam = a.team((t) => t.run.room3.clicks === 2, 'room3 click 2');
    a.send({ type: 'room3:click', index: 0 });
    snap = (await pTeam).team;
    ok(snap.run.room3.lights.every(Boolean), 'کلیک دوباره باید تغییر را برگرداند');

    let expectedClicks = 2;
    for (const [i, index] of [0, 2, 4, 6, 8].entries()) {
      expectedClicks += 1;
      const isLast = i === 4;
      pTeam = a.team(
        (t) => (isLast ? t.room === 4 : t.run.room3.clicks === expectedClicks),
        `room3 click ${index}`
      );
      b.send({ type: 'room3:click', index });
      snap = (await pTeam).team;
    }
    ok(snap.room === 4 && snap.run.room3.solved === true, 'خاموش شدن همهٔ چراغ‌ها باید اتاق ۳ را حل کند');
    ok(snap.run.room3.lights.every((v) => v === false), 'همهٔ چراغ‌ها باید خاموش باشند');
    ok(snap.run.room3.clicks === 7, 'شمارندهٔ کلیک‌ها باید ۷ باشد');
    ok(snap.lastEvent.kind === 'r3-solved', 'رویداد حل اتاق ۳ ثبت شود');

    // ── اتاق ۴: ترتیب اشتباه، سپس ترتیب درست ──
    for (const [idx, symbol] of ['soil', 'water', 'sun', 'wind'].entries()) {
      pTeam = a.team((t) => t.run.room4.progress.length === idx + 1, `room4 progress ${idx + 1}`);
      a.send({ type: 'room4:press', symbol });
      snap = (await pTeam).team;
    }
    // ارسال نشان تکراری باید نادیده گرفته شود
    a.send({ type: 'room4:press', symbol: 'soil' });

    pTeam = a.team((t) => t.lastEvent?.kind === 'r4-wrong', 'room4 wrong');
    b.send({ type: 'room4:press', symbol: 'plant' });
    snap = (await pTeam).team;
    ok(snap.room === 4 && snap.status === 'playing', 'ترتیب اشتباه نباید بازی را تمام کند');
    ok(snap.run.room4.progress.length === 0 && snap.run.room4.attempts === 1, 'ترتیب اشتباه باید پیشرفت را پاک کند');

    for (const [idx, symbol] of ['soil', 'water', 'sun', 'plant'].entries()) {
      pTeam = b.team((t) => t.run.room4.progress.length === idx + 1, `room4 retry progress ${idx + 1}`);
      a.send({ type: 'room4:press', symbol });
      snap = (await pTeam).team;
    }

    const pEscapeA = a.team((t) => t.status === 'escaped', 'team escaped');
    const pEscapeB = b.team((t) => t.status === 'escaped', 'B sees escaped');
    pLobby = c.lobby((l) => l.results.some((r) => r.teamId === teamId), 'lobby has result');
    a.send({ type: 'room4:press', symbol: 'wind' });
    snap = (await pEscapeA).team;
    await pEscapeB;
    const lobbyWithResult = await pLobby;
    ok(snap.status === 'escaped' && snap.run.room4.solved === true, 'ترتیب درست باید باعث فرار شود');
    ok(typeof snap.elapsedMs === 'number' && snap.elapsedMs >= 0, 'زمان فرار باید ثبت شود');
    ok(snap.lastEvent.kind === 'r4-escaped', 'رویداد فرار ثبت شود');
    const result = lobbyWithResult.results.find((r) => r.teamId === teamId);
    ok(result && result.name === 'عقاب‌ها' && result.elapsedMs === snap.elapsedMs, 'نتیجه باید در لیدربورد ثبت شود');
    ok(result.membersCount === 2, 'تعداد اعضای تیم در نتیجه ثبت شود');
    ok(server.game.stats().results === 1, 'سرور باید یک نتیجه ثبت کرده باشد');

    // پس از فرار، اکشن‌های اتاق رد می‌شوند
    pErr = b.error('action after escape');
    b.send({ type: 'room4:clear' });
    err = await pErr;
    ok(/تمام شده/.test(err.message), 'پس از فرار اکشن اتاق نباید پذیرفته شود');

    // فقط سرگروه می‌تواند بازی مجدد کند
    pErr = b.error('non-leader restart');
    b.send({ type: 'team:restart' });
    err = await pErr;
    ok(/سرگروه/.test(err.message), 'عضو عادی نباید بتواند بازی را دوباره شروع کند');

    // بازی مجدد توسط سرگروه
    pTeam = a.team((t) => t.status === 'waiting', 'restart waiting');
    pLobby = c.lobby((l) => !l.results.some((r) => r.teamId === teamId) && l.teams.some((t) => t.id === teamId), 'lobby after restart');
    a.send({ type: 'team:restart' });
    snap = (await pTeam).team;
    await pLobby;
    ok(snap.room === 0 && snap.run.room1.attempts === 0 && snap.run.room4.attempts === 0, 'بازی مجدد باید وضعیت را کامل ریست کند');
    ok(snap.run.room3.lights.every(Boolean), 'چراغ‌ها پس از ریست باید همه روشن باشند');

    // شروع دوباره و اطمینان از تازه بودن وضعیت
    pTeam = a.team((t) => t.status === 'playing' && t.room === 1, 'second start');
    a.send({ type: 'team:start' });
    snap = (await pTeam).team;
    ok(snap.startAt <= Date.now(), 'شروع دوباره باید زمان جدید ثبت کند');

    // ── خروج سرگروه: انتقال رهبری ──
    const pBLeader = b.team((t) => t.leaderId === b.clientId && t.members.length === 1, 'B becomes leader');
    pLobby = c.lobby((l) => l.teams.find((t) => t.id === teamId)?.memberCount === 1, 'lobby 1 member');
    const pLeftA = a.waitFor((m) => m.type === 'left', 'A left');
    a.send({ type: 'team:leave' });
    await pLeftA;
    snap = (await pBLeader).team;
    await pLobby;
    ok(snap.leaderId === b.clientId, 'با رفتن سرگروه، عضو بعدی سرگروه می‌شود');
    ok(snap.feed.some((e) => e.kind === 'member-left'), 'رویداد ترک تیم باید ثبت شود');

    // ── خروج آخرین عضو: حذف تیم ──
    pLobby = c.lobby((l) => !l.teams.some((t) => t.id === teamId), 'team deleted');
    const pLeftB = b.waitFor((m) => m.type === 'left', 'B left');
    b.send({ type: 'team:leave' });
    await pLeftB;
    await pLobby;
    ok(!server.game.stats().teams || server.game.stats().teams === 1, 'تیم خالی باید حذف شود');

    // ── قطع اتصال C: تیم C هم باید حذف شود ──
    c.close();
    await sleep(120);
    const after = await (await fetch(`${base}/healthz`)).json();
    ok(after.clients === 2, 'بعد از بستن C باید ۲ کلاینت بمانند');
    ok(after.teams === 0, 'با قطع اتصال آخرین عضو، تیم باید حذف شود');

    a.close();
    b.close();
    await sleep(80);

    console.log(`✅ همهٔ ${passed} بررسی تست دود با موفقیت انجام شد.`);
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error('❌ تست شکست خورد:', err);
  process.exitCode = 1;
});
