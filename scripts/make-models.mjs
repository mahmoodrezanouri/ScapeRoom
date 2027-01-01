// ساخت مدل‌های واقعی GLB (در، دروازهٔ ستارگان، ساعت، توتم) به‌صورت بهینه
// اجرا: node scripts/make-models.mjs  →  public/models/*.glb
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '..', 'public', 'models');
fs.mkdirSync(OUT, { recursive: true });

/* GLTFExporter در Node به FileReader نیاز دارد؛ این پلی‌فیل کوچک کافی است */
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((ab) => {
        this.result = ab;
        if (typeof this.onloadend === 'function') this.onloadend();
      });
    }
  };
}

const M = (opts) => new THREE.MeshStandardMaterial(opts);

/**
 * هر قطعه: { geo, mat, pos?: [x,y,z], rot?: [x,y,z], scale?: [x,y,z] }
 * همهٔ قطعات هر جنس در یک Mesh ادغام می‌شوند تا تعداد draw call کم بماند.
 */
function buildGroup(name, materials, parts) {
  const buckets = new Map();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3(1, 1, 1);

  for (const part of parts) {
    // هندسه‌های بدون ایندکس را ایندکس‌دار می‌کنیم تا ادغام با بقیه ممکن باشد
    const geo = part.geo.clone();
    if (!geo.index) {
      const n = geo.attributes.position.count;
      const idx = new Uint16Array(n);
      for (let i = 0; i < n; i += 1) idx[i] = i;
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    p.set(...(part.pos || [0, 0, 0]));
    e.set(...(part.rot || [0, 0, 0]));
    q.setFromEuler(e);
    if (part.scale) s.set(...part.scale);
    else s.set(1, 1, 1);
    m4.compose(p, q, s);
    geo.applyMatrix4(m4);
    if (!buckets.has(part.mat)) buckets.set(part.mat, []);
    buckets.get(part.mat).push(geo);
  }

  const group = new THREE.Group();
  group.name = name;
  for (const [matKey, geos] of buckets) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) throw new Error(`merge failed: ${name}/${matKey}`);
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, materials[matKey]);
    mesh.name = `${name}_${matKey}`;
    group.add(mesh);
  }
  return group;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg = 12, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
const sph = (r, ws = 10, hs = 8) => new THREE.SphereGeometry(r, ws, hs);
const tor = (R, t, rs = 8, ts = 28) => new THREE.TorusGeometry(R, t, rs, ts);
const cone = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg);
const octa = (r) => new THREE.OctahedronGeometry(r, 0);

