// اتاق ۱ — سرسرای ورودی: درِ قفل‌دار با کیپد سه‌بعدی + چهار شیء معما
import * as THREE from 'three';
import { faDigits } from '../../lib/format.js';
import {
  makeShell,
  makeChandelier,
  makeSconce,
  makeStairs,
  makeTableRound,
  makeBench,
  makeFramedPainting,
  makeWallClock,
  makeCandles,
  makeDoor,
  blobShadow,
  stdMat,
  metalMat,
  metalPanelMat,
  mesh,
} from '../props.js';
import {
  birdsPaintingTexture,
  dynamicCanvas,
  canvasTexture,
  labelTexture,
  paperTexture,
  roundRectPath,
  panelWoodTexture,
} from '../textures.js';
import { SHAPES } from '../../../shared/content.js';

const ROOM = { w: 9, d: 7, h: 3.5 };
const DOOR_SHAPES = [
  { symbol: '■', name: 'مربع' },
  { symbol: '●', name: 'دایره' },
  { symbol: '▲', name: 'مثلث' },
  { symbol: '★', name: 'ستاره' },
];

export function buildRoom1() {
  const shell = makeShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h, wainscot: 1.05 });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── لوستر و آباژورها ── */
  const chandelier = makeChandelier();
  chandelier.position.set(0, ROOM.h - 0.75, 0);
  group.add(chandelier);
  lights.push(chandelier.userData.light);
  chandelier.userData.light.userData.base = 26;

  const sconceL = makeSconce();
  sconceL.position.set(-ROOM.w / 2 + 0.12, 2.15, 0.4);
  sconceL.rotation.y = Math.PI / 2;
  group.add(sconceL);
  lights.push(sconceL.userData.light);

  const sconceR = makeSconce();
  sconceR.position.set(ROOM.w / 2 - 0.12, 2.15, 0.4);
  sconceR.rotation.y = -Math.PI / 2;
  group.add(sconceR);
  lights.push(sconceR.userData.light);

  /* ── پله‌ها (دکور) ── */
  const stairs = makeStairs(7);
  stairs.position.set(-ROOM.w / 2 + 0.8, 0, ROOM.d / 2 - 0.4);
  stairs.rotation.y = Math.PI;
  group.add(stairs);
  colliders.push({ min: { x: -ROOM.w / 2, z: ROOM.d / 2 - 3.4 }, max: { x: -ROOM.w / 2 + 1.6, z: ROOM.d / 2 - 0.3 } });

  /* ── درِ قفل‌شده ── */
  const doorGroup = new THREE.Group();
  const door = makeDoor(1.5, 2.75);
  doorGroup.add(door);
  const doorFrame = mesh(new THREE.BoxGeometry(1.86, 2.98, 0.22), stdMat({ color: 0x1c1006, roughness: 0.6 }));
  doorFrame.position.set(0, 1.49, -0.05);
  doorGroup.add(doorFrame);
  const archTop = mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.22, 24, 1, false, 0, Math.PI), stdMat({ color: 0x1c1006, roughness: 0.6 }));
  archTop.rotation.z = Math.PI / 2;
  archTop.rotation.y = Math.PI / 2;
  archTop.position.set(0, 2.98, -0.05);
  doorGroup.add(archTop);

  // نشان‌های شکل روی در
  DOOR_SHAPES.forEach((s, i) => {
    const tex = canvasTexture(
      128,
      128,
      (ctx) => {
        ctx.fillStyle = '#17100a';
        roundRectPath(ctx, 8, 8, 112, 112, 20);
        ctx.fill();
        ctx.fillStyle = '#ffd171';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '84px serif';
        ctx.fillText(s.symbol, 64, 68);
      },
      { wrap: false }
    );
    const plaque = mesh(new THREE.BoxGeometry(0.2, 0.2, 0.03), new THREE.MeshBasicMaterial({ map: tex }));
    plaque.position.set(-0.6 + i * 0.4, 2.12, 0.08);
    doorGroup.add(plaque);
  });

  const lockPlate = mesh(new THREE.BoxGeometry(0.4, 0.34, 0.06), metalMat({ color: 0xb08a30, roughness: 0.3, metalness: 0.9 }));
  lockPlate.position.set(0.52, 1.35, 0.07);
  doorGroup.add(lockPlate);
  const keyhole = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.1, 10), stdMat({ color: 0x0a0805, roughness: 0.4 }));
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.set(0.52, 1.35, 0.1);
  doorGroup.add(keyhole);

  doorGroup.position.set(0, 0, -ROOM.d / 2 + 0.12);
  group.add(doorGroup);

  /* ── کیپد روی دیوار کنار در ── */
  const keypad = new THREE.Group();
  const plate = mesh(new THREE.BoxGeometry(0.66, 0.86, 0.07), metalPanelMat());
  keypad.add(plate);
  const plateEdge = mesh(new THREE.BoxGeometry(0.7, 0.9, 0.05), stdMat({ color: 0x14161c, roughness: 0.5, metalness: 0.7 }));
  plateEdge.position.z = -0.02;
  keypad.add(plateEdge);

  // نمایشگر چهار رقم
  const display = dynamicCanvas(512, 128);
  const displayPlane = mesh(new THREE.PlaneGeometry(0.54, 0.135), new THREE.MeshBasicMaterial({ map: display.tex }));
  displayPlane.position.set(0, 0.32, 0.042);
  keypad.add(displayPlane);

  // دکمه‌ها: ۱..۹ + C + ۰ + ⌫
  const keyDef = [
    { kind: 'digit', v: '1' }, { kind: 'digit', v: '2' }, { kind: 'digit', v: '3' },
    { kind: 'digit', v: '4' }, { kind: 'digit', v: '5' }, { kind: 'digit', v: '6' },
    { kind: 'digit', v: '7' }, { kind: 'digit', v: '8' }, { kind: 'digit', v: '9' },
    { kind: 'clear', v: 'پاک' }, { kind: 'digit', v: '0' }, { kind: 'back', v: '⌫' },
  ];
  const keyMeshes = [];
  keyDef.forEach((k, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const btn = mesh(
      new THREE.BoxGeometry(0.13, 0.115, 0.035),
      stdMat({
        map: labelTexture(k.kind === 'digit' ? faDigits(Number(k.v)) : k.v, {
          w: 128, h: 112, bg: k.kind === 'digit' ? 'rgba(28,22,12,0.95)' : 'rgba(38,30,18,0.95)',
          fg: k.kind === 'digit' ? '#ffe6b8' : '#d9c9a0', size: k.kind === 'clear' ? 42 : 58,
        }),
        roughness: 0.5,
        metalness: 0.25,
      })
    );
    const x = -0.17 + col * 0.17;
    const y = 0.13 - row * 0.15;
    btn.position.set(x, y, 0.045);
    keypad.add(btn);
    keyMeshes.push(btn);
    hotspots.push({
      id: `key-${k.v}`,
      object: btn,
      label: k.kind === 'digit' ? `زدن رقم ${faDigits(Number(k.v))}` : k.kind === 'clear' ? 'پاک کردن همهٔ رقم‌ها' : 'پاک کردن آخرین رقم (⌫)',
      type: k.kind,
      payload: k.v,
    });
  });

  // دکمهٔ باز کردن
  const openTex = labelTexture('🔓', { w: 320, h: 128, bg: 'rgba(40,30,10,0.95)', fg: '#ffd171', size: 74 });
  const openBtn = mesh(new THREE.BoxGeometry(0.4, 0.13, 0.035), stdMat({ map: openTex, roughness: 0.4, metalness: 0.3 }));
  openBtn.position.set(0, -0.32, 0.05);
  keypad.add(openBtn);
  hotspots.push({ id: 'open', object: openBtn, label: 'تأیید کد و باز کردن قفل 🔓', type: 'submit' });

  keypad.position.set(1.25, 1.5, -ROOM.d / 2 + 0.06);
  group.add(keypad);

  /* ── اشیای معما ── */
  // تابلو (شرقی)
  const painting = makeFramedPainting(birdsPaintingTexture(), 1.0, 0.75);
  painting.position.set(ROOM.w / 2 - 0.1, 1.85, -0.9);
  painting.rotation.y = -Math.PI / 2;
  group.add(painting);
  hotspots.push({ id: 'painting', object: painting, label: 'بررسی تابلوی نقاشی', type: 'object', payload: 'painting' });

  // ساعت (شمالی، چپِ در)
  const clock = makeWallClock(0.3);
  clock.position.set(-1.9, 2.0, -ROOM.d / 2 + 0.09);
  group.add(clock);
  hotspots.push({ id: 'clock', object: clock, label: 'بررسی ساعت دیواری', type: 'object', payload: 'clock' });

  // میز شمع‌ها (جنوب‌شرقی)
  const table = makeTableRound(0.52);
  table.position.set(2.6, 0, 1.4);
  group.add(table);
  const candles = makeCandles(6);
  candles.position.set(2.6, 0.84, 1.4);
  group.add(candles);
  lights.push(candles.userData.light);
  candles.userData.light.userData.base = 4.5;
  hotspots.push({ id: 'candles', object: table, label: 'بررسی شمع‌های روی میز', type: 'object', payload: 'candles' });
  colliders.push({ min: { x: 2.0, z: 0.85 }, max: { x: 3.2, z: 1.95 } });

  // نیمکت + دفترچه (جنوبی)
  const bench = makeBench();
  bench.position.set(-1.2, 0, ROOM.d / 2 - 0.75);
  bench.rotation.y = 0.12;
  group.add(bench);
  colliders.push({ min: { x: -2.1, z: ROOM.d / 2 - 1.1 }, max: { x: -0.3, z: ROOM.d / 2 - 0.4 } });

  const diary = new THREE.Group();
  const diaryCover = mesh(
    new THREE.BoxGeometry(0.26, 0.055, 0.2),
    stdMat({ map: panelWoodTexture([1, 1]), color: 0x5a2a1a, roughness: 0.45 })
  );
  diary.add(diaryCover);
  const diaryPages = mesh(new THREE.BoxGeometry(0.235, 0.03, 0.17), stdMat({ color: 0xe8dcb8, roughness: 0.9 }));
  diaryPages.position.y = 0.006;
  diary.add(diaryPages);
  const diaryBand = mesh(new THREE.BoxGeometry(0.27, 0.012, 0.045), metalMat({ color: 0xb08a30, roughness: 0.3, metalness: 0.9 }));
  diaryBand.position.y = 0.01;
  diary.add(diaryBand);
  const diarySymbol = mesh(
    new THREE.PlaneGeometry(0.12, 0.12),
    new THREE.MeshBasicMaterial({
      map: labelTexture(SHAPES.star.symbol, {
        w: 128,
        h: 128,
        bg: 'rgba(0,0,0,0)',
        fg: '#ffd171',
        size: 96,
      }),
      transparent: true,
      depthWrite: false,
    })
  );
  diarySymbol.rotation.x = -Math.PI / 2;
  diarySymbol.position.y = 0.031;
  diary.add(diarySymbol);
  diary.position.set(-1.1, 0.56, ROOM.d / 2 - 0.78);
  diary.rotation.y = -0.35;
  group.add(diary);
  hotspots.push({ id: 'diary', object: diary, label: 'بررسی دفترچهٔ خاطرات', type: 'object', payload: 'diary' });

  // فرش زیر میز
  const rugTex = canvasTexture(
    512,
    340,
    (ctx, w, h) => {
      ctx.fillStyle = '#4a1a20';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c9a24a';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.strokeStyle = '#23345a';
      ctx.lineWidth = 12;
      ctx.strokeRect(40, 40, w - 80, h - 80);
    },
    { wrap: false }
  );
  const rug = mesh(new THREE.PlaneGeometry(2.6, 1.8), stdMat({ map: rugTex, roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.6, 0.008, 0.3);
  group.add(rug);

  const benchShadow = blobShadow(1.0);
  benchShadow.position.set(-1.2, 0.012, ROOM.d / 2 - 0.75);
  group.add(benchShadow);

  /* ── حالت اولیه نمایشگر ── */
  let lastCode = null;
  let lastPending = null;
  const drawDisplay = (code, pending) => {
    const { ctx, canvas } = display;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#05070c';
    roundRectPath(ctx, 6, 10, canvas.width - 12, canvas.height - 20, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,185,66,0.4)';
    ctx.lineWidth = 3;
    roundRectPath(ctx, 6, 10, canvas.width - 12, canvas.height - 20, 18);
    ctx.stroke();
    const cw = 108;
    const gap = 18;
    const total = 4 * cw + 3 * gap;
    const x0 = (canvas.width - total) / 2;
    for (let i = 0; i < 4; i += 1) {
      const x = x0 + i * (cw + gap);
      const filled = code[i];
      const active = code.length === i && !pending;
      ctx.fillStyle = filled ? 'rgba(245,185,66,0.22)' : 'rgba(30,36,54,0.5)';
      roundRectPath(ctx, x, 16, cw, 96, 16);
      ctx.fill();
      ctx.strokeStyle = active ? '#ffd171' : filled ? 'rgba(245,185,66,0.75)' : 'rgba(148,163,255,0.28)';
      ctx.lineWidth = active ? 6 : 3.5;
      roundRectPath(ctx, x, 16, cw, 96, 16);
      ctx.stroke();
      if (pending) {
        ctx.fillStyle = 'rgba(148,163,255,0.7)';
        ctx.font = '800 54px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⋯', x + cw / 2, 66);
      } else if (filled) {
        ctx.fillStyle = '#ffd171';
        ctx.font = '900 62px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(faDigits(Number(filled)), x + cw / 2, 66);
      }
    }
    display.update();
  };
  drawDisplay('', false);

  const paperOnBench = mesh(
    new THREE.PlaneGeometry(0.3, 0.38),
    new THREE.MeshStandardMaterial({ map: paperTexture('یادداشت', ['ترتیب شکل‌ها:', '■ ● ▲ ★'], { w: 256, h: 320, seed: 5, lineSize: 22, titleSize: 30 }), roughness: 0.9 })
  );
  paperOnBench.rotation.x = -Math.PI / 2;
  paperOnBench.rotation.z = 0.4;
  paperOnBench.position.set(-1.55, 0.53, ROOM.d / 2 - 0.72);
  group.add(paperOnBench);

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.6], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.34, color: 0x8a7a66 },
    hemi: { sky: 0x5a4c6e, ground: 0x2a1c0c, intensity: 0.35 },
    fog: new THREE.FogExp2(0x0a0810, 0.028),
    update(state, dt, t) {
      const code = state?.code || '';
      const pending = Boolean(state?.pending);
      if (code !== lastCode || pending !== lastPending) {
        lastCode = code;
        lastPending = pending;
        drawDisplay(code, pending);
      }
      chandelier.userData.light.intensity = 26 + Math.sin(t * 9.3) * 1.6 + Math.sin(t * 3.1) * 1.1;
      candles.userData.light.intensity = 4.5 + Math.sin(t * 12.7) * 0.7 + Math.sin(t * 5.3) * 0.4;
      for (const f of candles.userData.flames) {
        f.scale.setScalar(0.85 + Math.sin(t * 14 + f.position.x * 20) * 0.18);
      }
      sconceL.userData.light.intensity = 7 + Math.sin(t * 7.7 + 1) * 0.9;
      sconceR.userData.light.intensity = 7 + Math.sin(t * 8.3 + 2) * 0.9;
    },
  };
}
