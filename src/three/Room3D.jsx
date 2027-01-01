// موتور سه‌بعدی: دوربین اول‌شخص، حرکت، برخورد، هدف‌گیری اشیا و HUD
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildRoom1 } from './builders/room1.js';
import { buildRoom2 } from './builders/room2.js';
import { buildRoom3 } from './builders/room3.js';
import { buildRoom4 } from './builders/room4.js';
import { buildRoom5 } from './builders/room5.js';
import { buildRoom6 } from './builders/room6.js';
import { buildRoom7 } from './builders/room7.js';
import { buildRoom8 } from './builders/room8.js';
import { buildRoom9 } from './builders/room9.js';
import { buildRoom10 } from './builders/room10.js';
import { buildRoom11 } from './builders/room11.js';
import { buildRoom12 } from './builders/room12.js';
import { buildRoom13 } from './builders/room13.js';
import { buildRoom14 } from './builders/room14.js';
import { makeDustField } from './effects.js';
import { applyRealism } from './realism.js';
import { footstep, playSfx, setListener, unlockAudio } from '../lib/sound.js';

const BUILDERS = {
  1: buildRoom1,
  2: buildRoom2,
  3: buildRoom3,
  4: buildRoom4,
  5: buildRoom5,
  6: buildRoom6,
  7: buildRoom7,
  8: buildRoom8,
  9: buildRoom9,
  10: buildRoom10,
  11: buildRoom11,
  12: buildRoom12,
  13: buildRoom13,
  14: buildRoom14,
};
const PLAYER_H = 1.58;
const PLAYER_R = 0.34;
const SPEED = 3.1;

/** تشخیص کیفیت تقریبی دستگاه برای فعال‌سازی بلوم و تراکم جلوه‌ها */
function detectQuality(renderer) {
  let params = null;
  try {
    params = new URLSearchParams(window.location.search);
  } catch {
    params = new URLSearchParams('');
  }
  const forced = params.get('bloom');
  let rendererName = '';
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    rendererName = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  } catch {
    rendererName = '';
  }
  const software = /swiftshader|llvmpipe|software|basic render/i.test(rendererName);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const lowEnd = software || cores <= 2 || mem <= 2;
  const bloom = forced === '1' ? true : forced === '0' ? false : !lowEnd;
  const shadowsParam = params.get('shadows');
  const shadows = shadowsParam === '1' ? true : shadowsParam === '0' ? false : !lowEnd;
  return {
    bloom,
    forced: forced === '1' || forced === '0',
    shadows,
    shadowsForced: shadowsParam === '1' || shadowsParam === '0',
    lowEnd,
    software,
    rendererName,
  };
}

