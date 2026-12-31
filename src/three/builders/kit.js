// ابزارهای مشترک سازنده‌های صحنه برای اتاق‌های ۵ تا ۱۴
import * as THREE from 'three';
import { mesh, stdMat, metalMat, blobShadow } from '../props.js';
import { canvasTexture, labelTexture, paperTexture, roundRectPath } from '../textures.js';

/** صفحهٔ متنی شفاف که روی دیوار/شیء می‌چسبد. */
export function textPlane(text, { w = 0.8, h = 0.24, size = 64, fg = '#ffe6b0', bg = 'rgba(0,0,0,0)', font } = {}) {
  const mat = new THREE.MeshBasicMaterial({
    map: labelTexture(text, { w: 512, h: Math.max(64, Math.round((512 * h) / w)), bg, fg, size, ...(font ? { font } : {}) }),
    transparent: true,
    depthWrite: false,
  });
  return mesh(new THREE.PlaneGeometry(w, h), mat);
}

/** هالهٔ نورگرد برای چراغ‌ها و اشیای درخشان. */
export function halo(color = '255,220,140', inner = 'rgba(255,255,255,0.95)') {
  const tex = canvasTexture(
    128,
    128,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      g.addColorStop(0, inner);
      g.addColorStop(0.3, `rgba(${color},0.6)`);
      g.addColorStop(0.65, `rgba(${color},0.18)`);
      g.addColorStop(1, `rgba(${color},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );
  const m = mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  m.visible = false;
  return m;
}

/** تخته/کتیبهٔ چوبی یا سنگی با نوشتهٔ چندخطی (برای نشانه‌های هر اتاق). */
export function makeClueBoard(lines, { title = '', w = 1.25, h = 0.82, frame = '#6a4a26', paper = '#f1e3c2', ink = '#2a1c0c', titleColor = '#7a1f1f', seed = 12 } = {}) {
  const g = new THREE.Group();
  const frameMat = stdMat({ color: frame, roughness: 0.6, metalness: 0.15 });
  const border = mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.05), frameMat);
  g.add(border);
  const inner = mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: paperTexture(title, lines, {
        w: 768,
        h: Math.round((768 * h) / w),
        seed,
        titleSize: 38,
        lineSize: 30,
        lineHeight: 52,
        paper,
        ink,
        titleColor,
      }),
      roughness: 0.92,
      emissive: new THREE.Color(paper).multiplyScalar(0.12),
      emissiveIntensity: 0.6,
    })
  );
  inner.position.z = 0.032;
  g.add(inner);
  return g;
}

/** کاغذ/طومار کوچک روی میز یا رحل. */
export function makeNoteScroll(title, lines, { w = 0.46, h = 0.34, seed = 5 } = {}) {
  const g = new THREE.Group();
  g.add(
    mesh(
      new THREE.BoxGeometry(w, 0.02, h),
      stdMat({ color: 0xe8d8b4, roughness: 0.9, emissive: 0x5a4a2a, emissiveIntensity: 0.2 })
    )
  );
  const paper = mesh(
    new THREE.PlaneGeometry(w - 0.03, h - 0.03),
    new THREE.MeshBasicMaterial({
      map: paperTexture(title, lines, { w: 512, h: 384, seed, titleSize: 32, lineSize: 24, lineHeight: 40 }),
    })
  );
  paper.rotation.x = -Math.PI / 2;
  paper.position.y = 0.012;
  g.add(paper);
  return g;
}

/** کره/دکمهٔ درخشان با قابلیت تغییر رنگ و شدت. */
export function makeOrb(radius, color, { roughness = 0.25, emissive = color } = {}) {
  const mat = stdMat({ color, emissive, emissiveIntensity: 0.25, roughness });
  const m = mesh(new THREE.SphereGeometry(radius, 20, 16), mat);
  m.userData.mat = mat;
  return m;
}

/** سطح رنگی ساده برای مایع درون شیشه/سبو. */
export function cylinder(color, rTop, rBottom, height, opts = {}) {
  return mesh(
    new THREE.CylinderGeometry(rTop, rBottom, height, 20, 1, false),
    stdMat({ color, roughness: 0.3, metalness: 0.05, ...opts })
  );
}

/** برچسب نام روی پایه/شیء. */
export function makeNameTag(text, { w = 0.5, h = 0.13, size = 44, fg = '#ffe6b0', bg = 'rgba(10,8,6,0.78)' } = {}) {
  return textPlane(text, { w, h, size, fg, bg });
}

/** حلقه/دیسک تزئینی با بافت دلخواه روی دیوار. */
export function makePanel(w, h, tex, { frame = null, depth = 0.06 } = {}) {
  const g = new THREE.Group();
  const face = mesh(new THREE.BoxGeometry(w, h, depth), stdMat({ map: tex, roughness: 0.66, metalness: 0.1 }));
  g.add(face);
  if (frame) {
    const fm = stdMat({ color: frame, roughness: 0.5, metalness: 0.3 });
    const bars = [
      [w + 0.1, 0.07, 0, h / 2],
      [w + 0.1, 0.07, 0, -h / 2],
      [0.07, h + 0.1, -w / 2, 0],
      [0.07, h + 0.1, w / 2, 0],
    ];
    for (const [bw, bh, x, y] of bars) {
      const bar = mesh(new THREE.BoxGeometry(bw, bh, depth + 0.03), fm);
      bar.position.set(x, y, 0.01);
      g.add(bar);
    }
  }
  return g;
}

/** نشان/آیکون بزرگ داخل قاب دایره‌ای طلایی (آینه، مدال و...). */
export function makeMedallion(radius, icon, color = '#c4b5fd', { ring = 0xb08a3a, iconSize = 0.9 } = {}) {
  const g = new THREE.Group();
  const ringMesh = mesh(new THREE.TorusGeometry(radius, radius * 0.1, 12, 36), metalMat({ color: ring, roughness: 0.28, metalness: 0.9 }));
  g.add(ringMesh);
  const face = mesh(new THREE.CircleGeometry(radius * 0.94, 36), stdMat({ color: 0x1a1a26, roughness: 0.32, metalness: 0.4, emissive: 0x0a0a14, emissiveIntensity: 0.4 }));
  face.position.z = 0.005;
  g.add(face);
  const iconMesh = mesh(
    new THREE.PlaneGeometry(radius * iconSize * 1.5, radius * iconSize * 1.5),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(256, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = color;
        ctx.font = '150px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, w / 2, h / 2 + 6);
      }, { wrap: false }),
      transparent: true,
      depthWrite: false,
    })
  );
  iconMesh.position.z = 0.02;
  g.add(iconMesh);
  g.userData = { face, icon: iconMesh, ring: ringMesh };
  return g;
}

/** چراغ آویز سادهٔ سقفی (برنجی + حباب نورانی). */
export function makePendant(color = 0xffc070, intensity = 26, distance = 9) {
  const g = new THREE.Group();
  const cord = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 8), stdMat({ color: 0x1a120c, roughness: 0.7 }));
  cord.position.y = 0.4;
  g.add(cord);
  const shade = mesh(
    new THREE.ConeGeometry(0.3, 0.22, 20, 1, true),
    stdMat({ color: 0x5a4020, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide })
  );
  shade.position.y = 0.02;
  g.add(shade);
  const bulb = mesh(new THREE.SphereGeometry(0.08, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfff0cc }));
  bulb.position.y = -0.07;
  g.add(bulb);
  const light = new THREE.PointLight(color, intensity, distance, 2);
  light.position.y = -0.12;
  g.add(light);
  g.userData.light = light;
  g.userData.bulb = bulb;
  return g;
}

/** ستون/پایهٔ کوچک با گوی بالای آن. */
export function makeStand(height = 0.9, radius = 0.07, color = 0x6a4a26) {
  const g = new THREE.Group();
  const wood = stdMat({ color, roughness: 0.55 });
  const base = mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 16), wood);
  base.position.y = 0.025;
  g.add(base);
  const col = mesh(new THREE.CylinderGeometry(radius, radius * 1.3, height, 10), wood);
  col.position.y = height / 2 + 0.04;
  g.add(col);
  g.userData.top = height + 0.06;
  return g;
}

/** سایهٔ نرم زیر اشیا. */
export function shadow(r = 0.6) {
  return blobShadow(r);
}

/** بافت دیوار رنگی ساده برای تنوع بصری اتاق‌ها. */
export function tintWall(baseTexture, color) {
  const tex = baseTexture.clone();
  tex.needsUpdate = true;
  return tex;
}

/** بافت تابلوی راهنما با قاب. */
export function makeSign(w, h, draw) {
  const g = new THREE.Group();
  const frame = mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.06), stdMat({ color: 0x2a1c10, roughness: 0.6 }));
  g.add(frame);
  const face = mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: canvasTexture(512, Math.round((512 * h) / w), draw, { wrap: false }), toneMapped: false })
  );
  face.position.z = 0.036;
  g.add(face);
  return g;
}

export { roundRectPath };
