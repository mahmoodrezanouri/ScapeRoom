const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** تبدیل ارقام لاتین یک رشته/عدد به ارقام فارسی */
export function faDigits(value) {
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** عدد با جداکنندهٔ هزارگان فارسی */
export function faNumber(value) {
  const n = Number(value) || 0;
  return faDigits(n.toLocaleString('en-US'));
}

/** ثانیه‌شمار mm:ss با ارقام فارسی */
export function formatTime(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${faDigits(String(minutes).padStart(2, '0'))}:${faDigits(String(seconds).padStart(2, '0'))}`;
}

/** ساعت و دقیقهٔ رویداد */
export function formatClock(timestamp) {
  const d = new Date(timestamp);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return faDigits(`${h}:${m}`);
}

/** تبدیل ارقام فارسی/عربی به لاتین */
export function toLatinDigits(value) {
  return String(value)
    .replace(/[۰-۹]/g, (ch) => String(FA_DIGITS.indexOf(ch)))
    .replace(/[٠-٩]/g, (ch) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)));
}
