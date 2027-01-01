// اتاق ۴ — اتاق خروج: دروازهٔ چوبی مشعل‌دار، نشان‌های سنگی و طومار شعر
import * as THREE from 'three';
import { faDigits } from '../../lib/format.js';
import {
  makeStoneShell,
  makeTorch,
  makeDoor,
  makeLectern,
  makePedestal,
  makeBanner,
  stdMat,
  metalMat,
  mesh,
  blobShadow,
} from '../props.js';
import {
  canvasTexture,
  dynamicCanvas,
  labelTexture,
  paperTexture,
  roundRectPath,
  rugTexture,
  stoneTexture,
} from '../textures.js';
import { ROOM4_BUTTON_ORDER, ROOM4_ELEMENTS } from '../../../shared/content.js';
import { attachModel } from '../models.js';
import { playSfx } from '../../lib/sound.js';
import { makeLightBeam } from '../effects.js';

const ROOM = { w: 9, d: 7, h: 4.2 };
const BY_ID = Object.fromEntries(ROOM4_ELEMENTS.map((e) => [e.id, e]));

export function buildRoom4() {
  const shell = makeStoneShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── طاق و دروازه ── */
  const doorWay = new THREE.Group();

  const archL = mesh(new THREE.BoxGeometry(0.6, 4.4, 0.7), stdMat({ map: stoneTexture([0.8, 1.6]), roughness: 0.9, color: 0x8a8892 }));
  archL.position.set(-1.85, 2.2, -0.1);
  doorWay.add(archL);
  const archR = archL.clone();
  archR.position.x = 1.85;
  doorWay.add(archR);
  const archTop = mesh(new THREE.BoxGeometry(4.3, 0.6, 0.7), stdMat({ map: stoneTexture([1.6, 0.5]), roughness: 0.9, color: 0x8a8892 }));
  archTop.position.set(0, 4.1, -0.1);
  doorWay.add(archTop);

  // لولای در: در چوبی حول لبهٔ چپ باز می‌شود
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.3, 0, 0);
  doorWay.add(doorPivot);

  // جایگزین رویه‌ای (تا بارگیری مدل واقعی GLB)
  const doorFallback = makeDoor(2.6, 3.5, { ironBands: true });
  doorFallback.position.set(1.3, 0, 0);
  doorPivot.add(doorFallback);

  // مدل واقعی درِ خروج
  attachModel('exit-door', doorPivot, {
    onReady(clone) {
      doorFallback.visible = false;
      clone.position.set(0, 0, 0);
    },
  });

  // نور طلایی که با باز شدن در از بیرون می‌تابد
  const doorLightPlane = mesh(
    new THREE.PlaneGeometry(2.66, 3.52),
    new THREE.MeshBasicMaterial({ color: 0xffe2a6, transparent: true, opacity: 0, depthWrite: false })
  );
  doorLightPlane.position.set(0, 1.77, -0.075);
  doorWay.add(doorLightPlane);

  const doorBeam = makeLightBeam({ color: 0xffd89a, topRadius: 2.25, bottomRadius: 1.1, height: 3.3, opacity: 0, segments: 20 });
  doorBeam.rotation.x = Math.PI / 2;
  doorBeam.position.set(0, 1.85, -ROOM.d / 2 + 0.36 + 1.65);
  group.add(doorBeam);

  // نوارهای نشان روی در (همراه با در باز می‌شوند)
  const slotsCanvas = dynamicCanvas(1280, 256);
  const slotsPlane = mesh(new THREE.PlaneGeometry(2.1, 0.42), new THREE.MeshBasicMaterial({ map: slotsCanvas.tex, transparent: true }));
  slotsPlane.position.set(1.3, 2.55, 0.1);
  doorPivot.add(slotsPlane);

  const runes = mesh(
    new THREE.PlaneGeometry(1.6, 0.22),
    new THREE.MeshBasicMaterial({ map: labelTexture('✦ ✦ ✦', { w: 512, h: 72, bg: 'rgba(0,0,0,0)', fg: 'rgba(255,214,140,0.85)', size: 54 }), transparent: true })
  );
  runes.position.set(1.3, 3.05, 0.1);
  doorPivot.add(runes);

  doorWay.position.set(0, 0, -ROOM.d / 2 + 0.36);
  group.add(doorWay);
  colliders.push({ min: { x: -1.55, z: -ROOM.d / 2 }, max: { x: 1.55, z: -ROOM.d / 2 + 0.55 } });

  /* ── نور طلایی از زیر در ── */
  const glow = new THREE.PointLight(0xffd27a, 8, 5, 2);
  glow.position.set(0, 0.3, -ROOM.d / 2 + 0.75);
  group.add(glow);
  lights.push(glow);

  const glowStrip = mesh(
    new THREE.PlaneGeometry(2.5, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xffd98c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  glowStrip.rotation.x = -Math.PI / 2;
  glowStrip.position.set(0, 0.03, -ROOM.d / 2 + 0.68);
  group.add(glowStrip);

  const glowPoolTex = canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,205,110,0.4)');
      g.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );
  const glowPool = mesh(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshBasicMaterial({ map: glowPoolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glowPool.rotation.x = -Math.PI / 2;
  glowPool.position.set(0, 0.025, -ROOM.d / 2 + 1.6);
  group.add(glowPool);

  /* ── فرش راهرو به سمت دروازه ── */
  const runner = mesh(
    new THREE.PlaneGeometry(4.1, 1.9),
    stdMat({ map: rugTexture(), roughness: 0.96, metalness: 0 })
  );
  runner.rotation.x = -Math.PI / 2;
  runner.rotation.z = Math.PI / 2;
  runner.position.set(0, 0.018, 1.0);
  group.add(runner);

  /* ── بنرهای عناصر روی دیوارهای شرقی و غربی ── */
  const bannerSun = makeBanner(BY_ID.sun.icon, { top: '#5a221c', bottom: '#2a0f0c', accent: '#e6b95c' });
  bannerSun.position.set(ROOM.w / 2 - 0.1, 2.55, 0.4);
  bannerSun.rotation.y = -Math.PI / 2;
  group.add(bannerSun);
  const bannerWind = makeBanner(BY_ID.wind.icon, { top: '#2c4a5a', bottom: '#12222e', accent: '#dfe9f2' });
  bannerWind.position.set(-ROOM.w / 2 + 0.1, 2.55, 0.4);
  bannerWind.rotation.y = Math.PI / 2;
  group.add(bannerWind);

  /* ── نورافکن گرم روی سکوی نشان‌ها ── */
  const pedestalSpot = new THREE.SpotLight(0xffc27a, 46, 11, 0.78, 0.75, 2);
  pedestalSpot.position.set(0, 4.05, -1.0);
  pedestalSpot.target.position.set(0, 1.15, -1.72);
  group.add(pedestalSpot);
  group.add(pedestalSpot.target);

  /* ── مشعل‌ها ── */
  const torchL = makeTorch();
  torchL.position.set(-2.75, 1.85, -ROOM.d / 2 + 0.35);
  torchL.userData.light.distance = 12;
  group.add(torchL);
  lights.push(torchL.userData.light);

  const torchR = makeTorch();
  torchR.position.set(2.75, 1.85, -ROOM.d / 2 + 0.35);
  torchR.userData.light.distance = 12;
  group.add(torchR);
  lights.push(torchR.userData.light);

  /* ── سکوی نشان‌ها (۵ پایهٔ سنگی) ── */
  const plaques = {};
  ROOM4_BUTTON_ORDER.forEach((id, i) => {
    const el = BY_ID[id];
    const pedestal = makePedestal();
    const x = -2.6 + i * 1.3;
    pedestal.position.set(x, 0, -ROOM.d / 2 + 1.75);
    group.add(pedestal);

    const plaque = new THREE.Group();
    const stone = mesh(
      new THREE.BoxGeometry(0.46, 0.46, 0.07),
      stdMat({
        map: canvasTexture(192, 192, (ctx, w, h) => {
          ctx.fillStyle = '#4c4c56';
          roundRectPath(ctx, 10, 10, w - 20, h - 20, 26);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,214,140,0.3)';
          ctx.lineWidth = 5;
          roundRectPath(ctx, 18, 18, w - 36, h - 36, 20);
          ctx.stroke();
        }, { wrap: false }),
        roughness: 0.7,
        emissive: 0xffc36b,
        emissiveIntensity: 0.22,
      })
    );
    plaque.add(stone);
    const icon = mesh(
      new THREE.PlaneGeometry(0.3, 0.3),
      new THREE.MeshBasicMaterial({ map: labelTexture(el.icon, { w: 160, h: 160, bg: 'rgba(0,0,0,0)', fg: '#ffe6b0', size: 108 }), transparent: true })
    );
    icon.position.z = 0.045;
    plaque.add(icon);
    const baseName = mesh(
      new THREE.PlaneGeometry(0.42, 0.1),
      new THREE.MeshBasicMaterial({ map: labelTexture(el.name, { w: 256, h: 64, bg: 'rgba(8,8,10,0.75)', fg: '#e8dcc0', size: 40 }), transparent: true })
    );
    baseName.position.set(0, -0.3, 0.04);
    plaque.add(baseName);
    plaque.position.set(x, 1.14, -ROOM.d / 2 + 1.75);
    plaque.rotation.x = -0.18;
    group.add(plaque);
    plaques[id] = plaque;
    hotspots.push({
      id: `el-${id}`,
      object: plaque,
      label: `لمس نشان ${el.name}`,
      type: 'element',
      payload: id,
    });
    colliders.push({ min: { x: x - 0.35, z: -ROOM.d / 2 + 1.4 }, max: { x: x + 0.35, z: -ROOM.d / 2 + 2.1 } });
  });

  /* ── طومار شعر روی رحل ── */
  const lectern = makeLectern();
  lectern.position.set(3.1, 0, -0.3);
  lectern.rotation.y = -0.5;
  group.add(lectern);
  colliders.push({ min: { x: 2.7, z: -0.75 }, max: { x: 3.55, z: 0.2 } });

  const scroll = mesh(
    new THREE.BoxGeometry(0.52, 0.015, 0.4),
    new THREE.MeshStandardMaterial({
      map: paperTexture('شعر روی در', ['نخست خاک است…', 'آب از دل خاک…', 'خورشید بر آب…', 'از جان گیاه…', 'و باد…'], { w: 512, h: 400, seed: 31, titleSize: 38, lineSize: 30, lineHeight: 56 }),
      roughness: 0.9,
    })
  );
  scroll.position.set(3.1, 1.2, -0.3);
  scroll.rotation.set(-0.32, -0.5, 0);
  group.add(scroll);
  hotspots.push({ id: 'poem', object: scroll, label: 'خواندن شعر روی در 📜', type: 'poem' });

  const scrollShadow = blobShadow(0.6);
  scrollShadow.position.set(3.1, 0.013, -0.3);
  group.add(scrollShadow);

  /* ── ترسیم وضعیت جای نشان‌ها ── */
  let lastProgress = null;
  let lastUsed = null;
  let lastSoundUsed = null;
  let doorOpen = 0;
  let solvedPrev = false;
  const drawSlots = (progress) => {
    const { ctx, canvas } = slotsCanvas;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cw = 232;
    const gap = 16;
    const x0 = (canvas.width - (5 * cw + 4 * gap)) / 2;
    for (let i = 0; i < 5; i += 1) {
      const x = x0 + i * (cw + gap);
      const id = progress[i];
      ctx.fillStyle = id ? 'rgba(58,42,18,0.92)' : 'rgba(20,16,10,0.75)';
      roundRectPath(ctx, x, 14, cw, canvas.height - 28, 26);
      ctx.fill();
      ctx.strokeStyle = id ? '#f5b942' : 'rgba(245,185,66,0.35)';
      ctx.lineWidth = id ? 8 : 4;
      roundRectPath(ctx, x, 14, cw, canvas.height - 28, 26);
      ctx.stroke();
      if (id) {
        ctx.fillStyle = '#ffe6b0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '120px serif';
        ctx.fillText(BY_ID[id].icon, x + cw / 2, canvas.height / 2);
      } else {
        ctx.fillStyle = 'rgba(255,214,140,0.5)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 84px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
        ctx.fillText(faDigits(i + 1), x + cw / 2, canvas.height / 2);
      }
    }
    slotsCanvas.update();
  };
  drawSlots([]);

  const applyUsed = (progress) => {
    for (const id of Object.keys(plaques)) {
      const used = progress.includes(id);
      const plaque = plaques[id];
      plaque.children[0].material.emissiveIntensity = used ? 0.02 : 0.22;
      plaque.children[1].material.color.set(used ? 0x8a7e6a : 0xffffff);
      plaque.scale.setScalar(used ? 0.94 : 1);
    }
  };

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.7], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.38, color: 0x9a8468 },
    hemi: { sky: 0x7a86a8, ground: 0x3a2416, intensity: 0.48 },
    fog: new THREE.FogExp2(0x100c0a, 0.014),
    update(state, dt, t) {
      const progress = state?.progress || [];
      const solved = Boolean(state?.solved);
      const usedKey = progress.join(',');
      if (usedKey !== lastUsed) {
        lastUsed = usedKey;
        applyUsed(progress);
      }
      if (usedKey !== lastProgress) {
        lastProgress = usedKey;
        drawSlots(progress);
      }
      if (usedKey !== lastSoundUsed) {
        const prev = lastSoundUsed ? lastSoundUsed.split(',').filter(Boolean).length : 0;
        const next = progress.length;
        lastSoundUsed = usedKey;
        if (next > prev) {
          playSfx('magic', { pos: [0, 1.16, -ROOM.d / 2 + 1.75], freq: 700 + prev * 110 });
        }
      }

      // باز شدن در خروج هنگام حل معما
      if (solved && !solvedPrev) {
        solvedPrev = true;
        playSfx('door', { pos: [0, 1.6, -ROOM.d / 2 + 0.5] });
        setTimeout(() => playSfx('chime', { pos: [0, 1.6, -ROOM.d / 2 + 1.1] }), 950);
      }
      if (solved) {
        doorOpen = Math.min(1, doorOpen + dt * 0.8);
        const e = doorOpen < 0.5 ? 2 * doorOpen * doorOpen : 1 - Math.pow(-2 * doorOpen + 2, 2) / 2;
        doorPivot.rotation.y = -e * 1.18;
        doorLightPlane.material.opacity = e * 0.85;
        doorBeam.material.opacity = e * 0.1;
        glow.intensity = 24 + e * 28 + Math.sin(t * 1.6) * 2.4;
        glowPool.material.opacity = 0.78 + e * 0.2 + Math.sin(t * 1.3) * 0.08;
      } else {
        solvedPrev = false;
        doorOpen = 0;
        doorPivot.rotation.y = 0;
        doorLightPlane.material.opacity = 0;
        doorBeam.material.opacity = 0;
        glow.intensity = 24 + Math.sin(t * 1.6) * 2.4;
        glowPool.material.opacity = 0.78 + Math.sin(t * 1.3) * 0.08;
      }

      torchL.userData.light.intensity = 44 + Math.sin(t * 11.3) * 5 + Math.sin(t * 4.1) * 3;
      torchR.userData.light.intensity = 44 + Math.sin(t * 10.1 + 2) * 5 + Math.sin(t * 3.7 + 1) * 3;
      torchL.userData.flame.scale.setScalar(0.9 + Math.sin(t * 13) * 0.16);
      torchR.userData.flame.scale.setScalar(0.92 + Math.sin(t * 12 + 1) * 0.18);
      torchL.userData.halo.material.opacity = 0.46 + Math.sin(t * 9.1) * 0.1;
      torchR.userData.halo.material.opacity = 0.46 + Math.sin(t * 8.7 + 1) * 0.1;
      glowStrip.material.opacity = 0.7 + Math.sin(t * 1.6) * 0.18;
      pedestalSpot.intensity = 46 + Math.sin(t * 2.3) * 2.5;
    },
  };
}
