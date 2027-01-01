// منطق بازی سمت سرور — کاملاً معتبرساز (authoritative)
// سرور وضعیت همهٔ تیم‌ها را نگه می‌دارد و هیچ کلاینتی نمی‌تواند مراحل را دور بزند.

import { randomUUID } from 'node:crypto';
import {
  HOUSE,
  ROOM2_SWITCHES,
  ROOM4_ELEMENTS,
  ROOM5_PLANTS,
  ROOM6_FLASKS,
  ROOM9_JARS,
  ROOM13_NOTES,
  ROOM14_RUNES,
} from '../shared/content.js';
import {
  ROOM1_CODE,
  ROOM4_SOLUTION,
  ROOM5_SOLUTION,
  ROOM9_MAX,
  ROOM10_SOLUTION,
  ROOM13_SOLUTION,
  ROOM14_SOLUTION,
  createRun,
  isRoom2Correct,
  isRoom4Correct,
  isRoom6Correct,
  isRoom7Correct,
  isRoom9Correct,
  isRoom10Correct,
  isRoom12Correct,
  isSequenceCorrect,
  toggleGearPair,
  toggleLights,
} from './rooms.js';

const MAX_TEAM_SIZE = HOUSE.maxTeamSize;
const MAX_TEAMS = 80;
const MAX_TEAM_NAME = 26;
const MAX_PLAYER_NAME = 20;
const FEED_LIMIT = 40;
const RESULT_LIMIT = 100;

const PLAYER_COLORS = [
  '#f59e0b',
  '#22d3ee',
  '#a78bfa',
  '#34d399',
  '#fb7185',
  '#60a5fa',
  '#f472b6',
  '#facc15',
];

const SWITCH_IDS = ROOM2_SWITCHES.map((s) => s.id);
const ELEMENT_IDS = ROOM4_ELEMENTS.map((e) => e.id);
const PLANT_IDS = ROOM5_PLANTS.map((p) => p.id);
const FLASK_IDS = ROOM6_FLASKS.map((f) => f.id);
const JAR_IDS = ROOM9_JARS.map((j) => j.id);
const NOTE_IDS = ROOM13_NOTES.map((n) => n.id);
const RUNE_IDS = ROOM14_RUNES.map((r) => r.id);

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function toFa(value) {
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

function normalizeDigits(input) {
  if (typeof input !== 'string') return '';
  let out = '';
  for (const ch of input) {
    const faIndex = FA_DIGITS.indexOf(ch);
    if (faIndex >= 0) {
      out += String(faIndex);
      continue;
    }
    const arIndex = AR_DIGITS.indexOf(ch);
    if (arIndex >= 0) {
      out += String(arIndex);
      continue;
    }
    if (ch >= '0' && ch <= '9') out += ch;
  }
  return out;
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  // حذف کاراکترهای کنترلی و فشرده‌سازی فاصله‌ها (نیم‌فاصله حفظ می‌شود)
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, maxLength).trim();
}

function clampInt(value, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n)) return null;
  if (n < min || n > max) return null;
  return n;
}

/**
 * @param {{ send: (clientId: string, payload: object) => void, getUrls?: () => string[] }} io
 */