/* ───────────────────────────── ۱) درِ خروج (اتاق ۴) ───────────────────────── */
function makeExitDoor() {
  const mats = {
    wood: M({ color: 0x6a4423, roughness: 0.66, metalness: 0.05 }),
    woodDark: M({ color: 0x452a14, roughness: 0.72, metalness: 0.04 }),
    woodLight: M({ color: 0x83552c, roughness: 0.6, metalness: 0.05 }),
    iron: M({ color: 0x2d2d33, roughness: 0.4, metalness: 0.86 }),
    ironLight: M({ color: 0x55555c, roughness: 0.36, metalness: 0.92 }),
    brass: M({ color: 0xc9a04a, roughness: 0.24, metalness: 0.92 }),
  };
  const parts = [];
  const W = 2.6;
  const H = 3.5;

  // پشت‌بند و پنج تختهٔ عمودی
  parts.push({ geo: box(W, H, 0.03), mat: 'woodDark', pos: [W / 2, H / 2, -0.045] });
  for (let i = 0; i < 5; i += 1) {
    const pw = (W - 4 * 0.014) / 5;
    parts.push({
      geo: box(pw, H, 0.09),
      mat: 'wood',
      pos: [pw / 2 + i * (pw + 0.014), H / 2, 0],
    });
  }

  // قاب‌های برجستهٔ دو پنل روی در
  for (const [yc, ph] of [
    [2.55, 0.8],
    [1.05, 1.1],
  ]) {
    const px0 = 0.36;
    const px1 = W - 0.36;
    const t = 0.065;
    const z = 0.058;
    parts.push({ geo: box(px1 - px0, t, 0.035), mat: 'woodLight', pos: [(px0 + px1) / 2, yc + ph / 2, z] });
    parts.push({ geo: box(px1 - px0, t, 0.035), mat: 'woodLight', pos: [(px0 + px1) / 2, yc - ph / 2, z] });
    parts.push({ geo: box(t, ph, 0.035), mat: 'woodLight', pos: [px0, yc, z] });
    parts.push({ geo: box(t, ph, 0.035), mat: 'woodLight', pos: [px1, yc, z] });
  }

  // نوارهای آهنی افقی + گل‌میخ‌ها + لولاها
  for (const y of [0.45, 1.75, 3.05]) {
    for (const z of [0.072, -0.072]) {
      parts.push({ geo: box(W + 0.03, 0.15, 0.035), mat: 'iron', pos: [W / 2, y, z] });
    }
    // نوار لولا روی لبهٔ لولایی
    parts.push({ geo: box(0.9, 0.1, 0.03), mat: 'iron', pos: [0.45, y, 0.095] });
    parts.push({ geo: cyl(0.055, 0.055, 0.3, 10), mat: 'ironLight', pos: [0.015, y, 0.015] });
    parts.push({ geo: cyl(0.032, 0.032, 0.34, 8), mat: 'brass', pos: [0.015, y, 0.015] });
    for (const x of [0.34, 0.82, 1.3, 1.78, 2.26]) {
      parts.push({ geo: sph(0.042, 6, 4), mat: 'ironLight', pos: [x, y, 0.1] });
    }
  }

  // حلقهٔ برنجی و صفحهٔ قفل
  parts.push({ geo: tor(0.15, 0.026, 8, 20), mat: 'brass', pos: [2.12, 1.5, 0.125] });
  parts.push({ geo: cyl(0.09, 0.09, 0.04, 12), mat: 'brass', rot: [Math.PI / 2, 0, 0], pos: [2.12, 1.64, 0.075] });
  parts.push({ geo: sph(0.05, 8, 6), mat: 'brass', pos: [2.12, 1.64, 0.105] });
  parts.push({ geo: box(0.075, 0.14, 0.025), mat: 'iron', pos: [2.12, 1.3, 0.078] });
  parts.push({ geo: tor(0.18, 0.03, 8, 20), mat: 'brass', pos: [1.3, 2.28, 0.115] });
  parts.push({ geo: sph(0.065, 8, 6), mat: 'brass', pos: [1.3, 2.46, 0.1] });

  // تزئینات بالای در: هلال و ستارهٔ برنجی
  parts.push({ geo: tor(0.19, 0.022, 8, 20), mat: 'brass', rot: [0, 0, 0], pos: [1.3, 3.08, 0.095] });
  parts.push({ geo: octa(0.085), mat: 'brass', pos: [1.3, 3.08, 0.1] });
  parts.push({ geo: octa(0.05), mat: 'brass', pos: [0.5, 3.08, 0.1] });
  parts.push({ geo: octa(0.05), mat: 'brass', pos: [2.1, 3.08, 0.1] });

  return buildGroup('ExitDoor', mats, parts);
}