export default function Room3D({ room, state, onAction, frozen = false, apiRef, children }) {
  const mountRef = useRef(null);
  const wrapRef = useRef(null);
  const stateRef = useRef(state);
  const frozenRef = useRef(frozen);
  const actionRef = useRef(onAction);
  const [hoverLabel, setHoverLabel] = useState('');
  const [locked, setLocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  const [moved, setMoved] = useState(false);
  const [webglError, setWebglError] = useState(false);

  stateRef.current = state;
  frozenRef.current = frozen;
  actionRef.current = onAction;

  useEffect(() => {
    setIsTouch(window.matchMedia('(hover: none) and (pointer: coarse)').matches);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let disposed = false;
    let renderer = null;
    let raf = 0;
    const cleanups = [];

    const init = async () => {
      try {
        await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1600))]);
      } catch {
        // ignore
      }
      if (disposed) return;

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 500);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.95;
      const quality = detectQuality(renderer);
      if (quality.shadows) {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = quality.software ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
      }
      mount.appendChild(renderer.domElement);
      renderer.domElement.className = 'r3d-canvas';

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 60);
      camera.rotation.order = 'YXZ';

      unlockAudio();

      const builder = BUILDERS[room]?.();
      if (!builder) return;
      scene.add(builder.group);
      if (builder.fog) scene.fog = builder.fog;

      // غبار معلق در نور اتاق (ذرات ریز و کم‌رنگ)
      const dust = makeDustField({
        bounds: builder.bounds,
        height: builder.height || 3.8,
        color: builder.dustColor || 0xffe2b8,
        count: quality.lowEnd ? 40 : 90,
      });
      scene.add(dust.points);

      // بلوم پس‌پردازش (فقط روی GPUهای توانمند؛ با ?bloom=0/1 قابل اجبار)
      let postfx = null;
      let postfxFailed = false;
      let frameCount = 0;
      let slowFrames = 0;
      let realismState = { shadows: false, shadowLights: 0, env: false };
      const publishRender = () => {
        window.__ehRender = {
          room,
          getState: () => ({
            bloom: Boolean(postfx),
            bloomForced: quality.forced,
            compose: postfx ? 'bloom' : 'direct',
            dust: quality.lowEnd ? 40 : 90,
            quality: quality.software ? 'software' : quality.rendererName || 'hardware',
            fov: Math.round(camera.fov * 10) / 10,
            shadows: realismState.shadows,
            shadowLights: realismState.shadowLights,
            env: realismState.env,
            models: window.__ehAssets?.models || null,
          }),
        };
      };
      publishRender();
      if (quality.bloom) {
        import('./postfx.js')
          .then((m) => {
            if (disposed || postfxFailed) return;
            try {
              postfx = m.createPostFX(renderer, scene, camera);
              postfx.setSize(mount.clientWidth || 800, mount.clientHeight || 500);
              publishRender();
            } catch {
              postfx = null;
              postfxFailed = true;
            }
          })
          .catch(() => {
            postfxFailed = true;
          });
      }

      // حال‌وهوای نورپردازی: نور محیطی و چراغ‌ها به‌طور یکنواخت کم می‌شوند تا
      // گوشه‌های اتاق تاریک بمانند و فقط منابع نور محلی (مشعل، شمع، لوستر) بدرخشند.
      const ENV_LIGHT_SCALE = 0.32;
      const LAMP_LIGHT_SCALE = 0.27;
      const ambient = new THREE.AmbientLight(
        builder.ambient?.color ?? 0x888888,
        (builder.ambient?.intensity ?? 0.3) * ENV_LIGHT_SCALE
      );
      scene.add(ambient);
      const hemi = new THREE.HemisphereLight(
        builder.hemi?.sky ?? 0x444444,
        builder.hemi?.ground ?? 0x111111,
        (builder.hemi?.intensity ?? 0.3) * ENV_LIGHT_SCALE
      );
      scene.add(hemi);

      // نورهای صحنه (که سازندهٔ اتاق هر فریم شدتشان را عوض می‌کند) با ضریب ثابت کم می‌شوند
      const lamps = [];
      scene.traverse((o) => {
        if (o.isLight && o !== ambient && o !== hemi) {
          o.userData.__rawIntensity = o.intensity;
          lamps.push(o);
        }
      });

      // واقع‌گرایی: محیط بازتابی، نقشه‌های نرمال/زبری، سایه‌های واقعی و سایه‌های تماسی
      const realism = applyRealism(renderer, scene, builder, quality);
      realismState = realism;
      publishRender();
      cleanups.push(() => realism.dispose());

      const spawn = builder.spawn || { pos: [0, 0], yaw: 0 };
      const player = {
        x: spawn.pos[0],
        z: spawn.pos[1],
        yaw: spawn.yaw,
        pitch: 0,
      };
      camera.position.set(player.x, PLAYER_H, player.z);
      camera.rotation.set(0, player.yaw, 0);

      /* ── ورودی‌ها ── */
      const keys = new Set();
      const moveInput = { x: 0, y: 0 };
      let joyActive = false;
      const look = { dx: 0, dy: 0 };
      const lookSmooth = { x: 0, y: 0 };
      const vel = { x: 0, z: 0 };
      const BASE_FOV = 72;
      let targetFov = BASE_FOV;
      let currentFov = BASE_FOV;
      let lockedNow = false;
      let shakePower = 0;
      let bobT = 0;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const onKeyDown = (e) => {
        if (frozenRef.current) return;
        keys.add(e.code);
        if (e.code === 'KeyE' && hovered) {
          act(hovered);
        }
      };
      const onKeyUp = (e) => keys.delete(e.code);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      cleanups.push(() => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      });

      /* ── اشاره‌گر ── */
      const raycaster = new THREE.Raycaster();
      const centerNdc = new THREE.Vector2(0, 0);
      let hovered = null;
      let hoverMeshCursor = false;

      const setHover = (h) => {
        if (hovered === h) return;
        hovered = h;
        setHoverLabel(h ? h.label : '');
        hoverMeshCursor = Boolean(h);
        if (!lockedNow) {
          renderer.domElement.style.cursor = hoverMeshCursor ? 'pointer' : 'grab';
        }
      };

      const raycastAt = (ndc) => {
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObject(builder.group, true);
        for (const hit of hits) {
          let o = hit.object;
          while (o) {
            const hs = builder.hotspots.find((h) => h.object === o);
            if (hs) {
              if (hs.maxDist && hit.distance > hs.maxDist) return null;
              return hs;
            }
            o = o.parent;
          }
        }
        return null;
      };

      const act = (hs) => {
        if (!hs || frozenRef.current) return;
        playSfx('click');
        const fn = actionRef.current;
        if (typeof fn === 'function') fn(hs.type, hs.payload, hs.id);
        setMoved(true);
      };

      const updateHoverFromCenter = () => setHover(lockedNow ? raycastAt(centerNdc) : null);

      /* ── ماوس ── */
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let downX = 0;
      let downY = 0;
      let downT = 0;
      let movedWhileDown = false;
      let suppressMouseUntil = 0;

      const onCanvasMouseDown = (e) => {
        if (frozenRef.current || performance.now() < suppressMouseUntil) return;
        if (e.button !== 0) return;
        dragging = true;
        movedWhileDown = false;
        lastX = downX = e.clientX;
        lastY = downY = e.clientY;
        downT = performance.now();
        if (lockedNow) act(hovered);
      };
      const onCanvasMouseMove = (e) => {
        if (frozenRef.current || performance.now() < suppressMouseUntil) return;
        if (lockedNow) {
          look.dx += e.movementX || 0;
          look.dy += e.movementY || 0;
          return;
        }
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        setHover(raycastAt(ndc));
        if (dragging) {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          if (Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 6) movedWhileDown = true;
          look.dx += dx;
          look.dy += dy;
          lastX = e.clientX;
          lastY = e.clientY;
        }
      };
      const onCanvasMouseUp = (e) => {
        if (performance.now() < suppressMouseUntil) {
          dragging = false;
          return;
        }
        if (e.button !== 0) return;
        const wasDragging = dragging;
        dragging = false;
        if (frozenRef.current || lockedNow) return;
        const quick = performance.now() - downT < 400 && !movedWhileDown;
        if (!wasDragging || !quick) return;
        if (hovered) {
          act(hovered);
        } else {
          try {
            Promise.resolve(renderer.domElement.requestPointerLock?.()).catch(() => {});
          } catch {
            // pointer lock در دسترس نیست
          }
        }
      };
      const onPointerLockChange = () => {
        lockedNow = document.pointerLockElement === renderer.domElement;
        setLocked(lockedNow);
        if (lockedNow) renderer.domElement.style.cursor = 'none';
        else renderer.domElement.style.cursor = hoverMeshCursor ? 'pointer' : 'grab';
      };
      const onCanvasContext = (e) => e.preventDefault();

      const cnv = renderer.domElement;
      cnv.addEventListener('mousedown', onCanvasMouseDown);
      cnv.addEventListener('mousemove', onCanvasMouseMove);
      cnv.addEventListener('mouseup', onCanvasMouseUp);
      cnv.addEventListener('contextmenu', onCanvasContext);
      document.addEventListener('pointerlockchange', onPointerLockChange);
      cleanups.push(() => {
        cnv.removeEventListener('mousedown', onCanvasMouseDown);
        cnv.removeEventListener('mousemove', onCanvasMouseMove);
        cnv.removeEventListener('mouseup', onCanvasMouseUp);
        cnv.removeEventListener('contextmenu', onCanvasContext);
        document.removeEventListener('pointerlockchange', onPointerLockChange);
      });
      cnv.style.cursor = 'grab';

      /* ── لمس ── */
      const touches = new Map();
      const pinch = { active: false, startDist: 1, startFov: BASE_FOV };
      const pinchDistance = () => {
        const pts = [...touches.values()];
        if (pts.length < 2) return 1;
        return Math.max(20, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      };
      const onCanvasTouchStart = (e) => {
        if (frozenRef.current) return;
        e.preventDefault();
        suppressMouseUntil = performance.now() + 700;
        for (const t of e.changedTouches) {
          touches.set(t.identifier, { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, t: performance.now(), moved: false });
        }
        if (touches.size >= 2 && !pinch.active) {
          pinch.active = true;
          pinch.startDist = pinchDistance();
          pinch.startFov = targetFov;
          // در حالت زوم دو انگشتی، لمس‌ها به‌عنوان کشیدن نگاه یا تعامل حساب نشوند
          for (const rec of touches.values()) rec.moved = true;
        }
      };
      const onCanvasTouchMove = (e) => {
        if (frozenRef.current) return;
        e.preventDefault();
        if (touches.size >= 2 && pinch.active) {
          for (const t of e.changedTouches) {
            const rec = touches.get(t.identifier);
            if (!rec) continue;
            rec.x = t.clientX;
            rec.y = t.clientY;
          }
          const ratio = pinch.startDist / pinchDistance();
          targetFov = Math.max(42, Math.min(88, pinch.startFov * ratio));
          return;
        }
        for (const t of e.changedTouches) {
          const rec = touches.get(t.identifier);
          if (!rec) continue;
          const dx = t.clientX - rec.x;
          const dy = t.clientY - rec.y;
          if (Math.abs(t.clientX - rec.sx) + Math.abs(t.clientY - rec.sy) > 10) rec.moved = true;
          look.dx += dx * 1.75;
          look.dy += dy * 1.75;
          rec.x = t.clientX;
          rec.y = t.clientY;
        }
      };
      const onCanvasTouchEnd = (e) => {
        e.preventDefault();
        if (pinch.active) pinch.active = touches.size - e.changedTouches.length >= 2;
        for (const t of e.changedTouches) {
          const rec = touches.get(t.identifier);
          if (!rec) continue;
          touches.delete(t.identifier);
          const quick = performance.now() - rec.t < 350;
          if (!rec.moved && quick && !frozenRef.current && !pinch.active) {
            const rect = renderer.domElement.getBoundingClientRect();
            const ndc = new THREE.Vector2(
              ((t.clientX - rect.left) / rect.width) * 2 - 1,
              -((t.clientY - rect.top) / rect.height) * 2 + 1
            );
            const hs = raycastAt(ndc);
            if (hs) act(hs);
          }
        }
        if (touches.size < 2) pinch.active = false;
      };
      // چرخ ماوس هم برای زوم (تغییر میدان دید)
      const onWheel = (e) => {
        if (frozenRef.current) return;
        e.preventDefault();
        const step = e.deltaY > 0 ? 3.5 : -3.5;
        targetFov = Math.max(42, Math.min(88, targetFov + step));
      };
      cnv.addEventListener('touchstart', onCanvasTouchStart, { passive: false });
      cnv.addEventListener('touchmove', onCanvasTouchMove, { passive: false });
      cnv.addEventListener('touchend', onCanvasTouchEnd);
      cnv.addEventListener('touchcancel', onCanvasTouchEnd);
      cnv.addEventListener('wheel', onWheel, { passive: false });
      cleanups.push(() => {
        cnv.removeEventListener('touchstart', onCanvasTouchStart);
        cnv.removeEventListener('touchmove', onCanvasTouchMove);
        cnv.removeEventListener('touchend', onCanvasTouchEnd);
        cnv.removeEventListener('touchcancel', onCanvasTouchEnd);
        cnv.removeEventListener('wheel', onWheel);
      });

      /* ── برخورد ── */
      const collide = (nx, nz) => {
        let x = nx;
        let z = nz;
        const b = builder.bounds;
        x = Math.max(b.min.x, Math.min(b.max.x, x));
        z = Math.max(b.min.z, Math.min(b.max.z, z));
        for (const c of builder.colliders || []) {
          const minX = c.min.x - PLAYER_R;
          const maxX = c.max.x + PLAYER_R;
          const minZ = c.min.z - PLAYER_R;
          const maxZ = c.max.z + PLAYER_R;
          if (x > minX && x < maxX && z > minZ && z < maxZ) {
            const dxL = x - minX;
            const dxR = maxX - x;
            const dzL = z - minZ;
            const dzR = maxZ - z;
            const m = Math.min(dxL, dxR, dzL, dzR);
            if (m === dxL) x = minX;
            else if (m === dxR) x = maxX;
            else if (m === dzL) z = minZ;
            else z = maxZ;
          }
        }
        return { x, z };
      };

      /* ── ابعاد ── */
      const resize = () => {
        const w = mount.clientWidth || 800;
        const h = mount.clientHeight || 500;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        postfx?.setSize(w, h);
        dust.setViewportHeight(renderer.domElement.height || h * 2);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(mount);
      cleanups.push(() => ro.disconnect());

      /* ── حلقهٔ رندر ── */
      let prevT = performance.now();
      let hoverCheckT = 0;
      let stepDist = 0;
      let stepSide = 1;
      let wasMoving = false;
      let idleT = 99;
      const loop = () => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        const now = performance.now();
        const dt = Math.min(0.05, (now - prevT) / 1000);
        prevT = now;
        const t = now / 1000;
        frameCount += 1;

        // نگاه با کمی نرمی (کشیدن ماوس/انگشت روان‌تر می‌شود)
        const sens = 0.0031;
        if (look.dx || look.dy) {
          lookSmooth.x += look.dx * sens;
          lookSmooth.y += look.dy * sens;
          look.dx = 0;
          look.dy = 0;
        }
        if (Math.abs(lookSmooth.x) > 1e-5 || Math.abs(lookSmooth.y) > 1e-5) {
          const k = 1 - Math.exp(-24 * dt);
          player.yaw -= lookSmooth.x * k;
          player.pitch -= lookSmooth.y * k;
          player.pitch = Math.max(-1.25, Math.min(1.25, player.pitch));
          lookSmooth.x *= 1 - k;
          lookSmooth.y *= 1 - k;
        }

        // زوم (فاصلهٔ دو انگشت یا چرخ ماوس) با نرمی روی میدان دید دوربین
        if (Math.abs(targetFov - currentFov) > 0.01) {
          currentFov += (targetFov - currentFov) * (1 - Math.exp(-11 * dt));
          camera.fov = currentFov;
          camera.updateProjectionMatrix();
        }

        // حرکت با شتاب و اینرسی نرم
        let moving = false;
        if (!frozenRef.current) {
          let ix = moveInput.x;
          let iz = moveInput.y;
          if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
          const mag = Math.hypot(ix, iz);
          let tvx = 0;
          let tvz = 0;
          let n = 0;
          if (mag > 0.08) {
            n = Math.min(1, mag);
            const fx = -Math.sin(player.yaw);
            const fz = -Math.cos(player.yaw);
            const rx = Math.cos(player.yaw);
            const rz = -Math.sin(player.yaw);
            const dx = fx * -iz + rx * ix;
            const dz = fz * -iz + rz * ix;
            const dn = Math.hypot(dx, dz) || 1;
            tvx = (dx / dn) * SPEED * n;
            tvz = (dz / dn) * SPEED * n;
          }
          const accel = 1 - Math.exp(-(mag > 0.08 ? 13 : 16) * dt);
          vel.x += (tvx - vel.x) * accel;
          vel.z += (tvz - vel.z) * accel;
          if (Math.hypot(vel.x, vel.z) > 0.02) {
            const res = collide(player.x + vel.x * dt, player.z + vel.z * dt);
            const movedDist = Math.hypot(res.x - player.x, res.z - player.z);
            player.x = res.x;
            player.z = res.z;
            if (movedDist > 0.0005) {
              moving = true;
              bobT += dt * n * 9;
              stepDist += movedDist;
              if (stepDist > 1.2) {
                stepDist -= 1.2;
                stepSide = -stepSide;
                footstep(room, { speed: Math.max(0.45, n), vol: 1, side: stepSide });
              }
              if (!moved) setMoved(true);
            }
          } else {
            vel.x = 0;
            vel.z = 0;
          }
        } else {
          vel.x = 0;
          vel.z = 0;
        }
        if (moving) {
          if (!wasMoving && idleT > 0.25) playSfx('cloth', { vol: 0.9 });
          wasMoving = true;
          idleT = 0;
        } else {
          wasMoving = false;
          idleT += dt;
          bobT *= Math.pow(0.02, dt);
          stepDist = 0;
        }

        // دوربین + لرزش
        const bob = reducedMotion ? 0 : Math.sin(bobT) * 0.028;
        let shakeX = 0;
        let shakeY = 0;
        if (shakePower > 0.001) {
          shakePower *= Math.pow(0.02, dt);
          shakeX = (Math.random() - 0.5) * shakePower * 0.12;
          shakeY = (Math.random() - 0.5) * shakePower * 0.12;
        }
        camera.position.set(player.x, PLAYER_H + bob + shakeY, player.z);
        camera.rotation.set(player.pitch + shakeX * 0.3, player.yaw, shakeX * 0.4);

        // شنوندهٔ صدای مکانی همراه دوربین
        setListener(player.x, PLAYER_H + bob, player.z, player.yaw, player.pitch);

        // هدف‌گیری
        hoverCheckT += dt;
        if (lockedNow && hoverCheckT > 0.06) {
          hoverCheckT = 0;
          updateHoverFromCenter();
        }

        for (const l of lamps) l.intensity = l.userData.__rawIntensity;
        builder.update?.(stateRef.current, dt, t);
        for (const l of lamps) {
          l.userData.__rawIntensity = l.intensity;
          l.intensity *= LAMP_LIGHT_SCALE;
        }
        dust.update(dt, t);

        // اگر بلوم روی دستگاه ضعیف کند شد، خودکار خاموش می‌شود
        if (postfx && !quality.forced && frameCount > 70) {
          if (dt > 0.036) slowFrames += 1;
          else slowFrames = Math.max(0, slowFrames - 1);
          if (slowFrames > 50) {
            try {
              postfx.dispose();
            } catch {
              // ignore
            }
            postfx = null;
            publishRender();
          }
        }

        if (postfx) postfx.render();
        else renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(loop);
      setReady(true);

      /* ── API برای بیرون ── */
      const api = {
        shake(power = 1) {
          shakePower = Math.min(3, shakePower + power);
          playSfx('wrong');
        },
        unlock() {
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
        },
        getJoystick() {
          return moveInput;
        },
        setJoystick(x, y) {
          moveInput.x = x;
          moveInput.y = y;
          joyActive = Math.hypot(x, y) > 0.05;
        },
        raycastAt(ndcX, ndcY) {
          return raycastAt(new THREE.Vector2(ndcX, ndcY));
        },
      };
      if (apiRef) apiRef.current = api;

      const disposeScene = () => {
        scene.traverse((o) => {
          o.userData.__disposed = true;
          if (o.geometry) o.geometry.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            for (const key of Object.keys(m)) {
              const v = m[key];
              if (v && v.isTexture) v.dispose();
            }
            m?.dispose?.();
          }
        });
        try {
          postfx?.dispose();
        } catch {
          // ignore
        }
        postfx = null;
        renderer?.dispose();
      };
      cleanups.push(disposeScene);
    };

    init().catch(() => {
      if (disposed) return;
      setWebglError(true);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (document.pointerLockElement) document.exitPointerLock();
      for (const fn of cleanups) {
        try {
          fn();
        } catch {
          // ignore
        }
      }
      if (renderer?.domElement?.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      if (apiRef) apiRef.current = null;
      setReady(false);
      setLocked(false);
      setHoverLabel('');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room]);

  useEffect(() => {
    if (apiRef?.current?.unlock && frozen) apiRef.current.unlock();
  }, [frozen, apiRef]);

  useEffect(() => {
    if (!hintVisible) return undefined;
    const id = setTimeout(() => setHintVisible(false), 7000);
    return () => clearTimeout(id);
  }, [hintVisible]);

  const setJoystick = apiRef?.current?.setJoystick;

  return (
    <div ref={wrapRef} data-room={room} className={`r3d-wrap ${locked ? 'is-locked' : ''} ${isTouch ? 'is-touch' : ''}`}>
      <div ref={mountRef} className="r3d-mount" />
      <div className="r3d-grade" aria-hidden="true" />
      {webglError && <div className="r3d-loading">مرورگر شما WebGL را پشتیبانی نمی‌کند؛ صحنهٔ سه‌بعدی بارگیری نشد.</div>}
      {!ready && !webglError && <div className="r3d-loading">در حال آماده‌سازی اتاق…</div>}
      <div className="r3d-fadein" aria-hidden="true" />
      {locked && <div className="r3d-crosshair" aria-hidden="true" />}
      {locked && hoverLabel && (
        <div className="r3d-prompt">
          {hoverLabel} <span className="r3d-prompt-key">کلیک / E</span>
        </div>
      )}
      {!locked && hoverLabel && !isTouch && <div className="r3d-prompt r3d-prompt-bottom">{hoverLabel} — کلیک کن</div>}
      {isTouch && <Joystick onChange={setJoystick} />}
      {isTouch && hoverLabel && <div className="r3d-prompt r3d-prompt-bottom">{hoverLabel} — لمس کن</div>}
      {hintVisible && ready && (
        <div className="r3d-hint-toast">
          {isTouch
            ? '🕹️ حرکت: اهرم پایین — نگاه: کشیدن انگشت — زوم: دو انگشت — تعامل: لمس اشیا'
            : 'حرکت: WASD — نگاه: کشیدن ماوس/قفل با کلیک — زوم: چرخ ماوس — تعامل: کلیک یا E'}
        </div>
      )}
      {children}
    </div>
  );
}

