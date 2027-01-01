// اتاق ۵ — گلخانهٔ جادویی: چهار گلدان روی میز باغبانی و تابلوی باغبان
import * as THREE from 'three';
import {
  makeShell,
  makeWindowMoon,
  makePedestal,
  stdMat,
  mesh,
  blobShadow,
} from '../props.js';
import { plasterTexture, stoneTexture, panelWoodTexture } from '../textures.js';
import { ROOM5_PLANTS, ROOM5_CLUES } from '../../../shared/content.js';
import { makeClueBoard, makePendant, textPlane, halo, cylinder } from './kit.js';
import { playSfx } from '../../lib/sound.js';

const ROOM = { w: 8, d: 7, h: 3.7 };

export function buildRoom5() {
  const shell = makeShell({
    w: ROOM.w,
    d: ROOM.d,
    h: ROOM.h,
    wall: plasterTexture([3, 1.5]),
    floor: stoneTexture([4, 4]),
    ceiling: panelWoodTexture([3, 3]),
  });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── پنجره‌های مهتابی روی دیوار غربی ── */
  for (const z of [-1.7, 1.2]) {
    const win = makeWindowMoon(1.05, 1.35);
    win.position.set(-ROOM.w / 2 + 0.06, 2.25, z);
    win.rotation.y = Math.PI / 2;
    group.add(win);
  }

  /* ── چراغ‌های آویز و نورافکن گل‌ها ── */
  const pendA = makePendant(0xffe6a8, 34, 11);
  pendA.position.set(-1.7, ROOM.h - 1.0, -0.6);
  group.add(pendA);
  lights.push(pendA.userData.light);
  const pendB = makePendant(0xffe6a8, 34, 11);
  pendB.position.set(1.7, ROOM.h - 1.0, -0.6);
  group.add(pendB);
  lights.push(pendB.userData.light);

  const growSpot = new THREE.SpotLight(0xfff0b8, 46, 11, 0.85, 0.72, 2);
  growSpot.position.set(0, ROOM.h - 0.35, -0.4);
  growSpot.target.position.set(0, 1.15, -1.95);
  group.add(growSpot);
  group.add(growSpot.target);

  const fill = new THREE.PointLight(0xb8ffd0, 16, 10, 2);
  fill.position.set(0, 2.6, 1.8);
  group.add(fill);

  /* ── تیرهای چوبی سقف و داربست سبز ── */
  const beamMat = stdMat({ color: 0x4a3220, roughness: 0.65 });
  for (const z of [-2.2, 0, 2.2]) {
    const beam = mesh(new THREE.BoxGeometry(ROOM.w, 0.14, 0.18), beamMat);
    beam.position.set(0, ROOM.h - 0.09, z);
    group.add(beam);
  }
  // قوس‌های سبز روی دیوار پشتی
  for (const x of [-3.1, -2.4, 2.4, 3.1]) {
    const trellis = mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.9, 6), stdMat({ color: 0x3f5a2e, roughness: 0.7 }));
    trellis.position.set(x, 1.45, -ROOM.d / 2 + 0.1);
    group.add(trellis);
  }
  const topTrellis = mesh(new THREE.BoxGeometry(6.6, 0.07, 0.07), stdMat({ color: 0x3f5a2e, roughness: 0.7 }));
  topTrellis.position.set(0, 2.9, -ROOM.d / 2 + 0.1);
  group.add(topTrellis);

  /* ── میز باغبانی ── */
  const woodMat = stdMat({ map: panelWoodTexture([2, 1]), color: 0x8a6a3c, roughness: 0.62 });
  const tableTop = mesh(new THREE.BoxGeometry(6.0, 0.1, 0.9), woodMat);
  tableTop.position.set(0, 0.82, -1.95);
  group.add(tableTop);
  for (const x of [-2.7, 2.7]) {
    for (const z of [-2.28, -1.62]) {
      const leg = mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), woodMat);
      leg.position.set(x, 0.4, z);
      group.add(leg);
    }
  }
  const tableShadow = blobShadow(1.6);
  tableShadow.scale.set(2.4, 1, 0.7);
  tableShadow.position.set(0, 0.013, -1.95);
  group.add(tableShadow);
  colliders.push({ min: { x: -3.05, z: -2.45 }, max: { x: 3.05, z: -1.45 } });

  /* ── چهار گلدان ── */
  const plants = {};
  ROOM5_PLANTS.forEach((plant, i) => {
    const x = -2.1 + i * 1.4;
    const pot = new THREE.Group();
    pot.position.set(x, 0.87, -1.95);

    const clay = stdMat({ color: 0xb35c34, roughness: 0.78 });
    const body = mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 20), clay);
    body.position.y = 0.17;
    pot.add(body);
    const rim = mesh(new THREE.TorusGeometry(0.235, 0.028, 10, 26), stdMat({ color: 0xc46a3e, roughness: 0.7 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.34;
    pot.add(rim);
    const soil = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 18), stdMat({ color: 0x2e2014, roughness: 0.95 }));
    soil.position.y = 0.35;
    pot.add(soil);

    const stem = mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.38, 8), stdMat({ color: 0x3c7a34, roughness: 0.7 }));
    stem.position.y = 0.53;
    pot.add(stem);
    for (const side of [-1, 1]) {
      const leaf = mesh(new THREE.SphereGeometry(0.09, 10, 8), stdMat({ color: 0x3f8a3a, roughness: 0.7 }));
      leaf.scale.set(1.5, 0.4, 0.8);
      leaf.position.set(side * 0.1, 0.46, 0);
      leaf.rotation.z = side * 0.5;
      pot.add(leaf);
    }

    // گلبرگ‌ها (در حالت غنچه جمع‌اند)
    const bloom = new THREE.Group();
    bloom.position.y = 0.76;
    const petalColor = new THREE.Color(plant.color);
    const petalMat = stdMat({ color: petalColor, emissive: petalColor, emissiveIntensity: 0.18, roughness: 0.42 });
    const center = mesh(new THREE.SphereGeometry(0.075, 12, 10), stdMat({ color: 0xffd34d, emissive: 0xffb020, emissiveIntensity: 0.5, roughness: 0.4 }));
    bloom.add(center);
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      const petal = mesh(new THREE.SphereGeometry(0.09, 10, 8), petalMat);
      petal.scale.set(1, 0.45, 0.85);
      petal.position.set(Math.cos(a) * 0.11, 0.015, Math.sin(a) * 0.11);
      bloom.add(petal);
    }
    pot.add(bloom);

    const glow = halo(
      `${Math.round(petalColor.r * 255)},${Math.round(petalColor.g * 255)},${Math.round(petalColor.b * 255)}`
    );
    glow.scale.set(0.85, 0.85, 1);
    glow.position.set(0, 0.8, 0.12);
    pot.add(glow);

    const tag = textPlane(plant.name, { w: 0.36, h: 0.11, size: 44, fg: '#fff0d0', bg: 'rgba(30,18,8,0.85)' });
    tag.position.set(0, 0.17, 0.26);
    pot.add(tag);

    group.add(pot);
    plants[plant.id] = { pot, bloom, petalMat, glow };
    hotspots.push({
      id: `plant-${plant.id}`,
      object: pot,
      label: `آب دادن به ${plant.name} ${plant.icon}`,
      type: 'plant',
      payload: plant.id,
    });
  });

  /* ── تابلوی باغبان روی دیوار شرقی ── */
  const board = makeClueBoard(ROOM5_CLUES, {
    title: 'تابلوی باغبان',
    w: 1.2,
    h: 0.9,
    frame: '#5c4020',
    seed: 51,
  });
  board.position.set(ROOM.w / 2 - 0.1, 2.05, 0.3);
  board.rotation.y = -Math.PI / 2;
  group.add(board);
  hotspots.push({ id: 'garden-board', object: board, label: 'خواندن تابلوی باغبان 📜', type: 'clue' });

  /* ── بوته‌ها و پیچک‌های آویزان ── */
  const bushMat = stdMat({ color: 0x2f6b32, roughness: 0.85 });
  const bushData = [
    [-3.3, 1.9, 0.42],
    [3.25, 2.1, 0.38],
    [-2.8, 2.85, 0.32],
    [2.9, 2.9, 0.34],
  ];
  for (const [x, z, r] of bushData) {
    const bush = mesh(new THREE.IcosahedronGeometry(r, 1), bushMat);
    bush.position.set(x, r * 0.9, z);
    group.add(bush);
    colliders.push({ min: { x: x - r * 0.8, z: z - r * 0.8 }, max: { x: x + r * 0.8, z: z + r * 0.8 } });
  }
  const vines = [];
  const vineMat = stdMat({ color: 0x3d7d3a, roughness: 0.8 });
  const vineSpots = [
    [-3.4, -2.7, 1.0],
    [-1.4, -2.9, 0.75],
    [1.5, -2.9, 0.85],
    [3.35, -2.65, 1.05],
    [-3.5, 0.6, 0.7],
    [3.5, -0.4, 0.75],
  ];
  for (const [x, z, len] of vineSpots) {
    const vine = new THREE.Group();
    const rope = mesh(new THREE.CylinderGeometry(0.025, 0.018, len, 6), vineMat);
    rope.position.y = -len / 2;
    vine.add(rope);
    for (let k = 0; k < 4; k += 1) {
      const leaf = mesh(new THREE.SphereGeometry(0.085, 8, 6), vineMat);
      leaf.scale.set(1.2, 0.55, 0.9);
      leaf.position.set((k % 2 ? 1 : -1) * 0.07, -0.16 - k * (len / 4.6), 0.03);
      vine.add(leaf);
    }
    vine.position.set(x, ROOM.h - 0.08, z);
    group.add(vine);
    vines.push(vine);
  }

  /* ── پایهٔ گلدان تزئینی گوشه ── */
  const decorPed = makePedestal();
  decorPed.position.set(-3.25, 0, -0.9);
  group.add(decorPed);
  const decorBush = mesh(new THREE.IcosahedronGeometry(0.26, 1), bushMat);
  decorBush.position.set(-3.25, 1.26, -0.9);
  group.add(decorBush);

  const bottle = cylinder(0x4f8f5a, 0.09, 0.12, 0.32, { roughness: 0.25, metalness: 0.1 });
  bottle.position.set(2.15, 1.04, -1.0);
  group.add(bottle);
  const bottleNeck = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.14, 10), stdMat({ color: 0x4f8f5a, roughness: 0.3 }));
  bottleNeck.position.set(2.15, 1.26, -1.0);
  group.add(bottleNeck);

  const bloomLast = {};
  let solvedPrev = false;

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.6], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.46, color: 0xa9d6b4 },
    hemi: { sky: 0xbfe8cc, ground: 0x2c3a22, intensity: 0.6 },
    fog: new THREE.FogExp2(0x0e1a12, 0.012),
    update(state, dt, t) {
      const progress = state?.progress || [];
      const solved = Boolean(state?.solved);
      if (solved && !solvedPrev) {
        solvedPrev = true;
        setTimeout(() => playSfx('chime', { pos: [0, 1.4, -1.8] }), 150);
      } else if (!solved) {
        solvedPrev = false;
      }
      ROOM5_PLANTS.forEach((plant, idx) => {
        const entry = plants[plant.id];
        const active = solved || progress.includes(plant.id);
        const key = active ? 'on' : 'off';
        if (bloomLast[plant.id] !== key) {
          const had = bloomLast[plant.id] !== undefined;
          bloomLast[plant.id] = key;
          entry.glow.visible = active;
          entry.petalMat.emissiveIntensity = active ? 1.15 : 0.18;
          if (active && had) {
            entry.bloom.scale.setScalar(Math.max(0.4, entry.bloom.scale.x * 0.85));
            playSfx('magic', { pos: [-2.6 + idx * 1.3, 1.3, -1.9], freq: 520 + idx * 90 });
          }
        }
        const targetScale = active ? 1 : 0.52;
        const s = entry.bloom.scale.x + (targetScale - entry.bloom.scale.x) * Math.min(1, dt * 7);
        entry.bloom.scale.setScalar(s);
        if (active) {
          entry.glow.material.opacity = 0.68 + Math.sin(t * 2.6 + plant.name.length) * 0.16;
        }
      });
      growSpot.intensity = 46 + Math.sin(t * 1.7) * 3;
      pendA.userData.light.intensity = 34 + Math.sin(t * 5.1) * 1.2;
      pendB.userData.light.intensity = 34 + Math.sin(t * 4.7 + 1.2) * 1.2;
      vines.forEach((v, i) => {
        v.rotation.z = Math.sin(t * 0.8 + i * 1.3) * 0.045;
      });
    },
  };
}
