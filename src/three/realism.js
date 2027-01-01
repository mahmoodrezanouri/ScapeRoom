// واقع‌گرایی صحنه: محیط بازتابی (IBL)، نقشه‌های نرمال/زبری، سایه‌های واقعی و سایه‌های تماسی
import * as THREE from 'three';

/* ───────────────────────────── محیط بازتابی (IBL) ───────────────────────────── */

function applyEnvironment(renderer, scene, disposers) {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x06070b);
    const geos = [];
    const mats = [];
    const panel = (rgb, mult, w, h, pos, rot) => {
      const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
      mat.color.setRGB(rgb[0] * mult, rgb[1] * mult, rgb[2] * mult);
      const geo = new THREE.PlaneGeometry(w, h);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      envScene.add(m);
      geos.push(geo);
      mats.push(mat);
    };
    // نور گرم بالا (لوستر/شمع)، نور سرد پنجره، بازتاب گرم کف و هالهٔ بنفش
    panel([1.0, 0.78, 0.5], 1.5, 10, 6, [0, 9, 0], [Math.PI / 2, 0, 0]);
    panel([0.5, 0.68, 1.0], 0.85, 7, 7, [-10, 2, 0], [0, Math.PI / 2, 0]);
    panel([1.0, 0.65, 0.4], 0.55, 6, 5, [10, 1.5, 2], [0, -Math.PI / 2, 0]);
    panel([0.55, 0.4, 0.85], 0.4, 8, 6, [0, 3, -10], [0, 0, 0]);
    panel([0.45, 0.6, 0.95], 0.6, 6, 5, [0, 3, 10], [0, Math.PI, 0]);
    panel([0.36, 0.26, 0.17], 0.45, 10, 10, [0, -8, 0], [-Math.PI / 2, 0, 0]);

    const rt = pmrem.fromScene(envScene, 0.06);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.13;
    disposers.push(() => {
      scene.environment = null;
      rt.dispose();
    });
    pmrem.dispose();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  } catch {
    // اگر PMREM در دسترس نبود، صحنه بدون محیط بازتابی کار می‌کند
  }
}

/* ───────────────────────── نقشه‌های نرمال و زبری ───────────────────────── */

function deriveMaps(sourceCanvas) {
  const size = 256;
  const tmp = document.createElement('canvas');
  tmp.width = size;
  tmp.height = size;
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  if (!tctx) return null;
  tctx.drawImage(sourceCanvas, 0, 0, size, size);
  let src;
  try {
    src = tctx.getImageData(0, 0, size, size).data;
  } catch {
    return null;
  }
  const lum = new Float32Array(size * size);
  for (let i = 0; i < size * size; i += 1) {
    lum[i] = (src[i * 4] * 0.299 + src[i * 4 + 1] * 0.587 + src[i * 4 + 2] * 0.114) / 255;
  }

  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const at = (x, y) => lum[((y + size) % size) * size + ((x + size) % size)];
  const strength = 3.2;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const c = at(x, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);
      const gx = tr + 2 * r + br - (tl + 2 * l + bl);
      const gy = bl + 2 * b + br - (tl + 2 * t + tr);
      let nx = -gx * strength;
      let ny = gy * strength;
      const nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      const i = (y * size + x) * 4;
      nImg.data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      nImg.data[i + 3] = 255;
      // زبری: سطوح روشن‌تر کمی صیقلی‌تر و لبه‌ها مات‌تر
      const edge = Math.min(0.08, Math.hypot(gx, gy) * 0.35);
      const rough = Math.max(0.45, Math.min(1, 0.78 + 0.22 * c - edge));
      const rv = Math.round(rough * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return { normal: nCanvas, rough: rCanvas };
}

function makeMicroSource() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const v = 110 + Math.random() * 70 + Math.sin(x * 0.7) * 12 + Math.cos(y * 1.3) * 10;
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function derivedTexture(canvas, ref) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  if (ref) {
    tex.wrapS = ref.wrapS;
    tex.wrapT = ref.wrapT;
    tex.repeat.copy(ref.repeat);
    tex.offset.copy(ref.offset);
    tex.center.copy(ref.center);
    tex.rotation = ref.rotation;
    tex.flipY = ref.flipY;
    tex.anisotropy = ref.anisotropy || 4;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
  }
  tex.needsUpdate = true;
  return tex;
}

