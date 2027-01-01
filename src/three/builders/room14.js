// اتاق ۱۴ — دروازهٔ ستارگان: حلقهٔ نورانی، پنج سنگ رون و لوح شعر
import * as THREE from 'three';
import {
  makeStoneShell,
  makeTorch,
  makePedestal,
  stdMat,
  mesh,
} from '../props.js';
import { canvasTexture } from '../textures.js';
import { ROOM14_RUNES, ROOM14_POEM } from '../../../shared/content.js';
import { makeClueBoard, textPlane, halo } from './kit.js';
import { attachModel } from '../models.js';
import { playSfx } from '../../lib/sound.js';
import { makeLightBeam } from '../effects.js';

const ROOM = { w: 10, d: 8, h: 4.8 };
const PEDESTAL_SPOTS = [
  [-2.95, 0.15],
  [-1.5, -0.75],
  [0, -1.1],
  [1.5, -0.75],
  [2.95, 0.15],
];

function portalTexture() {
  return canvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const bg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
      bg.addColorStop(0, '#e6dcff');
      bg.addColorStop(0.22, '#9a7bff');
      bg.addColorStop(0.55, '#4a36b8');
      bg.addColorStop(0.85, '#1e144e');
      bg.addColorStop(1, '#0a0820');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i += 1) {
        ctx.strokeStyle = `rgba(210,196,255,${0.34 - i * 0.04})`;
        ctx.lineWidth = 5 - i * 0.4;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 2.4; a += 0.08) {
          const r = 26 + i * 30 + a * 13;
          const x = w / 2 + Math.cos(a + i * 0.7) * r;
          const y = h / 2 + Math.sin(a + i * 0.7) * r;
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 40; i += 1) {
        const a = (i / 40) * Math.PI * 2;
        const r = 40 + ((i * 37) % 200);
        ctx.fillStyle = `rgba(255,255,255,${0.3 + (i % 5) * 0.1})`;
        ctx.beginPath();
        ctx.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 1.8 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { wrap: false }
  );
}

function runeIconTexture(icon) {
  return canvasTexture(
    128,
    128,
    (ctx) => {
      ctx.clearRect(0, 0, 128, 128);
      ctx.fillStyle = '#efe6ff';
      ctx.font = '92px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, 64, 70);
    },
    { wrap: false }
  );
}

