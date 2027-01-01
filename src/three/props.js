// سازنده‌های مشترک صحنه: پوستهٔ اتاق، مبلمان، نورها
import * as THREE from 'three';
import {
  canvasTexture,
  woodFloorTexture,
  wainscotTexture,
  wallpaperTexture,
  stoneTexture,
  plasterTexture,
  ceilingTexture,
  metalTexture,
  panelWoodTexture,
  moonWindowTexture,
  bannerTexture,
  globeTexture,
} from './textures.js';
import { makeGlowSprite, makeLightBeam } from './effects.js';

export function mesh(geo, mat) {
  return new THREE.Mesh(geo, mat);
}

export function stdMat(opts) {
  return new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.04, ...opts });
}

export function metalMat(opts) {
  return new THREE.MeshStandardMaterial({ color: 0x8a6b2d, roughness: 0.34, metalness: 0.85, ...opts });
}

export function makeShell({ w, d, h, wall, floor, ceiling, trim = true, crown = true, wainscot = 0 }) {
  const group = new THREE.Group();
  const colliders = [];

  const floorTex = floor || woodFloorTexture([Math.max(2, w / 2.2), Math.max(2, d / 2.2)]);
  const floorMat = stdMat({ map: floorTex, roughness: 0.72, metalness: 0.05 });
  const floorMesh = mesh(new THREE.PlaneGeometry(w, d), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  group.add(floorMesh);

  const ceilMat = stdMat({ map: ceiling || ceilingTexture([w / 2, d / 2]), roughness: 0.95 });
  const ceil = mesh(new THREE.PlaneGeometry(w, d), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = h;
  group.add(ceil);

  const wallMakers = [
    { size: [w, h], pos: [0, h / 2, -d / 2], rotY: 0 },
    { size: [w, h], pos: [0, h / 2, d / 2], rotY: Math.PI },
    { size: [d, h], pos: [-w / 2, h / 2, 0], rotY: Math.PI / 2 },
    { size: [d, h], pos: [w / 2, h / 2, 0], rotY: -Math.PI / 2 },
  ];
  for (const wm of wallMakers) {
    const tex = (wall || wallpaperTexture()).clone();
    tex.needsUpdate = true;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1.5, wm.size[0] / 3.2), Math.max(1, h / 2.6));
    const wallMesh = mesh(new THREE.PlaneGeometry(...wm.size), stdMat({ map: tex, roughness: 0.92 }));
    wallMesh.position.set(...wm.pos);
    wallMesh.rotation.y = wm.rotY;
    group.add(wallMesh);

    if (wainscot > 0) {
      const wt = wainscotTexture([Math.max(2, wm.size[0] / 1.6), 1]).clone();
      wt.needsUpdate = true;
      wt.wrapS = THREE.RepeatWrapping;
      wt.wrapT = THREE.RepeatWrapping;
      wt.repeat.set(Math.max(2, wm.size[0] / 1.6), 1);
      const lower = mesh(new THREE.PlaneGeometry(wm.size[0], wainscot), stdMat({ map: wt, roughness: 0.6 }));
      lower.position.copy(wallMesh.position);
      lower.position.y = wainscot / 2 + 0.02;
      lower.rotation.y = wm.rotY;
      lower.translateZ(0.015);
      group.add(lower);
    }
  }

  if (trim) {
    const trimMat = stdMat({ color: 0x1a0f06, roughness: 0.55 });
    const bb = 0.02;
    const t = 0.14;
    const mk = (len, pos, rotY) => {
      const m = mesh(new THREE.BoxGeometry(len, t, 0.05), trimMat);
      m.position.set(...pos);
      m.rotation.y = rotY;
      group.add(m);
    };
    mk(w, [0, t / 2, -d / 2 + 0.04], 0);
    mk(w, [0, t / 2, d / 2 - 0.04], 0);
    mk(d, [-w / 2 + 0.04, t / 2, 0], Math.PI / 2);
    mk(d, [w / 2 - 0.04, t / 2, 0], Math.PI / 2);
    if (crown) {
      const cm = stdMat({ color: 0x241608, roughness: 0.6 });
      const mkc = (len, pos, rotY) => {
        const m = mesh(new THREE.BoxGeometry(len, 0.1, 0.07), cm);
        m.position.set(...pos);
        m.rotation.y = rotY;
        group.add(m);
      };
      mkc(w, [0, h - 0.05, -d / 2 + 0.05], 0);
      mkc(w, [0, h - 0.05, d / 2 - 0.05], 0);
      mkc(d, [-w / 2 + 0.05, h - 0.05, 0], Math.PI / 2);
      mkc(d, [w / 2 - 0.05, h - 0.05, 0], Math.PI / 2);
    }
  }

  return {
    group,
    colliders,
    bounds: { min: { x: -w / 2 + 0.42, z: -d / 2 + 0.42 }, max: { x: w / 2 - 0.42, z: d / 2 - 0.42 } },
    size: { w, d, h },
  };
}

