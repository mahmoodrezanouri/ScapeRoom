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