function Joystick({ onChange }) {
  const baseRef = useRef(null);
  const knobRef = useRef(null);
  const activeId = useRef(null);
  const center = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const base = baseRef.current;
    if (!base) return undefined;
    const R = 52;

    const setKnob = (dx, dy) => {
      const d = Math.hypot(dx, dy);
      const k = d > R ? R / d : 1;
      const x = dx * k;
      const y = dy * k;
      if (knobRef.current) knobRef.current.style.transform = `translate(${x}px, ${y}px)`;
      const nx = x / R;
      const ny = y / R;
      const mag = Math.hypot(nx, ny);
      // منحنی ملایم برای دقت بیشتر نزدیک مرکز و کنترل نرم‌تر
      if (mag < 0.06) {
        onChange?.(0, 0);
        return;
      }
      const curved = Math.pow(Math.min(1, mag), 1.35);
      onChange?.((nx / mag) * curved, (ny / mag) * curved);
    };

    const start = (e) => {
      const t = e.changedTouches[0];
      activeId.current = t.identifier;
      const r = base.getBoundingClientRect();
      center.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      setKnob(t.clientX - center.current.x, t.clientY - center.current.y);
      e.preventDefault();
    };
    const move = (e) => {
      if (activeId.current == null) return;
      for (const t of e.changedTouches) {
        if (t.identifier !== activeId.current) continue;
        setKnob(t.clientX - center.current.x, t.clientY - center.current.y);
      }
      e.preventDefault();
    };
    const end = () => {
      activeId.current = null;
      setKnob(0, 0);
    };

    base.addEventListener('touchstart', start, { passive: false });
    base.addEventListener('touchmove', move, { passive: false });
    base.addEventListener('touchend', end);
    base.addEventListener('touchcancel', end);
    return () => {
      base.removeEventListener('touchstart', start);
      base.removeEventListener('touchmove', move);
      base.removeEventListener('touchend', end);
      base.removeEventListener('touchcancel', end);
    };
  }, [onChange]);

  return (
    <div ref={baseRef} className="r3d-joystick" aria-hidden="true">
      <div ref={knobRef} className="r3d-joystick-knob" />
    </div>
  );
}
