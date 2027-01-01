// اتاق ۱۳ — تالار موسیقی: پنج ناقوس رنگی، پرده‌های سرخ و نت‌نامه
import * as THREE from 'three';
import {
  makeShell,
  makeChandelier,
  makeSconce,
  makeFramedPainting,
  makeBanner,
  stdMat,
  metalMat,
  mesh,
  blobShadow,
} from '../props.js';
import {
  wallpaperTexture,
  woodFloorTexture,
  ceilingTexture,
  panelWoodTexture,
  rugTexture,
  paperTexture,
  birdsPaintingTexture,
  libraryPaintingTexture,
} from '../textures.js';
import { ROOM13_NOTES, ROOM13_CLUES } from '../../../shared/content.js';
import { textPlane, halo, makeSign } from './kit.js';
import { playSfx } from '../../lib/sound.js';

const ROOM = { w: 9, d: 8, h: 4.3 };
const NOTE_FREQ = { do: 261.63, re: 293.66, mi: 329.63, fa: 349.23, sol: 392.0 };

export function buildRoom13() {
  const shell = makeShell({
    w: ROOM.w,
    d: ROOM.d,
    h: ROOM.h,
    wall: wallpaperTexture([3, 1.4]),
    floor: woodFloorTexture([4, 4]),
    ceiling: ceilingTexture([4, 2]),
    wainscot: 1.0,
  });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── سکوی کوچک و فرش ── */
  const rug = mesh(new THREE.PlaneGeometry(4.2, 2.8), stdMat({ map: rugTexture(), roughness: 0.96 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.018, 0.7);
  group.add(rug);

  /* ── پرده‌های سرخ روی دیوار پشتی ── */
  const curtainMat = stdMat({ color: 0x7c1c2a, roughness: 0.88 });
  const curtainMatDark = stdMat({ color: 0x5a1320, roughness: 0.9 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i += 1) {
      const fold = mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.55, 10), i % 2 ? curtainMat : curtainMatDark);
      fold.position.set(side * (2.35 + i * 0.3), 1.82, -ROOM.d / 2 + 0.26 + (i % 2) * 0.04);
      group.add(fold);
    }
  }
  const valance = mesh(new THREE.BoxGeometry(7.6, 0.42, 0.2), curtainMatDark);
  valance.position.set(0, ROOM.h - 0.38, -ROOM.d / 2 + 0.32);
  group.add(valance);
  const valanceGold = mesh(new THREE.BoxGeometry(7.64, 0.07, 0.22), metalMat({ color: 0xc8a04a, roughness: 0.35 }));
  valanceGold.position.set(0, ROOM.h - 0.6, -ROOM.d / 2 + 0.33);
  group.add(valanceGold);

  let solvedPrev = false;

  /* ── نورها ── */
  const chandelier = makeChandelier();
  chandelier.position.set(0, ROOM.h - 0.95, 0.9);
  group.add(chandelier);
  lights.push(chandelier.userData.light);

  const bellSpot = new THREE.SpotLight(0xffd9a0, 46, 13, 0.9, 0.72, 2);
  bellSpot.position.set(0, ROOM.h - 0.45, 0.4);
  bellSpot.target.position.set(0, 2.0, -2.5);
  group.add(bellSpot);
  group.add(bellSpot.target);

  const sconceL = makeSconce();
  sconceL.position.set(-ROOM.w / 2 + 0.14, 2.3, 0.6);
  sconceL.rotation.y = Math.PI / 2;
  sconceL.userData.light.intensity = 10;
  sconceL.userData.light.distance = 6;
  group.add(sconceL);
  const sconceR = makeSconce();
  sconceR.position.set(ROOM.w / 2 - 0.14, 2.3, 0.6);
  sconceR.rotation.y = -Math.PI / 2;
  sconceR.userData.light.intensity = 10;
  sconceR.userData.light.distance = 6;
  group.add(sconceR);

  /* ── قاب چوبی ناقوس‌ها ── */
  const frameMat = stdMat({ map: panelWoodTexture([2, 1]), color: 0x6a4322, roughness: 0.55 });
  for (const x of [-2.85, 2.85]) {
    const post = mesh(new THREE.BoxGeometry(0.18, 3.0, 0.18), frameMat);
    post.position.set(x, 1.5, -2.5);
    group.add(post);
  }
  const beam = mesh(new THREE.BoxGeometry(6.1, 0.22, 0.24), frameMat);
  beam.position.set(0, 3.0, -2.5);
  group.add(beam);
  const beamTrim = mesh(new THREE.BoxGeometry(6.2, 0.06, 0.28), metalMat({ color: 0xc8a04a, roughness: 0.35 }));
  beamTrim.position.set(0, 3.12, -2.5);
  group.add(beamTrim);

  /* ── پنج ناقوس ── */
  const bells = [];
  ROOM13_NOTES.forEach((note, i) => {
    const x = -2.2 + i * 1.1;
    const swing = new THREE.Group();
    swing.position.set(x, 3.0, -2.5);

    const cord = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8), stdMat({ color: 0xd8c090, roughness: 0.7 }));
    cord.position.y = -0.43;
    swing.add(cord);

    const color = new THREE.Color(note.color);
    const bellMat = stdMat({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.32, metalness: 0.35 });
    const body = mesh(new THREE.CylinderGeometry(0.14, 0.27, 0.34, 22, 1, true), bellMat);
    body.material.side = THREE.DoubleSide;
    body.position.y = -0.97;
    swing.add(body);
    const shoulder = mesh(new THREE.SphereGeometry(0.14, 16, 12), bellMat);
    shoulder.position.y = -0.8;
    swing.add(shoulder);
    const rim = mesh(new THREE.TorusGeometry(0.27, 0.035, 10, 28), metalMat({ color: 0xd8b055, roughness: 0.3, metalness: 0.85 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -1.14;
    swing.add(rim);
    const clapper = mesh(new THREE.SphereGeometry(0.06, 12, 10), metalMat({ color: 0x3a3028, roughness: 0.4, metalness: 0.7 }));
    clapper.position.y = -1.13;
    swing.add(clapper);
    const topKnob = mesh(new THREE.SphereGeometry(0.055, 12, 10), metalMat({ color: 0xd8b055, roughness: 0.3 }));
    topKnob.position.y = -0.66;
    swing.add(topKnob);

    const glow = halo(`${Math.round(color.r * 255)},${Math.round(color.g * 255)},${Math.round(color.b * 255)}`);
    glow.scale.set(1.15, 1.15, 1);
    glow.position.set(0, -0.95, 0.24);
    swing.add(glow);

    const tag = textPlane(note.name, {
      w: 0.38,
      h: 0.15,
      size: 48,
      fg: '#ffe9c0',
      bg: 'rgba(26,14,10,0.86)',
    });
    tag.position.set(0, -1.42, 0.06);
    swing.add(tag);

    group.add(swing);
    bells.push({
      swing,
      bellMat,
      glow,
      note,
      x,
      freq: NOTE_FREQ[note.id] || 392,
      ringing: -1,
      activePrev: false,
    });
    hotspots.push({
      id: `bell-${note.id}`,
      object: swing,
      label: `نواختن ناقوس ${note.name} 🎵`,
      type: 'bell',
      payload: note.id,
    });
  });

  /* ── نت‌نامه روی پایهٔ نت ── */
  const stand = new THREE.Group();
  stand.position.set(2.95, 0, 0.85);
  const standMat = stdMat({ color: 0x2a2018, roughness: 0.55, metalness: 0.35 });
  const base = mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.06, 16), standMat);
  base.position.y = 0.03;
  stand.add(base);
  const pole = mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.32, 10), standMat);
  pole.position.y = 0.72;
  stand.add(pole);
  const sheet = makeSign(0.6, 0.46, (ctx, w, h) => {
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(90,60,30,0.35)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(28, 48 + i * (h - 84) / 5);
      ctx.lineTo(w - 28, 48 + i * (h - 84) / 5);
      ctx.stroke();
    }
    ctx.fillStyle = '#4a2418';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 40px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('نت‌نامهٔ ستارگان', w / 2, 44, w - 50);
    ctx.font = '600 30px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(ROOM13_CLUES[1], w / 2, 122, w - 50);
    ctx.font = '24px serif';
    ctx.fillText('🎼 ♪ ♫ ♪ ♫', w / 2, h - 60);
  });
  sheet.position.set(0, 1.42, 0.06);
  sheet.rotation.x = -0.5;
  stand.add(sheet);
  const standShadow = blobShadow(0.45);
  standShadow.position.y = 0.013;
  stand.add(standShadow);
  group.add(stand);
  colliders.push({ min: { x: 2.62, z: 0.52 }, max: { x: 3.28, z: 1.18 } });
  hotspots.push({ id: 'music-sheet', object: stand, label: 'خواندن نت‌نامه 🎼', type: 'clue' });

  /* ── تزئینات: تابلوها، بنرها، لوله‌های ارگ ── */
  const paintL = makeFramedPainting(birdsPaintingTexture(), 1.0, 0.75);
  paintL.position.set(-ROOM.w / 2 + 0.08, 2.25, -0.6);
  paintL.rotation.y = Math.PI / 2;
  group.add(paintL);
  const paintR = makeFramedPainting(libraryPaintingTexture(), 0.95, 0.72);
  paintR.position.set(-ROOM.w / 2 + 0.08, 2.2, 1.2);
  paintR.rotation.y = Math.PI / 2;
  group.add(paintR);

  const banner = makeBanner('🎵', { top: '#5a1a24', bottom: '#2a0c12', accent: '#e6b95c' });
  banner.position.set(ROOM.w / 2 - 0.1, 2.5, 2.6);
  banner.rotation.y = -Math.PI / 2;
  group.add(banner);

  const pipeGold = metalMat({ color: 0xc8a24a, roughness: 0.3, metalness: 0.88 });
  for (let i = 0; i < 6; i += 1) {
    const h = 1.0 + i * 0.22;
    const pipe = mesh(new THREE.CylinderGeometry(0.075, 0.075, h, 12), pipeGold);
    pipe.position.set(ROOM.w / 2 - 0.28, 0.42 + h / 2, -2.5 + i * 0.28);
    group.add(pipe);
  }
  colliders.push({ min: { x: ROOM.w / 2 - 0.55, z: -2.75 }, max: { x: ROOM.w / 2, z: -0.9 } });

  const benchShadow = blobShadow(1.2);
  benchShadow.position.set(0, 0.014, 2.2);
  group.add(benchShadow);

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 3.0], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.42, color: 0x9c817a },
    hemi: { sky: 0xb08e92, ground: 0x3a2220, intensity: 0.52 },
    fog: new THREE.FogExp2(0x140c0e, 0.012),
    update(state, dt, t) {
      const progress = state?.progress || [];
      const solved = Boolean(state?.solved);
      if (solved && !solvedPrev) {
        solvedPrev = true;
        setTimeout(() => playSfx('chime', { pos: [0, 2.2, -1.8] }), 700);
      } else if (!solved) {
        solvedPrev = false;
      }
      bells.forEach((bell, i) => {
        const active = solved || progress.includes(bell.note.id);
        if (active && !bell.activePrev) {
          bell.ringing = t;
          // در حالت حل معما ناقوس‌ها پشت سر هم نواخته می‌شوند
          const delay = solved ? i * 110 : 0;
          playSfx('bell', { pos: [bell.x, 2.1, -2.5], freq: bell.freq, delay, life: 3.6 });
        }
        bell.activePrev = active;
        if (!active) bell.ringing = -1;
        bell.glow.visible = active;
        bell.bellMat.emissiveIntensity = active ? 1.5 : 0.35;
        let ring = 0;
        if (bell.ringing >= 0) {
          const rt = t - bell.ringing;
          ring = Math.sin(rt * 7.4 + i * 0.7) * 0.22 * Math.exp(-rt * 1.2);
          if (rt > 4.5) bell.ringing = -1;
        }
        const sway = active
          ? Math.sin(t * 1.6 + i * 1.1) * 0.03
          : Math.sin(t * 0.9 + i * 1.2) * 0.018;
        bell.swing.rotation.z = sway + ring;
        if (active) bell.glow.material.opacity = 0.65 + Math.sin(t * 4 + i) * 0.15;
      });
      chandelier.userData.light.intensity = 28 + Math.sin(t * 5.2) * 1.4;
      chandelier.userData.flames.forEach((f, i) => {
        f.scale.y = 0.9 + Math.sin(t * 8.5 + i * 1.1) * 0.16;
      });
      bellSpot.intensity = 46 + Math.sin(t * 1.8) * 2.4;
      sconceL.userData.light.intensity = 10 + Math.sin(t * 6.7) * 0.6;
      sconceR.userData.light.intensity = 10 + Math.sin(t * 7.1 + 1) * 0.6;
    },
  };
}
