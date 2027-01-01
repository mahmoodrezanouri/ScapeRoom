// اتاق ۱۱ — سیاه‌چال: دروازهٔ آهنی، چهار چرخ‌دندهٔ درهم‌قفل و مشعل‌ها
import * as THREE from 'three';
import {
  makeStoneShell,
  makeTorch,
  stdMat,
  metalMat,
  mesh,
  blobShadow,
} from '../props.js';
import { stoneTexture, panelWoodTexture } from '../textures.js';
import { ROOM11_GEARS, ROOM11_CLUES } from '../../../shared/content.js';
import { makeClueBoard, textPlane, halo } from './kit.js';
import { playSfx } from '../../lib/sound.js';

const ROOM = { w: 9, d: 8, h: 4.7 };
const GEAR_START = [true, false, true, false];

function makeGear(radius) {
  const g = new THREE.Group();
  const mat = stdMat({ color: 0x4a4a52, roughness: 0.5, metalness: 0.75, emissive: 0xff9a30, emissiveIntensity: 0.04 });
  const ring = mesh(new THREE.TorusGeometry(radius, radius * 0.16, 12, 30), mat);
  g.add(ring);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const tooth = mesh(new THREE.BoxGeometry(radius * 0.34, radius * 0.26, 0.12), mat);
    tooth.position.set(Math.cos(a) * radius * 1.12, Math.sin(a) * radius * 1.12, 0);
    tooth.rotation.z = a;
    g.add(tooth);
  }
  for (let i = 0; i < 4; i += 1) {
    const spoke = mesh(new THREE.BoxGeometry(radius * 0.16, radius * 1.62, 0.09), mat);
    spoke.rotation.z = (i / 4) * Math.PI;
    g.add(spoke);
  }
  const hub = mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.18, 16), mat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return { group: g, mat };
}