export function makeStoneShell(opts) {
  return makeShell({
    ...opts,
    wall: opts.wall || stoneTexture(),
    floor: opts.floor || stoneTexture([3, 3]),
    ceiling: opts.ceiling || stoneTexture([2.4, 2.4]),
  });
}

export function blobShadow(r = 1) {
  const tex = canvasTexture(
    128,
    128,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(0,0,0,0.5)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );
  const m = mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  return m;
}

export function makeChandelier() {
  const g = new THREE.Group();
  const brass = metalMat({ color: 0xa08040 });
  const ring = mesh(new THREE.TorusGeometry(0.34, 0.028, 10, 40), brass);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 0.34;
    const z = Math.sin(a) * 0.34;
    const cup = mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.05, 8), brass);
    cup.position.set(x, 0.05, z);
    g.add(cup);
    const candle = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), stdMat({ color: 0xf2e3c2, roughness: 0.5 }));
    candle.position.set(x, 0.12, z);
    g.add(candle);
    const flame = mesh(new THREE.ConeGeometry(0.014, 0.05, 8), new THREE.MeshBasicMaterial({ color: 0xffc46b }));
    flame.position.set(x, 0.2, z);
    g.add(flame);
  }
  const stem = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), brass);
  stem.position.y = 0.35;
  g.add(stem);
  const light = new THREE.PointLight(0xffbe7a, 26, 10, 2);
  light.position.y = 0.18;
  g.add(light);
  g.userData.light = light;
  g.userData.flames = g.children.filter((c) => c.material && c.material.type === 'MeshBasicMaterial');
  // پرتو حجمی و هالهٔ نور شمع‌ها
  const beam = makeLightBeam({ color: 0xffc27a, topRadius: 0.14, bottomRadius: 1.85, height: 2.7, opacity: 0.042, segments: 20 });
  beam.position.y = 0.15 - 1.35;
  g.add(beam);
  const halo = makeGlowSprite(0xffc27a, 0.2, 0.92);
  halo.position.y = 0.18;
  g.add(halo);
  g.userData.beam = beam;
  g.userData.halo = halo;
  return g;
}

export function makeSconce() {
  const g = new THREE.Group();
  const brass = metalMat({ color: 0x9a7a3a });
  const back = mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.05, 10), brass);
  back.rotation.x = Math.PI / 2;
  g.add(back);
  const arm = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), brass);
  arm.rotation.z = Math.PI / 2.4;
  arm.position.set(0.08, 0.06, 0);
  g.add(arm);
  const bowl = mesh(new THREE.CylinderGeometry(0.055, 0.02, 0.06, 10), brass);
  bowl.position.set(0.17, 0.13, 0);
  g.add(bowl);
  const glass = mesh(new THREE.SphereGeometry(0.045, 12, 12), stdMat({ color: 0xffe9c0, emissive: 0xffc36b, emissiveIntensity: 1.6, roughness: 0.4 }));
  glass.position.set(0.17, 0.17, 0);
  g.add(glass);
  const light = new THREE.PointLight(0xffb46b, 7, 5, 2);
  light.position.set(0.2, 0.2, 0.12);
  g.add(light);
  const halo = makeGlowSprite(0xffc070, 0.32, 0.42);
  halo.position.set(0.17, 0.17, 0.06);
  g.add(halo);
  g.userData.light = light;
  g.userData.halo = halo;
  return g;
}

