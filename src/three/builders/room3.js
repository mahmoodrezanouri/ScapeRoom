// اتاق ۳ — اتاق نور: ۹ چراغ دیواری که روشنایی واقعی اتاق را می‌سازند
import * as THREE from 'three';
import { faDigits } from '../../lib/format.js';
import {
  makeStoneShell,
  makeWindowMoon,
  stdMat,
  metalMat,
  mesh,
} from '../props.js';
import { canvasTexture } from '../textures.js';

const ROOM = { w: 7, d: 6, h: 3.2 };

export function buildRoom3() {
  const shell = makeStoneShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lamps = [];
  const lampLights = [];

  /* ── پنجرهٔ کوچک بالا + نور ماه ── */
  const win = makeWindowMoon(0.9, 1.1);
  win.position.set(0, 2.55, -ROOM.d / 2 + 0.06);
  group.add(win);

  const moon = new THREE.SpotLight(0x9db8e8, 30, 12, 0.5, 0.5, 2);
  moon.position.set(0, 2.7, -ROOM.d / 2 + 0.4);
  moon.target.position.set(0.4, 0, 1.6);
  group.add(moon);
  group.add(moon.target);

  const beamTex = canvasTexture(
    64,
    256,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(150,180,255,0.5)');
      g.addColorStop(1, 'rgba(150,180,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );
  const beam = mesh(
    new THREE.ConeGeometry(1.15, 4.6, 18, 1, true),
    new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  beam.position.set(0.25, 1.35, -ROOM.d / 2 + 2.3);
  beam.rotation.x = 0.18;
  group.add(beam);

  const poolTex = canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(160,190,255,0.35)');
      g.addColorStop(1, 'rgba(160,190,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );
  const pool = mesh(new THREE.PlaneGeometry(2.6, 3.4), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0.35, 0.02, 1.2);
  group.add(pool);

  /* ── دیوار چراغ‌ها ── */
  const wallPanel = mesh(
    new THREE.BoxGeometry(2.5, 2.5, 0.08),
    stdMat({ map: canvasTexture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#1a1712';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(245,185,66,0.22)';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      for (let i = 0; i < 40; i += 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(20 + (i * 67) % (w - 40), 20 + (i * 131) % (h - 40), 4, 4);
      }
    }, { wrap: false }), roughness: 0.85 })
  );
  wallPanel.position.set(0, 1.62, -ROOM.d / 2 + 0.05);
  group.add(wallPanel);

  const brass = metalMat({ color: 0x9a7a3a, roughness: 0.35, metalness: 0.9 });
  for (let i = 0; i < 9; i += 1) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const lamp = new THREE.Group();
    const back = mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 14), brass);
    back.rotation.x = Math.PI / 2;
    lamp.add(back);
    const ring = mesh(new THREE.TorusGeometry(0.085, 0.014, 10, 26), brass);
    ring.position.z = 0.05;
    lamp.add(ring);
    const bulb = mesh(
      new THREE.SphereGeometry(0.065, 16, 16),
      stdMat({ color: 0x3a3428, emissive: 0xffc36b, emissiveIntensity: 0.05, roughness: 0.3 })
    );
    bulb.position.z = 0.07;
    lamp.add(bulb);
    const cap = mesh(new THREE.ConeGeometry(0.1, 0.09, 14, 1, true), stdMat({ color: 0x6a5a3a, roughness: 0.5, side: THREE.DoubleSide }));
    cap.position.z = 0.02;
    cap.rotation.x = -Math.PI / 2;
    lamp.add(cap);

    const light = new THREE.PointLight(0xffc36b, 2.6, 4.2, 2);
    light.position.z = 0.3;
    lamp.add(light);

    lamp.position.set(-0.85 + col * 0.85, 0.85 + (2 - row) * 0.78, -ROOM.d / 2 + 0.13);
    group.add(lamp);
    lamps.push(lamp);
    lampLights.push(light);
    hotspots.push({
      id: `lamp-${i}`,
      object: lamp,
      label: `چراغ ${faDigits(i + 1)}`,
      type: 'lamp',
      payload: i,
    });
  }

  const lastState = [...Array(9)].map(() => null);

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.1], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.05, color: 0x4a5570 },
    hemi: { sky: 0x2a3448, ground: 0x14100c, intensity: 0.09 },
    fog: new THREE.FogExp2(0x05070c, 0.05),
    update(state, dt, t) {
      const lights = state?.lights || [];
      let lit = 0;
      for (let i = 0; i < 9; i += 1) {
        const on = Boolean(lights[i]);
        if (on) lit += 1;
        if (lastState[i] !== on) {
          lastState[i] = on;
          lampLights[i].visible = on;
          lamps[i].children[2].material.emissiveIntensity = on ? 2.2 : 0.05;
          lamps[i].children[2].material.color.set(on ? 0xffe9c0 : 0x3a3428);
        }
        if (on) {
          lampLights[i].intensity = 2.6 + Math.sin(t * 9 + i * 1.7) * 0.22;
        }
      }
      beam.material.opacity = 0.13 + Math.sin(t * 0.7) * 0.03;
      moon.intensity = 30 + Math.sin(t * 0.9) * 2;
    },
  };
}
