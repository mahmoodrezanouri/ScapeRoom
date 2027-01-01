// اتاق ۷ — کارگاه ساعت‌سازی: سه ساعت دیواری، اهرم آزمایش، دفترچهٔ ساعت‌ساز
import * as THREE from 'three';
import { faDigits } from '../../lib/format.js';
import {
  makeShell,
  makeChandelier,
  makeDesk,
  makeBankerLamp,
  makeWallClock,
  makeSconce,
  stdMat,
  metalMat,
  mesh,
  blobShadow,
} from '../props.js';
import {
  canvasTexture,
  dynamicCanvas,
  wallpaperTexture,
  woodFloorTexture,
  ceilingTexture,
  panelWoodTexture,
  rugTexture,
  roundRectPath,
} from '../textures.js';
import { ROOM7_CLOCKS, ROOM7_CLUES } from '../../../shared/content.js';
import { makeClueBoard, textPlane, halo } from './kit.js';
import { attachModel } from '../models.js';
import { playSfx } from '../../lib/sound.js';

const ROOM = { w: 8.6, d: 7, h: 3.7 };
const DIAL_COLORS = ['255,200,110', '190,214,255', '214,180,255'];

function clockFaceTex() {
  return canvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
      bg.addColorStop(0, '#f6ead0');
      bg.addColorStop(1, '#c9b383');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2 - 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2a14';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2 - 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const big = i % 3 === 0;
        ctx.strokeStyle = '#2c1e0c';
        ctx.lineWidth = big ? 8 : 4;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(a) * (w / 2 - 38), h / 2 + Math.sin(a) * (w / 2 - 38));
        ctx.lineTo(w / 2 + Math.cos(a) * (w / 2 - (big ? 68 : 56)), h / 2 + Math.sin(a) * (w / 2 - (big ? 68 : 56)));
        ctx.stroke();
        const num = i === 0 ? 12 : i;
        ctx.fillStyle = '#2c1e0c';
        ctx.font = `${big ? 900 : 700} ${big ? 46 : 36}px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif`;
        ctx.fillText(faDigits(num), w / 2 + Math.cos(a) * (w / 2 - 108), h / 2 + Math.sin(a) * (w / 2 - 108));
      }
      ctx.fillStyle = '#6a4a22';
      ctx.font = '600 26px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('کارگاه ساعت‌سازی', w / 2, h / 2 + 82);
    },
    { wrap: false }
  );
}

function makeGearDecor(radius, color = 0xa08040) {
  const g = new THREE.Group();
  const mat = metalMat({ color, roughness: 0.45, metalness: 0.75 });
  const ring = mesh(new THREE.TorusGeometry(radius, radius * 0.16, 10, 26), mat);
  g.add(ring);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const tooth = mesh(new THREE.BoxGeometry(radius * 0.28, radius * 0.22, 0.06), mat);
    tooth.position.set(Math.cos(a) * radius * 1.12, Math.sin(a) * radius * 1.12, 0);
    tooth.rotation.z = a;
    g.add(tooth);
  }
  for (let i = 0; i < 4; i += 1) {
    const spoke = mesh(new THREE.BoxGeometry(radius * 0.16, radius * 1.5, 0.05), mat);
    spoke.rotation.z = (i / 4) * Math.PI;
    g.add(spoke);
  }
  const hub = mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, 0.1, 14), mat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

