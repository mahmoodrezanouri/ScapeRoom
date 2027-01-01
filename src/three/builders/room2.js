// اتاق ۲ — کتابخانه: قفسه‌های سه‌بعدی، پنل برق با کلیدهای اهرمی، یادداشت سنجاق‌شده
import * as THREE from 'three';
import {
  makeShell,
  makeChandelier,
  makeSconce,
  makeBookshelfWall,
  makeDesk,
  makeBankerLamp,
  makeLadder,
  makeDoor,
  makeFramedPainting,
  makeArmchair,
  makeGlobe,
  makeTableSmall,
  stdMat,
  metalMat,
  metalPanelMat,
  mesh,
} from '../props.js';
import {
  labelTexture,
  paperTexture,
  libraryWallTexture,
  libraryPaintingTexture,
  panelWoodTexture,
  rugTexture,
} from '../textures.js';
import { ROOM2_SWITCHES } from '../../../shared/content.js';

const ROOM = { w: 10, d: 7, h: 3.6 };

export function buildRoom2() {
  const shell = makeShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h, wall: libraryWallTexture(), wainscot: 0.95 });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];

  /* ── قفسه‌های کتاب سه‌بعدی ── */
  const shelfMatFrame = stdMat({ map: panelWoodTexture([1, 1]), color: 0x4a2f18, roughness: 0.6 });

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

  const shelfS = makeBookshelfWall(5.6, 3.0, 0.4);
  shelfS.group.position.set(-2.1, 0, ROOM.d / 2 - 0.24);
  shelfS.group.rotation.y = Math.PI;
  group.add(shelfS.group);
  colliders.push({ min: { x: -4.95, z: ROOM.d / 2 - 0.6 }, max: { x: 0.8, z: ROOM.d / 2 } });

  const shelfNL = makeBookshelfWall(3.2, 3.0, 0.4);
  shelfNL.group.position.set(-ROOM.w / 2 + 1.9, 0, -ROOM.d / 2 + 0.24);
  group.add(shelfNL.group);
  colliders.push({ min: { x: -ROOM.w / 2 + 0.2, z: -ROOM.d / 2 }, max: { x: -ROOM.w / 2 + 3.6, z: -ROOM.d / 2 + 0.5 } });

  const shelfNR = makeBookshelfWall(3.2, 3.0, 0.4);
  shelfNR.group.position.set(ROOM.w / 2 - 1.9, 0, -ROOM.d / 2 + 0.24);
  group.add(shelfNR.group);
  colliders.push({ min: { x: ROOM.w / 2 - 3.6, z: -ROOM.d / 2 }, max: { x: ROOM.w / 2 - 0.2, z: -ROOM.d / 2 + 0.5 } });

  /* ── تیرهای چوبی سقف ── */
  for (const z of [-2.1, 0, 2.1]) {
    const beam = mesh(new THREE.BoxGeometry(ROOM.w, 0.16, 0.22), shelfMatFrame);
    beam.position.set(0, ROOM.h - 0.08, z);
    group.add(beam);
  }
  const centerBeam = mesh(new THREE.BoxGeometry(0.2, 0.16, ROOM.d), shelfMatFrame);
  centerBeam.position.set(0, ROOM.h - 0.1, 0);
  group.add(centerBeam);

  /* ── درِ ورودی (از پشت، دکور) ── */
  const southDoor = makeDoor(1.3, 2.4);
  southDoor.position.set(2.2, 0, ROOM.d / 2 - 0.1);
  southDoor.rotation.y = Math.PI;
  group.add(southDoor);

  /* ── نردبان ── */
  const ladder = makeLadder();
  ladder.position.set(ROOM.w / 2 - 0.85, 0, -1.2);
  ladder.rotation.set(0, -0.1, 0.32);
  group.add(ladder);
  colliders.push({ min: { x: ROOM.w / 2 - 1.05, z: -1.6 }, max: { x: ROOM.w / 2 - 0.6, z: -0.7 } });

  /* ── فرش بزرگ کتابخانه ── */
  const rug = mesh(
    new THREE.PlaneGeometry(3.9, 2.75),
    stdMat({ map: rugTexture(), roughness: 0.96, metalness: 0 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.05, 0.016, 0.65);
  group.add(rug);

  /* ── دیوار شاخص شمالی با پنل چوبی ── */
  const accentPanel = mesh(
    new THREE.BoxGeometry(3.0, ROOM.h, 0.06),
    stdMat({ map: panelWoodTexture([2.4, 1.8]), color: 0xa87a4c, roughness: 0.55 })
  );
  accentPanel.position.set(0, ROOM.h / 2, -ROOM.d / 2 + 0.035);
  group.add(accentPanel);
  for (const x of [-1.48, 1.48]) {
    const pilaster = mesh(new THREE.BoxGeometry(0.1, ROOM.h, 0.14), shelfMatFrame);
    pilaster.position.set(x, ROOM.h / 2, -ROOM.d / 2 + 0.07);
    group.add(pilaster);
  }
  const topRail = mesh(new THREE.BoxGeometry(3.12, 0.14, 0.16), shelfMatFrame);
  topRail.position.set(0, ROOM.h - 0.07, -ROOM.d / 2 + 0.08);
  group.add(topRail);

  /* ── لوستر ── */
  const chandelier = makeChandelier();
  chandelier.position.set(0, ROOM.h - 0.82, 0.5);
  chandelier.scale.setScalar(1.12);
  chandelier.userData.light.distance = 13;
  group.add(chandelier);
  const chandLight = chandelier.userData.light;
  // زنجیر لوستر
  const chain = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), metalMat({ color: 0x8a6b2d, roughness: 0.4, metalness: 0.85 }));
  chain.position.set(0, ROOM.h - 0.42, 0.5);
  group.add(chain);

  /* ── میز مطالعه با چراغ سبز و اقلام ── */
  const desk = makeDesk();
  desk.position.set(-2.2, 0, 1.6);
  desk.rotation.y = 0.5;
  group.add(desk);
  colliders.push({ min: { x: -3.3, z: 0.9 }, max: { x: -1.1, z: 2.4 } });

  const banker = makeBankerLamp();
  banker.position.set(-2.0, 0.81, 1.5);
  banker.rotation.y = 0.4;
  banker.userData.light.color.set(0xffe2b0);
  banker.userData.light.distance = 4.6;
  group.add(banker);
  const bankerLight = banker.userData.light;

  const stack = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const b = mesh(new THREE.BoxGeometry(0.24, 0.045, 0.17), stdMat({ color: [0x6e2b1e, 0x274a33, 0x2c3a63, 0x5a4218][i], roughness: 0.8 }));
    b.position.set(i * 0.02, 0.024 + i * 0.047, i * 0.012);
    b.rotation.y = i * 0.35;
    stack.add(b);
  }
  stack.position.set(-2.55, 0.82, 1.75);
  group.add(stack);

  // کتاب باز روی میز
  const openBook = new THREE.Group();
  const cover = mesh(new THREE.BoxGeometry(0.42, 0.02, 0.3), stdMat({ color: 0x4a2418, roughness: 0.7 }));
  openBook.add(cover);
  for (const side of [-1, 1]) {
    const page = mesh(
      new THREE.BoxGeometry(0.19, 0.012, 0.27),
      stdMat({ map: paperTexture('', ['سطر اول…', 'سطر دوم…', 'سطر سوم…'], { w: 256, h: 340, seed: 5, titleSize: 18, lineSize: 16, lineHeight: 34 }), roughness: 0.9 })
    );
    page.position.set(side * 0.1, 0.018, 0);
    page.rotation.z = side * -0.06;
    openBook.add(page);
  }
  openBook.position.set(-1.85, 0.825, 1.72);
  openBook.rotation.y = 0.5;
  group.add(openBook);

  // دوات و قلم
  const inkwell = mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.07, 12), stdMat({ color: 0x1a2230, roughness: 0.3, metalness: 0.5 }));
  inkwell.position.set(-2.32, 0.855, 1.38);
  group.add(inkwell);
  const quill = mesh(new THREE.ConeGeometry(0.03, 0.26, 6), stdMat({ color: 0xefe6d0, roughness: 0.8 }));
  quill.position.set(-2.27, 0.98, 1.38);
  quill.rotation.z = -0.45;
  group.add(quill);

  /* ── گوشهٔ مطالعه: مبل چرمی + میز کوچک + کرهٔ جغرافیایی ── */
  const armchair = makeArmchair();
  armchair.position.set(-0.45, 0, 2.25);
  armchair.rotation.y = -1.93;
  group.add(armchair);
  colliders.push({ min: { x: -1.0, z: 1.75 }, max: { x: 0.1, z: 2.78 } });

  const sideTable = makeTableSmall();
  sideTable.position.set(0.5, 0, 2.4);
  group.add(sideTable);
  colliders.push({ min: { x: 0.2, z: 2.1 }, max: { x: 0.8, z: 2.7 } });
  const teaBooks = new THREE.Group();
  for (let i = 0; i < 2; i += 1) {
    const b = mesh(new THREE.BoxGeometry(0.22, 0.04, 0.16), stdMat({ color: [0x7a2a22, 0x24463a][i], roughness: 0.75 }));
    b.position.set(0, 0.02 + i * 0.042, 0);
    b.rotation.y = 0.3 - i * 0.5;
    teaBooks.add(b);
  }
  const cup = mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.075, 14), stdMat({ color: 0xd9c9a8, roughness: 0.4 }));
  cup.position.set(0.13, 0.04, 0.12);
  teaBooks.add(cup);
  const tea = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.01, 14), stdMat({ color: 0x5a2c12, roughness: 0.3 }));
  tea.position.set(0.13, 0.075, 0.12);
  teaBooks.add(tea);
  teaBooks.position.set(0.5, 0.645, 2.4);
  group.add(teaBooks);

  const globe = makeGlobe();
  globe.position.set(-1.05, 0, -1.25);
  globe.rotation.y = 0.9;
  group.add(globe);
  colliders.push({ min: { x: -1.42, z: -1.62 }, max: { x: -0.68, z: -0.88 } });

  /* ── پنل برق ── */
  const breaker = new THREE.Group();

  // قاب برنجی بیرونی برای برجسته‌شدن
  const brassFrame = mesh(new THREE.BoxGeometry(1.26, 1.44, 0.035), metalMat({ color: 0xb08a3a, roughness: 0.32, metalness: 0.88 }));
  brassFrame.position.z = -0.055;
  breaker.add(brassFrame);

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

  breaker.position.set(0, 1.48, -ROOM.d / 2 + 0.13);
  group.add(breaker);

  // نور گرم بالاى پنل برق
  const panelLight = new THREE.PointLight(0xffd8a0, 5.5, 3.4, 2);
  panelLight.position.set(0, 1.05, 0.42);
  breaker.add(panelLight);

  // چراغ‌های دیواری دو طرف پنل
  const sconceL = makeSconce();
  sconceL.position.set(-1.24, 2.12, -ROOM.d / 2 + 0.14);
  sconceL.userData.light.intensity = 9;
  sconceL.userData.light.distance = 5.5;
  group.add(sconceL);
  const sconceR = makeSconce();
  sconceR.position.set(1.24, 2.12, -ROOM.d / 2 + 0.14);
  sconceR.userData.light.intensity = 9;
  sconceR.userData.light.distance = 5.5;
  group.add(sconceR);

  // تابلو نقاشی بالای پنل
  const painting = makeFramedPainting(libraryPaintingTexture(), 1.0, 0.6);
  painting.position.set(0, 2.92, -ROOM.d / 2 + 0.1);
  group.add(painting);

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
  note.position.set(1.12, 1.56, -ROOM.d / 2 + 0.1);
  note.rotation.z = -0.04;
  group.add(note);
  hotspots.push({ id: 'note', object: note, label: 'خواندن یادداشت کنار پنل', type: 'note' });

  const lastSwitchState = {};
  const spinSphere = globe.userData.globe;

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.4], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.4, color: 0xffe0b8 },
    hemi: { sky: 0xffe4bc, ground: 0x3a2414, intensity: 0.45 },
    fog: new THREE.FogExp2(0x140f0a, 0.012),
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
      chandLight.intensity = 36 + Math.sin(t * 8.1) * 1.4 + Math.sin(t * 2.7) * 1.0;
      bankerLight.intensity = 13 + Math.sin(t * 6.2) * 1.1;
      panelLight.intensity = 5.5 + Math.sin(t * 3.1) * 0.4;
      sconceL.userData.light.intensity = 9 + Math.sin(t * 7.3) * 0.5;
      sconceR.userData.light.intensity = 9 + Math.sin(t * 6.7 + 2) * 0.5;
      if (spinSphere) spinSphere.rotation.y += dt * 0.22;
    },
  };
}
