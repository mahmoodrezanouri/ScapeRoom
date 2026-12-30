// اتاق ۲ — کتابخانه: پنل برق با کلیدهای اهرمی، یادداشت سنجاق‌شده
import * as THREE from 'three';
import { faDigits } from '../../lib/format.js';
import {
  makeShell,
  makeChandelier,
  makeBookshelfWall,
  makeDesk,
  makeBankerLamp,
  makeLadder,
  makeDoor,
  stdMat,
  metalMat,
  metalPanelMat,
  mesh,
} from '../props.js';
import {
  canvasTexture,
  labelTexture,
  paperTexture,
  roundRectPath,
  booksTexture,
} from '../textures.js';
import { ROOM2_SWITCHES } from '../../../shared/content.js';

const ROOM = { w: 10, d: 7, h: 3.6 };

export function buildRoom2() {
  const shell = makeShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── قفسه‌های کتاب ── */
  const shelfE = makeBookshelfWall(ROOM.d - 0.4, 3.0, 0.4);
  shelfE.group.position.set(ROOM.w / 2 - 0.28, 0, 0);
  shelfE.group.rotation.y = -Math.PI / 2;
  group.add(shelfE.group);
  colliders.push({ min: { x: ROOM.w / 2 - 0.7, z: -ROOM.d / 2 }, max: { x: ROOM.w / 2 - 0.05, z: ROOM.d / 2 } });

  const shelfW = makeBookshelfWall(ROOM.d - 0.4, 3.0, 0.4);
  shelfW.group.position.set(-ROOM.w / 2 + 0.28, 0, 0);
  shelfW.group.rotation.y = Math.PI / 2;
  group.add(shelfW.group);
  colliders.push({ min: { x: -ROOM.w / 2, z: -ROOM.d / 2 }, max: { x: -ROOM.w / 2 + 0.65, z: ROOM.d / 2 } });

  const shelfS = makeBookshelfWall(ROOM.w - 2.2, 3.0, 0.4);
  shelfS.group.position.set(-1.1, 0, ROOM.d / 2 - 0.24);
  group.add(shelfS.group);
  colliders.push({ min: { x: -ROOM.w / 2 + 0.6, z: ROOM.d / 2 - 0.6 }, max: { x: ROOM.w / 2 - 0.6, z: ROOM.d / 2 } });

  const shelfNL = makeBookshelfWall(3.2, 3.0, 0.4);
  shelfNL.group.position.set(-ROOM.w / 2 + 1.9, 0, -ROOM.d / 2 + 0.24);
  group.add(shelfNL.group);
  colliders.push({ min: { x: -ROOM.w / 2 + 0.2, z: -ROOM.d / 2 }, max: { x: -ROOM.w / 2 + 3.6, z: -ROOM.d / 2 + 0.5 } });

  const shelfNR = makeBookshelfWall(3.2, 3.0, 0.4);
  shelfNR.group.position.set(ROOM.w / 2 - 1.9, 0, -ROOM.d / 2 + 0.24);
  group.add(shelfNR.group);
  colliders.push({ min: { x: ROOM.w / 2 - 3.6, z: -ROOM.d / 2 }, max: { x: ROOM.w / 2 - 0.2, z: -ROOM.d / 2 + 0.5 } });

  /* ── درِ ورودی (از پشت، دکور) ── */
  const southDoor = makeDoor(1.3, 2.4);
  southDoor.position.set(2.2, 0, ROOM.d / 2 - 0.1);
  southDoor.rotation.y = Math.PI;
  group.add(southDoor);

  /* ── نردبان ── */
  const ladder = makeLadder();
  ladder.position.set(ROOM.w / 2 - 0.75, 0, -1.2);
  ladder.rotation.set(0, -0.1, 0.32);
  group.add(ladder);
  colliders.push({ min: { x: ROOM.w / 2 - 1.0, z: -1.6 }, max: { x: ROOM.w / 2 - 0.5, z: -0.7 } });

  /* ── لوستر ── */
  const chandelier = makeChandelier();
  chandelier.position.set(0, ROOM.h - 0.8, 0.4);
  chandelier.scale.setScalar(0.9);
  group.add(chandelier);
  lights.push(chandelier.userData.light);

  /* ── میز مطالعه ── */
  const desk = makeDesk();
  desk.position.set(-2.2, 0, 1.6);
  desk.rotation.y = 0.5;
  group.add(desk);
  colliders.push({ min: { x: -3.3, z: 0.9 }, max: { x: -1.1, z: 2.4 } });

  const banker = makeBankerLamp();
  banker.position.set(-2.0, 0.81, 1.5);
  banker.rotation.y = 0.4;
  group.add(banker);
  lights.push(banker.userData.light);

  const stack = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const b = mesh(new THREE.BoxGeometry(0.24, 0.045, 0.17), stdMat({ color: [0x6e2b1e, 0x274a33, 0x2c3a63, 0x5a4218][i], roughness: 0.8 }));
    b.position.set(i * 0.02, 0.024 + i * 0.047, i * 0.012);
    b.rotation.y = i * 0.35;
    stack.add(b);
  }
  stack.position.set(-2.55, 0.82, 1.75);
  group.add(stack);

  /* ── پنل برق ── */
  const breaker = new THREE.Group();
  const plate = mesh(new THREE.BoxGeometry(1.06, 1.24, 0.09), metalPanelMat());
  breaker.add(plate);
  const frame = mesh(new THREE.BoxGeometry(1.14, 1.32, 0.06), stdMat({ color: 0x101318, roughness: 0.55, metalness: 0.7 }));
  frame.position.z = -0.03;
  breaker.add(frame);
  for (const [x, y] of [[-0.48, 0.55], [0.48, 0.55], [-0.48, -0.55], [0.48, -0.55]]) {
    const screw = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10), metalMat({ color: 0x9a9aa2, roughness: 0.3, metalness: 0.95 }));
    screw.rotation.x = Math.PI / 2;
    screw.position.set(x, y, 0.05);
    breaker.add(screw);
  }

  const titlePlate = mesh(
    new THREE.PlaneGeometry(0.7, 0.16),
    new THREE.MeshBasicMaterial({ map: labelTexture('⚡ پنل برق کتابخانه', { w: 512, h: 118, bg: 'rgba(14,16,20,0.9)', fg: '#ffd98a', size: 52 }) })
  );
  titlePlate.position.set(0, 0.5, 0.05);
  breaker.add(titlePlate);

  const levers = {};
  ROOM2_SWITCHES.forEach((sw, i) => {
    const mod = new THREE.Group();
    const base = mesh(new THREE.BoxGeometry(0.2, 0.34, 0.03), stdMat({ color: 0x1b1e24, roughness: 0.5, metalness: 0.6 }));
    mod.add(base);
    const led = mesh(new THREE.SphereGeometry(0.016, 10, 10), new THREE.MeshBasicMaterial({ color: sw.color }));
    led.position.set(0.075, 0.13, 0.02);
    mod.add(led);
    const slot = mesh(new THREE.BoxGeometry(0.07, 0.2, 0.02), stdMat({ color: 0x0a0c10, roughness: 0.4 }));
    slot.position.set(-0.045, 0, 0.015);
    mod.add(slot);
    const pivot = new THREE.Group();
    pivot.position.set(-0.045, 0, 0.025);
    const lever = mesh(new THREE.BoxGeometry(0.045, 0.17, 0.035), stdMat({ color: sw.color, roughness: 0.35, metalness: 0.4, emissive: sw.color, emissiveIntensity: 0.12 }));
    lever.position.y = 0.075;
    pivot.add(lever);
    const tip = mesh(new THREE.SphereGeometry(0.03, 10, 10), stdMat({ color: sw.color, roughness: 0.3, emissive: sw.color, emissiveIntensity: 0.35 }));
    tip.position.y = 0.16;
    pivot.add(tip);
    mod.add(pivot);
    const nameLabel = mesh(
      new THREE.PlaneGeometry(0.19, 0.075),
      new THREE.MeshBasicMaterial({ map: labelTexture(`کلید ${sw.name}`, { w: 256, h: 96, bg: 'rgba(10,12,16,0.9)', fg: '#e8e2d0', size: 42 }) })
    );
    nameLabel.position.set(0.01, -0.2, 0.02);
    mod.add(nameLabel);
    mod.position.set(-0.36 + (i % 2) * 0.72, 0.12 - Math.floor(i / 2) * 0.42, 0.06);
    breaker.add(mod);
    levers[sw.id] = { pivot, led, mod };
    hotspots.push({
      id: `lever-${sw.id}`,
      object: mod,
      label: `کلید ${sw.name}`,
      type: 'lever',
      payload: sw.id,
    });
  });

  const testBtn = mesh(
    new THREE.BoxGeometry(0.5, 0.14, 0.05),
    stdMat({
      map: labelTexture('آزمایش ترکیب 🔓', { w: 512, h: 140, bg: 'rgba(42,30,10,0.95)', fg: '#ffd171', size: 56 }),
      roughness: 0.4,
      metalness: 0.3,
    })
  );
  testBtn.position.set(0, -0.5, 0.06);
  breaker.add(testBtn);
  hotspots.push({ id: 'test', object: testBtn, label: 'آزمایش ترکیب و باز کردن قفسه 🔓', type: 'test' });

  breaker.position.set(0, 1.45, -ROOM.d / 2 + 0.1);
  group.add(breaker);

  /* ── یادداشت سنجاق‌شده کنار پنل ── */
  const note = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({
    map: paperTexture(
      'یادداشت',
      [
        'دقیقاً دو کلید روشن باشند.',
        'قرمز و آبی: یکی روشن، یکی خاموش.',
        'سبز روشن؟ زرد هم روشن.',
        'زرد و قرمز با هم روشن نباشند.',
      ],
      { w: 384, h: 470, seed: 12, titleSize: 34, lineSize: 21 }
    ),
    roughness: 0.9,
  });
  const paper = mesh(new THREE.BoxGeometry(0.44, 0.54, 0.012), paperMat);
  note.add(paper);
  const pin = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 10), metalMat({ color: 0xc03a2a, roughness: 0.3, metalness: 0.8 }));
  pin.rotation.x = Math.PI / 2;
  pin.position.set(0, 0.24, 0.02);
  note.add(pin);
  note.position.set(1.35, 1.6, -ROOM.d / 2 + 0.09);
  note.rotation.z = -0.04;
  group.add(note);
  hotspots.push({ id: 'note', object: note, label: 'خواندن یادداشت کنار پنل', type: 'note' });

  /* ── قفسهٔ وسطی که جابه‌جا می‌شود (دکور شمال، بین دو قفسه) ── */
  const movingShelf = makeBookshelfWall(2.6, 2.6, 0.32);
  movingShelf.group.position.set(0, 0, -ROOM.d / 2 + 0.2);
  group.add(movingShelf.group);
  colliders.push({ min: { x: -1.4, z: -ROOM.d / 2 }, max: { x: 1.4, z: -ROOM.d / 2 + 0.5 } });

  const lastSwitchState = {};

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.4], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.3, color: 0x9a8a6e },
    hemi: { sky: 0x6a5c4e, ground: 0x2a2012, intensity: 0.42 },
    fog: new THREE.FogExp2(0x0c0a08, 0.02),
    update(state, dt, t) {
      const sw = state?.switches || {};
      for (const id of Object.keys(levers)) {
        const on = Boolean(sw[id]);
        if (lastSwitchState[id] !== on) {
          lastSwitchState[id] = on;
          levers[id].pivot.rotation.x = on ? 0.85 : -0.85;
          levers[id].led.material.color.set(on ? 0xfff6c0 : 0x22262e);
        }
      }
      chandelier.userData.light.intensity = 24 + Math.sin(t * 8.1) * 1.4 + Math.sin(t * 2.7) * 1;
      banker.userData.light.intensity = 5 + Math.sin(t * 6.2) * 0.4;
    },
  };
}