export function buildRoom14() {
  const shell = makeStoneShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── حلقهٔ دروازهٔ ستارگان روی دیوار پشتی ── */
  const zBack = -ROOM.d / 2;
  const portal = new THREE.Group();
  portal.position.set(0, 2.55, zBack + 0.42);

  const ringMat = stdMat({ color: 0x5a44c8, emissive: 0x9a7bff, emissiveIntensity: 1.5, roughness: 0.3, metalness: 0.55 });
  const ring = mesh(new THREE.TorusGeometry(1.52, 0.16, 16, 44), ringMat);
  portal.add(ring);
  const ringInner = mesh(new THREE.TorusGeometry(1.34, 0.05, 10, 40), stdMat({ color: 0xd8c8ff, emissive: 0xd8c8ff, emissiveIntensity: 1.3, roughness: 0.25 }));
  portal.add(ringInner);

  // دروازهٔ واقعی ستارگان (GLB) — جایگزین حلقه‌های رویه‌ای
  const gateEmissives = [];
  attachModel('star-gate', portal, {
    onReady(clone) {
      ring.visible = false;
      ringInner.visible = false;
      clone.position.set(0, 0, 0);
      clone.traverse((o) => {
        if (o.isMesh && o.material && o.material.emissive) {
          gateEmissives.push({ mat: o.material, base: o.material.emissiveIntensity || 1 });
        }
      });
    },
  });

  const swirlMat = new THREE.MeshBasicMaterial({ map: portalTexture() });
  const swirl = mesh(new THREE.CircleGeometry(1.34, 44), swirlMat);
  swirl.position.z = -0.02;
  portal.add(swirl);

  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const gemMat = stdMat({
      color: i % 2 ? 0xbfd4ff : 0xd6b8ff,
      emissive: i % 2 ? 0x7fa8ff : 0xb48aff,
      emissiveIntensity: 1.6,
      roughness: 0.25,
    });
    const gem = mesh(new THREE.OctahedronGeometry(0.11, 0), gemMat);
    gem.position.set(Math.cos(a) * 1.76, Math.sin(a) * 1.76, 0.04);
    portal.add(gem);
  }

  const portalGlow = halo('150,110,255');
  portalGlow.scale.set(5.2, 5.2, 1);
  portalGlow.position.z = -0.12;
  portalGlow.visible = true;
  portal.add(portalGlow);
  group.add(portal);

  const portalLight = new THREE.PointLight(0x8f6bff, 28, 14, 2);
  portalLight.position.set(0, 2.55, zBack + 1.5);
  group.add(portalLight);
  lights.push(portalLight);

  // پرتو حجمی بنفش که از دروازه به داخل اتاق می‌تابد
  const gateBeam = makeLightBeam({ color: 0x9b7bff, topRadius: 2.3, bottomRadius: 1.3, height: 3.6, opacity: 0.045, segments: 22 });
  gateBeam.rotation.x = Math.PI / 2;
  gateBeam.position.set(0, 2.55, zBack + 0.42 + 1.8);
  group.add(gateBeam);

  /* ── ستون‌های دو طرف دروازه ── */
  const pillarMat = stdMat({ color: 0x3a3a56, roughness: 0.7, metalness: 0.25, emissive: 0x1a1838, emissiveIntensity: 0.4 });
  for (const x of [-2.55, 2.55]) {
    const pillar = mesh(new THREE.BoxGeometry(0.5, 4.1, 0.55), pillarMat);
    pillar.position.set(x, 2.05, zBack + 0.42);
    group.add(pillar);
    const cap = mesh(new THREE.BoxGeometry(0.7, 0.22, 0.72), stdMat({ color: 0x5a5a86, roughness: 0.55, metalness: 0.35 }));
    cap.position.set(x, 4.12, zBack + 0.42);
    group.add(cap);
    colliders.push({ min: { x: x - 0.32, z: zBack }, max: { x: x + 0.32, z: zBack + 0.75 } });
  }

  /* ── دایرهٔ نورانی روی زمین ── */
  const floorRunesTex = canvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(150,120,255,0.35)');
      g.addColorStop(0.6, 'rgba(120,90,230,0.18)');
      g.addColorStop(1, 'rgba(90,60,200,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(200,180,255,0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 220, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(190,170,255,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 176, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '30px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220,205,255,0.7)';
      const runes = ['☾', '✦', '☀', '≈', '⚡'];
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        ctx.fillText(runes[i % runes.length], w / 2 + Math.cos(a) * 198, h / 2 + Math.sin(a) * 198);
      }
    },
    { wrap: false }
  );
  const floorCircle = mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({ map: floorRunesTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  floorCircle.rotation.x = -Math.PI / 2;
  floorCircle.position.set(0, 0.022, -0.35);
  group.add(floorCircle);

  /* ── پنج سنگ رون روی پایه‌ها ── */
  const runes = [];
  const slabMat = stdMat({ color: 0x28283e, roughness: 0.5, metalness: 0.3, emissive: 0x5a44c8, emissiveIntensity: 0.15 });
  ROOM14_RUNES.forEach((rune, i) => {
    const [x, z] = PEDESTAL_SPOTS[i];
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.add(makePedestal());

    const slab = mesh(new THREE.BoxGeometry(0.46, 0.54, 0.13), slabMat);
    slab.position.y = 1.34;
    g.add(slab);
    const icon = mesh(
      new THREE.PlaneGeometry(0.38, 0.38),
      new THREE.MeshBasicMaterial({ map: runeIconTexture(rune.icon), transparent: true, depthWrite: false })
    );
    icon.position.set(0, 1.36, 0.075);
    g.add(icon);
    const glow = halo('170,140,255');
    glow.scale.set(0.85, 0.85, 1);
    glow.position.set(0, 1.34, 0.14);
    g.add(glow);
    const tag = textPlane(rune.name, {
      w: 0.64,
      h: 0.16,
      size: 42,
      fg: '#e8deff',
      bg: 'rgba(18,14,36,0.88)',
    });
    tag.position.set(0, 1.82, 0.02);
    g.add(tag);

    group.add(g);
    colliders.push({ min: { x: x - 0.32, z: z - 0.32 }, max: { x: x + 0.32, z: z + 0.32 } });
    runes.push({ g, slab, glow, icon, x, z, pulse: 0 });
    hotspots.push({
      id: `rune-${rune.id}`,
      object: g,
      label: `لمس رون ${rune.name} ${rune.icon}`,
      type: 'rune',
      payload: rune.id,
    });
  });

  /* ── لوح شعر روی دیوار غربی ── */
  const tablet = makeClueBoard(ROOM14_POEM, {
    title: 'لوح سنگی دروازهٔ ستارگان',
    w: 1.3,
    h: 1.05,
    frame: '#3c3c5c',
    seed: 141,
  });
  tablet.position.set(-ROOM.w / 2 + 0.1, 2.15, 0.7);
  tablet.rotation.y = Math.PI / 2;
  group.add(tablet);
  hotspots.push({ id: 'gate-tablet', object: tablet, label: 'خواندن لوح شعر 📜', type: 'clue' });

  /* ── مشعل‌های دو طرف و نور پرکننده ── */
  const torches = [];
  for (const x of [-4.1, 4.1]) {
    const torch = makeTorch();
    torch.position.set(x, 2.25, 1.2);
    torch.userData.light.distance = 12;
    torch.userData.light.intensity = 32;
    group.add(torch);
    torches.push(torch);
  }
  const fill = new THREE.PointLight(0x7fa8ff, 18, 14, 2);
  fill.position.set(0, 3.8, 1.6);
  group.add(fill);

  /* ── کریستال‌های شناور و غبار ستاره‌ای ── */
  const crystals = [];
  for (const [x, y, z, r] of [
    [-3.3, 3.6, -1.8, 0.16],
    [3.3, 3.8, -1.6, 0.14],
    [-2.4, 4.2, 1.2, 0.12],
    [2.6, 4.1, 1.0, 0.15],
    [0, 4.35, 0.6, 0.13],
  ]) {
    const mat = stdMat({ color: 0x8a78e8, emissive: 0x8a6aff, emissiveIntensity: 1.1, roughness: 0.2, metalness: 0.3 });
    const crystal = mesh(new THREE.OctahedronGeometry(r, 0), mat);
    crystal.position.set(x, y, z);
    crystal.scale.set(1, 1.6, 1);
    group.add(crystal);
    crystals.push({ mesh: crystal, baseY: y, phase: x + z });
  }

  const dustCount = 170;
  const dustPos = new Float32Array(dustCount * 3);
  let seed = 90210;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < dustCount; i += 1) {
    dustPos[i * 3] = (rnd() - 0.5) * (ROOM.w - 0.8);
    dustPos[i * 3 + 1] = 0.4 + rnd() * (ROOM.h - 0.8);
    dustPos[i * 3 + 2] = (rnd() - 0.5) * (ROOM.d - 0.8);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xd8ccff, size: 0.06, transparent: true, opacity: 0.75, depthWrite: false })
  );
  group.add(dust);

  const lastUsed = [];
  let solvedPrev = false;
  let gateOpen = 0;

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 3.35], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.46, color: 0x6c72bc },
    hemi: { sky: 0x8c88e2, ground: 0x1e1c36, intensity: 0.56 },
    fog: new THREE.FogExp2(0x080a1c, 0.012),
    update(state, dt, t) {
      const progress = state?.progress || [];
      const solved = Boolean(state?.solved);
      if (solved && !solvedPrev) {
        solvedPrev = true;
        playSfx('gate', { pos: [0, 2.4, zBack + 1.2], life: 4.2 });
        setTimeout(() => playSfx('chime', { pos: [0, 2.4, zBack + 1.6], life: 3.4 }), 900);
      } else if (!solved) {
        solvedPrev = false;
      }
      gateOpen = solved ? Math.min(1, gateOpen + dt / 1.5) : Math.max(0, gateOpen - dt * 1.5);
      const openEase = gateOpen * gateOpen * (3 - 2 * gateOpen);

      swirl.rotation.z -= dt * (0.18 + openEase * 1.8);
      ringMat.emissiveIntensity = 1.4 + Math.sin(t * 2.2) * 0.35;
      ringMat.emissive.setHSL(0.72 + Math.sin(t * 0.5) * 0.04, 0.8, 0.68);
      for (const g of gateEmissives) {
        g.mat.emissiveIntensity = g.base * (0.85 + Math.sin(t * 2.2) * 0.2 + openEase * 0.9);
      }
      portalGlow.material.opacity = 0.42 + openEase * 0.32 + Math.sin(t * 1.6) * 0.1;
      portalGlow.scale.setScalar(1 + openEase * 0.25);
      portalLight.intensity = 28 + openEase * 48 + Math.sin(t * 2.1) * 3;
      gateBeam.material.opacity = 0.045 + openEase * 0.085 + Math.sin(t * 1.3) * 0.012;
      floorCircle.rotation.z += dt * (0.05 + openEase * 0.3);
      floorCircle.material.opacity = 0.82 + openEase * 0.18;

      ROOM14_RUNES.forEach((rune, i) => {
        const used = solved || progress.includes(rune.id);
        if (lastUsed[i] !== used) {
          const first = lastUsed[i] === undefined;
          lastUsed[i] = used;
          runes[i].glow.visible = used;
          runes[i].slab.material.emissiveIntensity = used ? 0.9 : 0.15;
          runes[i].icon.material.color.set(used ? 0xffffff : 0xa89ccc);
          if (used && !first && !solved) {
            runes[i].pulse = 1;
            playSfx('rune', { pos: [runes[i].x, 1.4, runes[i].z], freq: 560 + i * 105 });
          }
        }
        if (used) {
          const pulse = runes[i].pulse;
          runes[i].pulse = Math.max(0, pulse - dt * 1.25);
          runes[i].glow.material.opacity = 0.62 + pulse * 0.35 + Math.sin(t * 3 + i * 1.3) * 0.14;
          runes[i].glow.scale.setScalar(0.85 + pulse * 0.7);
          runes[i].slab.position.y = 1.34 + pulse * 0.07 + Math.sin(t * 1.9 + i) * 0.008;
          runes[i].icon.position.y = 1.36 + pulse * 0.07 + Math.sin(t * 1.9 + i) * 0.008;
        } else {
          runes[i].slab.position.y = 1.34;
          runes[i].icon.position.y = 1.36;
        }
      });
      crystals.forEach((c) => {
        c.mesh.position.y = c.baseY + Math.sin(t * 0.9 + c.phase) * (0.12 + openEase * 0.12);
        c.mesh.rotation.y += dt * (0.5 + openEase * 2.4);
      });
      dust.material.opacity = 0.62 + openEase * 0.18 + Math.sin(t * 1.1) * 0.12;
      torches.forEach((torch, i) => {
        torch.userData.light.intensity = 32 + Math.sin(t * 10.8 + i * 2) * 3 + Math.sin(t * 4.1 + i) * 1.8;
        torch.userData.flame.scale.setScalar(0.9 + Math.sin(t * 12 + i) * 0.15);
      });
      fill.intensity = 18 + openEase * 20 + Math.sin(t * 0.9) * 1.4;
    },
  };
}
