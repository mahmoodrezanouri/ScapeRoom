// پاسخ‌ها و منطق سمت سرور معماها — این فایل هرگز به کلاینت فرستاده نمی‌شود.

// اتاق ۱: ترتیب شکل‌ها روی در → مربع، دایره، مثلث، ستاره
// ۵ (۸-۳)، ۷ (۹-۲)، ۴ (۶-۲)، ۲ (آخرین رقم ۱۳۹۲)
export const ROOM1_CODE = '5742';

// اتاق ۲: تنها ترکیب سازگار با هر چهار سرنخ
export const ROOM2_SOLUTION = {
  red: false,
  blue: true,
  green: false,
  yellow: true,
};

// اتاق ۳: همهٔ ۹ چراغ روشن‌اند و باید همه خاموش شوند.
// با لمس خانه‌های گوشه‌ها و مرکز (0,2,4,6,8) همه خاموش می‌شوند.
export const ROOM3_GIVEN_CLICKS = [0, 2, 4, 6, 8];
const GRID_SIZE = 3;

export function toggleLights(lights, index) {
  const next = lights.slice();
  const row = Math.floor(index / GRID_SIZE);
  const col = index % GRID_SIZE;
  const flip = (r, c) => {
    if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
      const i = r * GRID_SIZE + c;
      next[i] = !next[i];
    }
  };
  flip(row, col);
  flip(row - 1, col);
  flip(row + 1, col);
  flip(row, col - 1);
  flip(row, col + 1);
  return next;
}

function initialLights() {
  // از حالت همه خاموش شروع می‌کنیم و لمس‌های مشخص را اعمال می‌کنیم
  // تا مطمئن باشیم حالت اولیه قطعاً قابل حل است.
  let lights = Array(GRID_SIZE * GRID_SIZE).fill(false);
  for (const click of ROOM3_GIVEN_CLICKS) lights = toggleLights(lights, click);
  return lights;
}

// اتاق ۴: ترتیب درست لمس نشان‌ها
export const ROOM4_SOLUTION = ['soil', 'water', 'sun', 'plant', 'wind'];

// ─── اتاق‌های جدید (۵ تا ۱۴) ─────────────────────────────────────────────

// اتاق ۵: ترتیب آب‌دادن گل‌ها
export const ROOM5_SOLUTION = ['daffodil', 'tulip', 'lily', 'rose'];

// اتاق ۶: شیشه‌هایی که باید روشن باشند
export const ROOM6_SOLUTION = {
  red: true,
  blue: false,
  green: true,
  yellow: false,
  purple: true,
};

// اتاق ۷: زمان درست سه ساعت
export const ROOM7_SOLUTION = [3, 9, 6];

// اتاق ۸: چیدمان پشت آینه‌ها (سه جفت نشان)
export const ROOM8_ORDER = ['moon', 'sun', 'star', 'moon', 'star', 'sun'];

// اتاق ۹: مقدار درست هر سبو (پیمانه)
export const ROOM9_SOLUTION = { salt: 2, pepper: 1, honey: 0, flour: 3 };
export const ROOM9_MAX = 3;

// اتاق ۱۰: صورت فلکی درست (۴ گوشه + مرکز)
export const ROOM10_SOLUTION = [true, false, true, false, true, false, true, false, true];

// اتاق ۱۱: چرخ‌دنده‌ها — هدف همه روشن، کلیک هر چرخ خودش و چرخ بعدی را برمی‌گرداند
export const ROOM11_INITIAL = [true, false, true, false];
export function toggleGearPair(gears, index) {
  const next = gears.slice();
  const a = ((index % 4) + 4) % 4;
  const b = (a + 1) % 4;
  next[a] = !next[a];
  next[b] = !next[b];
  return next;
}

// اتاق ۱۲: نشان درست هر توتم (۰=ماه، ۱=خورشید، ۲=ستاره)
export const ROOM12_SOLUTION = [0, 1, 2, 0];

// اتاق ۱۳: ترتیب نت‌ها
export const ROOM13_SOLUTION = ['mi', 're', 'do', 'sol', 'fa'];

// اتاق ۱۴: ترتیب چهار رون دروازهٔ ستارگان
export const ROOM14_SOLUTION = ['moon', 'sun', 'star', 'bolt'];

export function createRun() {
  return {
    room1: { solved: false, attempts: 0 },
    room2: {
      switches: { red: false, blue: false, green: false, yellow: false },
      solved: false,
      attempts: 0,
    },
    room3: {
      lights: initialLights(),
      clicks: 0,
      solved: false,
    },
    room4: {
      progress: [],
      attempts: 0,
      solved: false,
    },
    room5: {
      progress: [],
      attempts: 0,
      solved: false,
    },
    room6: {
      flasks: { red: false, blue: false, green: false, yellow: false, purple: false },
      attempts: 0,
      solved: false,
    },
    room7: {
      dials: [1, 1, 1],
      attempts: 0,
      solved: false,
    },
    room8: {
      order: ROOM8_ORDER.slice(),
      open: [],
      matched: [],
      attempts: 0,
      solved: false,
    },
    room9: {
      jars: { salt: 0, pepper: 0, honey: 0, flour: 0 },
      attempts: 0,
      solved: false,
    },
    room10: {
      stars: Array(9).fill(false),
      moves: 0,
      solved: false,
    },
    room11: {
      gears: ROOM11_INITIAL.slice(),
      moves: 0,
      solved: false,
    },
    room12: {
      totems: [0, 0, 0, 0],
      attempts: 0,
      solved: false,
    },
    room13: {
      progress: [],
      attempts: 0,
      solved: false,
    },
    room14: {
      progress: [],
      attempts: 0,
      solved: false,
    },
  };
}

export function isRoom2Correct(switches) {
  return Object.keys(ROOM2_SOLUTION).every((key) => Boolean(switches[key]) === ROOM2_SOLUTION[key]);
}

export function isRoom4Correct(sequence) {
  return (
    sequence.length === ROOM4_SOLUTION.length &&
    sequence.every((symbol, index) => symbol === ROOM4_SOLUTION[index])
  );
}

export function isSequenceCorrect(sequence, solution) {
  return sequence.length === solution.length && sequence.every((item, index) => item === solution[index]);
}

export function isRoom6Correct(flasks) {
  return Object.keys(ROOM6_SOLUTION).every((key) => Boolean(flasks[key]) === ROOM6_SOLUTION[key]);
}

export function isRoom7Correct(dials) {
  return Array.isArray(dials) && dials.length === ROOM7_SOLUTION.length && dials.every((v, i) => v === ROOM7_SOLUTION[i]);
}

export function isRoom9Correct(jars) {
  return Object.keys(ROOM9_SOLUTION).every((key) => Number(jars[key]) === ROOM9_SOLUTION[key]);
}

export function isRoom10Correct(stars) {
  return Array.isArray(stars) && stars.length === ROOM10_SOLUTION.length && stars.every((v, i) => Boolean(v) === ROOM10_SOLUTION[i]);
}

export function isRoom12Correct(totems) {
  return Array.isArray(totems) && totems.length === ROOM12_SOLUTION.length && totems.every((v, i) => v === ROOM12_SOLUTION[i]);
}