export function makeTorch() {
  const g = new THREE.Group();
  const iron = metalMat({ color: 0x3a3a40, roughness: 0.5, metalness: 0.8 });
  const handle = mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.5, 8), iron);
  g.add(handle);
  const bowl = mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.12, 10), iron);
  bowl.position.y = 0.3;
  g.add(bowl);
  const coal = mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff5a1e }));
  coal.position.y = 0.38;
  g.add(coal);
  const flame = mesh(new THREE.ConeGeometry(0.06, 0.22, 10), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.92 }));
  flame.position.y = 0.48;
  g.add(flame);
  const light = new THREE.PointLight(0xff9440, 16, 8, 2);
  light.position.y = 0.5;
  g.add(light);
  // هالهٔ شعله + پرتو حجمی رو به بالا + جرقه‌های ریز
  const halo = makeGlowSprite(0xffa24a, 0.34, 0.68);
  halo.position.y = 0.48;
  g.add(halo);
  const beam = makeLightBeam({ color: 0xff9a4a, topRadius: 0.52, bottomRadius: 0.07, height: 0.95, opacity: 0.07, segments: 12 });
  beam.position.y = 0.95;
  g.add(beam);
  g.userData.light = light;
  g.userData.flame = flame;
  g.userData.coal = coal;
  g.userData.halo = halo;
  g.userData.beam = beam;
  return g;
}

export function makeDoor(width = 1.5, height = 2.7, { ironBands = false } = {}) {
  const g = new THREE.Group();
  const woodMat = stdMat({ map: panelWoodTexture([1, 1]), roughness: 0.62 });
  const door = mesh(new THREE.BoxGeometry(width, height, 0.12), woodMat);
  door.position.y = height / 2;
  g.add(door);
  const panelInset = (x, y, pw, ph) => {
    const p = mesh(new THREE.BoxGeometry(pw, ph, 0.02), stdMat({ map: panelWoodTexture([1, 1]), color: 0xcbb597, roughness: 0.6 }));
    p.position.set(x, y, 0.062);
    g.add(p);
    const f = mesh(new THREE.BoxGeometry(pw + 0.06, ph + 0.06, 0.012), stdMat({ color: 0x241305, roughness: 0.5 }));
    f.position.set(x, y, 0.056);
    g.add(f);
  };
  panelInset(0, height * 0.72, width * 0.62, height * 0.34);
  panelInset(0, height * 0.28, width * 0.68, height * 0.36);
  if (ironBands) {
    const iron = metalMat({ color: 0x2c2c30, roughness: 0.42, metalness: 0.9 });
    for (const y of [height * 0.18, height * 0.5, height * 0.82]) {
      const band = mesh(new THREE.BoxGeometry(width + 0.04, 0.1, 0.02), iron);
      band.position.set(0, y, 0.07);
      g.add(band);
    }
    const sep = mesh(new THREE.BoxGeometry(0.05, height, 0.03), iron);
    sep.position.set(0, height / 2, 0.068);
    g.add(sep);
    for (const x of [-width * 0.42, width * 0.42]) {
      for (const y of [height * 0.18, height * 0.5, height * 0.82]) {
        const rivet = mesh(new THREE.SphereGeometry(0.028, 8, 8), metalMat({ color: 0x55555c, roughness: 0.35, metalness: 0.95 }));
        rivet.position.set(x, y, 0.085);
        g.add(rivet);
      }
    }
  }
  const knob = mesh(new THREE.SphereGeometry(0.05, 14, 14), metalMat({ color: 0xd8a94e, roughness: 0.24, metalness: 0.95 }));
  knob.position.set(-width * 0.34, height * 0.48, 0.09);
  g.add(knob);
  g.userData.width = width;
  g.userData.height = height;
  return g;
}

export function makeTableRound(r = 0.5) {
  const g = new THREE.Group();
  const wood = stdMat({ map: panelWoodTexture([1, 1]), color: 0xb08a5a, roughness: 0.55 });
  const top = mesh(new THREE.CylinderGeometry(r, r, 0.05, 28), wood);
  top.position.y = 0.82;
  g.add(top);
  const leg = mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.8, 12), wood);
  leg.position.y = 0.41;
  g.add(leg);
  const base = mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.05, 20), wood);
  base.position.y = 0.03;
  g.add(base);
  g.add(blobShadow(r + 0.25));
  return g;
}

