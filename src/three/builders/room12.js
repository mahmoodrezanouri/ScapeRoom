// اتاق ۱۲ — معبد گمشده: چهار توتم سنگی، سنگ خورشید و کتیبهٔ معبد
import * as THREE from 'three';
import {
  makeStoneShell,
  makeTorch,
  makePedestal,
  stdMat,
  mesh,
  blobShadow,
} from '../props.js';
import { stoneTexture, canvasTexture } from '../textures.js';
import { ROOM12_SYMBOLS, ROOM12_TOTEMS, ROOM12_CLUES } from '../../../shared/content.js';
import { makeClueBoard, makeMedallion, textPlane, halo } from './kit.js';
import { attachModel } from '../models.js';
import { playSfx } from '../../lib/sound.js';

const ROOM = { w: 9, d: 8, h: 4.3 };
const SYMBOL_IDS = ROOM12_SYMBOLS.map((s) => s.id);
const symbolTex = Object.fromEntries(
  ROOM12_SYMBOLS.map((sym) => [
    sym.id,
    canvasTexture(
      128,
      128,
      (ctx) => {
        ctx.clearRect(0, 0, 128, 128);
        ctx.font = '92px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sym.icon, 64, 70);
      },
      { wrap: false }
    ),
  ])
);

export function buildRoom12() {
  const shell = makeStoneShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── کف سنگی با خزه ── */
  const mossMat = new THREE.MeshBasicMaterial({ color: 0x3f6a36, transparent: true, opacity: 0.42, depthWrite: false });
  for (const [x, z, r] of [
    [-3.1, -2.9, 0.7],
    [3.2, -2.8, 0.6],
    [-3.3, 2.4, 0.55],
    [2.9, 2.6, 0.65],
    [0.6, -0.9, 0.45],
  ]) {
    const moss = mesh(new THREE.CircleGeometry(r, 16), mossMat);
    moss.rotation.x = -Math.PI / 2;
    moss.position.set(x, 0.02, z);
    group.add(moss);
  }

  /* ── نقش خورشید بالای دیوار پشتی ── */
  const sunDisc = makeMedallion(0.46, '☀️', '#ffd27a', { ring: 0x8a7230 });
  sunDisc.position.set(0, 3.45, -ROOM.d / 2 + 0.16);
  group.add(sunDisc);
  const sunHalo = halo('255,190,90');
  sunHalo.scale.set(1.9, 1.9, 1);
  sunHalo.position.set(0, 3.45, -ROOM.d / 2 + 0.22);
  sunHalo.visible = true;
  group.add(sunHalo);

  /* ── چهار توتم ── */
  const totems = [];
  const stoneMat = stdMat({ map: stoneTexture([0.8, 1.6]), color: 0x8a867c, roughness: 0.88 });
  const darkStone = stdMat({ color: 0x3c3a34, roughness: 0.9 });
  const totemX = [-2.7, -0.9, 0.9, 2.7];
  ROOM12_TOTEMS.forEach((totem, i) => {
    const x = totemX[i];
    const g = new THREE.Group();
    g.position.set(x, 0, -2.1);

    const base = mesh(new THREE.BoxGeometry(0.7, 0.34, 0.7), darkStone);
    base.position.y = 0.17;
    g.add(base);
    const pillar = mesh(new THREE.BoxGeometry(0.5, 1.52, 0.5), stoneMat);
    pillar.position.y = 1.1;
    g.add(pillar);
    const cap = mesh(new THREE.BoxGeometry(0.68, 0.18, 0.68), darkStone);
    cap.position.y = 1.95;
    g.add(cap);
    const crown = mesh(new THREE.ConeGeometry(0.34, 0.3, 4), stoneMat);
    crown.position.y = 2.19;
    crown.rotation.y = Math.PI / 4;
    g.add(crown);

    // مدل واقعی توتم سنگی (GLB) روی بدنهٔ رویه‌ای
    attachModel('totem', g, {
      onReady(clone) {
        base.visible = false;
        pillar.visible = false;
        cap.visible = false;
        crown.visible = false;
        clone.position.set(0, 0, 0);
      },
    });

    const disc = mesh(new THREE.CircleGeometry(0.23, 24), darkStone);
    disc.position.set(0, 1.25, 0.262);
    g.add(disc);

    const symbols = {};
    ROOM12_SYMBOLS.forEach((sym) => {
      const plane = mesh(
        new THREE.PlaneGeometry(0.36, 0.36),
        new THREE.MeshBasicMaterial({
          map: symbolTex[sym.id],
          transparent: true,
          depthWrite: false,
        })
      );
      plane.position.set(0, 1.25, 0.272);
      plane.visible = false;
      g.add(plane);
      symbols[sym.id] = plane;
    });

    const glow = halo('255,210,130');
    glow.scale.set(0.8, 0.8, 1);
    glow.position.set(0, 1.25, 0.3);
    g.add(glow);

    const tag = textPlane(totem.name, {
      w: 0.82,
      h: 0.17,
      size: 40,
      fg: '#ffe8c0',
      bg: 'rgba(24,20,14,0.86)',
    });
    tag.position.set(0, 2.62, 0.05);
    g.add(tag);

    const shadow = blobShadow(0.55);
    shadow.position.y = 0.013;
    g.add(shadow);

    group.add(g);
    colliders.push({ min: { x: x - 0.36, z: -2.46 }, max: { x: x + 0.36, z: -1.74 } });
    totems.push({ g, symbols, glow, shown: null, x, kick: 0 });
    hotspots.push({
      id: `totem-${i}`,
      object: g,
      label: `چرخاندن ${totem.name} 🗿`,
      type: 'totem',
      payload: i,
    });
  });

  /* ── سنگ خورشید (دکمهٔ آزمایش) ── */
  const sunStone = new THREE.Group();
  sunStone.position.set(0, 0, -0.55);
  const ped = makePedestal();
  sunStone.add(ped);
  const orbMat = stdMat({ color: 0xffb347, emissive: 0xff9a2e, emissiveIntensity: 1.1, roughness: 0.3 });
  const orb = mesh(new THREE.SphereGeometry(0.25, 22, 18), orbMat);
  orb.position.y = 1.34;
  sunStone.add(orb);
  const orbHalo = halo('255,170,70');
  orbHalo.scale.set(1.3, 1.3, 1);
  orbHalo.position.set(0, 1.34, 0.16);
  orbHalo.visible = true;
  sunStone.add(orbHalo);
  const sunTag = textPlane('☀️ سنگ خورشید', {
    w: 0.86,
    h: 0.19,
    size: 44,
    fg: '#ffe6b0',
    bg: 'rgba(26,16,8,0.88)',
  });
  sunTag.position.set(0, 1.82, 0);
  sunStone.add(sunTag);
  const stoneShadow = blobShadow(0.55);
  stoneShadow.position.y = 0.013;
  sunStone.add(stoneShadow);
  group.add(sunStone);
  colliders.push({ min: { x: -0.35, z: -0.9 }, max: { x: 0.35, z: -0.2 } });
  hotspots.push({
    id: 'sun-stone',
    object: sunStone,
    label: 'فشار دادن سنگ خورشید ☀️',
    type: 'test',
  });

  const orbLight = new THREE.PointLight(0xffb050, 16, 9, 2);
  orbLight.position.set(0, 1.6, -0.55);
  group.add(orbLight);

  /* ── کتیبهٔ سنگی روی دیوار شرقی ── */
  const tablet = makeClueBoard(ROOM12_CLUES, {
    title: 'کتیبهٔ معبد',
    w: 1.26,
    h: 0.98,
    frame: '#4a4a44',
    seed: 121,
  });
  tablet.position.set(ROOM.w / 2 - 0.1, 2.0, 0.4);
  tablet.rotation.y = -Math.PI / 2;
  group.add(tablet);
  hotspots.push({ id: 'temple-tablet', object: tablet, label: 'خواندن کتیبهٔ معبد 📜', type: 'clue' });

  /* ── مشعل‌ها و پیچک‌ها ── */
  const torches = [];
  for (const [x, z] of [
    [-3.75, -3.2],
    [3.75, -3.2],
    [-3.75, 1.4],
    [3.75, 1.4],
  ]) {
    const torch = makeTorch();
    torch.position.set(x, 2.1, z);
    torch.userData.light.distance = 13;
    torch.userData.light.intensity = 36;
    group.add(torch);
    torches.push(torch);
  }

  const vineMat = stdMat({ color: 0x3f7a36, roughness: 0.82 });
  const vines = [];
  for (const [x, z, len] of [
    [-3.6, -1.0, 1.15],
    [-2.6, 0.6, 0.8],
    [3.6, -1.2, 1.25],
    [2.7, 0.8, 0.85],
    [0.4, 2.6, 0.7],
  ]) {
    const vine = new THREE.Group();
    const stem = mesh(new THREE.CylinderGeometry(0.03, 0.02, len, 6), vineMat);
    stem.position.y = -len / 2;
    vine.add(stem);
    for (let k = 0; k < 4; k += 1) {
      const leaf = mesh(new THREE.SphereGeometry(0.1, 8, 6), vineMat);
      leaf.scale.set(1.2, 0.5, 0.9);
      leaf.position.set((k % 2 ? 1 : -1) * 0.08, -0.15 - k * (len / 4.4), 0.03);
      vine.add(leaf);
    }
    vine.position.set(x, ROOM.h - 0.08, z);
    group.add(vine);
    vines.push(vine);
  }

  /* ── خرابه‌های سنگی گوشه‌ها ── */
  const ruinMat = stdMat({ map: stoneTexture([1, 1]), color: 0x7a766c, roughness: 0.9 });
  for (const [x, z, h, ry] of [
    [-3.35, 2.2, 0.9, 0.25],
    [3.35, 2.3, 1.25, -0.2],
    [-3.4, 0.4, 0.55, 0.5],
  ]) {
    const block = mesh(new THREE.BoxGeometry(0.8, h, 0.8), ruinMat);
    block.position.set(x, h / 2, z);
    block.rotation.y = ry;
    group.add(block);
    colliders.push({ min: { x: x - 0.55, z: z - 0.55 }, max: { x: x + 0.55, z: z + 0.55 } });
  }

  const fill = new THREE.PointLight(0x9ad890, 14, 13, 2);
  fill.position.set(0, 3.0, 1.7);
  group.add(fill);

  const lastSymbol = [];
  let solvedPrev = false;
  let orbBurst = 0;

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 3.2], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.42, color: 0x8ba37c },
    hemi: { sky: 0xa8c890, ground: 0x3a2e1c, intensity: 0.55 },
    fog: new THREE.FogExp2(0x0e140c, 0.013),
    update(state, dt, t) {
      const values = state?.totems || [0, 0, 0, 0];
      const solved = Boolean(state?.solved);
      if (solved && !solvedPrev) {
        solvedPrev = true;
        orbBurst = 1;
        playSfx('chime', { pos: [0, 1.5, -0.55] });
      } else if (!solved) {
        solvedPrev = false;
      }
      orbBurst = Math.max(0, orbBurst - dt * 0.55);
      totems.forEach((totem, i) => {
        const idx = solved ? i % 3 : (Number(values[i]) || 0) % 3;
        const symId = SYMBOL_IDS[idx];
        if (lastSymbol[i] !== symId) {
          const hadPrevious = lastSymbol[i] != null;
          lastSymbol[i] = symId;
          Object.keys(totem.symbols).forEach((id) => {
            totem.symbols[id].visible = id === symId;
          });
          if (hadPrevious && !solved) {
            totem.kick = 1;
            playSfx('magic', { pos: [totem.x, 1.4, -2.1], freq: 470 + idx * 130 });
          }
        }
        if (solved && totem.kick < 0.4) totem.kick = Math.max(totem.kick, 0.4);
        // چرخش فنری توتم هنگام تغییر نشان
        if (totem.kick > 0) {
          totem.kick = Math.max(0, totem.kick - dt * 1.7);
          const ph = (1 - totem.kick) * Math.PI * 4;
          totem.g.rotation.y = Math.sin(ph) * totem.kick * 0.32;
          totem.g.position.y = Math.max(0, Math.sin(ph * 0.5)) * totem.kick * 0.04;
          totem.g.rotation.z = Math.sin(ph) * totem.kick * 0.02;
        } else {
          totem.g.rotation.y = 0;
          totem.g.rotation.z = 0;
          totem.g.position.y = 0;
        }
        totem.glow.visible = true;
        totem.glow.material.opacity = 0.22 + totem.kick * 0.35 + Math.sin(t * 2 + i * 1.4) * 0.08;
      });
      orb.position.y = 1.34 + Math.sin(t * 1.6) * 0.035;
      orbMat.emissiveIntensity = 1.0 + orbBurst * 1.8 + Math.sin(t * 2.6) * 0.25;
      orbHalo.material.opacity = 0.55 + orbBurst * 0.35 + Math.sin(t * 2.6) * 0.14;
      orbHalo.scale.setScalar(1.3 + orbBurst * 1.2);
      orbHalo.position.y = 1.34 + Math.sin(t * 1.6) * 0.035;
      orbLight.intensity = 16 + orbBurst * 26 + Math.sin(t * 2.2) * 2.4;
      sunHalo.material.opacity = 0.4 + Math.sin(t * 1.2) * 0.1;
      sunDisc.rotation.z = Math.sin(t * 0.4) * 0.05;
      torches.forEach((torch, i) => {
        torch.userData.light.intensity = 36 + Math.sin(t * 10.5 + i * 2) * 3.6 + Math.sin(t * 4.2 + i) * 2;
        torch.userData.flame.scale.setScalar(0.9 + Math.sin(t * 12 + i) * 0.15);
      });
      vines.forEach((v, i) => {
        v.rotation.z = Math.sin(t * 0.7 + i * 1.2) * 0.04;
      });
      fill.intensity = 14 + Math.sin(t * 0.8) * 1.2;
    },
  };
}