/* ───────────────────────── ۲) دروازهٔ ستارگان (اتاق ۱۴) ───────────────────── */
function makeStarGate() {
  const mats = {
    gateMetal: M({ color: 0x4c3fb4, roughness: 0.34, metalness: 0.58, emissive: 0x7458e8, emissiveIntensity: 1.15 }),
    gold: M({ color: 0xb08a3a, roughness: 0.32, metalness: 0.9 }),
    crystal: M({ color: 0xcdbdff, roughness: 0.18, metalness: 0.25, emissive: 0x9a7bff, emissiveIntensity: 2.4 }),
    stone: M({ color: 0x3c3a58, roughness: 0.72, metalness: 0.22 }),
  };
  const parts = [];

  // حلقهٔ اصلی و حلقهٔ داخلی
  parts.push({ geo: tor(1.62, 0.17, 10, 40), mat: 'gateMetal' });
  parts.push({ geo: tor(1.36, 0.052, 8, 32), mat: 'gateMetal' });
  parts.push({ geo: tor(1.9, 0.045, 6, 36), mat: 'gold' });

  // ۱۲ خار شعاعی دور حلقه
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    parts.push({
      geo: cone(0.105, 0.36, 6),
      mat: 'stone',
      pos: [Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0],
      rot: [0, 0, a - Math.PI / 2],
    });
    parts.push({
      geo: sph(0.06, 8, 6),
      mat: 'gold',
      pos: [Math.cos(a) * 1.94, Math.sin(a) * 1.94, 0.02],
    });
  }

  // ۱۰ جایگاه کریستال (هم‌راستا با نگین‌های شناور صحنه)
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const x = Math.cos(a) * 1.76;
    const y = Math.sin(a) * 1.76;
    parts.push({ geo: cyl(0.16, 0.19, 0.14, 8), mat: 'gold', pos: [x, y, 0], rot: [Math.PI / 2, 0, 0] });
    parts.push({ geo: sph(0.075, 6, 4), mat: 'gateMetal', pos: [x, y, 0.1] });
  }

  // چهار نشان کریستالی و کلید سنگی بالای دروازه
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    parts.push({
      geo: octa(0.14),
      mat: 'crystal',
      pos: [Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0.19],
    });
  }
  parts.push({ geo: box(0.42, 0.3, 0.26), mat: 'stone', pos: [0, 2.12, 0] });
  parts.push({ geo: octa(0.16), mat: 'crystal', pos: [0, 2.14, 0.2] });
  parts.push({ geo: box(0.3, 0.16, 0.12), mat: 'gold', pos: [0, 2.28, 0.02] });

  // چهار نگین کوچک روی حلقه
  for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    parts.push({
      geo: octa(0.1),
      mat: 'gold',
      pos: [Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0.2],
    });
  }

  return buildGroup('StarGate', mats, parts);
}

/* ─────────────────────────────── ۳) ساعت دیواری (اتاق ۷) ─────────────────── */
function makeClock() {
  const mats = {
    wood: M({ color: 0x4a2f18, roughness: 0.6, metalness: 0.08 }),
    woodLight: M({ color: 0x6e4a26, roughness: 0.55, metalness: 0.08 }),
    gold: M({ color: 0xb08a3a, roughness: 0.3, metalness: 0.9 }),
    dark: M({ color: 0x241708, roughness: 0.6, metalness: 0.2 }),
  };
  const parts = [];
  // قاب چوبی بیرونی و طوق برنجی
  parts.push({ geo: tor(0.75, 0.08, 8, 28), mat: 'wood' });
  parts.push({ geo: tor(0.68, 0.075, 8, 28), mat: 'gold' });
  parts.push({ geo: tor(0.61, 0.022, 6, 24), mat: 'gold' });

  // تاج بالای ساعت (زیر پلاک عنوان)
  parts.push({ geo: box(0.32, 0.07, 0.06), mat: 'woodLight', pos: [0, 0.79, 0.01] });
  parts.push({ geo: cyl(0.05, 0.04, 0.18, 8), mat: 'gold', pos: [0, 0.86, 0.02] });
  parts.push({ geo: sph(0.065, 8, 6), mat: 'gold', pos: [0, 0.96, 0.02] });
  for (const x of [-0.16, 0.16]) {
    parts.push({ geo: sph(0.05, 8, 6), mat: 'gold', pos: [x, 0.82, 0.02] });
    parts.push({ geo: tor(0.075, 0.022, 6, 16), mat: 'gold', pos: [x * 1.25, 0.74, 0.02] });
  }

  // پیچ‌های تزئینی چهار گوشه و نقش‌های روی قاب
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    parts.push({ geo: sph(0.05, 8, 6), mat: 'gold', pos: [Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.02] });
    parts.push({ geo: octa(0.058), mat: 'dark', pos: [Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.065] });
  }
  for (const y of [-0.2, 0.2]) {
    parts.push({ geo: box(0.08, 0.05, 0.03), mat: 'gold', pos: [-0.745, y, 0.045] });
    parts.push({ geo: box(0.08, 0.05, 0.03), mat: 'gold', pos: [0.745, y, 0.045] });
  }

  return buildGroup('Clock', mats, parts);
}