export function makeBench() {
  const g = new THREE.Group();
  const wood = stdMat({ map: panelWoodTexture([1, 1]), color: 0x9a6f42, roughness: 0.62 });
  const seat = mesh(new THREE.BoxGeometry(1.5, 0.09, 0.5), wood);
  seat.position.y = 0.48;
  g.add(seat);
  for (const x of [-0.62, 0.62]) {
    const leg = mesh(new THREE.BoxGeometry(0.1, 0.48, 0.44), wood);
    leg.position.set(x, 0.24, 0);
    g.add(leg);
  }
  g.add(blobShadow(0.95));
  return g;
}

export function makeFramedPainting(tex, w = 0.9, h = 0.68) {
  const g = new THREE.Group();
  const frameMat = metalMat({ color: 0xb08a30, roughness: 0.3, metalness: 0.9 });
  const frame = mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.05), frameMat);
  g.add(frame);
  const inner = mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.032), stdMat({ color: 0x120c04, roughness: 0.7 }));
  inner.position.z = 0.012;
  g.add(inner);
  const art = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  art.position.z = 0.03;
  g.add(art);
  return g;
}

export function makeWallClock(radius = 0.26) {
  const g = new THREE.Group();
  const frame = mesh(new THREE.TorusGeometry(radius, 0.035, 12, 40), metalMat({ color: 0xa5762c, roughness: 0.3, metalness: 0.9 }));
  g.add(frame);
  const face = mesh(new THREE.CircleGeometry(radius, 40), new THREE.MeshBasicMaterial({ color: 0xefe3c4 }));
  face.position.z = 0.012;
  g.add(face);
  const hands = mesh(
    new THREE.PlaneGeometry(radius * 1.9, radius * 1.9),
    new THREE.MeshBasicMaterial({ map: clockHandsTexture(), transparent: true })
  );
  hands.position.z = 0.02;
  g.add(hands);
  return g;
}

function clockHandsTexture() {
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#241a08';
      ctx.lineCap = 'round';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2 - w * 0.26, h / 2);
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2, h / 2 - h * 0.34);
      ctx.stroke();
      ctx.strokeStyle = '#a3231f';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 + 12);
      ctx.lineTo(w / 2 + w * 0.3, h / 2 - 30);
      ctx.stroke();
      ctx.fillStyle = '#241a08';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 8, 0, 7);
      ctx.fill();
    },
    { wrap: false }
  );
}

export function makeCandles(count = 6) {
  const g = new THREE.Group();
  const tray = mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.035, 20), metalMat({ color: 0x8a6a2a, roughness: 0.4, metalness: 0.9 }));
  g.add(tray);
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + 0.5;
    const r = 0.13;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const hgt = 0.1 + ((i * 37) % 3) * 0.035;
    const candle = mesh(new THREE.CylinderGeometry(0.02, 0.022, hgt, 10), stdMat({ color: 0xf2e3c2, roughness: 0.55 }));
    candle.position.set(x, 0.018 + hgt / 2, z);
    g.add(candle);
    const flame = mesh(new THREE.ConeGeometry(0.011, 0.04, 8), new THREE.MeshBasicMaterial({ color: 0xffc46b }));
    flame.position.set(x, 0.018 + hgt + 0.024, z);
    g.add(flame);
  }
  const light = new THREE.PointLight(0xffb060, 4.5, 3.4, 2);
  light.position.y = 0.3;
  g.add(light);
  g.userData.light = light;
  g.userData.flames = g.children.filter((c) => c.material && c.material.type === 'MeshBasicMaterial');
  return g;
}

