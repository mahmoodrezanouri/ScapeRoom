// بارگذاری و اتصال مدل‌های واقعی GLB با جایگزین رویه‌ای در صورت خطا
// مدل‌ها در public/models قرار دارند و فقط یک بار بارگیری و سپس clone می‌شوند.
import * as THREE from 'three';

let loaderPromise = null;
const cache = new Map();

const status = {
  loaded: {},
  failed: {},
};

function publishStatus() {
  if (typeof window !== 'undefined') {
    window.__ehAssets = {
      models: {
        loaded: { ...status.loaded },
        failed: { ...status.failed },
      },
    };
  }
}
publishStatus();

async function getLoader() {
  if (!loaderPromise) {
    loaderPromise = import('three/examples/jsm/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader());
  }
  return loaderPromise;
}

function baseUrl() {
  const base = import.meta.env?.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function inspect(root) {
  let meshes = 0;
  let tris = 0;
  root.traverse((o) => {
    if (o.isMesh) {
      meshes += 1;
      const g = o.geometry;
      if (g) {
        const count = g.index ? g.index.count : g.attributes.position?.count || 0;
        tris += count / 3;
      }
    }
  });
  return { meshes, tris: Math.round(tris) };
}

/** بارگیری (و کش کردن) مدل GLB؛ در صورت خطا reject می‌شود تا جایگزین رویه‌ای بماند. */
export function loadModel(name) {
  if (cache.has(name)) return cache.get(name);
  const promise = (async () => {
    try {
      const loader = await getLoader();
      const gltf = await loader.loadAsync(`${baseUrl()}models/${name}.glb`);
      const root = gltf.scene || gltf.scenes?.[0];
      if (!root) throw new Error('empty glb');
      root.name = name;
      root.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = false;
          o.receiveShadow = false;
          o.frustumCulled = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (m && m.map) m.map.colorSpace = THREE.SRGBColorSpace;
          }
        }
      });
      const info = inspect(root);
      status.loaded[name] = info;
      delete status.failed[name];
      publishStatus();
      return root;
    } catch (err) {
      status.failed[name] = String(err?.message || err);
      publishStatus();
      throw err;
    }
  })();
  cache.set(name, promise);
  return promise;
}

/**
 * مدل را به‌صورت امن به میزبان (group) اضافه می‌کند.
 * - clone با هندسه/جنس مستقل ساخته می‌شود تا dispose اتاق روی کش اثر نگذارد.
 * - اگر میزبان پیش از بارگیری از صحنه حذف شود، چیزی اضافه نمی‌شود.
 * @param {string} name
 * @param {THREE.Object3D} host
 * @param {{ onReady?: (clone: THREE.Object3D) => void }} [opts]
 */
export function attachModel(name, host, opts = {}) {
  const token = { name };
  host.userData.__modelToken = token;
  loadModel(name)
    .then((template) => {
      if (host.userData.__modelToken !== token || host.userData.__disposed) return;
      const clone = template.clone(true);
      clone.traverse((o) => {
        if (o.isMesh) {
          if (o.geometry) o.geometry = o.geometry.clone();
          if (o.material) o.material = o.material.clone();
        }
      });
      clone.traverse((o) => {
        if (o.isMesh) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (m && m.isMeshStandardMaterial && m.emissiveIntensity > 2.2 && m.emissive) {
              m.toneMapped = true;
            }
          }
        }
      });
      opts.onReady?.(clone);
      host.add(clone);
      host.userData.model = clone;
    })
    .catch(() => {
      // جایگزین رویه‌ای صحنه دست‌نخورده می‌ماند
    });
  return token;
}
