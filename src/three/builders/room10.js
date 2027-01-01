// اتاق ۱۰ — رصدخانه: دیوار ستارگان ۳×۳، تلسکوپ بزرگ و نقشهٔ آسمان
import * as THREE from 'three';
import { faDigits } from '../../lib/format.js';
import {
  makeStoneShell,
  makeWindowMoon,
  makeGlobe,
  makeDesk,
  makeBankerLamp,
  stdMat,
  metalMat,
  mesh,
  blobShadow,
} from '../props.js';
import { ROOM10_CLUES } from '../../../shared/content.js';
import { makeClueBoard, makePendant, textPlane, halo } from './kit.js';
import { playSfx } from '../../lib/sound.js';

const ROOM = { w: 9, d: 8, h: 4.4 };

export function buildRoom10() {
  const shell = makeStoneShell({ w: ROOM.w, d: ROOM.d, h: ROOM.h });
  const group = shell.group;
  const hotspots = [];
  const colliders = [...shell.colliders];
  const lights = [];

  /* ── پنجره‌های مهتابی ── */
  const winL = makeWindowMoon(1.2, 1.5);
  winL.position.set(-ROOM.w / 2 + 0.06, 2.7, 2.1);
  winL.rotation.y = Math.PI / 2;
  group.add(winL);
  const winR = makeWindowMoon(1.2, 1.5);
  winR.position.set(ROOM.w / 2 - 0.06, 2.7, 2.1);
  winR.rotation.y = -Math.PI / 2;
  group.add(winR);

  /* ── نورها ── */
  const starSpot = new THREE.SpotLight(0xbfd4ff, 46, 13, 0.9, 0.72, 2);
  starSpot.position.set(0, ROOM.h - 0.5, 0.6);
  starSpot.target.position.set(0, 2.55, -ROOM.d / 2);
  group.add(starSpot);
  group.add(starSpot.target);

  const blueFill = new THREE.PointLight(0x8fa8ff, 20, 13, 2);
  blueFill.position.set(0, 3.2, 1.6);
  group.add(blueFill);

  const pendL = makePendant(0xffd9a8, 26, 9);
  pendL.position.set(-2.7, ROOM.h - 1.15, 1.3);
  group.add(pendL);
  const pendR = makePendant(0xffd9a8, 24, 9);
  pendR.position.set(2.8, ROOM.h - 1.15, 0.3);
  group.add(pendR);

  const deskLamp = makeBankerLamp();
  deskLamp.position.set(2.95, 0.82, -0.9);
  deskLamp.userData.light.intensity = 7;
  group.add(deskLamp);

  /* ── سقف پرستاره ── */
  const starCount = 140;
  const positions = new Float32Array(starCount * 3);
  let seed = 4242;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < starCount; i += 1) {
    positions[i * 3] = (rnd() - 0.5) * (ROOM.w - 0.6);
    positions[i * 3 + 1] = ROOM.h - 0.15 - rnd() * 1.6;
    positions[i * 3 + 2] = (rnd() - 0.5) * (ROOM.d - 0.6);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const ceilingStars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xd6e4ff, size: 0.085, transparent: true, opacity: 0.9, depthWrite: false })
  );
  group.add(ceilingStars);

  /* ── تابلوی ستارگان ۳×۳ روی دیوار پشتی ── */
  const boardZ = -ROOM.d / 2 + 0.16;
  const board = mesh(new THREE.BoxGeometry(3.7, 3.7, 0.12), stdMat({ color: 0x0c1428, roughness: 0.6, metalness: 0.3, emissive: 0x0a1226, emissiveIntensity: 0.6 }));
  board.position.set(0, 2.55, boardZ);
  group.add(board);
  const boardFrame = new THREE.Group();
  const frameMat = metalMat({ color: 0x9a8440, roughness: 0.35, metalness: 0.85 });
  const bars = [
    [3.95, 0.12, 0, 1.85],
    [3.95, 0.12, 0, -1.85],
    [0.12, 3.95, -1.85, 0],
    [0.12, 3.95, 1.85, 0],
  ];
  for (const [bw, bh, x, y] of bars) {
    const bar = mesh(new THREE.BoxGeometry(bw, bh, 0.16), frameMat);
    bar.position.set(x, y, 0);
    boardFrame.add(bar);
  }
  boardFrame.position.set(0, 2.55, boardZ + 0.02);
  group.add(boardFrame);

  const gridMat = new THREE.MeshBasicMaterial({ color: 0x35528f, transparent: true, opacity: 0.8 });
  for (const off of [-0.5, 0.5]) {
    const vLine = mesh(new THREE.BoxGeometry(0.025, 3.15, 0.02), gridMat);
    vLine.position.set(off * 2, 2.55, boardZ + 0.075);
    group.add(vLine);
    const hLine = mesh(new THREE.BoxGeometry(3.15, 0.025, 0.02), gridMat);
    hLine.position.set(0, 2.55 + off * 2, boardZ + 0.075);
    group.add(hLine);
  }

  const stars = [];
  for (let i = 0; i < 9; i += 1) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const sx = (col - 1) * 1.0;
    const sy = 2.55 + (1 - row) * 1.0;
    const starGroup = new THREE.Group();
    starGroup.position.set(sx, sy, boardZ + 0.14);

    const coreMat = stdMat({ color: 0x25304e, emissive: 0xcfe0ff, emissiveIntensity: 0.12, roughness: 0.3 });
    const core = mesh(new THREE.SphereGeometry(0.13, 18, 14), coreMat);
    starGroup.add(core);

    // جرقه‌های چهارپر
    const rayMat = new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 0.0, depthWrite: false });
    const rayH = mesh(new THREE.PlaneGeometry(0.48, 0.045), rayMat);
    const rayV = mesh(new THREE.PlaneGeometry(0.045, 0.48), rayMat);
    rayH.position.z = 0.02;
    rayV.position.z = 0.02;
    starGroup.add(rayH, rayV);

    const glow = halo('170,205,255');
    glow.scale.set(0.85, 0.85, 1);
    glow.position.z = 0.05;
    starGroup.add(glow);

    const hit = mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.z = 0.05;
    starGroup.add(hit);

    const num = textPlane(faDigits(i + 1), { w: 0.22, h: 0.16, size: 38, fg: 'rgba(180,205,255,0.8)', bg: 'rgba(0,0,0,0)' });
    num.position.set(0.24, -0.3, 0.06);
    starGroup.add(num);

    group.add(starGroup);
    stars.push({ starGroup, coreMat, rayMat, glow, x: sx, y: sy, z: boardZ + 0.14 });
    hotspots.push({
      id: `star-${i}`,
      object: starGroup,
      label: `ستارهٔ ${faDigits(i + 1)} ⭐`,
      type: 'star',
      payload: i,
    });
  }

  /* ── نقشهٔ آسمان روی دیوار شرقی ── */
  const skyBoard = makeClueBoard(ROOM10_CLUES, {
    title: 'نقشهٔ آسمان',
    w: 1.28,
    h: 0.98,
    frame: '#2a3a66',
    seed: 101,
  });
  skyBoard.position.set(ROOM.w / 2 - 0.1, 2.0, -0.7);
  skyBoard.rotation.y = -Math.PI / 2;
  group.add(skyBoard);
  hotspots.push({ id: 'sky-chart', object: skyBoard, label: 'خواندن نقشهٔ آسمان 📜', type: 'clue' });

  /* ── تلسکوپ بزرگ ── */
  const telescope = new THREE.Group();
  telescope.position.set(-2.85, 0, 0.6);
  const brass = metalMat({ color: 0xb08a3a, roughness: 0.3, metalness: 0.9 });
  const darkMetal = metalMat({ color: 0x2e3448, roughness: 0.45, metalness: 0.75 });
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 8), stdMat({ color: 0x4a3220, roughness: 0.6 }));
    leg.position.set(Math.cos(a) * 0.28, 0.68, Math.sin(a) * 0.28);
    leg.rotation.z = Math.cos(a) * 0.32;
    leg.rotation.x = -Math.sin(a) * 0.32;
    telescope.add(leg);
  }
  const mount = mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.24, 12), brass);
  mount.position.y = 1.38;
  telescope.add(mount);
  const scope = new THREE.Group();
  scope.position.y = 1.55;
  scope.rotation.x = -1.08;
  const tube = mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.55, 20), darkMetal);
  tube.position.y = 0.55;
  scope.add(tube);
  const tubeFront = mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.2, 20), brass);
  tubeFront.position.y = 1.32;
  scope.add(tubeFront);
  const lens = mesh(new THREE.CircleGeometry(0.17, 20), new THREE.MeshBasicMaterial({ color: 0xbfd9ff }));
  lens.position.y = 1.425;
  lens.rotation.x = -Math.PI / 2;
  scope.add(lens);
  const tubeBack = mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.22, 16), brass);
  tubeBack.position.y = -0.28;
  scope.add(tubeBack);
  const finder = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10), brass);
  finder.position.set(0.2, 0.85, 0);
  scope.add(finder);
  telescope.add(scope);
  const tripodShadow = blobShadow(0.75);
  tripodShadow.position.y = 0.013;
  telescope.add(tripodShadow);
  group.add(telescope);
  colliders.push({ min: { x: -3.35, z: 0.1 }, max: { x: -2.35, z: 1.1 } });

  /* ── میز مطالعه، کرهٔ نجومی و کتاب‌ها ── */
  const desk = makeDesk();
  desk.position.set(2.95, 0, -0.9);
  desk.rotation.y = -0.55;
  group.add(desk);
  colliders.push({ min: { x: 2.35, z: -1.45 }, max: { x: 3.55, z: -0.35 } });
  for (let i = 0; i < 3; i += 1) {
    const book = mesh(new THREE.BoxGeometry(0.3, 0.06, 0.24), stdMat({ color: [0x7a2a22, 0x2a4a6a, 0x3a5a2a][i], roughness: 0.7 }));
    book.position.set(2.55 + i * 0.04, 0.85 + i * 0.06, -0.62 - i * 0.03);
    book.rotation.y = -0.4 + i * 0.2;
    group.add(book);
  }

  const globe = makeGlobe();
  globe.position.set(3.0, 0, -2.3);
  group.add(globe);
  colliders.push({ min: { x: 2.6, z: -2.7 }, max: { x: 3.4, z: -1.9 } });

  const lastOn = new Array(9).fill(null);
  let solvedPrev10 = false;

  return {
    group,
    hotspots,
    colliders,
    spawn: { pos: [0, 3.1], yaw: 0 },
    bounds: shell.bounds,
    ambient: { intensity: 0.46, color: 0x7488c8 },
    hemi: { sky: 0x7c92e0, ground: 0x1e2034, intensity: 0.56 },
    fog: new THREE.FogExp2(0x0a1024, 0.012),
    update(state, dt, t) {
      const arr = state?.stars || [];
      const solved = Boolean(state?.solved);
      if (solved && !solvedPrev10) {
        solvedPrev10 = true;
        setTimeout(() => playSfx('chime', { pos: [0, 2.6, -1.2] }), 150);
      } else if (!solved) {
        solvedPrev10 = false;
      }
      for (let i = 0; i < 9; i += 1) {
        const on = solved || Boolean(arr[i]);
        const star = stars[i];
        if (lastOn[i] !== on) {
          const had = lastOn[i] !== null;
          lastOn[i] = on;
          star.glow.visible = on;
          star.rayMat.opacity = on ? 0.85 : 0;
          star.coreMat.emissiveIntensity = on ? 3.2 : 0.12;
          star.coreMat.color.set(on ? 0xeaf2ff : 0x25304e);
          if (had && on && !solved) {
            star.glow.scale.set(1.3, 1.3, 1);
            playSfx('magic', { pos: [star.x, star.y, star.z + 0.3], freq: 560 + (i % 4) * 110 });
          }
        }
        if (on) {
          const pulse = 0.86 + Math.sin(t * 3 + i * 1.7) * 0.14;
          star.glow.material.opacity = 0.72 + Math.sin(t * 2.6 + i * 1.3) * 0.16;
          star.glow.scale.x += (pulse * 0.85 - star.glow.scale.x) * Math.min(1, dt * 5);
          star.glow.scale.y += (pulse * 0.85 - star.glow.scale.y) * Math.min(1, dt * 5);
          star.rayMat.opacity = 0.65 + Math.sin(t * 4 + i) * 0.2;
        }
      }
      ceilingStars.rotation.y = Math.sin(t * 0.05) * 0.06;
      ceilingStars.material.opacity = 0.78 + Math.sin(t * 1.3) * 0.1;
      starSpot.intensity = 46 + Math.sin(t * 1.8) * 2.6;
      blueFill.intensity = 20 + Math.sin(t * 0.7) * 1.6;
      pendL.userData.light.intensity = 26 + Math.sin(t * 5.2) * 1.1;
      pendR.userData.light.intensity = 24 + Math.sin(t * 4.7 + 1) * 1.1;
      deskLamp.userData.light.intensity = 7 + Math.sin(t * 6.6) * 0.4;
    },
  };
}