export function makeBookshelfWall(w, h, depth = 0.38) {
  const g = new THREE.Group();
  const shelf = g;
  const woodMat = stdMat({ map: panelWoodTexture([Math.max(2, w / 1.2), 1]), color: 0xa66e3c, roughness: 0.5, metalness: 0.03 });
  const trimMat = stdMat({ map: panelWoodTexture([2, 2]), color: 0x6a4424, roughness: 0.6 });
  const backMat = stdMat({ color: 0x26160b, roughness: 0.92 });
  const add = (geo, mat, x, y, z) => {
    const m = mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };

  /* بدنهٔ قفسه: پشت، دو پهلو، تاج، پایه */
  add(new THREE.BoxGeometry(w, h, 0.03), backMat, 0, h / 2, -depth / 2 + 0.015);
  add(new THREE.BoxGeometry(0.08, h, depth), woodMat, -w / 2 + 0.04, h / 2, 0);
  add(new THREE.BoxGeometry(0.08, h, depth), woodMat, w / 2 - 0.04, h / 2, 0);
  add(new THREE.BoxGeometry(w + 0.14, 0.14, depth + 0.14), trimMat, 0, h + 0.02, 0.02);
  add(new THREE.BoxGeometry(w + 0.08, 0.2, depth + 0.08), trimMat, 0, 0.1, 0.01);

  /* طبقه‌ها */
  const bottom = 0.22;
  const topY = h - 0.1;
  const rows = 5;
  const gap = (topY - bottom) / rows;
  const shelfT = 0.045;
  for (let r = 0; r <= rows; r += 1) {
    const y = bottom + r * gap;
    add(new THREE.BoxGeometry(w - 0.12, shelfT, depth - 0.03), woodMat, 0, y - shelfT / 2, -0.008);
  }
  /* ستون میانی */
  add(new THREE.BoxGeometry(0.06, topY - bottom - shelfT, depth - 0.05), trimMat, 0, (bottom + topY) / 2, 0.005);

  /* کتاب‌های واقعی سه‌بعدی با InstancedMesh */
  const palette = [
    0x7e2723, 0x1f5238, 0x23385e, 0x6f4a1e, 0x4c2542, 0x2e4c52,
    0x8a5a2c, 0x1c3148, 0x7a5a22, 0x3d2b4d, 0x5c2020, 0x27463c,
    0x8a3a2a, 0x31425e, 0x5a3c1c, 0x40305a,
  ];
  let seed = (Math.round(w * 977 + h * 131) + 12345) >>> 0;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const bookGeo = new THREE.BoxGeometry(1, 1, 1);
  bookGeo.translate(0, 0.5, 0);
  const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.68, metalness: 0.02 });
  const floorBase = bottom;
  const xInnerL = -w / 2 + 0.09;
  const xInnerR = w / 2 - 0.09;
  const halfW = w / 2;
  const segments = [
    [xInnerL, -0.05],
    [0.05, xInnerR],
  ];
  const matrices = [];
  const colors = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let row = 0; row < rows; row += 1) {
    const baseY = floorBase + row * gap;
    const clear = gap - shelfT;
    const segs = w < 1.2 ? [[xInnerL, xInnerR]] : segments;
    for (const [sx0, sx1] of segs) {
      if (sx1 - sx0 < 0.15) continue;
      let x = sx0 + 0.01;
      while (x < sx1 - 0.03) {
        const t = 0.03 + rnd() * 0.026;
        if (x + t > sx1) break;
        // گاهی فاصلهٔ خالی بین کتاب‌ها
        if (rnd() < 0.045) {
          x += 0.03 + rnd() * 0.05;
          continue;
        }
        const bh = clear * (0.58 + rnd() * 0.3);
        const bd = (depth - 0.1) * (0.66 + rnd() * 0.26);
        const lean = rnd() < 0.05 ? (rnd() - 0.5) * 0.16 : 0;
        dummy.position.set(x + t / 2 + Math.abs(Math.sin(lean)) * bh * 0.4, baseY, -depth / 2 + 0.035 + bd / 2);
        dummy.rotation.set(0, 0, lean);
        dummy.scale.set(t - 0.006, bh, bd);
        dummy.updateMatrix();
        matrices.push(dummy.matrix.clone());
        const c = palette[Math.floor(rnd() * palette.length)];
        tmpColor.setHex(c).multiplyScalar(0.72 + rnd() * 0.5);
        colors.push(tmpColor.clone());
        x += t;
      }
    }
  }
  if (matrices.length) {
    const books = new THREE.InstancedMesh(bookGeo, bookMat, matrices.length);
    for (let i = 0; i < matrices.length; i += 1) {
      books.setMatrixAt(i, matrices[i]);
      books.setColorAt(i, colors[i]);
    }
    books.instanceMatrix.needsUpdate = true;
    if (books.instanceColor) books.instanceColor.needsUpdate = true;
    g.add(books);
  }

  return { group: g, shelf };
}

