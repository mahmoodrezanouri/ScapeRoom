// اتاق ۸ — گالری آینه‌ها: شش آینهٔ قاب‌طلایی و بازی حافظه
import * as THREE from 'three';
import { faDigits } from '../../lib/format.js';
import {
  makeShell,
  makeChandelier,
  makeSconce,
  makeBench,
  makeFramedPainting,
  stdMat,
  metalMat,
  mesh,
} from '../props.js';
import {
  canvasTexture,
  wallpaperTexture,
  woodFloorTexture,
  ceilingTexture,
  panelWoodTexture,
  rugTexture,
  birdsPaintingTexture,
  libraryPaintingTexture,
} from '../textures.js';
import { ROOM8_ICONS, ROOM8_CLUES } from '../../../shared/content.js';
import { makeClueBoard, textPlane, halo } from './kit.js';
import { playSfx } from '../../lib/sound.js';

const ROOM = { w: 9, d: 7, h: 3.8 };
const ICON_IDS = ['moon', 'sun', 'star'];
const COLS = [-2.3, 0, 2.3];
const ROWS = [2.55, 1.2];

function symbolTexture(id) {
  const info = ROOM8_ICONS[id];
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
      g.addColorStop(0, `${info.color}cc`);
      g.addColorStop(0.55, `${info.color}55`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.font = '150px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.icon, w / 2, h / 2 + 8);
      ctx.fillStyle = '#ffeec2';
      ctx.font = '800 30px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
      ctx.fillText(info.name, w / 2, h - 22);
    },
    { wrap: false }
  );
}