export function createGame({ send, getUrls }) {
  /** @type {Map<string, {id: string, name: string|null, teamId: string|null}>} */
  const clients = new Map();
  /** @type {Map<string, any>} */
  const teams = new Map();
  let results = [];
  let eventSeq = 0;

  // ── ابزارها ───────────────────────────────────────────────────────────

  function sendError(clientId, message) {
    send(clientId, { type: 'error', message });
  }

  function pushEvent(team, kind, tone, text) {
    const ev = { id: ++eventSeq, at: Date.now(), kind, tone: tone || 'info', text };
    team.feed.push(ev);
    if (team.feed.length > FEED_LIMIT) team.feed.splice(0, team.feed.length - FEED_LIMIT);
    team.lastEvent = ev;
    return ev;
  }

  /** وضعیت قابل‌ارسال اجرای تیم؛ چیدمان پشت آینه‌ها فقط برای آینه‌های بازشده آشکار می‌شود. */
  function publicRun(run) {
    const r8 = run.room8;
    const show = {};
    for (const i of [...r8.open, ...r8.matched]) show[i] = r8.order[i];
    return { ...run, room8: { ...r8, order: undefined, show } };
  }

  function publicTeam(team) {
    return {
      id: team.id,
      name: team.name,
      status: team.status,
      room: team.room,
      leaderId: team.leaderId,
      members: team.members.map((m) => ({ id: m.id, name: m.name, color: m.color })),
      run: publicRun(team.run),
      startAt: team.startAt,
      escapeAt: team.escapeAt,
      elapsedMs: team.elapsedMs,
      feed: team.feed,
      lastEvent: team.lastEvent,
    };
  }

  function sendTeam(team) {
    const payload = { type: 'team', now: Date.now(), team: publicTeam(team) };
    for (const member of team.members) send(member.id, payload);
  }

  function lobbyPayload() {
    const active = [...teams.values()]
      .filter((t) => t.status !== 'escaped')
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((t) => ({
        id: t.id,
        name: t.name,
        status: t.status,
        room: t.room,
        memberCount: t.members.length,
        startAt: t.startAt,
      }));
    const finished = results
      .slice()
      .sort((a, b) => a.elapsedMs - b.elapsedMs || a.escapedAt - b.escapedAt)
      .map((r) => ({ ...r }));
    return {
      type: 'lobby',
      now: Date.now(),
      maxTeamSize: MAX_TEAM_SIZE,
      maxTeamName: MAX_TEAM_NAME,
      maxPlayerName: MAX_PLAYER_NAME,
      teams: active,
      results: finished,
    };
  }

  function broadcastLobby() {
    const payload = lobbyPayload();
    for (const clientId of clients.keys()) send(clientId, payload);
  }

  function getTeamOf(clientId) {
    const client = clients.get(clientId);
    if (!client || !client.teamId) return null;
    return teams.get(client.teamId) || null;
  }

  function throttled(team, key, ms) {
    const now = Date.now();
    if (now - (team.cooldowns[key] || 0) < ms) return true;
    team.cooldowns[key] = now;
    return false;
  }

  function requireLeader(clientId, team, actionText) {
    if (team.leaderId !== clientId) {
      sendError(clientId, `فقط سرگروه می‌تواند ${actionText}.`);
      return false;
    }
    return true;
  }

  function playingContext(clientId, roomNumber) {
    const team = getTeamOf(clientId);
    if (!team) {
      sendError(clientId, 'ابتدا عضو یک تیم شو.');
      return null;
    }
    if (team.status === 'waiting') {
      sendError(clientId, 'بازی هنوز شروع نشده است.');
      return null;
    }
    if (team.status === 'escaped') {
      sendError(clientId, 'این بازی تمام شده است.');
      return null;
    }
    if (team.room !== roomNumber) {
      sendError(clientId, 'این معما مربوط به اتاق دیگری است.');
      return null;
    }
    return team;
  }

  function freeColor(team) {
    const used = new Set(team.members.map((m) => m.color));
    return PLAYER_COLORS.find((c) => !used.has(c)) || PLAYER_COLORS[team.members.length % PLAYER_COLORS.length];
  }

  /**
   * مکث کوتاه پس از حل اتاق تا انیمیشن‌ها و جلوه‌های صوتی اتاق (باز شدن در،
   * فعال شدن دروازه و ...) دیده شوند؛ سپس به اتاق بعد می‌رویم.
   */
  const SOLVED_HOLD_MS = 1200;
  const ESCAPE_HOLD_MS = 1700;
  const advanceTimers = new Map();

  function cancelAdvance(team) {
    const timer = advanceTimers.get(team.id);
    if (timer) {
      clearTimeout(timer);
      advanceTimers.delete(team.id);
    }
  }

  /** حل‌شدن یک اتاق میانی: رویداد موفقیت فوری، نمایش وضعیت حل‌شده و سپس اتاق بعد. */
  function solvedRoom(team, roomNumber, eventKind, text) {
    pushEvent(team, eventKind, 'good', text);
    sendTeam(team);
    broadcastLobby();
    cancelAdvance(team);
    const timer = setTimeout(() => {
      advanceTimers.delete(team.id);
      if (!teams.has(team.id) || team.room !== roomNumber || team.status !== 'playing') return;
      team.room = roomNumber + 1;
      sendTeam(team);
      broadcastLobby();
    }, SOLVED_HOLD_MS);
    if (typeof timer.unref === 'function') timer.unref();
    advanceTimers.set(team.id, timer);
  }

  /** فرار نهایی از اتاق آخر: ابتدا فعال شدن دروازه نمایش داده می‌شود، سپس نتیجه ثبت می‌شود. */
  function finishEscape(team, eventKind, text) {
    pushEvent(team, eventKind, 'gold', text);
    sendTeam(team);
    broadcastLobby();
    cancelAdvance(team);
    const timer = setTimeout(() => {
      advanceTimers.delete(team.id);
      if (!teams.has(team.id) || team.room !== 14 || team.status !== 'playing') return;
      const now = Date.now();
      team.status = 'escaped';
      team.escapeAt = now;
      team.elapsedMs = Math.max(0, now - team.startAt);
      results.push({
        teamId: team.id,
        name: team.name,
        elapsedMs: team.elapsedMs,
        escapedAt: now,
        membersCount: team.members.length,
      });
      if (results.length > RESULT_LIMIT) {
        results.sort((a, b) => a.escapedAt - b.escapedAt);
        results = results.slice(results.length - RESULT_LIMIT);
      }
      sendTeam(team);
      broadcastLobby();
    }, ESCAPE_HOLD_MS);
    if (typeof timer.unref === 'function') timer.unref();
    advanceTimers.set(team.id, timer);
  }

  // ── هندلرها: تیم ──────────────────────────────────────────────────────

  function handleCreate(clientId, msg) {
    const client = clients.get(clientId);
    if (!client) return;
    if (client.teamId) return sendError(clientId, 'شما همین حالا عضو یک تیم هستید.');

    const playerName = cleanText(msg.playerName, MAX_PLAYER_NAME);
    const teamName = cleanText(msg.teamName, MAX_TEAM_NAME);
    if (playerName.length < 2) return sendError(clientId, 'نام بازیکن باید حداقل ۲ حرف باشد.');
    if (teamName.length < 2) return sendError(clientId, 'نام تیم باید حداقل ۲ حرف باشد.');
    if (teams.size >= MAX_TEAMS) return sendError(clientId, 'ظرفیت تیم‌ها پر شده است؛ کمی بعد دوباره تلاش کن.');

    const lower = teamName.toLocaleLowerCase('fa');
    const duplicate = [...teams.values()].some((t) => t.name.toLocaleLowerCase('fa') === lower);
    if (duplicate) {
      return sendError(clientId, 'تیمی با این نام وجود دارد؛ یا نام دیگری انتخاب کن یا به همان تیم بپیوند.');
    }

    const team = {
      id: `t_${randomUUID().slice(0, 8)}`,
      name: teamName,
      createdAt: Date.now(),
      status: 'waiting',
      room: 0,
      leaderId: clientId,
      members: [],
      run: createRun(),
      startAt: null,
      escapeAt: null,
      elapsedMs: null,
      feed: [],
      lastEvent: null,
      cooldowns: {},
      voice: new Set(),
    };
    team.members.push({ id: clientId, name: playerName, color: PLAYER_COLORS[0], joinedAt: Date.now() });
    client.name = playerName;
    client.teamId = team.id;
    teams.set(team.id, team);

    pushEvent(team, 'team-created', 'info', `${playerName} تیم «${teamName}» را ساخت.`);
    sendTeam(team);
    broadcastLobby();
  }

  function handleJoin(clientId, msg) {
    const client = clients.get(clientId);
    if (!client) return;
    if (client.teamId) return sendError(clientId, 'شما همین حالا عضو یک تیم هستید.');

    const playerName = cleanText(msg.playerName, MAX_PLAYER_NAME);
    if (playerName.length < 2) return sendError(clientId, 'نام بازیکن باید حداقل ۲ حرف باشد.');

    const team = teams.get(msg.teamId);
    if (!team) return sendError(clientId, 'این تیم دیگر وجود ندارد.');
    if (team.status === 'escaped') return sendError(clientId, 'این تیم همین حالا از خانه فرار کرده است.');
    if (team.members.length >= MAX_TEAM_SIZE) {
      return sendError(clientId, `ظرفیت این تیم پر است (حداکثر ${toFa(MAX_TEAM_SIZE)} نفر).`);
    }
    if (team.members.some((m) => m.id === clientId)) return sendError(clientId, 'شما عضو این تیم هستید.');

    const color = freeColor(team);
    team.members.push({ id: clientId, name: playerName, color, joinedAt: Date.now() });
    client.name = playerName;
    client.teamId = team.id;

    const text =
      team.status === 'playing'
        ? `${playerName} در میانهٔ بازی به تیم پیوست.`
        : `${playerName} به تیم پیوست.`;
    pushEvent(team, 'member-joined', 'info', text);
    send(clientId, { type: 'joined', teamId: team.id });
    send(clientId, voiceRoster(team));
    sendTeam(team);
    broadcastLobby();
  }

  function removeFromTeam(clientId, reason) {
    const client = clients.get(clientId);
    const team = getTeamOf(clientId);
    if (!client || !team) return;

    const member = team.members.find((m) => m.id === clientId);
    team.members = team.members.filter((m) => m.id !== clientId);
    client.teamId = null;
    const leftVoice = Boolean(team.voice && team.voice.delete(clientId));

    if (member) {
      const text =
        reason === 'disconnect'
          ? `${member.name} ارتباطش با بازی قطع شد.`
          : `${member.name} تیم را ترک کرد.`;
      pushEvent(team, 'member-left', 'info', text);
    }

    if (team.members.length === 0) {
      cancelAdvance(team);
      teams.delete(team.id);
    } else {
      if (team.leaderId === clientId) {
        team.leaderId = team.members[0].id;
        pushEvent(team, 'leader-changed', 'info', `${team.members[0].name} حالا سرگروه تیم است.`);
      }
      sendTeam(team);
      if (leftVoice) broadcastVoice(team);
    }
    broadcastLobby();
  }

  function handleLeave(clientId) {
    if (!getTeamOf(clientId)) {
      send(clientId, { type: 'left' });
      return;
    }
    removeFromTeam(clientId, 'leave');
    send(clientId, { type: 'left' });
  }

  function handleStart(clientId) {
    const team = getTeamOf(clientId);
    if (!team) return sendError(clientId, 'ابتدا عضو یک تیم شو.');
    if (!requireLeader(clientId, team, 'بازی را شروع کند')) return;
    if (team.status !== 'waiting') {
      if (team.status === 'escaped') {
        return sendError(clientId, 'این بازی تمام شده است؛ برای شروع دوباره از «بازی مجدد» استفاده کن.');
      }
      return sendError(clientId, 'بازی همین حالا شروع شده است.');
    }

    cancelAdvance(team);
    team.status = 'playing';
    team.room = 1;
    team.run = createRun();
    team.startAt = Date.now();
    team.escapeAt = null;
    team.elapsedMs = null;
    team.feed = [];
    team.lastEvent = null;
    team.cooldowns = {};
    results = results.filter((r) => r.teamId !== team.id);

    pushEvent(team, 'started', 'gold', 'بازی شروع شد! درِ ورودی پشت یک قفل چهاررقمی است. 🔐');
    sendTeam(team);
    broadcastLobby();
  }

  function handleRestart(clientId) {
    const team = getTeamOf(clientId);
    if (!team) return sendError(clientId, 'ابتدا عضو یک تیم شو.');
    if (!requireLeader(clientId, team, 'بازی را دوباره شروع کند')) return;
    if (team.status !== 'escaped') return sendError(clientId, 'هنوز بازی تمام نشده است.');

    cancelAdvance(team);
    team.status = 'waiting';
    team.room = 0;
    team.run = createRun();
    team.startAt = null;
    team.escapeAt = null;
    team.elapsedMs = null;
    team.feed = [];
    team.lastEvent = null;
    team.cooldowns = {};
    results = results.filter((r) => r.teamId !== team.id);

    pushEvent(team, 'restarted', 'info', 'تیم برای یک بازی تازه به اتاق انتظار برگشت.');
    if (team.voice && team.voice.size > 0) {
      team.voice.clear();
      broadcastVoice(team);
    }
    sendTeam(team);
    broadcastLobby();
  }

  // ── هندلرهای مکالمهٔ صوتی (فقط سیگنالینگ WebRTC؛ صدا مستقیم بین اعضا رد و بدل می‌شود) ──

  function voiceRoster(team) {
    return { type: 'voice:roster', members: team.voice ? [...team.voice] : [] };
  }

  function broadcastVoice(team) {
    const payload = voiceRoster(team);
    for (const member of team.members) send(member.id, payload);
  }

  function handleVoiceJoin(clientId) {
    const team = getTeamOf(clientId);
    if (!team) return;
    if (!team.voice) team.voice = new Set();
    if (team.voice.has(clientId)) return;
    team.voice.add(clientId);
    broadcastVoice(team);
  }

  function handleVoiceLeave(clientId) {
    const team = getTeamOf(clientId);
    if (!team || !team.voice) return;
    if (team.voice.delete(clientId)) broadcastVoice(team);
  }

  function handleVoiceSignal(clientId, msg) {
    const team = getTeamOf(clientId);
    if (!team || !team.voice || !team.voice.has(clientId)) return;
    const to = msg.to;
    if (typeof to !== 'string' || to === clientId || !team.voice.has(to)) return;
    const data = msg.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    if (data.type !== 'offer' && data.type !== 'answer' && data.type !== 'candidate') return;
    let size;
    try {
      size = JSON.stringify(data).length;
    } catch {
      return;
    }
    if (size > 65536) return;
    send(to, { type: 'voice:signal', from: clientId, data });
  }

  // ── هندلرها: اتاق ۱ ───────────────────────────────────────────────────

  function handleRoom1Guess(clientId, msg) {
    const team = playingContext(clientId, 1);
    if (!team) return;
    const code = normalizeDigits(msg.code);
    if (code.length !== 4) return sendError(clientId, 'کد باید دقیقاً ۴ رقم باشد.');
    if (throttled(team, 'room1', 450)) return sendError(clientId, 'کمی صبر کن و دوباره تلاش کن.');

    team.run.room1.attempts += 1;
    if (code === ROOM1_CODE) {
      team.run.room1.solved = true;
      solvedRoom(team, 1, 'r1-solved', 'قفل در باز شد و وارد کتابخانه شدید! 📚');
    } else {
      pushEvent(team, 'r1-wrong', 'bad', `کد «${toFa(code)}» درست نبود! دوباره فکر کنید.`);
      sendTeam(team);
    }
  }

  // ── هندلرها: اتاق ۲ ───────────────────────────────────────────────────

  function handleRoom2Toggle(clientId, msg) {
    const team = playingContext(clientId, 2);
    if (!team) return;
    const color = msg.color;
    if (!SWITCH_IDS.includes(color)) return;
    if (team.run.room2.solved) return;

    team.run.room2.switches[color] = !team.run.room2.switches[color];
    sendTeam(team);
  }

  function handleRoom2Test(clientId) {
    const team = playingContext(clientId, 2);
    if (!team) return;
    if (team.run.room2.solved) return;
    if (throttled(team, 'room2-test', 450)) return sendError(clientId, 'کمی صبر کن و دوباره تلاش کن.');

    team.run.room2.attempts += 1;
    if (isRoom2Correct(team.run.room2.switches)) {
      team.run.room2.solved = true;
      solvedRoom(team, 2, 'r2-solved', 'کلیدها درست بودند! قفسه کنار رفت و وارد اتاق نور شدید. 💡');
    } else {
      pushEvent(team, 'r2-wrong', 'bad', 'ترکیب کلیدها درست نبود؛ قفسه تکان نخورد.');
      sendTeam(team);
    }
  }

  // ── هندلرها: اتاق ۳ ───────────────────────────────────────────────────

  function handleRoom3Click(clientId, msg) {
    const team = playingContext(clientId, 3);
    if (!team) return;
    if (team.run.room3.solved) return;
    const index = clampInt(msg.index, 0, 8);
    if (index === null) return;

    team.run.room3.lights = toggleLights(team.run.room3.lights, index);
    team.run.room3.clicks += 1;

    if (team.run.room3.lights.every((lit) => !lit)) {
      team.run.room3.solved = true;
      solvedRoom(team, 3, 'r3-solved', 'همهٔ چراغ‌ها خاموش شد! درِ اتاق خروج باز شد. 🗝️');
    } else {
      sendTeam(team);
    }
  }

  // ── هندلرها: اتاق ۴ ───────────────────────────────────────────────────

  function handleRoom4Press(clientId, msg) {
    const team = playingContext(clientId, 4);
    if (!team) return;
    const room = team.run.room4;
    if (room.solved) return;
    const symbol = msg.symbol;
    if (!ELEMENT_IDS.includes(symbol)) return;
    if (room.progress.includes(symbol)) return;

    room.progress.push(symbol);

    if (room.progress.length < ROOM4_SOLUTION.length) {
      sendTeam(team);
      return;
    }

    if (isRoom4Correct(room.progress)) {
      room.solved = true;
      solvedRoom(team, 4, 'r4-solved', 'دروازهٔ بخش قدیمی باز شد! پله‌ها شما را به گلخانهٔ جادویی بردند. 🌿');
    } else {
      room.progress = [];
      room.attempts += 1;
      pushEvent(team, 'r4-wrong', 'bad', 'ترتیب نشان‌ها درست نبود؛ از نو تلاش کنید.');
      sendTeam(team);
    }
  }

  function handleRoom4Clear(clientId) {
    const team = playingContext(clientId, 4);
    if (!team) return;
    const room = team.run.room4;
    if (room.solved || room.progress.length === 0) return;
    room.progress = [];
    sendTeam(team);
  }

  // ── هندلر مشترک معماهای ترتیبی (اتاق‌های ۵، ۱۳، ۱۴) ───────────────────

  function makeSequenceHandlers(roomNumber, stateKey, validIds, solution, eventPrefix, successText) {
    return {
      press(clientId, msg) {
        const team = playingContext(clientId, roomNumber);
        if (!team) return;
        const room = team.run[stateKey];
        if (room.solved) return;
        const id = msg.id;
        if (!validIds.includes(id)) return;
        if (room.progress.includes(id)) return;

        room.progress.push(id);
        const isPrefix = room.progress.every((item, i) => item === solution[i]);

        if (isPrefix && room.progress.length === solution.length) {
          room.solved = true;
          solvedRoom(team, roomNumber, `${eventPrefix}-solved`, successText);
        } else if (!isPrefix) {
          room.progress = [];
          room.attempts += 1;
          pushEvent(team, `${eventPrefix}-wrong`, 'bad', 'ترتیب درست نبود؛ دوباره از اول امتحان کنید.');
          sendTeam(team);
        } else {
          sendTeam(team);
        }
      },
    };
  }

  const room5Handlers = makeSequenceHandlers(
    5,
    'room5',
    PLANT_IDS,
    ROOM5_SOLUTION,
    'r5',
    'گل‌ها شکفتند! پله‌های پنهان به آزمایشگاه کیمیاگری رسیدند. ⚗️'
  );
  const room13Handlers = makeSequenceHandlers(
    13,
    'room13',
    NOTE_IDS,
    ROOM13_SOLUTION,
    'r13',
    'نغمهٔ ستارگان طنین انداخت و درِ تالار موسیقی باز شد! 🎵'
  );

  function handleRoom14Press(clientId, msg) {
    const team = playingContext(clientId, 14);
    if (!team) return;
    const room = team.run.room14;
    if (room.solved) return;
    const id = msg.id;
    if (!RUNE_IDS.includes(id)) return;
    if (room.progress.includes(id)) return;

    room.progress.push(id);
    const isPrefix = room.progress.every((item, i) => item === ROOM14_SOLUTION[i]);

    if (isPrefix && room.progress.length === ROOM14_SOLUTION.length) {
      room.solved = true;
      finishEscape(team, 'r14-escaped', `🎉 دروازهٔ ستارگان باز شد! تیم «${team.name}» از خانهٔ معما فرار کرد!`);
    } else if (!isPrefix) {
      room.progress = [];
      room.attempts += 1;
      pushEvent(team, 'r14-wrong', 'bad', 'ترتیب رون‌ها درست نبود؛ دوباره از اول امتحان کنید.');
      sendTeam(team);
    } else {
      sendTeam(team);
    }
  }

  // ── هندلرهای اتاق ۶: آزمایشگاه کیمیاگری ───────────────────────────────

  function handleRoom6Toggle(clientId, msg) {
    const team = playingContext(clientId, 6);
    if (!team) return;
    const room = team.run.room6;
    if (room.solved) return;
    const id = msg.id;
    if (!FLASK_IDS.includes(id)) return;
    room.flasks[id] = !room.flasks[id];
    sendTeam(team);
  }

  function handleRoom6Test(clientId) {
    const team = playingContext(clientId, 6);
    if (!team) return;
    const room = team.run.room6;
    if (room.solved) return;
    if (throttled(team, 'room6-test', 450)) return sendError(clientId, 'کمی صبر کن و دوباره تلاش کن.');
    room.attempts += 1;
    if (isRoom6Correct(room.flasks)) {
      room.solved = true;
      solvedRoom(team, 6, 'r6-solved', 'معجون جاودانگی درست شد! درِ آزمایشگاه باز شد و به کارگاه ساعت‌سازی رسیدید. 🕰️');
    } else {
      pushEvent(team, 'r6-wrong', 'bad', 'معجون درست نشد؛ ترکیب شیشه‌ها اشتباه است.');
      sendTeam(team);
    }
  }

  // ── هندلرهای اتاق ۷: کارگاه ساعت‌سازی ─────────────────────────────────

  function handleRoom7Turn(clientId, msg) {
    const team = playingContext(clientId, 7);
    if (!team) return;
    const room = team.run.room7;
    if (room.solved) return;
    const index = clampInt(msg.index, 0, room.dials.length - 1);
    if (index === null) return;
    room.dials[index] = (room.dials[index] % 12) + 1;
    sendTeam(team);
  }

  function handleRoom7Test(clientId) {
    const team = playingContext(clientId, 7);
    if (!team) return;
    const room = team.run.room7;
    if (room.solved) return;
    if (throttled(team, 'room7-test', 450)) return sendError(clientId, 'کمی صبر کن و دوباره تلاش کن.');
    room.attempts += 1;
    if (isRoom7Correct(room.dials)) {
      room.solved = true;
      solvedRoom(team, 7, 'r7-solved', 'ساعت‌ها هم‌زمان زنگ زدند! درِ کارگاه به گالری آینه‌ها باز شد. 🪞');
    } else {
      pushEvent(team, 'r7-wrong', 'bad', 'عقربه‌ها روی زمان درست نیستند؛ دوباره تنظیم کن.');
      sendTeam(team);
    }
  }

  // ── هندلرهای اتاق ۸: گالری آینه‌ها ─────────────────────────────────────

  function handleRoom8Flip(clientId, msg) {
    const team = playingContext(clientId, 8);
    if (!team) return;
    const room = team.run.room8;
    if (room.solved) return;
    const index = clampInt(msg.index, 0, room.order.length - 1);
    if (index === null) return;
    if (room.matched.includes(index) || room.open.includes(index)) return;

    if (room.open.length >= 2) room.open = [];
    room.open.push(index);

    if (room.open.length === 2) {
      const [a, b] = room.open;
      room.attempts += 1;
      if (room.order[a] === room.order[b]) {
        room.matched.push(a, b);
        room.open = [];
        if (room.matched.length === room.order.length) {
          room.solved = true;
          solvedRoom(team, 8, 'r8-solved', 'هر سه جفت آینه پیدا شد! درِ پشت آینه به آشپزخانهٔ جادو باز شد. 🍲');
          return;
        }
      }
    }
    sendTeam(team);
  }

  // ── هندلرهای اتاق ۹: آشپزخانهٔ جادو ───────────────────────────────────

  function handleRoom9Add(clientId, msg) {
    const team = playingContext(clientId, 9);
    if (!team) return;
    const room = team.run.room9;
    if (room.solved) return;
    const id = msg.id;
    if (!JAR_IDS.includes(id)) return;
    room.jars[id] = (room.jars[id] + 1) % (ROOM9_MAX + 1);
    sendTeam(team);
  }

  function handleRoom9Cook(clientId) {
    const team = playingContext(clientId, 9);
    if (!team) return;
    const room = team.run.room9;
    if (room.solved) return;
    if (throttled(team, 'room9-cook', 450)) return sendError(clientId, 'کمی صبر کن و دوباره تلاش کن.');
    room.attempts += 1;
    if (isRoom9Correct(room.jars)) {
      room.solved = true;
      solvedRoom(team, 9, 'r9-solved', 'سوپ جادویی آماده شد! درِ آشپزخانه به رصدخانه باز شد. 🔭');
    } else {
      pushEvent(team, 'r9-wrong', 'bad', 'دستور پخت درست نیست؛ پیمانه‌ها را دوباره اندازه کن.');
      sendTeam(team);
    }
  }

  // ── هندلرهای اتاق ۱۰: رصدخانه ─────────────────────────────────────────

  function handleRoom10Toggle(clientId, msg) {
    const team = playingContext(clientId, 10);
    if (!team) return;
    const room = team.run.room10;
    if (room.solved) return;
    const index = clampInt(msg.index, 0, room.stars.length - 1);
    if (index === null) return;
    room.stars[index] = !room.stars[index];
    room.moves += 1;
    if (isRoom10Correct(room.stars)) {
      room.solved = true;
      solvedRoom(team, 10, 'r10-solved', 'صورت فلکی صلیب ستارگان درخشید! پله‌های سنگی به سیاه‌چال باز شدند. ⛓️');
    } else {
      sendTeam(team);
    }
  }

  // ── هندلرهای اتاق ۱۱: سیاه‌چال ─────────────────────────────────────────

  function handleRoom11Toggle(clientId, msg) {
    const team = playingContext(clientId, 11);
    if (!team) return;
    const room = team.run.room11;
    if (room.solved) return;
    const index = clampInt(msg.index, 0, room.gears.length - 1);
    if (index === null) return;
    room.gears = toggleGearPair(room.gears, index);
    room.moves += 1;
    if (room.gears.every(Boolean)) {
      room.solved = true;
      solvedRoom(team, 11, 'r11-solved', 'همهٔ چرخ‌دنده‌ها درگیر شدند و دروازهٔ آهنی بالا رفت! معبد گمشده در پیش است. 🏛️');
    } else {
      sendTeam(team);
    }
  }

  // ── هندلرهای اتاق ۱۲: معبد گمشده ──────────────────────────────────────

  function handleRoom12Turn(clientId, msg) {
    const team = playingContext(clientId, 12);
    if (!team) return;
    const room = team.run.room12;
    if (room.solved) return;
    const index = clampInt(msg.index, 0, room.totems.length - 1);
    if (index === null) return;
    room.totems[index] = (room.totems[index] + 1) % 3;
    sendTeam(team);
  }

  function handleRoom12Test(clientId) {
    const team = playingContext(clientId, 12);
    if (!team) return;
    const room = team.run.room12;
    if (room.solved) return;
    if (throttled(team, 'room12-test', 450)) return sendError(clientId, 'کمی صبر کن و دوباره تلاش کن.');
    room.attempts += 1;
    if (isRoom12Correct(room.totems)) {
      room.solved = true;
      solvedRoom(team, 12, 'r12-solved', 'نشان توتم‌ها درست شد و سنگ خورشید درخشید! راه به تالار موسیقی باز شد. 🎵');
    } else {
      pushEvent(team, 'r12-wrong', 'bad', 'نشان توتم‌ها با کتیبه هماهنگ نیست؛ دوباره بچرخان.');
      sendTeam(team);
    }
  }

  // ── مسیریابی پیام‌ها ──────────────────────────────────────────────────

  const handlers = {
    'team:create': handleCreate,
    'team:join': handleJoin,
    'team:leave': handleLeave,
    'team:start': handleStart,
    'team:restart': handleRestart,
    'voice:join': handleVoiceJoin,
    'voice:leave': handleVoiceLeave,
    'voice:signal': handleVoiceSignal,
    'room1:guess': handleRoom1Guess,
    'room2:toggle': handleRoom2Toggle,
    'room2:test': handleRoom2Test,
    'room3:click': handleRoom3Click,
    'room4:press': handleRoom4Press,
    'room4:clear': handleRoom4Clear,
    'room5:press': room5Handlers.press,
    'room6:toggle': handleRoom6Toggle,
    'room6:test': handleRoom6Test,
    'room7:turn': handleRoom7Turn,
    'room7:test': handleRoom7Test,
    'room8:flip': handleRoom8Flip,
    'room9:add': handleRoom9Add,
    'room9:cook': handleRoom9Cook,
    'room10:toggle': handleRoom10Toggle,
    'room11:toggle': handleRoom11Toggle,
    'room12:turn': handleRoom12Turn,
    'room12:test': handleRoom12Test,
    'room13:press': room13Handlers.press,
    'room14:press': handleRoom14Press,
  };

  function onConnect(clientId, urls) {
    clients.set(clientId, { id: clientId, name: null, teamId: null });
    send(clientId, {
      type: 'welcome',
      clientId,
      now: Date.now(),
      urls: Array.isArray(urls) ? urls : typeof getUrls === 'function' ? getUrls() : [],
    });
    send(clientId, lobbyPayload());
  }

  function onMessage(clientId, raw) {
    if (!clients.has(clientId)) return;
    let msg;
    try {
      msg = typeof raw === 'string' ? JSON.parse(raw) : JSON.parse(String(raw));
    } catch {
      return sendError(clientId, 'پیام نامعتبر است.');
    }
    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;
    const handler = Object.prototype.hasOwnProperty.call(handlers, msg.type) ? handlers[msg.type] : null;
    if (!handler) return sendError(clientId, 'درخواست ناشناخته است.');
    try {
      handler(clientId, msg);
    } catch (err) {
      console.error('[escape-house] handler error:', err);
      sendError(clientId, 'خطای غیرمنتظره در سرور رخ داد.');
    }
  }

  function onDisconnect(clientId) {
    removeFromTeam(clientId, 'disconnect');
    clients.delete(clientId);
  }

  function stats() {
    return {
      clients: clients.size,
      teams: teams.size,
      playing: [...teams.values()].filter((t) => t.status === 'playing').length,
      results: results.length,
    };
  }

  return { onConnect, onMessage, onDisconnect, stats };
}
