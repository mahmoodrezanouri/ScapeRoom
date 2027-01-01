// اتاق ۳ — اتاق نور: ۹ چراغ دیواری که روشنایی واقعی اتاق را می‌سازند
import * as THREE from 'three';
import { faDigits } from '../../lib/format.js';
import {
  makeStoneShell,
  makeWindowMoon,
  makeSconce,
  makeBench,
  stdMat,
  metalMat,
  mesh,
} from '../props.js';
import { canvasTexture, rugTexture } from '../textures.js';

const ROOM = { w: 7, d: 6, h: 3.2 };

export function buildRoom3() {
  const shell = makeStoneShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lamps = [];
  const lampLights = [];
  const lampBulbs = [];
  const lampHalos = [];

  /* ── فرش و نیمکت ── */
  const rug = mesh(
    new THREE.PlaneGeometry(2.9, 2.0),
    stdMat({ map: rugTexture(), roughness: 0.96, metalness: 0 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.15, 0.016, 0.95);
  group.add(rug);

  const bench = makeBench();
  bench.position.set(1.0, 0, 2.68);
  group.add(bench);
  colliders.push({ min: { x: 0.15, z: 2.4 }, max: { x: 1.85, z: 3.0 } });

  /* ── پنجرهٔ مهتابی روی دیوار غربی + نور ماه ── */
  const win = makeWindowMoon(1.15, 1.35);
  win.position.set(-ROOM.w / 2 + 0.05, 1.95, -0.4);
  win.rotation.y = Math.PI / 2;
  group.add(win);

  const moonTarget = new THREE.Vector3(0.9, 0.15, 0.9);
  const moon = new THREE.SpotLight(0x9db6e2, 24, 13, 0.68, 0.85, 2);
  moon.position.set(-ROOM.w / 2 + 0.35, 2.35, -0.4);
  moon.target.position.copy(moonTarget);
  group.add(moon);
  group.add(moon.target);

  const beamTex = canvasTexture(
    64,
    256,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(160,190,255,0.55)');
      g.addColorStop(1, 'rgba(160,190,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );
  const beamTop = new THREE.Vector3(-ROOM.w / 2 + 0.25, 2.25, -0.4);
  const beamBottom = new THREE.Vector3(0.75, 0.02, 0.8);
  const beamDir = beamTop.clone().sub(beamBottom);
  const beamLen = beamDir.length();
  const beam = mesh(
    new THREE.ConeGeometry(1.25, beamLen, 20, 1, true),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beam.position.copy(beamTop).add(beamBottom).multiplyScalar(0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamDir.clone().normalize());
  group.add(beam);

  const poolTex = canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(160,190,255,0.24)');
      g.addColorStop(1, 'rgba(160,190,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );
  const pool = mesh(
    new THREE.PlaneGeometry(3.0, 2.4),
    new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.rotation.z = 0.5;
  pool.position.set(0.75, 0.025, 0.8);
  group.add(pool);

  /* ── هالهٔ درخشش چراغ‌ها ── */
  const haloTex = canvasTexture(
    128,
    128,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,236,190,1)');
      g.addColorStop(0.25, 'rgba(255,200,120,0.65)');
      g.addColorStop(0.6, 'rgba(255,170,80,0.2)');
      g.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );

  /* ── دیوار چراغ‌ها (دیوار شمالی) ── */
  const wallTex = canvasTexture(
    640,
    560,
    (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1a2233');
      bg.addColorStop(0.55, '#121826');
      bg.addColorStop(1, '#0c101a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      // نقش هندسی آرت‌دکو
      ctx.strokeStyle = 'rgba(214,176,104,0.16)';
      ctx.lineWidth = 3;
      ctx.strokeRect(22, 22, w - 44, h - 44);
      ctx.strokeStyle = 'rgba(214,176,104,0.1)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(34, 34, w - 68, h - 68);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      for (let i = 0; i < 3; i += 1) {
        ctx.strokeStyle = `rgba(190,160,110,${0.1 - i * 0.025})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 150 + i * 60, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let k = 0; k < 16; k += 1) {
        const a = (k / 16) * Math.PI * 2;
        ctx.strokeStyle = 'rgba(190,160,110,0.09)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 80, Math.sin(a) * 80);
        ctx.lineTo(Math.cos(a) * 250, Math.sin(a) * 250);
        ctx.stroke();
        ctx.fillStyle = 'rgba(214,176,104,0.28)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 250, Math.sin(a) * 250, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      for (let i = 0; i < 900; i += 1) {
        ctx.fillStyle = `rgba(255,255,255,${(i % 7) * 0.004})`;
        ctx.fillRect((i * 197) % w, (i * 113) % h, 2, 2);
      }
    },
    { wrap: false }
  );
  const wallPanel = mesh(new THREE.BoxGeometry(3.1, 2.7, 0.08), stdMat({ map: wallTex, roughness: 0.62, metalness: 0.25 }));
  wallPanel.position.set(0, 1.74, -ROOM.d / 2 + 0.06);
  group.add(wallPanel);

  // قاب چوبی-برنجی دور پنل
  const frameWood = stdMat({ color: 0x3a2a1a, roughness: 0.48, metalness: 0.3 });
  const frameBrass = metalMat({ color: 0xb08a3a, roughness: 0.32, metalness: 0.9 });
  const fz = -ROOM.d / 2 + 0.1;
  const frameBars = [
    [new THREE.BoxGeometry(3.32, 0.1, 0.16), 0, 3.14, fz],
    [new THREE.BoxGeometry(3.32, 0.1, 0.16), 0, 0.34, fz],
    [new THREE.BoxGeometry(0.1, 2.9, 0.16), -1.61, 1.74, fz],
    [new THREE.BoxGeometry(0.1, 2.9, 0.16), 1.61, 1.74, fz],
  ];
  for (const [geo, x, y, z] of frameBars) {
    const m = mesh(geo, frameWood);
    m.position.set(x, y, z);
    group.add(m);
  }
  const brassBars = [
    [new THREE.BoxGeometry(3.14, 0.025, 0.03), 0, 3.075, -ROOM.d / 2 + 0.17],
    [new THREE.BoxGeometry(3.14, 0.025, 0.03), 0, 0.405, -ROOM.d / 2 + 0.17],
    [new THREE.BoxGeometry(0.025, 2.7, 0.03), -1.555, 1.74, -ROOM.d / 2 + 0.17],
    [new THREE.BoxGeometry(0.025, 2.7, 0.03), 1.555, 1.74, -ROOM.d / 2 + 0.17],
  ];
  for (const [geo, x, y, z] of brassBars) {
    const m = mesh(geo, frameBrass);
    m.position.set(x, y, z);
    group.add(m);
  }

  const brass = metalMat({ color: 0xb08a3a, roughness: 0.32, metalness: 0.9 });
  for (let i = 0; i < 9; i += 1) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const lamp = new THREE.Group();
    const back = mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.05, 18), brass);
    back.rotation.x = Math.PI / 2;
    lamp.add(back);
    const ring = mesh(new THREE.TorusGeometry(0.095, 0.016, 10, 28), brass);
    ring.position.z = 0.05;
    lamp.add(ring);
    const bulbMat = stdMat({ color: 0x3a3428, emissive: 0xffc36b, emissiveIntensity: 0.03, roughness: 0.25 });
    const bulb = mesh(new THREE.SphereGeometry(0.075, 18, 18), bulbMat);
    bulb.position.z = 0.085;
    lamp.add(bulb);
    const cap = mesh(
      new THREE.ConeGeometry(0.11, 0.1, 16, 1, true),
      stdMat({ color: 0x7a6844, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide })
    );
    cap.position.z = 0.02;
    cap.rotation.x = -Math.PI / 2;
    lamp.add(cap);

    const halo = mesh(
      new THREE.PlaneGeometry(0.62, 0.62),
      new THREE.MeshBasicMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.z = 0.13;
    halo.visible = false;
    lamp.add(halo);

    const light = new THREE.PointLight(0xffc070, 12, 7, 2);
    light.position.z = 0.55;
    light.visible = false;
    lamp.add(light);

    lamp.position.set(-0.9 + col * 0.9, 1.14 + (2 - row) * 0.6, -ROOM.d / 2 + 0.14);
    group.add(lamp);
    lamps.push(lamp);
    lampLights.push(light);
    lampBulbs.push(bulb);
    lampHalos.push(halo);
    hotspots.push({
      id: `lamp-${i}`,
      object: lamp,
      label: `چراغ ${faDigits(i + 1)}`,
      type: 'lamp',
      payload: i,
    });
  }

  /* ── شمعدان‌های دیواری روی دیوار شرقی ── */
  const sconceA = makeSconce();
  sconceA.position.set(ROOM.w / 2 - 0.12, 2.1, 1.5);
  sconceA.rotation.y = -Math.PI / 2;
  sconceA.userData.light.intensity = 8;
  sconceA.userData.light.distance = 6;
  group.add(sconceA);
  const sconceB = makeSconce();
  sconceB.position.set(ROOM.w / 2 - 0.12, 2.1, -1.3);
  sconceB.rotation.y = -Math.PI / 2;
  sconceB.userData.light.intensity = 8;
  sconceB.userData.light.distance = 6;
  group.add(sconceB);

  const lastState = [...Array(9)].map(() => null);

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.1], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.3, color: 0x93a4c8 },
    hemi: { sky: 0x9fb6e4, ground: 0x4a3626, intensity: 0.4 },
    fog: new THREE.FogExp2(0x0d1422, 0.014),
    update(state, dt, t) {
      const lights = state?.lights || [];
      for (let i = 0; i < 9; i += 1) {
        const on = Boolean(lights[i]);
        if (lastState[i] !== on) {
          lastState[i] = on;
          lampLights[i].visible = on;
          lampHalos[i].visible = on;
          lampBulbs[i].material.emissiveIntensity = on ? 3.4 : 0.03;
          lampBulbs[i].material.color.set(on ? 0xfff0cc : 0x3a3428);
        }
        if (on) {
          lampLights[i].intensity = 12 + Math.sin(t * 7 + i * 1.7) * 0.7;
          const s = 0.95 + Math.sin(t * 5 + i * 1.3) * 0.08;
          lampHalos[i].scale.setScalar(s);
          lampHalos[i].material.opacity = 0.66 + Math.sin(t * 6 + i) * 0.08;
        }
      }
      beam.material.opacity = 0.075 + Math.sin(t * 0.7) * 0.015;
      moon.intensity = 24 + Math.sin(t * 0.9) * 1.4;
      sconceA.userData.light.intensity = 8 + Math.sin(t * 6.9) * 0.5;
      sconceB.userData.light.intensity = 8 + Math.sin(t * 7.4 + 1.4) * 0.5;
    },
  };
}