export function buildRoom8() {
  const shell = makeShell({
    w: ROOM.w,
    d: ROOM.d,
    h: ROOM.h,
    wall: wallpaperTexture([3, 1.4]),
    floor: woodFloorTexture([4, 4]),
    ceiling: ceilingTexture([4, 2]),
    wainscot: 0.95,
  });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── دیوار شاخص پشت آینه‌ها ── */
  const accent = mesh(
    new THREE.BoxGeometry(8.1, ROOM.h - 0.15, 0.07),
    stdMat({ map: panelWoodTexture([3, 1.2]), color: 0x7a3b4a, roughness: 0.6 })
  );
  accent.position.set(0, ROOM.h / 2, -ROOM.d / 2 + 0.04);
  group.add(accent);
  const trim = mesh(new THREE.BoxGeometry(8.25, 0.12, 0.12), stdMat({ color: 0x3a2216, roughness: 0.55 }));
  trim.position.set(0, ROOM.h - 0.12, -ROOM.d / 2 + 0.1);
  group.add(trim);

  /* ── فرش و نیمکت ── */
  const rug = mesh(new THREE.PlaneGeometry(3.8, 2.6), stdMat({ map: rugTexture(), roughness: 0.96 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.018, 0.7);
  group.add(rug);
  const bench = makeBench();
  bench.position.set(0, 0, 1.5);
  bench.rotation.y = Math.PI;
  group.add(bench);
  colliders.push({ min: { x: -0.85, z: 1.2 }, max: { x: 0.85, z: 1.8 } });

  /* ── نورها ── */
  const chandelier = makeChandelier();
  chandelier.position.set(0, ROOM.h - 0.92, 0.7);
  group.add(chandelier);
  lights.push(chandelier.userData.light);

  const mirrorSpot = new THREE.SpotLight(0xffe2b0, 48, 12, 0.9, 0.72, 2);
  mirrorSpot.position.set(0, ROOM.h - 0.35, 0.4);
  mirrorSpot.target.position.set(0, 1.9, -ROOM.d / 2);
  group.add(mirrorSpot);
  group.add(mirrorSpot.target);

  const sconceL = makeSconce();
  sconceL.position.set(-ROOM.w / 2 + 0.14, 2.2, 0.9);
  sconceL.rotation.y = Math.PI / 2;
  sconceL.userData.light.intensity = 10;
  sconceL.userData.light.distance = 6;
  group.add(sconceL);
  const sconceR = makeSconce();
  sconceR.position.set(ROOM.w / 2 - 0.14, 2.2, 0.9);
  sconceR.rotation.y = -Math.PI / 2;
  sconceR.userData.light.intensity = 10;
  sconceR.userData.light.distance = 6;
  group.add(sconceR);

  /* ── تابلوی نشانه روی دیوار شرقی ── */
  const board = makeClueBoard(ROOM8_CLUES, {
    title: 'گالری آینه‌ها',
    w: 1.22,
    h: 0.84,
    frame: '#7a5a20',
    seed: 81,
  });
  board.position.set(ROOM.w / 2 - 0.1, 2.05, -0.2);
  board.rotation.y = -Math.PI / 2;
  group.add(board);
  hotspots.push({ id: 'mirror-board', object: board, label: 'خواندن تابلوی گالری 📜', type: 'clue' });

  /* ── تابلوهای تزئینی روی دیوار غربی ── */
  const p1 = makeFramedPainting(libraryPaintingTexture(), 1.0, 0.75);
  p1.position.set(-ROOM.w / 2 + 0.08, 2.2, -0.6);
  p1.rotation.y = Math.PI / 2;
  group.add(p1);
  const p2 = makeFramedPainting(birdsPaintingTexture(), 0.95, 0.7);
  p2.position.set(-ROOM.w / 2 + 0.08, 2.15, 1.1);
  p2.rotation.y = Math.PI / 2;
  group.add(p2);

  /* ── ستون‌های تزئینی ── */
  const colMat = stdMat({ color: 0xd8cbb4, roughness: 0.7 });
  const goldMat = metalMat({ color: 0xb08a3a, roughness: 0.3, metalness: 0.9 });
  for (const x of [-ROOM.w / 2 + 0.75, ROOM.w / 2 - 0.75]) {
    for (const z of [-ROOM.d / 2 + 0.6, ROOM.d / 2 - 0.9]) {
      const col = mesh(new THREE.CylinderGeometry(0.16, 0.2, ROOM.h - 0.3, 14), colMat);
      col.position.set(x, (ROOM.h - 0.3) / 2, z);
      group.add(col);
      const cap = mesh(new THREE.BoxGeometry(0.52, 0.14, 0.52), goldMat);
      cap.position.set(x, 0.09, z);
      group.add(cap);
      const capTop = mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), goldMat);
      capTop.position.set(x, ROOM.h - 0.32, z);
      group.add(capTop);
      colliders.push({ min: { x: x - 0.28, z: z - 0.28 }, max: { x: x + 0.28, z: z + 0.28 } });
    }
  }

  /* ── شش آینه ── */
  const mirrors = [];
  let index = 0;
  for (let row = 0; row < ROWS.length; row += 1) {
    for (let col = 0; col < COLS.length; col += 1) {
      const i = index;
      index += 1;
      const g = new THREE.Group();
      g.position.set(COLS[col], ROWS[row], -ROOM.d / 2 + 0.22);

      const frame = mesh(new THREE.BoxGeometry(1.08, 1.28, 0.08), goldMat);
      g.add(frame);
      const innerFrame = mesh(new THREE.BoxGeometry(0.92, 1.12, 0.05), stdMat({ color: 0x2a1a0c, roughness: 0.6 }));
      innerFrame.position.z = 0.03;
      g.add(innerFrame);

      const faceMat = stdMat({ color: 0x1c2c44, roughness: 0.12, metalness: 0.9, emissive: 0x0c1626, emissiveIntensity: 0.5 });
      const face = mesh(new THREE.PlaneGeometry(0.82, 1.02), faceMat);
      face.position.z = 0.058;
      g.add(face);

      const icons = {};
      ICON_IDS.forEach((sym) => {
        const plane = mesh(
          new THREE.PlaneGeometry(0.74, 0.74),
          new THREE.MeshBasicMaterial({ map: symbolTexture(sym), transparent: true, depthWrite: false })
        );
        plane.position.z = 0.068;
        plane.visible = false;
        g.add(plane);
        icons[sym] = plane;
      });

      const glow = halo('255,224,150');
      glow.scale.set(1.55, 1.75, 1);
      glow.position.z = 0.02;
      g.add(glow);

      for (const [cx, cy] of [
        [-0.5, 0.6],
        [0.5, 0.6],
        [-0.5, -0.6],
        [0.5, -0.6],
      ]) {
        const knob = mesh(new THREE.SphereGeometry(0.055, 10, 10), goldMat);
        knob.position.set(cx, cy, 0.055);
        g.add(knob);
      }

      const tag = textPlane(faDigits(i + 1), { w: 0.26, h: 0.2, size: 56, fg: '#ffe8b8', bg: 'rgba(20,14,8,0.85)' });
      tag.position.set(0, -0.76, 0.03);
      g.add(tag);

      group.add(g);
      mirrors.push({ g, face, faceMat, icons, glow, shownSymbol: null, matched: false });
      hotspots.push({
        id: `mirror-${i}`,
        object: g,
        label: `لمس آینهٔ ${faDigits(i + 1)} 🪞`,
        type: 'mirror',
        payload: i,
      });
    }
  }

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.8], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.44, color: 0x9d90b8 },
    hemi: { sky: 0xaaa2d2, ground: 0x30222a, intensity: 0.55 },
    fog: new THREE.FogExp2(0x120c14, 0.012),
    update(state, dt, t) {
      const matched = state?.matched || [];
      const show = state?.show || {};
      mirrors.forEach((mirror, i) => {
        const isMatched = Boolean(state?.solved) || matched.includes(i);
        const sym = show[i] || null;
        if (mirror.shownSymbol !== sym) {
          const had = mirror.shownSymbol !== undefined;
          mirror.shownSymbol = sym;
          ICON_IDS.forEach((id) => {
            mirror.icons[id].visible = sym === id;
          });
          if (had && sym) playSfx('magic', { pos: [mirror.x ?? 0, 1.5, -2.2], freq: 600, vol: 0.7 });
        }
        if (mirror.matched !== isMatched) {
          const had = mirror.matched !== undefined;
          mirror.matched = isMatched;
          mirror.faceMat.color.set(isMatched ? 0x6a4a18 : 0x1c2c44);
          mirror.faceMat.emissive.set(isMatched ? 0x8a5a18 : 0x0c1626);
          mirror.faceMat.emissiveIntensity = isMatched ? 0.9 : 0.5;
          mirror.faceMat.roughness = isMatched ? 0.3 : 0.12;
          if (had && isMatched && !state?.solved) playSfx('chime', { pos: [mirror.x ?? 0, 1.5, -2.2], vol: 0.55 });
        }
        const lit = isMatched || Boolean(sym);
        mirror.glow.visible = lit;
        if (lit) {
          mirror.glow.material.opacity = (isMatched ? 0.62 : 0.44) + Math.sin(t * 3 + i * 1.2) * 0.1;
          mirror.glow.scale.set(1.55, 1.75, 1);
        }
      });
      chandelier.userData.light.intensity = 26 + Math.sin(t * 5.2) * 1.4;
      chandelier.userData.flames.forEach((f, i) => {
        f.scale.y = 0.9 + Math.sin(t * 8.5 + i * 1.1) * 0.16;
      });
      mirrorSpot.intensity = 48 + Math.sin(t * 1.8) * 2.4;
      sconceL.userData.light.intensity = 10 + Math.sin(t * 6.7) * 0.6;
      sconceR.userData.light.intensity = 10 + Math.sin(t * 7.1 + 1) * 0.6;
    },
  };
}