function enrichMaterials(root, ctx) {
  const mats = new Set();
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of list) if (m && m.isMeshStandardMaterial) mats.add(m);
  });

  for (const mat of mats) {
    if (mat.userData.__realism) continue;
    mat.userData.__realism = true;
    try {
      const map = mat.map;
      const image = map?.image;
      const usable = image && image.width && image.height && typeof image.getContext === 'function';
      if (usable && !mat.normalMap) {
        const key = map.source?.uuid || map.uuid;
        let derived = ctx.derived.get(key);
        if (!derived) {
          derived = deriveMaps(image);
          ctx.derived.set(key, derived);
        }
        if (derived) {
          mat.normalMap = derivedTexture(derived.normal, map);
          mat.normalScale = new THREE.Vector2(0.46, 0.46);
          mat.roughnessMap = derivedTexture(derived.rough, map);
          mat.needsUpdate = true;
        }
      } else if (!usable && !mat.normalMap) {
        if (!ctx.micro) ctx.micro = deriveMaps(makeMicroSource());
        if (ctx.micro) {
          mat.normalMap = derivedTexture(ctx.micro.normal, null);
          mat.normalScale = new THREE.Vector2(0.28, 0.28);
          mat.roughnessMap = derivedTexture(ctx.micro.rough, null);
          mat.needsUpdate = true;
        }
      }
      if (mat.metalness > 0.5) mat.envMapIntensity = 1.4;
      else mat.envMapIntensity = 0.4;
    } catch {
      // اگر ساخت نقشه ممکن نبود، متریال ساده باقی می‌ماند
    }
  }
}

/* ─────────────────────────────── سایه‌های واقعی ─────────────────────────────── */

function setupShadows(scene, builder, quality) {
  if (!quality.shadows) return { shadows: false, shadowLights: 0 };
  const spots = [];
  const points = [];
  builder.group.traverse((o) => {
    if (o.isSpotLight) spots.push(o);
    else if (o.isPointLight) points.push(o);
  });

  const lightForCasters = [];
  const lowPower = quality.lowEnd || (navigator.hardwareConcurrency || 4) <= 4;
  const spotSize = lowPower ? 512 : 1024;

  const configureSpot = (l) => {
    l.castShadow = true;
    // لبهٔ نرم‌تر برای نورهای اسپات تا دایرهٔ نور خشن روی دیوار نیفتد
    l.penumbra = Math.max(l.penumbra, 0.82);
    l.shadow.mapSize.set(spotSize, spotSize);
    l.shadow.camera.near = 0.4;
    l.shadow.camera.far = Math.max(6, Math.min(26, (l.distance || 12) + 2));
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 2.5;
    lightForCasters.push(l);
  };
  const configurePoint = (l) => {
    l.castShadow = true;
    l.shadow.mapSize.set(512, 512);
    l.shadow.camera.near = 0.25;
    l.shadow.camera.far = Math.max(6, Math.min(18, l.distance || 12));
    l.shadow.bias = -0.0016;
    l.shadow.normalBias = 0.04;
    l.shadow.radius = 2;
    lightForCasters.push(l);
  };

  const sortedSpots = [...spots].sort((a, b) => b.intensity - a.intensity);
  const sortedPoints = [...points].sort((a, b) => b.intensity - a.intensity);
  if (sortedSpots.length) {
    const maxSpots = quality.software ? 1 : lowPower ? 1 : 2;
    for (const l of sortedSpots.slice(0, maxSpots)) configureSpot(l);
  } else if (sortedPoints.length) {
    configurePoint(sortedPoints[0]);
  }
  if (!lightForCasters.length) return { shadows: false, shadowLights: 0 };

  builder.group.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    if (!list.some((m) => m && m.isMeshStandardMaterial)) return;
    if (list.some((m) => m && m.transparent)) return;
    o.receiveShadow = true;
    const type = o.geometry.type || '';
    if (!/Plane|Circle|Ring|Shape/.test(type)) o.castShadow = true;
  });

  return { shadows: true, shadowLights: lightForCasters.length };
}