export function buildRoom11() {
  const shell = makeStoneShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── دروازهٔ آهنی روی دیوار پشتی ── */
  const zBack = -ROOM.d / 2;
  const archMat = stdMat({ map: stoneTexture([0.7, 1.6]), color: 0x8a8892, roughness: 0.9 });
  for (const x of [-1.45, 1.45]) {
    const pillar = mesh(new THREE.BoxGeometry(0.5, 3.1, 0.6), archMat);
    pillar.position.set(x, 1.55, zBack + 0.4);
    group.add(pillar);
    colliders.push({ min: { x: x - 0.3, z: zBack }, max: { x: x + 0.3, z: zBack + 0.72 } });
  }
  const lintel = mesh(new THREE.BoxGeometry(3.5, 0.5, 0.66), archMat);
  lintel.position.set(0, 3.2, zBack + 0.4);
  group.add(lintel);

  const gate = new THREE.Group();
  const ironMat = metalMat({ color: 0x33343c, roughness: 0.48, metalness: 0.85 });
  for (let i = 0; i < 7; i += 1) {
    const x = -1.02 + i * 0.34;
    const bar = mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 10), ironMat);
    bar.position.set(x, 1.35, 0);
    gate.add(bar);
    const tip = mesh(new THREE.ConeGeometry(0.08, 0.2, 8), ironMat);
    tip.position.set(x, 2.8, 0);
    gate.add(tip);
  }
  for (const y of [0.55, 1.45, 2.35]) {
    const band = mesh(new THREE.BoxGeometry(2.35, 0.13, 0.09), ironMat);
    band.position.set(0, y, 0.02);
    gate.add(band);
  }
  gate.position.set(0, 0, zBack + 0.36);
  group.add(gate);
  colliders.push({ min: { x: -1.22, z: zBack }, max: { x: 1.22, z: zBack + 0.62 } });

  /* ── چرخ‌دنده‌ها روی دیوار بالای دروازه ── */
  const gearPanel = mesh(new THREE.BoxGeometry(4.3, 1.3, 0.08), stdMat({ color: 0x1e2028, roughness: 0.6, metalness: 0.5 }));
  gearPanel.position.set(0, 3.95, zBack + 0.16);
  group.add(gearPanel);

  const gears = [];
  const gearGeoX = [-1.65, -0.55, 0.55, 1.65];
  ROOM11_GEARS.forEach((meta, i) => {
    const built = makeGear(0.4);
    built.group.position.set(gearGeoX[i], 3.95, zBack + 0.32);
    built.group.rotation.z = i * 0.3;
    group.add(built.group);

    const glow = halo('255,170,80');
    glow.scale.set(1.45, 1.45, 1);
    glow.position.z = -0.05;
    built.group.add(glow);

    const tag = textPlane(`${meta.icon} ${meta.name}`, {
      w: 0.92,
      h: 0.18,
      size: 42,
      fg: '#ffe0b0',
      bg: 'rgba(18,14,12,0.86)',
    });
    tag.position.set(0, -0.72, 0.06);
    built.group.add(tag);

    gears.push({ group: built.group, mat: built.mat, glow, dir: i % 2 === 0 ? 1 : -1, on: null });
    hotspots.push({
      id: `gear-${i}`,
      object: built.group,
      label: `چرخ‌دندهٔ ${meta.name} ${meta.icon}`,
      type: 'gear',
      payload: i,
    });
  });

  const gearSpot = new THREE.SpotLight(0xffb066, 40, 10, 0.8, 0.72, 2);
  gearSpot.position.set(0, 3.6, 0.4);
  gearSpot.target.position.set(0, 3.95, zBack);
  group.add(gearSpot);
  group.add(gearSpot.target);

  /* ── مشعل‌ها ── */
  const torchSpots = [
    [-ROOM.w / 2 + 0.42, 2.15, -1.7],
    [ROOM.w / 2 - 0.42, 2.15, -1.7],
    [-ROOM.w / 2 + 0.42, 2.15, 1.5],
    [ROOM.w / 2 - 0.42, 2.15, 1.5],
  ];
  const torches = [];
  for (const [x, y, z] of torchSpots) {
    const torch = makeTorch();
    torch.position.set(x, y, z);
    torch.userData.light.distance = 13;
    torch.userData.light.intensity = 40;
    group.add(torch);
    lights.push(torch.userData.light);
    torches.push(torch);
  }

  /* ── نور سرد پشت دروازه ── */
  const gateLight = new THREE.PointLight(0x6f9cff, 16, 8, 2);
  gateLight.position.set(0, 1.5, zBack + 1.4);
  group.add(gateLight);

  /* ── کتیبهٔ سیاه‌چال روی دیوار غربی ── */
  const board = makeClueBoard(ROOM11_CLUES, {
    title: 'کتیبهٔ سیاه‌چال',
    w: 1.24,
    h: 0.9,
    frame: '#3a3a42',
    seed: 111,
  });
  board.position.set(-ROOM.w / 2 + 0.1, 2.0, 0.35);
  board.rotation.y = Math.PI / 2;
  group.add(board);
  hotspots.push({ id: 'dungeon-board', object: board, label: 'خواندن کتیبهٔ سیاه‌چال 📜', type: 'clue' });

  /* ── زنجیرها، بشکه‌ها و جعبه‌ها ── */
  const chainMat = metalMat({ color: 0x4a4c55, roughness: 0.55, metalness: 0.8 });
  const chains = [];
  for (const [x, z, len] of [
    [-2.6, -2.7, 0.9],
    [2.6, -2.7, 1.1],
    [3.1, 0.9, 0.7],
  ]) {
    const chain = new THREE.Group();
    for (let i = 0; i < 6; i += 1) {
      const link = mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 14), chainMat);
      link.position.y = -i * (len / 5.4) - 0.08;
      link.rotation.y = (i % 2) * (Math.PI / 2);
      chain.add(link);
    }
    chain.position.set(x, ROOM.h - 0.25, z);
    group.add(chain);
    chains.push({ chain, phase: x + z });
  }

  const crateMat = stdMat({ map: panelWoodTexture([1, 1]), color: 0x7a5a36, roughness: 0.68 });
  const crateSpots = [
    [-3.3, 0.42, 2.4, 0.84, 0.2],
    [3.35, 0.4, 2.3, 0.8, -0.15],
    [3.35, 1.12, 2.3, 0.62, 0.25],
  ];
  for (const [x, y, z, s, ry] of crateSpots) {
    const crate = mesh(new THREE.BoxGeometry(s, s, s), crateMat);
    crate.position.set(x, y, z);
    crate.rotation.y = ry;
    group.add(crate);
  }
  colliders.push({ min: { x: -3.8, z: 1.9 }, max: { x: -2.8, z: 2.9 } });
  colliders.push({ min: { x: 2.85, z: 1.8 }, max: { x: 3.85, z: 2.8 } });

  const barrel = mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.92, 16), crateMat);
  barrel.position.set(-3.3, 0.46, -2.5);
  group.add(barrel);
  for (const y of [0.25, 0.68]) {
    const hoop = mesh(new THREE.TorusGeometry(0.38, 0.028, 8, 22), chainMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(-3.3, y, -2.5);
    group.add(hoop);
  }
  colliders.push({ min: { x: -3.72, z: -2.92 }, max: { x: -2.88, z: -2.08 } });

  const floorShadow = blobShadow(1.4);
  floorShadow.position.set(0, 0.014, 2.2);
  group.add(floorShadow);

  const lastGear = [];
  let allOnPrev = false;

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 3.0], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.38, color: 0x7c869a },
    hemi: { sky: 0x6c7c9c, ground: 0x2c1c16, intensity: 0.46 },
    fog: new THREE.FogExp2(0x0c0e14, 0.014),
    update(state, dt, t) {
      const arr = state?.gears || GEAR_START;
      const allOn = arr.every(Boolean);
      if (allOn && !allOnPrev) {
        playSfx('gate', { pos: [0, 2.4, -ROOM.d / 2 + 0.7], life: 4 });
        setTimeout(() => playSfx('chime', { pos: [0, 1.6, -ROOM.d / 2 + 1] }), 1100);
      }
      allOnPrev = allOn;
      gears.forEach((gear, i) => {
        const on = Boolean(arr[i]);
        if (lastGear[i] !== on) {
          const had = lastGear[i] !== undefined;
          lastGear[i] = on;
          gear.mat.color.set(on ? 0xc89a44 : 0x4a4a52);
          gear.mat.emissiveIntensity = on ? 0.7 : 0.04;
          gear.glow.visible = on;
          if (had) playSfx('gear', { pos: [gearGeoX[i], 3.95, -ROOM.d / 2 + 0.45] });
        }
        if (on) {
          gear.group.rotation.z += gear.dir * dt * 1.15;
          gear.glow.material.opacity = 0.5 + Math.sin(t * 3.4 + i) * 0.12;
        }
      });
      const targetY = allOn ? -2.95 : 0;
      gate.position.y += (targetY - gate.position.y) * Math.min(1, dt * 1.4);
      torches.forEach((torch, i) => {
        const flick = Math.sin(t * 11 + i * 1.9) * 4 + Math.sin(t * 4.3 + i) * 2.4;
        torch.userData.light.intensity = 40 + flick;
        torch.userData.flame.scale.setScalar(0.9 + Math.sin(t * 12 + i) * 0.16);
        if (torch.userData.halo) torch.userData.halo.material.opacity = 0.46 + Math.sin(t * 9 + i * 2) * 0.1;
      });
      gateLight.intensity = 16 + Math.sin(t * 1.5) * 2;
      gearSpot.intensity = 40 + Math.sin(t * 2.1) * 2.5;
      chains.forEach(({ chain, phase }, i) => {
        chain.rotation.z = Math.sin(t * 0.8 + i * 1.4 + phase) * 0.06;
        chain.rotation.x = Math.cos(t * 0.6 + i) * 0.04;
      });
    },
  };
}
