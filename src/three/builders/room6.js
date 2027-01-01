// اتاق ۶ — آزمایشگاه کیمیاگری: دیگ سبز، پنج شیشهٔ رنگارنگ و دکمهٔ آزمایش
import * as THREE from 'three';
import {
  makeStoneShell,
  makePedestal,
  makeSconce,
  makeCandles,
  stdMat,
  metalMat,
  mesh,
  blobShadow,
} from '../props.js';
import { panelWoodTexture } from '../textures.js';
import { ROOM6_FLASKS, ROOM6_CLUES } from '../../../shared/content.js';
import { makeClueBoard, textPlane, halo } from './kit.js';
import { playSfx } from '../../lib/sound.js';

const ROOM = { w: 8, d: 7, h: 3.7 };

export function buildRoom6() {
  const shell = makeStoneShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── نورها ── */
  const cauldronLight = new THREE.PointLight(0x62ff9a, 18, 9, 2);
  cauldronLight.position.set(0, 1.35, 0.4);
  group.add(cauldronLight);
  lights.push(cauldronLight);

  const shelfSpot = new THREE.SpotLight(0xdcc8ff, 40, 11, 0.85, 0.72, 2);
  shelfSpot.position.set(0, ROOM.h - 0.35, -0.5);
  shelfSpot.target.position.set(0, 1.0, -2.15);
  group.add(shelfSpot);
  group.add(shelfSpot.target);

  const sconceL = makeSconce();
  sconceL.position.set(-ROOM.w / 2 + 0.14, 2.15, 0.7);
  sconceL.rotation.y = Math.PI / 2;
  sconceL.userData.light.intensity = 11;
  sconceL.userData.light.distance = 6;
  group.add(sconceL);
  const sconceR = makeSconce();
  sconceR.position.set(ROOM.w / 2 - 0.14, 2.15, 0.7);
  sconceR.rotation.y = -Math.PI / 2;
  sconceR.userData.light.intensity = 11;
  sconceR.userData.light.distance = 6;
  group.add(sconceR);

  /* ── میز شیشه‌ها ── */
  const woodMat = stdMat({ map: panelWoodTexture([2, 1]), color: 0x5a4030, roughness: 0.6 });
  const tableTop = mesh(new THREE.BoxGeometry(6.0, 0.1, 0.85), woodMat);
  tableTop.position.set(0, 0.82, -2.15);
  group.add(tableTop);
  for (const x of [-2.75, 2.75]) {
    for (const z of [-2.46, -1.84]) {
      const leg = mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), woodMat);
      leg.position.set(x, 0.4, z);
      group.add(leg);
    }
  }
  colliders.push({ min: { x: -3.05, z: -2.62 }, max: { x: 3.05, z: -1.68 } });

  /* ── پنج شیشه ── */
  const flaskObjs = {};
  ROOM6_FLASKS.forEach((flask, i) => {
    const x = -2.4 + i * 1.2;
    const g = new THREE.Group();
    g.position.set(x, 0.87, -2.15);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xcfe6ff,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const body = mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.38, 18, 1, true), glassMat);
    body.position.y = 0.19;
    g.add(body);
    const neck = mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.16, 14, 1, true), glassMat);
    neck.position.y = 0.46;
    g.add(neck);

    const color = new THREE.Color(flask.color);
    const liquidMat = stdMat({ color, emissive: color, emissiveIntensity: 0.18, roughness: 0.25, metalness: 0.05 });
    const liquid = mesh(new THREE.CylinderGeometry(0.135, 0.175, 0.26, 18), liquidMat);
    liquid.position.y = 0.14;
    g.add(liquid);

    const cork = mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.07, 10), stdMat({ color: 0x8a5a30, roughness: 0.85 }));
    cork.position.y = 0.57;
    g.add(cork);

    const glow = halo(
      `${Math.round(color.r * 255)},${Math.round(color.g * 255)},${Math.round(color.b * 255)}`,
      'rgba(255,255,255,0.8)'
    );
    glow.scale.set(0.62, 0.62, 1);
    glow.position.set(0, 0.2, 0.26);
    g.add(glow);

    const tag = textPlane(flask.name, { w: 0.4, h: 0.11, size: 42, fg: '#f2e6ff', bg: 'rgba(22,16,34,0.86)' });
    tag.position.set(0, 0.04, 0.215);
    g.add(tag);

    const shadow = blobShadow(0.24);
    shadow.position.y = -0.86;
    g.add(shadow);

    group.add(g);
    flaskObjs[flask.id] = { liquid, liquidMat, glow };
    hotspots.push({
      id: `flask-${flask.id}`,
      object: g,
      label: `شیشهٔ ${flask.name}`,
      type: 'flask',
      payload: flask.id,
    });
  });

  /* ── دیگ جادویی ── */
  const ironMat = metalMat({ color: 0x2c2c34, roughness: 0.5, metalness: 0.75 });
  const cauldron = new THREE.Group();
  cauldron.position.set(0, 0, 0.45);

  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const stone = mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), stdMat({ color: 0x5a5862, roughness: 0.9 }));
    stone.position.set(Math.cos(a) * 0.48, 0.11, Math.sin(a) * 0.48);
    stone.rotation.y = a;
    cauldron.add(stone);
  }
  const pot = mesh(new THREE.CylinderGeometry(0.54, 0.38, 0.52, 24), ironMat);
  pot.position.y = 0.48;
  cauldron.add(pot);
  const rim = mesh(new THREE.TorusGeometry(0.53, 0.055, 12, 32), ironMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.75;
  cauldron.add(rim);
  for (const side of [-1, 1]) {
    const handle = mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 16, Math.PI), ironMat);
    handle.position.set(side * 0.55, 0.58, 0);
    handle.rotation.z = side * Math.PI * 0.5;
    cauldron.add(handle);
  }
  const liquidMat = new THREE.MeshBasicMaterial({ color: 0x4dff8a });
  const liquid = mesh(new THREE.CircleGeometry(0.49, 28), liquidMat);
  liquid.rotation.x = -Math.PI / 2;
  liquid.position.y = 0.78;
  cauldron.add(liquid);
  const liquidHalo = halo('90,255,150');
  liquidHalo.scale.set(1.6, 1.6, 1);
  liquidHalo.rotation.x = -Math.PI / 2;
  liquidHalo.position.y = 0.84;
  liquidHalo.visible = true;
  cauldron.add(liquidHalo);

  const bubbles = [];
  for (let i = 0; i < 6; i += 1) {
    const b = mesh(new THREE.SphereGeometry(0.045, 8, 8), stdMat({ color: 0x9dffc0, emissive: 0x4dff8a, emissiveIntensity: 1.4, roughness: 0.3 }));
    const a = (i / 6) * Math.PI * 2;
    b.position.set(Math.cos(a) * 0.26, 0.8, Math.sin(a) * 0.26);
    cauldron.add(b);
    bubbles.push({ mesh: b, offset: i / 6 });
  }
  const cauldronShadow = blobShadow(0.8);
  cauldronShadow.position.y = 0.014;
  cauldron.add(cauldronShadow);
  group.add(cauldron);
  colliders.push({ min: { x: -0.62, z: -0.17 }, max: { x: 0.62, z: 1.07 } });

  /* ── دکمهٔ آزمایش (سکو + گوی سرخ) ── */
  const testGroup = new THREE.Group();
  testGroup.position.set(2.75, 0, 0.95);
  const pedestal = makePedestal();
  testGroup.add(pedestal);
  const orbMat = stdMat({ color: 0xd83a3a, emissive: 0xff3a3a, emissiveIntensity: 0.7, roughness: 0.25 });
  const orb = mesh(new THREE.SphereGeometry(0.17, 20, 16), orbMat);
  orb.position.y = 1.26;
  testGroup.add(orb);
  const orbHalo = halo('255,90,90');
  orbHalo.scale.set(0.75, 0.75, 1);
  orbHalo.position.set(0, 1.26, 0.18);
  orbHalo.visible = true;
  testGroup.add(orbHalo);
  const testLabel = textPlane('آزمایش', { w: 0.5, h: 0.13, size: 46, fg: '#ffd0d0', bg: 'rgba(30,10,10,0.8)' });
  testLabel.position.set(0, 1.62, 0);
  testGroup.add(testLabel);
  group.add(testGroup);
  colliders.push({ min: { x: 2.4, z: 0.6 }, max: { x: 3.1, z: 1.3 } });
  hotspots.push({
    id: 'cauldron-test',
    object: testGroup,
    label: 'فشار دادن دکمهٔ آزمایش ⚗️',
    type: 'test',
  });

  /* ── طومار دستور روی دیوار غربی ── */
  const board = makeClueBoard(ROOM6_CLUES, {
    title: 'دستور معجون جاودانگی',
    w: 1.25,
    h: 0.92,
    frame: '#3d3348',
    seed: 61,
  });
  board.position.set(-ROOM.w / 2 + 0.1, 2.05, 0.45);
  board.rotation.y = Math.PI / 2;
  group.add(board);
  hotspots.push({ id: 'potion-board', object: board, label: 'خواندن دستور معجون 📜', type: 'clue' });

  /* ── تزئینات: شمع‌ها، قفسهٔ شیشه‌ها، بشکه ── */
  const candles = makeCandles(5);
  candles.position.set(-3.15, 0.86, -1.72);
  group.add(candles);
  const candles2 = makeCandles(4);
  candles2.position.set(3.15, 0.86, -1.72);
  group.add(candles2);

  const shelf = mesh(new THREE.BoxGeometry(0.28, 0.06, 1.9), woodMat);
  shelf.position.set(ROOM.w / 2 - 0.2, 1.62, -0.6);
  group.add(shelf);
  for (let i = 0; i < 5; i += 1) {
    const col = [0x9a4bd8, 0x3ab7d8, 0xd8a63a, 0x4bd88a, 0xd84b6a][i];
    const jar = mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.24, 12), stdMat({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.3 }));
    jar.position.set(ROOM.w / 2 - 0.2, 1.77, -1.42 + i * 0.36);
    group.add(jar);
  }

  const barrel = mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.86, 16), woodMat);
  barrel.position.set(-3.2, 0.43, 2.35);
  group.add(barrel);
  const barrelHoop = mesh(new THREE.TorusGeometry(0.36, 0.025, 8, 20), metalMat({ color: 0x4a4a52, roughness: 0.5 }));
  barrelHoop.rotation.x = Math.PI / 2;
  barrelHoop.position.set(-3.2, 0.68, 2.35);
  group.add(barrelHoop);
  colliders.push({ min: { x: -3.6, z: 1.95 }, max: { x: -2.8, z: 2.75 } });

  const lastState = {};
  let solvedPrev = false;

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.6], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.44, color: 0x8d82c4 },
    hemi: { sky: 0x9c90e0, ground: 0x2e2238, intensity: 0.56 },
    fog: new THREE.FogExp2(0x0d0a18, 0.013),
    update(state, dt, t) {
      const flasks = state?.flasks || {};
      const solved = Boolean(state?.solved);
      if (solved && !solvedPrev) {
        solvedPrev = true;
        setTimeout(() => playSfx('chime', { pos: [0, 1.3, -1.3] }), 120);
      } else if (!solved) {
        solvedPrev = false;
      }
      for (const flask of ROOM6_FLASKS) {
        const entry = flaskObjs[flask.id];
        const on = solved || Boolean(flasks[flask.id]);
        const key = on ? 'on' : 'off';
        if (lastState[flask.id] !== key) {
          const had = lastState[flask.id] !== undefined;
          lastState[flask.id] = key;
          entry.glow.visible = on;
          entry.liquidMat.emissiveIntensity = on ? 1.9 : 0.18;
          entry.liquid.scale.y = on ? 1.25 : 1;
          entry.liquid.position.y = on ? 0.17 : 0.14;
          if (on && had) playSfx('pour', { pos: [0, 1.2, -1.2] });
        }
        if (on) entry.glow.material.opacity = 0.7 + Math.sin(t * 3 + flask.name.length) * 0.14;
      }
      liquidMat.color.setHSL(0.37 + Math.sin(t * 0.8) * 0.02, 0.9, 0.55);
      liquidHalo.material.opacity = 0.55 + Math.sin(t * 1.9) * 0.12;
      cauldronLight.intensity = 18 + Math.sin(t * 2.4) * 2.4;
      for (const b of bubbles) {
        const phase = (t * 0.32 + b.offset) % 1;
        b.mesh.position.y = 0.79 + phase * 0.26;
        const s = 1 - phase * 0.65;
        b.mesh.scale.setScalar(s);
        b.mesh.visible = phase < 0.92;
      }
      orbMat.emissiveIntensity = 0.65 + Math.sin(t * 3.2) * 0.25;
      orbHalo.material.opacity = 0.55 + Math.sin(t * 3.2) * 0.12;
      shelfSpot.intensity = 40 + Math.sin(t * 1.5) * 2;
      sconceL.userData.light.intensity = 11 + Math.sin(t * 6.4) * 0.7;
      sconceR.userData.light.intensity = 11 + Math.sin(t * 6.9 + 1) * 0.7;
    },
  };
}