export function makeArmchair() {
  const g = new THREE.Group();
  const leather = stdMat({ color: 0x6b2820, roughness: 0.5, metalness: 0.02 });
  const leatherLt = stdMat({ color: 0x84362a, roughness: 0.48 });
  const dark = stdMat({ color: 0x3e1712, roughness: 0.6 });
  const add = (geo, mat, x, y, z, rx = 0) => {
    const m = mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    g.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(0.88, 0.22, 0.8), leather, 0, 0.38, 0);
  add(new THREE.BoxGeometry(0.76, 0.12, 0.7), leatherLt, 0, 0.53, 0.03);
  add(new THREE.BoxGeometry(0.88, 0.9, 0.2), leather, 0, 0.86, -0.36, -0.14);
  add(new THREE.BoxGeometry(0.74, 0.66, 0.1), leatherLt, 0, 0.9, -0.23, -0.14);
  add(new THREE.BoxGeometry(0.17, 0.46, 0.82), leather, -0.48, 0.62, -0.01);
  add(new THREE.BoxGeometry(0.17, 0.46, 0.82), leather, 0.48, 0.62, -0.01);
  add(new THREE.BoxGeometry(0.2, 0.06, 0.86), leatherLt, -0.48, 0.87, -0.01);
  add(new THREE.BoxGeometry(0.2, 0.06, 0.86), leatherLt, 0.48, 0.87, -0.01);
  add(new THREE.BoxGeometry(0.82, 0.16, 0.78), dark, 0, 0.24, 0);
  const legMat = stdMat({ color: 0x2d1a0c, roughness: 0.55 });
  for (const x of [-0.38, 0.38]) {
    for (const z of [-0.3, 0.3]) {
      const leg = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.16, 10), legMat);
      leg.position.set(x, 0.08, z);
      g.add(leg);
    }
  }
  g.add(blobShadow(1.1));
  return g;
}

export function makeGlobe() {
  const g = new THREE.Group();
  const wood = stdMat({ map: panelWoodTexture([1, 1]), color: 0x7a5330, roughness: 0.55 });
  const brass = metalMat({ color: 0xb08a3a, roughness: 0.3, metalness: 0.9 });
  const base = mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.055, 20), wood);
  base.position.y = 0.03;
  g.add(base);
  const column = mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.78, 12), wood);
  column.position.y = 0.44;
  g.add(column);
  const ring = mesh(new THREE.TorusGeometry(0.235, 0.016, 10, 36), brass);
  ring.position.y = 1.02;
  ring.rotation.y = 0.35;
  g.add(ring);
  const axisTilt = 0.41;
  const globePivot = new THREE.Group();
  globePivot.position.y = 1.02;
  globePivot.rotation.z = axisTilt;
  const sphere = mesh(
    new THREE.SphereGeometry(0.205, 32, 24),
    stdMat({ map: globeTexture(), roughness: 0.55, metalness: 0.05 })
  );
  globePivot.add(sphere);
  g.add(globePivot);
  g.userData.globe = sphere;
  g.add(blobShadow(0.55));
  return g;
}

export function makeTableSmall() {
  const g = new THREE.Group();
  const wood = stdMat({ map: panelWoodTexture([1, 1]), color: 0x8a5a30, roughness: 0.55 });
  const top = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.045, 24), wood);
  top.position.y = 0.62;
  g.add(top);
  const column = mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.6, 12), wood);
  column.position.y = 0.31;
  g.add(column);
  const base = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.05, 18), wood);
  base.position.y = 0.025;
  g.add(base);
  g.add(blobShadow(0.6));
  return g;
}

