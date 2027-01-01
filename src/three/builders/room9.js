// اتاق ۹ — آشپزخانهٔ جادو: دیگ روی اجاق، چهار سبوی پیمانه‌ای و تخته‌سیاه دستور پخت
import * as THREE from 'three';
import {
  makeShell,
  makeSconce,
  stdMat,
  metalMat,
  mesh,
  blobShadow,
} from '../props.js';
import { plasterTexture, stoneTexture, panelWoodTexture } from '../textures.js';
import { ROOM9_JARS, ROOM9_CLUES } from '../../../shared/content.js';
import { makeSign, makePendant, textPlane, halo } from './kit.js';
import { playSfx } from '../../lib/sound.js';

const ROOM = { w: 8.6, d: 7, h: 3.7 };

export function buildRoom9() {
  const shell = makeShell({
    w: ROOM.w,
    d: ROOM.d,
    h: ROOM.h,
    wall: plasterTexture([3, 1.5]),
    floor: stoneTexture([4, 4]),
    ceiling: panelWoodTexture([3, 3]),
  });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── تیرهای چوبی سقف ── */
  const beamMat = stdMat({ color: 0x3a2416, roughness: 0.65 });
  for (const z of [-2.2, 0, 2.2]) {
    const beam = mesh(new THREE.BoxGeometry(ROOM.w, 0.14, 0.2), beamMat);
    beam.position.set(0, ROOM.h - 0.08, z);
    group.add(beam);
  }

  /* ── نورها ── */
  const pendA = makePendant(0xffdcae, 32, 11);
  pendA.position.set(-1.7, ROOM.h - 1.05, 0.4);
  group.add(pendA);
  lights.push(pendA.userData.light);
  const pendB = makePendant(0xffdcae, 32, 11);
  pendB.position.set(1.7, ROOM.h - 1.05, 0.4);
  group.add(pendB);
  lights.push(pendB.userData.light);

  const boardSpot = new THREE.SpotLight(0xffe8c4, 34, 9, 0.85, 0.7, 2);
  boardSpot.position.set(0, ROOM.h - 0.4, -1.2);
  boardSpot.target.position.set(0, 2.35, -ROOM.d / 2);
  group.add(boardSpot);
  group.add(boardSpot.target);

  const ember = new THREE.PointLight(0xff9a4a, 14, 7, 2);
  ember.position.set(0, 1.45, 0.35);
  group.add(ember);

  const sconceL = makeSconce();
  sconceL.position.set(-ROOM.w / 2 + 0.14, 2.2, 1.1);
  sconceL.rotation.y = Math.PI / 2;
  sconceL.userData.light.intensity = 8;
  sconceL.userData.light.distance = 6;
  group.add(sconceL);

  /* ── تخته‌سیاه دستور پخت روی دیوار پشتی ── */
  const blackboard = makeSign(2.5, 1.7, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#22302a');
    bg.addColorStop(1, '#17211d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(240,235,220,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '800 40px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('دستور پخت سوپ جادویی', w / 2, h * 0.14, w - 70);
    ctx.strokeStyle = 'rgba(255,233,184,0.35)';
    ctx.beginPath();
    ctx.moveTo(70, h * 0.225);
    ctx.lineTo(w - 70, h * 0.225);
    ctx.stroke();
    ctx.font = '600 32px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
    ctx.fillStyle = '#f2f0e4';
    ROOM9_CLUES.slice(1).forEach((line, i) => {
      ctx.fillText(line, w / 2, h * (0.33 + i * 0.15), w - 80);
    });
    ctx.font = '600 26px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
    ctx.fillStyle = 'rgba(255,233,184,0.7)';
    ctx.fillText('سپس دیگ را بپز!', w / 2, h * 0.915);
  });
  blackboard.position.set(0, 2.58, -ROOM.d / 2 + 0.1);
  group.add(blackboard);
  hotspots.push({ id: 'recipe-board', object: blackboard, label: 'خواندن دستور پخت روی تخته‌سیاه 📜', type: 'clue' });

  /* ── کانتر و ظرف‌ها ── */
  const woodMat = stdMat({ map: panelWoodTexture([2, 1]), color: 0x8a6038, roughness: 0.6 });
  const stoneMat = stdMat({ map: stoneTexture([2, 0.3]), color: 0xd8c8b4, roughness: 0.7 });
  const counter = mesh(new THREE.BoxGeometry(6.15, 0.86, 0.78), woodMat);
  counter.position.set(0, 0.43, -2.16);
  group.add(counter);
  const counterTop = mesh(new THREE.BoxGeometry(6.3, 0.08, 0.9), stoneMat);
  counterTop.position.set(0, 0.9, -2.16);
  group.add(counterTop);
  for (let i = 0; i < 4; i += 1) {
    const drawer = mesh(new THREE.BoxGeometry(1.36, 0.56, 0.04), stdMat({ color: 0x6f4a28, roughness: 0.65 }));
    drawer.position.set(-2.25 + i * 1.5, 0.45, -1.75);
    group.add(drawer);
    const handle = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8), metalMat({ color: 0xc8a04a, roughness: 0.3 }));
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-2.25 + i * 1.5, 0.5, -1.715);
    group.add(handle);
  }
  colliders.push({ min: { x: -3.15, z: -2.62 }, max: { x: 3.15, z: -1.7 } });

  /* ── چهار سبو ── */
  const jars = {};
  ROOM9_JARS.forEach((jar, i) => {
    const x = -2.1 + i * 1.4;
    const g = new THREE.Group();
    g.position.set(x, 0.94, -2.16);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xcfe2ea,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const glass = mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.4, 18, 1, true), glassMat);
    glass.position.y = 0.22;
    g.add(glass);

    const fillGeo = new THREE.CylinderGeometry(0.145, 0.155, 0.3, 16).translate(0, 0.15, 0);
    const fillMat = stdMat({ color: jar.color, emissive: jar.color, emissiveIntensity: 0.12, roughness: 0.6 });
    const fill = mesh(fillGeo, fillMat);
    fill.position.y = 0.05;
    g.add(fill);

    const lid = mesh(new THREE.CylinderGeometry(0.185, 0.18, 0.05, 18), stdMat({ color: 0x7a5a38, roughness: 0.6 }));
    lid.position.y = 0.44;
    g.add(lid);
    const knob = mesh(new THREE.SphereGeometry(0.04, 10, 8), stdMat({ color: 0x9a7444, roughness: 0.5 }));
    knob.position.y = 0.49;
    g.add(knob);

    const pips = [];
    for (let p = 0; p < 3; p += 1) {
      const pipMat = stdMat({ color: 0x4a4038, emissive: jar.color, emissiveIntensity: 0.05, roughness: 0.35 });
      const pip = mesh(new THREE.SphereGeometry(0.05, 12, 10), pipMat);
      pip.position.set((p - 1) * 0.15, 0.66, 0.04);
      g.add(pip);
      pips.push(pip);
    }

    const tag = textPlane(`${jar.icon} ${jar.name}`, {
      w: 0.46,
      h: 0.12,
      size: 42,
      fg: '#fff0d4',
      bg: 'rgba(26,16,8,0.86)',
    });
    tag.position.set(0, 0.86, 0.02);
    g.add(tag);

    const glow = halo('255,210,140');
    glow.scale.set(0.7, 0.7, 1);
    glow.position.set(0, 0.3, 0.2);
    g.add(glow);

    group.add(g);
    jars[jar.id] = { g, fill, fillMat, pips, glow };
    hotspots.push({
      id: `jar-${jar.id}`,
      object: g,
      label: `یک پیمانه ${jar.name} ${jar.icon}`,
      type: 'jar',
      payload: jar.id,
    });
  });

  /* ── دیگ روی اجاق ── */
  const potGroup = new THREE.Group();
  potGroup.position.set(0, 0, 0.45);
  const stoveMat = metalMat({ color: 0x2e2c30, roughness: 0.55, metalness: 0.7 });
  const stove = mesh(new THREE.BoxGeometry(1.15, 0.72, 1.05), stoveMat);
  stove.position.y = 0.36;
  potGroup.add(stove);
  const fireGlow = mesh(
    new THREE.PlaneGeometry(0.9, 0.74),
    new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  fireGlow.rotation.x = -Math.PI / 2;
  fireGlow.position.set(0, 0.03, 0);
  potGroup.add(fireGlow);
  const potMat = metalMat({ color: 0x26242a, roughness: 0.42, metalness: 0.8 });
  const pot = mesh(new THREE.CylinderGeometry(0.58, 0.44, 0.44, 24), potMat);
  pot.position.y = 0.95;
  potGroup.add(pot);
  const potRim = mesh(new THREE.TorusGeometry(0.58, 0.055, 12, 32), potMat);
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 1.17;
  potGroup.add(potRim);
  for (const side of [-1, 1]) {
    const handle = mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 16, Math.PI), potMat);
    handle.position.set(side * 0.6, 1.02, 0);
    handle.rotation.z = side * Math.PI * 0.5;
    potGroup.add(handle);
  }
  const soupMat = new THREE.MeshBasicMaterial({ color: 0xe89a3e });
  const soup = mesh(new THREE.CircleGeometry(0.53, 28), soupMat);
  soup.rotation.x = -Math.PI / 2;
  soup.position.y = 1.185;
  potGroup.add(soup);
  const steam = halo('255,200,140');
  steam.scale.set(1.5, 1.5, 1);
  steam.rotation.x = -Math.PI / 2;
  steam.position.y = 1.24;
  steam.visible = true;
  potGroup.add(steam);
  const bubbles = [];
  for (let i = 0; i < 5; i += 1) {
    const b = mesh(new THREE.SphereGeometry(0.045, 8, 8), stdMat({ color: 0xffd08a, emissive: 0xffa040, emissiveIntensity: 1.2, roughness: 0.3 }));
    const a = (i / 5) * Math.PI * 2;
    b.position.set(Math.cos(a) * 0.27, 1.2, Math.sin(a) * 0.27);
    potGroup.add(b);
    bubbles.push({ mesh: b, offset: i / 5 });
  }
  const potShadow = blobShadow(0.95);
  potShadow.position.y = 0.014;
  potGroup.add(potShadow);
  group.add(potGroup);
  colliders.push({ min: { x: -0.68, z: -0.23 }, max: { x: 0.68, z: 1.13 } });
  hotspots.push({
    id: 'magic-pot',
    object: potGroup,
    label: 'پختن سوپ جادویی 🍲',
    type: 'cook',
  });

  /* ── تزئینات: قفسه‌ها، ماهیتابه‌ها، نان‌ها ── */
  const shelf = mesh(new THREE.BoxGeometry(0.3, 0.07, 2.2), woodMat);
  shelf.position.set(-ROOM.w / 2 + 0.22, 1.8, -0.2);
  group.add(shelf);
  for (let i = 0; i < 4; i += 1) {
    const loaf = mesh(new THREE.SphereGeometry(0.16, 12, 10), stdMat({ color: 0xc28a4a, roughness: 0.8 }));
    loaf.scale.set(1.25, 0.7, 0.85);
    loaf.position.set(-ROOM.w / 2 + 0.24, 1.93, -1.05 + i * 0.52);
    group.add(loaf);
  }
  const panMat = metalMat({ color: 0x3a3a40, roughness: 0.45, metalness: 0.8 });
  for (let i = 0; i < 3; i += 1) {
    const pan = mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.05, 18), panMat);
    pan.rotation.x = Math.PI / 2;
    pan.position.set(ROOM.w / 2 - 0.16, 2.25 - i * 0.5, -0.6);
    pan.rotation.z = Math.PI / 2;
    group.add(pan);
    const panHandle = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), panMat);
    panHandle.position.set(ROOM.w / 2 - 0.34, 2.25 - i * 0.5, -0.6);
    panHandle.rotation.x = Math.PI / 2;
    group.add(panHandle);
  }

  const basket = mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.34, 16, 1, true), stdMat({ color: 0x9a7442, roughness: 0.85, side: THREE.DoubleSide }));
  basket.position.set(-3.2, 0.17, 1.7);
  group.add(basket);
  const bread1 = mesh(new THREE.SphereGeometry(0.16, 12, 10), stdMat({ color: 0xc8924e, roughness: 0.8 }));
  bread1.scale.set(1.2, 0.8, 1);
  bread1.position.set(-3.2, 0.35, 1.7);
  group.add(bread1);
  colliders.push({ min: { x: -3.62, z: 1.28 }, max: { x: -2.78, z: 2.12 } });

  const lastJar = {};
  const jarFillScale = [0.02, 0.4, 0.7, 1];

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 2.7], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.45, color: 0xac9480 },
    hemi: { sky: 0xb8a48c, ground: 0x3a2a1e, intensity: 0.55 },
    fog: new THREE.FogExp2(0x140f0a, 0.012),
    update(state, dt, t) {
      const counts = state?.jars || {};
      const solved = Boolean(state?.solved);
      ROOM9_JARS.forEach((jar, i) => {
        const count = solved ? 3 : Number(counts[jar.id]) || 0;
        const entry = jars[jar.id];
        if (lastJar[jar.id] !== count) {
          const had = lastJar[jar.id] !== undefined;
          const prev = lastJar[jar.id];
          lastJar[jar.id] = count;
          if (had && count !== prev) {
            playSfx('pour', { pos: [-2.4 + i * 1.2, 1.3, -1.9] });
          }
          entry.fill.scale.y = jarFillScale[count] || 0.02;
          entry.fill.visible = count > 0;
          entry.pips.forEach((pip, p) => {
            const on = p < count;
            pip.material.color.set(on ? jar.color : 0x4a4038);
            pip.material.emissiveIntensity = on ? 1.5 : 0.05;
          });
          entry.glow.visible = count > 0;
        }
        if (count > 0) {
          entry.glow.material.opacity = 0.38 + Math.sin(t * 2.4 + i) * 0.08;
        }
      });
      soupMat.color.setHSL(0.08 + Math.sin(t * 1.4) * 0.012, 0.78, 0.56);
      steam.material.opacity = 0.28 + Math.sin(t * 1.6) * 0.08;
      ember.intensity = 14 + Math.sin(t * 4.6) * 2.4;
      for (const b of bubbles) {
        const phase = (t * 0.36 + b.offset) % 1;
        b.mesh.position.y = 1.19 + phase * 0.2;
        b.mesh.scale.setScalar(1 - phase * 0.6);
        b.mesh.visible = phase < 0.9;
      }
      pendA.userData.light.intensity = 32 + Math.sin(t * 5.3) * 1.2;
      pendB.userData.light.intensity = 32 + Math.sin(t * 4.8 + 1) * 1.2;
      boardSpot.intensity = 34 + Math.sin(t * 1.7) * 2;
    },
  };
}