export function buildRoom7() {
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

  /* ── پنل چوبی دیوار پشتی ── */
  const panelMat = stdMat({ map: panelWoodTexture([3, 1.2]), color: 0x9a7448, roughness: 0.55 });
  const backPanel = mesh(new THREE.BoxGeometry(7.9, ROOM.h - 0.15, 0.07), panelMat);
  backPanel.position.set(0, ROOM.h / 2, -ROOM.d / 2 + 0.04);
  group.add(backPanel);
  const panelTrim = mesh(new THREE.BoxGeometry(8.05, 0.12, 0.12), stdMat({ color: 0x3a2614, roughness: 0.55 }));
  panelTrim.position.set(0, ROOM.h - 0.12, -ROOM.d / 2 + 0.1);
  group.add(panelTrim);

  /* ── فرش ── */
  const rug = mesh(new THREE.PlaneGeometry(3.6, 2.5), stdMat({ map: rugTexture(), roughness: 0.96 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.018, 0.5);
  group.add(rug);

  /* ── روشنایی ── */
  const chandelier = makeChandelier();
  chandelier.position.set(0, ROOM.h - 0.95, 0.7);
  group.add(chandelier);
  lights.push(chandelier.userData.light);

  const backSpot = new THREE.SpotLight(0xffd9a0, 48, 12, 0.85, 0.7, 2);
  backSpot.position.set(0, ROOM.h - 0.4, 0.3);
  backSpot.target.position.set(0, 2.0, -ROOM.d / 2);
  group.add(backSpot);
  group.add(backSpot.target);

  const sconceA = makeSconce();
  sconceA.position.set(-ROOM.w / 2 + 0.14, 2.2, 0.8);
  sconceA.rotation.y = Math.PI / 2;
  sconceA.userData.light.intensity = 10;
  sconceA.userData.light.distance = 6;
  group.add(sconceA);
  const sconceB = makeSconce();
  sconceB.position.set(ROOM.w / 2 - 0.14, 2.2, 0.8);
  sconceB.rotation.y = -Math.PI / 2;
  sconceB.userData.light.intensity = 10;
  sconceB.userData.light.distance = 6;
  group.add(sconceB);

  /* ── سه ساعت بزرگ دیواری ── */
  const faceTex = clockFaceTex();
  const clocks = [];
  ROOM7_CLOCKS.forEach((clock, i) => {
    const x = -2.4 + i * 2.4;
    const g = new THREE.Group();
    g.position.set(x, 2.2, -ROOM.d / 2 + 0.2);

    const ring = mesh(new THREE.TorusGeometry(0.68, 0.08, 14, 40), metalMat({ color: 0xb08a3a, roughness: 0.3, metalness: 0.9 }));
    g.add(ring);
    // قاب چوبی و طوق تزئینی واقعی (GLB) روی حلقهٔ رویه‌ای
    attachModel('clock', g, {
      onReady(clone) {
        ring.visible = false;
        clone.position.set(0, 0, 0);
      },
    });
    const back = mesh(new THREE.CircleGeometry(0.65, 36), new THREE.MeshBasicMaterial({ color: 0x1c1208 }));
    back.position.z = -0.012;
    g.add(back);
    const face = mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.7 }));
    face.position.z = 0.006;
    g.add(face);

    const handPivot = new THREE.Group();
    handPivot.position.z = 0.035;
    const hand = mesh(new THREE.BoxGeometry(0.07, 0.42, 0.025), stdMat({ color: 0x241708, roughness: 0.5 }));
    hand.position.y = 0.16;
    handPivot.add(hand);
    const handTip = mesh(new THREE.ConeGeometry(0.055, 0.13, 8), stdMat({ color: 0x241708, roughness: 0.5 }));
    handTip.position.y = 0.4;
    handPivot.add(handTip);
    g.add(handPivot);

    // عقربهٔ ثانیه‌شمار نازک که پیوسته می‌چرخد
    const secondPivot = new THREE.Group();
    secondPivot.position.z = 0.048;
    const secondHand = mesh(new THREE.BoxGeometry(0.016, 0.5, 0.01), stdMat({ color: 0xb03024, roughness: 0.45 }));
    secondHand.position.y = 0.2;
    secondPivot.add(secondHand);
    const secondTail = mesh(new THREE.BoxGeometry(0.022, 0.11, 0.012), stdMat({ color: 0xb03024, roughness: 0.45 }));
    secondTail.position.y = -0.09;
    secondPivot.add(secondTail);
    g.add(secondPivot);

    const hub = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14), metalMat({ color: 0xd8b055, roughness: 0.25 }));
    hub.rotation.x = Math.PI / 2;
    hub.position.z = 0.062;
    g.add(hub);

    const glow = halo(DIAL_COLORS[i % DIAL_COLORS.length]);
    glow.scale.set(2.1, 2.1, 1);
    glow.position.z = -0.05;
    glow.visible = true;
    g.add(glow);

    const title = textPlane(`${clock.icon} ${clock.name}`, {
      w: 1.3,
      h: 0.24,
      size: 50,
      fg: '#ffe8b8',
      bg: 'rgba(26,16,8,0.88)',
    });
    title.position.set(0, 1.18, 0.02);
    g.add(title);

    const readout = dynamicCanvas(256, 80);
    const readoutPlane = mesh(
      new THREE.PlaneGeometry(0.78, 0.24),
      new THREE.MeshBasicMaterial({ map: readout.tex, transparent: true, depthWrite: false })
    );
    readoutPlane.position.set(0, -0.94, 0.02);
    g.add(readoutPlane);

    group.add(g);
    const state = { g, handPivot, secondPivot, glow, readout, value: null };
    clocks.push(state);

    hotspots.push({
      id: `clock-${clock.id}`,
      object: g,
      label: `چرخاندن ${clock.name} ${clock.icon}`,
      type: 'clock',
      payload: i,
    });
  });

  const drawReadout = (clock, value) => {
    const { ctx, canvas } = clock.readout;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(22,14,8,0.86)';
    roundRectPath(ctx, 8, 8, canvas.width - 16, canvas.height - 16, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,185,66,0.5)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffe6b0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 42px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(`ساعت ${faDigits(value)}`, canvas.width / 2, canvas.height / 2 + 2);
    clock.readout.update();
  };

  /* ── اهرم آزمایش ── */
  const leverGroup = new THREE.Group();
  leverGroup.position.set(2.9, 0, 1.2);
  const ironWood = stdMat({ map: panelWoodTexture([1, 1]), color: 0x5a3c22, roughness: 0.55 });
  const leverBase = mesh(new THREE.BoxGeometry(0.56, 0.3, 0.56), ironWood);
  leverBase.position.y = 0.15;
  leverGroup.add(leverBase);
  const leverColumn = mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.82, 12), metalMat({ color: 0x8a6a34, roughness: 0.4 }));
  leverColumn.position.y = 0.7;
  leverGroup.add(leverColumn);
  const leverPivot = mesh(new THREE.SphereGeometry(0.11, 14, 12), metalMat({ color: 0xcaa24a, roughness: 0.25 }));
  leverPivot.position.y = 1.15;
  leverGroup.add(leverPivot);
  const leverArm = new THREE.Group();
  leverArm.position.y = 1.15;
  leverArm.rotation.z = -0.6;
  const armRod = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.62, 10), metalMat({ color: 0x9a7a3a, roughness: 0.35 }));
  armRod.position.y = 0.31;
  leverArm.add(armRod);
  const leverKnob = mesh(new THREE.SphereGeometry(0.11, 16, 14), stdMat({ color: 0xd83a3a, emissive: 0xff3a3a, emissiveIntensity: 0.55, roughness: 0.3 }));
  leverKnob.position.y = 0.66;
  leverArm.add(leverKnob);
  const leverHalo = halo('255,90,90');
  leverHalo.scale.set(0.6, 0.6, 1);
  leverHalo.position.set(0, 0.66, 0.14);
  leverHalo.visible = true;
  leverArm.add(leverHalo);
  leverGroup.add(leverArm);
  const leverLabel = textPlane('اهرم آزمایش', { w: 0.72, h: 0.16, size: 44, fg: '#ffe6b0', bg: 'rgba(20,12,8,0.85)' });
  leverLabel.position.set(0, 1.95, 0);
  leverGroup.add(leverLabel);
  const leverShadow = blobShadow(0.5);
  leverShadow.position.y = 0.012;
  leverGroup.add(leverShadow);
  group.add(leverGroup);
  colliders.push({ min: { x: 2.55, z: 0.85 }, max: { x: 3.25, z: 1.55 } });
  hotspots.push({
    id: 'clock-lever',
    object: leverGroup,
    label: 'کشیدن اهرم آزمایش ⚙️',
    type: 'test',
  });

  /* ── میز و دفترچهٔ ساعت‌ساز ── */
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-2.85, 0, 0.95);
  deskGroup.rotation.y = 0.22;
  const desk = makeDesk();
  deskGroup.add(desk);
  const lamp = makeBankerLamp();
  lamp.position.set(-0.5, 0.82, -0.2);
  deskGroup.add(lamp);
  const bookStack = mesh(new THREE.BoxGeometry(0.36, 0.05, 0.28), stdMat({ color: 0x7a2a22, roughness: 0.7 }));
  bookStack.position.set(0.52, 0.84, 0.1);
  bookStack.rotation.y = 0.2;
  deskGroup.add(bookStack);
  const bookStack2 = mesh(new THREE.BoxGeometry(0.32, 0.045, 0.25), stdMat({ color: 0x2a4a6a, roughness: 0.7 }));
  bookStack2.position.set(0.52, 0.885, 0.11);
  bookStack2.rotation.y = -0.15;
  deskGroup.add(bookStack2);
  const noteBoard = makeClueBoard(ROOM7_CLUES, {
    title: 'دفترچهٔ ساعت‌ساز',
    w: 0.72,
    h: 0.56,
    frame: '#4a2f18',
    seed: 71,
  });
  noteBoard.position.set(0.1, 1.08, 0.16);
  noteBoard.rotation.set(-0.72, 0.12, 0);
  deskGroup.add(noteBoard);
  group.add(deskGroup);
  colliders.push({ min: { x: -3.75, z: 0.35 }, max: { x: -1.95, z: 1.6 } });
  hotspots.push({
    id: 'clock-notebook',
    object: deskGroup,
    label: 'خواندن دفترچهٔ ساعت‌ساز 📖',
    type: 'clue',
  });

  /* ── چرخ‌دنده‌های تزئینی روی دیوارهای کناری ── */
  const gears = [];
  const gearSpots = [
    [-ROOM.w / 2 + 0.12, 2.35, -0.4, 0.62, Math.PI / 2],
    [-ROOM.w / 2 + 0.12, 1.25, 0.6, 0.42, Math.PI / 2],
    [ROOM.w / 2 - 0.12, 2.3, -0.5, 0.58, -Math.PI / 2],
    [ROOM.w / 2 - 0.12, 1.2, 0.4, 0.38, -Math.PI / 2],
  ];
  gearSpots.forEach(([x, y, z, r, ry], i) => {
    const gear = makeGearDecor(r, i % 2 ? 0x9a7a3a : 0x7a6a52);
    gear.position.set(x, y, z);
    gear.rotation.y = ry;
    group.add(gear);
    gears.push({ mesh: gear, speed: i % 2 ? -0.5 : 0.38 });
  });

  for (const [x, y, z, ry] of [
    [-ROOM.w / 2 + 0.1, 2.3, 1.6, Math.PI / 2],
    [ROOM.w / 2 - 0.1, 2.25, -1.8, -Math.PI / 2],
  ]) {
    const deco = makeWallClock(0.28);
    deco.position.set(x, y, z);
    deco.rotation.y = ry;
    group.add(deco);
  }

  const lastDials = [null, null, null];
  let lastAttempts = 0;
  let solvedPrev = false;
  let leverPulledAt = -10;

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.6], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.42, color: 0x9c8a70 },
    hemi: { sky: 0x8e9ac4, ground: 0x3c2616, intensity: 0.5 },
    fog: new THREE.FogExp2(0x120d08, 0.013),
    update(state, dt, t) {
      const dials = state?.dials || [1, 1, 1];
      const solved = Boolean(state?.solved);
      const attempts = Number(state?.attempts) || 0;
      clocks.forEach((clock, i) => {
        const value = Number(dials[i]) || 1;
        if (lastDials[i] !== value) {
          lastDials[i] = value;
          drawReadout(clock, value);
        }
        const target = -((value % 12) / 12) * Math.PI * 2;
        let diff = target - clock.handPivot.rotation.z;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        clock.handPivot.rotation.z += diff * Math.min(1, dt * 8);
        // ثانیه‌شمار (چرخش نرم و پیوسته)
        clock.secondPivot.rotation.z -= dt * (Math.PI * 2 / 60);
        clock.glow.material.opacity = 0.3 + Math.sin(t * 1.6 + i * 1.7) * 0.1;
      });
      gears.forEach((g, i) => {
        g.mesh.rotation.z += g.speed * dt;
      });

      // کشیدن اهرم هنگام آزمایش: حرکت فنری + صدا
      if (attempts !== lastAttempts) {
        lastAttempts = attempts;
        leverPulledAt = t;
        playSfx('lever', { pos: [2.9, 1.2, 1.2] });
      }
      if (solved && !solvedPrev) {
        solvedPrev = true;
        setTimeout(() => playSfx('chime', { pos: [2.9, 1.3, 1.2] }), 110);
      } else if (!solved) {
        solvedPrev = false;
      }
      const pullT = t - leverPulledAt;
      let pull = 0;
      if (pullT >= 0 && pullT < 2.4) {
        const down = Math.min(1, pullT / 0.2);
        const downEased = down * down * (3 - 2 * down);
        const back = Math.max(0, pullT - 0.45);
        pull = downEased * Math.exp(-back * 3.4);
      }
      leverArm.rotation.z = -0.6 + pull * 1.12 + Math.sin(t * 1.8) * 0.03 * (1 - pull);
      leverHalo.material.opacity = 0.45 + pull * 0.45 + Math.sin(t * 3) * 0.12;
      leverKnob.material.emissiveIntensity = 0.5 + pull * 1.1 + Math.sin(t * 3) * 0.15;
      chandelier.userData.light.intensity = 25 + Math.sin(t * 5.5) * 1.5;
      chandelier.userData.flames.forEach((f, i) => {
        f.scale.y = 0.9 + Math.sin(t * 9 + i) * 0.18;
      });
      backSpot.intensity = 48 + Math.sin(t * 1.9) * 2.5;
      lamp.userData.light.intensity = 6 + Math.sin(t * 6.8) * 0.4;
      sconceA.userData.light.intensity = 10 + Math.sin(t * 7.2) * 0.6;
      sconceB.userData.light.intensity = 10 + Math.sin(t * 6.7 + 1) * 0.6;
    },
  };
}