export function makeBanner(icon, colors = {}) {
  const g = new THREE.Group();
  const cloth = mesh(
    new THREE.PlaneGeometry(0.92, 1.84),
    stdMat({ map: bannerTexture(icon, colors), roughness: 0.85, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })
  );
  cloth.position.y = -0.02;
  g.add(cloth);
  const rod = mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.08, 10), metalMat({ color: 0xb08a3a, roughness: 0.35, metalness: 0.85 }));
  rod.rotation.z = Math.PI / 2;
  rod.position.y = 0.9;
  g.add(rod);
  for (const x of [-0.52, 0.52]) {
    const fin = mesh(new THREE.SphereGeometry(0.04, 10, 10), metalMat({ color: 0xc9a24a, roughness: 0.3, metalness: 0.9 }));
    fin.position.set(x, 0.9, 0);
    g.add(fin);
  }
  return g;
}

export function makeDesk() {
  const g = new THREE.Group();
  const wood = stdMat({ map: panelWoodTexture([1, 1]), color: 0x8a6236, roughness: 0.55 });
  const top = mesh(new THREE.BoxGeometry(1.7, 0.07, 0.95), wood);
  top.position.y = 0.78;
  g.add(top);
  for (const x of [-0.76, 0.76]) {
    for (const z of [-0.36, 0.36]) {
      const leg = mesh(new THREE.BoxGeometry(0.09, 0.78, 0.09), wood);
      leg.position.set(x, 0.39, z);
      g.add(leg);
    }
  }
  const drawer = mesh(new THREE.BoxGeometry(0.5, 0.16, 0.8), stdMat({ map: panelWoodTexture([1, 1]), color: 0x7a5630, roughness: 0.6 }));
  drawer.position.set(-0.5, 0.6, 0);
  g.add(drawer);
  g.add(blobShadow(1.15));
  return g;
}

export function makeBankerLamp() {
  const g = new THREE.Group();
  const brass = metalMat({ color: 0xb08a30, roughness: 0.28, metalness: 0.95 });
  const base = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.03, 14), brass);
  g.add(base);
  const stem = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), brass);
  stem.position.y = 0.16;
  g.add(stem);
  const shade = mesh(
    new THREE.CylinderGeometry(0.13, 0.16, 0.12, 16, 1, true),
    stdMat({ color: 0x1e6b3c, emissive: 0x2ea866, emissiveIntensity: 0.55, roughness: 0.35, side: THREE.DoubleSide })
  );
  shade.position.set(0, 0.34, 0.02);
  shade.rotation.x = 0.25;
  g.add(shade);
  const bulb = mesh(new THREE.SphereGeometry(0.035, 10, 10), new THREE.MeshBasicMaterial({ color: 0xd8ffe2 }));
  bulb.position.set(0, 0.3, 0.02);
  g.add(bulb);
  const light = new THREE.PointLight(0x7fe8a8, 5, 3.2, 2);
  light.position.set(0, 0.24, 0.06);
  g.add(light);
  g.userData.light = light;
  return g;
}

export function makeLadder() {
  const g = new THREE.Group();
  const wood = stdMat({ color: 0x9a7a4a, roughness: 0.7 });
  for (const x of [-0.22, 0.22]) {
    const rail = mesh(new THREE.BoxGeometry(0.07, 3.1, 0.05), wood);
    rail.position.set(x, 1.55, 0);
    g.add(rail);
  }
  for (let i = 0; i < 9; i += 1) {
    const rung = mesh(new THREE.BoxGeometry(0.44, 0.045, 0.04), wood);
    rung.position.set(0, 0.24 + i * 0.34, 0);
    g.add(rung);
  }
  return g;
}

export function makeLectern() {
  const g = new THREE.Group();
  const wood = stdMat({ map: panelWoodTexture([1, 1]), color: 0x6a4a26, roughness: 0.55 });
  const column = mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.1, 12), wood);
  column.position.y = 0.55;
  g.add(column);
  const base = mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.06, 16), wood);
  base.position.y = 0.03;
  g.add(base);
  const top = mesh(new THREE.BoxGeometry(0.62, 0.05, 0.46), wood);
  top.position.y = 1.14;
  top.rotation.x = -0.32;
  g.add(top);
  const lip = mesh(new THREE.BoxGeometry(0.62, 0.05, 0.05), wood);
  lip.position.set(0, 1.09, 0.24);
  g.add(lip);
  g.add(blobShadow(0.55));
  return g;
}

