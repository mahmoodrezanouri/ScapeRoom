// جلوه‌های نورپردازی: غبار معلق، هالهٔ نور، پرتوهای حجمی (Light Shaft)
import * as THREE from 'three';

let glowTex = null;
let beamTex = null;

/** بافت شعاعی نرم برای هاله و ذرات غبار */
export function glowTexture() {
  if (glowTex) return glowTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

/** بافت گرادیانی عمودی برای پرتو حجمی (شفاف در دو سر) */
export function beamTexture() {
  if (beamTex) return beamTex;
  const w = 32;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.12, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.38)');
  g.addColorStop(0.85, 'rgba(255,255,255,0.08)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  beamTex = new THREE.CanvasTexture(c);
  beamTex.colorSpace = THREE.SRGBColorSpace;
  return beamTex;
}

/** هالهٔ نور additive (اسپرایت) */
export function makeGlowSprite(color = 0xffd28a, opacity = 0.6, scale = 1) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

/**
 * پرتو نور حجمی مخروطی/استوانه‌ای با محوشدگی نرم
 * محور به‌صورت پیش‌فرض عمودی (Y) است.
 */
export function makeLightBeam({
  color = 0xffc27a,
  topRadius = 0.2,
  bottomRadius = 1.5,
  height = 2.6,
  opacity = 0.1,
  segments = 18,
} = {}) {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, segments, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    color,
    map: beamTexture(),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * میدان غبار معلق داخل اتاق: ذرات بسیار ریز و کم‌رنگ که آرام شناورند.
 * اندازه در شیدر کنترل می‌شود تا ذرات نزدیک دوربین بزرگ و پشمالو نشوند.
 * @param {{ bounds?: {min:{x:number,z:number}, max:{x:number,z:number}}, size?: {w:number,d:number,h:number}, height?: number, color?: number, count?: number }} opts
 */
export function makeDustField({ bounds, size, height = 3.6, color = 0xffe2b8, count = 90 } = {}) {
  let w;
  let d;
  let cx = 0;
  let cz = 0;
  if (size) {
    w = size.w;
    d = size.d;
  } else if (bounds) {
    w = bounds.max.x - bounds.min.x + 1.2;
    d = bounds.max.z - bounds.min.z + 1.2;
    cx = (bounds.max.x + bounds.min.x) / 2;
    cz = (bounds.max.z + bounds.min.z) / 2;
  } else {
    w = 8;
    d = 7;
  }

  const base = new Float32Array(count * 3);
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const x = cx + (Math.random() - 0.5) * (w - 0.5);
    const y = 0.35 + Math.random() * (height - 0.7);
    const z = cz + (Math.random() - 0.5) * (d - 0.5);
    base[i * 3] = x;
    base[i * 3 + 1] = y;
    base[i * 3 + 2] = z;
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    phase[i] = Math.random() * Math.PI * 2;
    sizes[i] = 0.5 + Math.random() * 0.75;
  }

  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const tint = new THREE.Color(color).multiplyScalar(0.62);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: glowTexture() },
      uColor: { value: tint },
      uOpacity: { value: 0.34 },
      uScale: { value: 620 },
    },
    vertexShader: `
      attribute float aSize;
      uniform float uScale;
      varying float vFade;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(0.3, -mv.z);
        gl_PointSize = clamp(aSize * uScale * 0.013 / dist, 1.0, 7.5);
        vFade = smoothstep(0.45, 1.65, dist);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vFade;
      void main() {
        float mask = texture2D(uMap, gl_PointCoord).a;
        float a = mask * uOpacity * vFade;
        if (a < 0.012) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 1;

  const update = (dt, t) => {
    for (let i = 0; i < count; i += 1) {
      const p = phase[i];
      pos[i * 3] = base[i * 3] + Math.sin(t * 0.16 + p) * 0.22;
      pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.26 + p * 1.7) * 0.16;
      pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.13 + p * 0.8) * 0.22;
    }
    attr.needsUpdate = true;
    mat.uniforms.uOpacity.value = 0.32 + Math.sin(t * 0.6) * 0.05;
  };

  /** هم‌خوانی اندازهٔ ذرات با ارتفاع فریم‌بافر (بعد از تغییر اندازه پنجره) */
  const setViewportHeight = (px, fovDeg = 72) => {
    const h = Math.max(2, Number(px) || 900);
    mat.uniforms.uScale.value = h / 2 / Math.tan((fovDeg * Math.PI) / 360);
  };

  return { points, update, setViewportHeight };
}