/* ───────────────────────────────── ۴) توتم سنگی (اتاق ۱۲) ────────────────── */
function makeTotem() {
  const mats = {
    dark: M({ color: 0x3c3a34, roughness: 0.9, metalness: 0.08 }),
    stone: M({ color: 0x8a867c, roughness: 0.88, metalness: 0.05 }),
    stoneDark: M({ color: 0x67635a, roughness: 0.9, metalness: 0.05 }),
    glow: M({ color: 0xffb14a, roughness: 0.35, metalness: 0.1, emissive: 0xff9a2e, emissiveIntensity: 2.2 }),
  };
  const parts = [];

  // پایهٔ پله‌ای
  parts.push({ geo: box(0.92, 0.2, 0.92), mat: 'dark', pos: [0, 0.1, 0] });
  parts.push({ geo: box(0.76, 0.14, 0.76), mat: 'stoneDark', pos: [0, 0.27, 0] });
  parts.push({ geo: box(0.64, 0.1, 0.64), mat: 'dark', pos: [0, 0.39, 0] });

  // بدنه و شانه‌ها
  parts.push({ geo: box(0.52, 1.5, 0.5), mat: 'stone', pos: [0, 1.19, 0] });
  parts.push({ geo: box(0.8, 0.2, 0.54), mat: 'stoneDark', pos: [0, 1.78, 0] });
  for (const x of [-0.33, 0.33]) {
    parts.push({ geo: box(0.16, 0.75, 0.32), mat: 'stoneDark', pos: [x, 1.5, 0], rot: [0, 0, x > 0 ? -0.26 : 0.26] });
    parts.push({ geo: box(0.13, 0.24, 0.26), mat: 'dark', pos: [x * 0.95, 1.94, 0.02] });
  }

  // چهرهٔ تراشیده (بالای نشان سنگی؛ نشان‌ها روی سینه می‌مانند)
  parts.push({ geo: box(0.52, 0.11, 0.16), mat: 'stoneDark', pos: [0, 1.87, 0.27] });
  parts.push({ geo: box(0.15, 0.28, 0.17), mat: 'stoneDark', pos: [0, 1.69, 0.29] });
  for (const x of [-0.19, 0.19]) {
    parts.push({ geo: box(0.12, 0.22, 0.1), mat: 'stone', pos: [x, 1.64, 0.28] });
    parts.push({ geo: sph(0.048, 10, 8), mat: 'glow', pos: [x * 0.62, 1.76, 0.315] });
    parts.push({ geo: box(0.14, 0.04, 0.07), mat: 'dark', pos: [x * 0.62, 1.84, 0.33] });
  }
  parts.push({ geo: box(0.34, 0.07, 0.08), mat: 'dark', pos: [0, 1.51, 0.28] });

  // کلاهک و تاج
  parts.push({ geo: box(0.74, 0.16, 0.74), mat: 'dark', pos: [0, 2.02, 0] });
  parts.push({ geo: cone(0.42, 0.34, 4), mat: 'stone', pos: [0, 2.27, 0], rot: [0, Math.PI / 4, 0] });
  parts.push({ geo: box(0.82, 0.08, 0.82), mat: 'stoneDark', pos: [0, 1.93, 0] });

  // نگین‌های کوچک روی پایه
  for (const [x, z] of [
    [-0.24, 0.47],
    [0.24, 0.47],
    [-0.47, 0.0],
    [0.47, 0.0],
  ]) {
    parts.push({ geo: octa(0.055), mat: 'glow', pos: [x, 0.22, z] });
  }

  return buildGroup('Totem', mats, parts);
}

/* ─────────────────────────────────── خروجی ───────────────────────────────── */
const exporter = new GLTFExporter();

async function exportModel(name, group, filename) {
  const scene = new THREE.Scene();
  scene.name = name;
  scene.add(group);
  const buffer = await exporter.parseAsync(scene, { binary: true, onlyVisible: true });
  const bytes = Buffer.from(buffer);
  const outFile = path.join(OUT, filename);
  fs.writeFileSync(outFile, bytes);
  let meshes = 0;
  let tris = 0;
  scene.traverse((o) => {
    if (o.isMesh) {
      meshes += 1;
      const g = o.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
  });
  console.log(`${filename.padEnd(16)} ${String(bytes.length).padStart(7)} bytes  meshes=${meshes}  tris=${Math.round(tris)}`);
}

const models = [
  ['ExitDoor', makeExitDoor(), 'exit-door.glb'],
  ['StarGate', makeStarGate(), 'star-gate.glb'],
  ['Clock', makeClock(), 'clock.glb'],
  ['Totem', makeTotem(), 'totem.glb'],
];

for (const [name, group, file] of models) {
  await exportModel(name, group, file);
}
console.log('models written to', OUT);