export function makePedestal() {
  const g = new THREE.Group();
  const stone = stdMat({ map: stoneTexture([0.6, 0.6]), color: 0x9a98a0, roughness: 0.85 });
  const base = mesh(new THREE.BoxGeometry(0.52, 0.12, 0.52), stone);
  base.position.y = 0.06;
  g.add(base);
  const col = mesh(new THREE.BoxGeometry(0.38, 0.86, 0.38), stone);
  col.position.y = 0.55;
  g.add(col);
  const cap = mesh(new THREE.BoxGeometry(0.56, 0.1, 0.56), stone);
  cap.position.y = 1.03;
  g.add(cap);
  g.add(blobShadow(0.55));
  return g;
}

export function makeWindowMoon(windowW = 0.9, windowH = 1.2) {
  const g = new THREE.Group();
  const frame = metalMat({ color: 0x241a10, roughness: 0.6, metalness: 0.4 });
  const f = mesh(new THREE.BoxGeometry(windowW + 0.16, windowH + 0.16, 0.08), stdMat({ map: stoneTexture([0.5, 0.5]), color: 0x6a6a72, roughness: 0.9 }));
  g.add(f);
  const glass = mesh(new THREE.PlaneGeometry(windowW, windowH), new THREE.MeshBasicMaterial({ map: moonWindowTexture() }));
  glass.position.z = 0.045;
  g.add(glass);
  const sill = mesh(new THREE.BoxGeometry(windowW + 0.3, 0.09, 0.2), stdMat({ map: stoneTexture([0.5, 0.5]), color: 0x7a7a84, roughness: 0.88 }));
  sill.position.set(0, -windowH / 2 - 0.12, 0.06);
  g.add(sill);
  for (const s of [0.0, 1]) {
    const bar = mesh(new THREE.BoxGeometry(0.05, windowH, 0.03), frame);
    bar.position.set(s ? windowW / 2 : -windowW / 2, 0, 0.05);
    g.add(bar);
  }
  const hbar = mesh(new THREE.BoxGeometry(windowW, 0.05, 0.03), frame);
  hbar.position.set(0, 0, 0.05);
  g.add(hbar);
  const grille = mesh(new THREE.CylinderGeometry(0.02, 0.02, windowH, 8), frame);
  grille.position.set(0, 0, 0.05);
  g.add(grille);
  return g;
}

export function makeStairs(steps = 7) {
  const g = new THREE.Group();
  const wood = stdMat({ map: panelWoodTexture([1, 1]), color: 0x7a5530, roughness: 0.6 });
  for (let i = 0; i < steps; i += 1) {
    const step = mesh(new THREE.BoxGeometry(1.1, 0.18, 0.3), wood);
    step.position.set(0, 0.09 + i * 0.18, -i * 0.3);
    g.add(step);
  }
  const stringer = mesh(new THREE.BoxGeometry(0.14, 0.16, steps * 0.3 + 0.4), wood);
  stringer.position.set(0.62, steps * 0.09, -(steps * 0.3) / 2 + 0.05);
  g.add(stringer);
  for (let i = 0; i < steps; i += 2) {
    const post = mesh(new THREE.BoxGeometry(0.07, 0.8, 0.07), wood);
    post.position.set(0.62, 0.18 + i * 0.18 + 0.4, -i * 0.3);
    g.add(post);
  }
  const rail = mesh(new THREE.BoxGeometry(0.09, 0.08, steps * 0.3 + 0.3), wood);
  rail.rotation.x = -Math.atan2(steps * 0.18, steps * 0.3);
  rail.position.set(0.62, steps * 0.09 + 0.8, -(steps * 0.3) / 2 + 0.1);
  g.add(rail);
  const landing = mesh(new THREE.BoxGeometry(2.4, 1.28, 1.4), wood);
  landing.position.set(-0.7, steps * 0.09 + 0.64, -(steps * 0.3) - 0.4);
  g.add(landing);
  return g;
}

export function metalPanelMat() {
  return stdMat({ map: metalTexture([1, 1]), roughness: 0.5, metalness: 0.6 });
}

export { stoneTexture, plasterTexture, wallpaperTexture, woodFloorTexture, panelWoodTexture, ceilingTexture, metalTexture };
