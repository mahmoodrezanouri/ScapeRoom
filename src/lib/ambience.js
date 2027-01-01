// برای سازگاری با نسخهٔ قبل؛ موتور صدا اکنون در sound.js است
import { createStandaloneAmbience } from './sound.js';

export function createAmbience(room) {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    return createStandaloneAmbience(room);
  } catch {
    return null;
  }
}