/* ──────────────────────── سایه‌های تماسی و AO گوشه‌ها ──────────────────────── */

function makeEdgeTexture() {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0.85)');
  grad.addColorStop(0.35, 'rgba(0,0,0,0.42)');
  grad.addColorStop(0.7, 'rgba(0,0,0,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function makeBlobTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.78)');
  grad.addColorStop(0.62, 'rgba(0,0,0,0.42)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function addGrounding(scene, builder) {
  const b = builder.bounds;
  if (!b) return;
  const group = new THREE.Group();
  group.name = '__grounding';

  const wallMinX = b.min.x - 0.42;
  const wallMaxX = b.max.x + 0.42;
  const wallMinZ = b.min.z - 0.42;
  const wallMaxZ = b.max.z + 0.42;
  const W = wallMaxX - wallMinX;
  const D = wallMaxZ - wallMinZ;
  const cx = (wallMinX + wallMaxX) / 2;
  const cz = (wallMinZ + wallMaxZ) / 2;

  // نوار تیرهٔ تماس دیوار و زمین در چهار طرف اتاق
  const depth = 0.62;
  const stripMat = new THREE.MeshBasicMaterial({
    map: makeEdgeTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    toneMapped: false,
  });
  const stripGeoCache = new Map();
  const addStrip = (len, x, z, yaw) => {
    let geo = stripGeoCache.get(len);
    if (!geo) {
      geo = new THREE.PlaneGeometry(len, depth);
      stripGeoCache.set(len, geo);
    }
    const m = new THREE.Mesh(geo, stripMat);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
    m.quaternion.copy(q);
    m.position.set(x, 0.0128, z);
    group.add(m);
  };
  addStrip(W, cx, wallMinZ + depth / 2, 0);
  addStrip(W, cx, wallMaxZ - depth / 2, Math.PI);
  addStrip(D, wallMinX + depth / 2, cz, Math.PI / 2);
  addStrip(D, wallMaxX - depth / 2, cz, -Math.PI / 2);

  // سایهٔ تماسی نرم زیر موانع و مبلمان
  const colliders = builder.colliders || [];
  if (colliders.length) {
    const blobMat = new THREE.MeshBasicMaterial({
      map: makeBlobTexture(),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      toneMapped: false,
    });
    for (const c of colliders) {
      if (!c?.min || !c?.max) continue;
      const w = c.max.x - c.min.x;
      const d = c.max.z - c.min.z;
      if (w < 0.08 || d < 0.08 || w > 4.6 || d > 4.6) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.6, d + 0.6), blobMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set((c.min.x + c.max.x) / 2, 0.0118, (c.min.z + c.max.z) / 2);
      group.add(m);
    }
  }
  scene.add(group);
}

/* ────────────────────────────────── API ────────────────────────────────── */

export function applyRealism(renderer, scene, builder, quality) {
  const disposers = [];
  const ctx = { derived: new Map(), micro: null };
  applyEnvironment(renderer, scene, disposers);
  enrichMaterials(builder.group, ctx);
  const shadowInfo = setupShadows(scene, builder, quality);
  addGrounding(scene, builder);
  return {
    shadows: shadowInfo.shadows,
    shadowLights: shadowInfo.shadowLights,
    env: Boolean(scene.environment),
    dispose() {
      for (const fn of disposers) {
        try {
          fn();
        } catch {
          // ignore
        }
      }
    },
  };
}
