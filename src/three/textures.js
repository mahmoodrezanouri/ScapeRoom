// بافت‌های رویه‌ای (Procedural) — همه با Canvas ساخته می‌شوند؛ بدون فایل خارجی.
import * as THREE from 'three';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function canvasTexture(w, h, draw, { repeat = [1, 1], wrap = true } = {}) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  return tex;
}

function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
};

/* ── چوب ─────────────────────────────────────────────────────────────── */

export function woodFloorTexture(repeat = [4, 4]) {
  return canvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const r = rand(7);
      ctx.fillStyle = '#5a3d22';
      ctx.fillRect(0, 0, w, h);
      const plankH = 64;
      for (let y = 0; y < h; y += plankH) {
        let x = -Math.floor(r() * 120);
        while (x < w) {
          const len = 120 + Math.floor(r() * 150);
          const base = 0.82 + r() * 0.36;
          ctx.fillStyle = shade('#7a552f', base);
          ctx.fillRect(x + 2, y + 2, len - 4, plankH - 4);
          for (let g = 0; g < 7; g += 1) {
            ctx.strokeStyle = `rgba(40,24,10,${0.05 + r() * 0.14})`;
            ctx.lineWidth = 1 + r() * 1.4;
            ctx.beginPath();
            const gy = y + 6 + r() * (plankH - 12);
            ctx.moveTo(x + 4, gy);
            ctx.bezierCurveTo(x + len * 0.3, gy - 4, x + len * 0.6, gy + 4, x + len - 4, gy);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(20,10,4,0.5)';
          ctx.beginPath();
          ctx.arc(x + 10, y + 10, 1.6, 0, 7);
          ctx.arc(x + len - 12, y + plankH - 12, 1.6, 0, 7);
          ctx.fill();
          x += len;
        }
        ctx.fillStyle = 'rgba(12,6,2,0.55)';
        ctx.fillRect(0, y, w, 2);
      }
    },
    { repeat }
  );
}

export function panelWoodTexture(repeat = [1, 1]) {
  return canvasTexture(
    256,
    512,
    (ctx, w, h) => {
      const r = rand(21);
      ctx.fillStyle = '#3a2410';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i += 1) {
        const x = r() * w;
        ctx.strokeStyle = `rgba(${20 + r() * 40},${12 + r() * 22},${4 + r() * 10},${0.14 + r() * 0.3})`;
        ctx.lineWidth = 0.6 + r() * 2.4;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 6 - r() * 12, h * 0.33, x - 6 + r() * 12, h * 0.66, x + (r() * 10 - 5), h);
        ctx.stroke();
      }
      for (let i = 0; i < 5; i += 1) {
        const x = r() * w;
        ctx.strokeStyle = 'rgba(255,205,140,0.05)';
        ctx.lineWidth = 6 + r() * 10;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 4, h);
        ctx.stroke();
      }
    },
    { repeat }
  );
}

export function wainscotTexture(repeat = [4, 1]) {
  return canvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#231408';
      ctx.fillRect(0, 0, w, h);
      const panelW = 128;
      for (let x = 0; x < w; x += panelW) {
        ctx.strokeStyle = '#120a04';
        ctx.lineWidth = 5;
        ctx.strokeRect(x + 10, 14, panelW - 20, h - 40);
        ctx.strokeStyle = 'rgba(255,200,120,0.14)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 13, 17, panelW - 26, h - 46);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(x + 10, h - 26, panelW - 20, 6);
      }
      ctx.fillStyle = '#31200e';
      ctx.fillRect(0, 0, w, 10);
      ctx.fillStyle = 'rgba(255,210,140,0.2)';
      ctx.fillRect(0, 0, w, 3);
      ctx.fillStyle = '#2a1a0a';
      ctx.fillRect(0, h - 14, w, 14);
    },
    { repeat }
  );
}

/* ── دیوار و سنگ ─────────────────────────────────────────────────────── */

export function wallpaperTexture(repeat = [3, 1.4]) {
  return canvasTexture(
    512,
    384,
    (ctx, w, h) => {
      ctx.fillStyle = '#14333a';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = 'rgba(255,255,255,0.022)';
        ctx.fillRect(x, 0, 14, h);
      }
      const r = rand(33);
      for (let gy = 0; gy < h; gy += 96) {
        for (let gx = 0; gx < w; gx += 96) {
          const cx = gx + 48 + (gy / 96 % 2 === 0 ? 0 : 48);
          const cy = gy + 48;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.strokeStyle = 'rgba(120,200,205,0.16)';
          ctx.lineWidth = 2;
          for (let k = 0; k < 4; k += 1) {
            ctx.rotate(Math.PI / 4);
            ctx.strokeRect(-22, -22, 44, 44);
          }
          ctx.restore();
          ctx.fillStyle = `rgba(150,215,215,${0.1 + r() * 0.08})`;
          ctx.beginPath();
          ctx.arc(cx, cy, 4, 0, 7);
          ctx.fill();
          ctx.fillStyle = 'rgba(200,240,240,0.08)';
          ctx.beginPath();
          ctx.arc(cx - 34, cy + 42, 2.6, 0, 7);
          ctx.arc(cx + 34, cy - 42, 2.6, 0, 7);
          ctx.fill();
        }
      }
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(0,0,0,0.16)');
      grad.addColorStop(0.5, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    { repeat }
  );
}

export function stoneTexture(repeat = [4, 2]) {
  return canvasTexture(
    512,
    256,
    (ctx, w, h) => {
      const r = rand(11);
      ctx.fillStyle = '#4a4c55';
      ctx.fillRect(0, 0, w, h);
      const rows = 4;
      const rowH = h / rows;
      for (let y = 0; y < rows; y += 1) {
        const off = y % 2 === 0 ? 0 : 64;
        for (let x = -64; x < w; x += 128) {
          const b = 0.78 + r() * 0.42;
          ctx.fillStyle = shade('#5c5e69', b);
          ctx.fillRect(x + off + 3, y * rowH + 3, 122, rowH - 6);
          for (let s = 0; s < 30; s += 1) {
            ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.04 + r() * 0.07})`;
            ctx.fillRect(x + off + 4 + r() * 118, y * rowH + 4 + r() * (rowH - 8), 2 + r() * 5, 1 + r() * 3);
          }
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(x + off + 3, y * rowH + rowH - 5, 122, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.09)';
          ctx.fillRect(x + off + 3, y * rowH + 3, 122, 2);
        }
      }
      ctx.fillStyle = 'rgba(10,10,14,0.5)';
      for (let y = 0; y <= rows; y += 1) ctx.fillRect(0, y * rowH - 2, w, 4);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(0,0,0,0.2)');
      grad.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    { repeat }
  );
}

export function plasterTexture(repeat = [3, 1.4]) {
  return canvasTexture(
    512,
    384,
    (ctx, w, h) => {
      const r = rand(77);
      ctx.fillStyle = '#393b44';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i += 1) {
        ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.06})`;
        ctx.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
      }
      for (let i = 0; i < 10; i += 1) {
        ctx.fillStyle = `rgba(20,18,14,${0.05 + r() * 0.1})`;
        ctx.beginPath();
        ctx.ellipse(r() * w, r() * h, 20 + r() * 70, 14 + r() * 50, r() * 6, 0, 7);
        ctx.fill();
      }
    },
    { repeat }
  );
}

export function ceilingTexture(repeat = [4, 2]) {
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const r = rand(5);
      ctx.fillStyle = '#2b2620';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i += 1) {
        ctx.fillStyle = `rgba(255,235,200,${r() * 0.045})`;
        ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.ellipse(r() * w, r() * h, 14 + r() * 40, 10 + r() * 24, 0, 0, 7);
        ctx.fill();
      }
    },
    { repeat }
  );
}

/* ── کتاب و فرش ──────────────────────────────────────────────────────── */

export function booksTexture(repeat = [3, 1]) {
  return canvasTexture(
    512,
    256,
    (ctx, w, h) => {
      const r = rand(99);
      ctx.fillStyle = '#0c0906';
      ctx.fillRect(0, 0, w, h);
      const rows = 2;
      const rowH = h / rows;
      const palette = ['#6e2b1e', '#274a33', '#2c3a63', '#5a4218', '#4a1f33', '#31474a', '#553322', '#1f2f45'];
      for (let row = 0; row < rows; row += 1) {
        const baseY = row * rowH;
        let x = 4;
        while (x < w - 8) {
          const bw = 8 + Math.floor(r() * 14);
          const bh = rowH - 14 - Math.floor(r() * 10);
          const tilt = r() > 0.93 ? (r() * 0.24 - 0.12) : 0;
          ctx.save();
          ctx.translate(x + bw / 2, baseY + (rowH - 4) - bh / 2);
          ctx.rotate(tilt);
          ctx.fillStyle = palette[Math.floor(r() * palette.length)];
          ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
          ctx.fillStyle = 'rgba(255,235,190,0.16)';
          ctx.fillRect(-bw / 2 + 1, -bh / 2 + 3, bw - 2, 1.4);
          ctx.fillRect(-bw / 2 + 1, bh / 2 - 5, bw - 2, 1.4);
          ctx.fillStyle = 'rgba(0,0,0,0.32)';
          ctx.fillRect(-bw / 2, bh / 2 - 1, bw, 2);
          ctx.restore();
          x += bw + (tilt !== 0 ? 6 : 1);
        }
        ctx.fillStyle = '#241609';
        ctx.fillRect(0, baseY + rowH - 6, w, 6);
        ctx.fillStyle = 'rgba(255,210,140,0.12)';
        ctx.fillRect(0, baseY + rowH - 6, w, 1);
      }
    },
    { repeat }
  );
}

export function rugTexture() {
  return canvasTexture(
    512,
    340,
    (ctx, w, h) => {
      const r = rand(64);
      ctx.fillStyle = '#5c1e26';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c9a24a';
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.strokeStyle = '#1f2a4a';
      ctx.lineWidth = 10;
      ctx.strokeRect(30, 30, w - 60, h - 60);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      for (let k = 0; k < 8; k += 1) {
        ctx.rotate(Math.PI / 8);
        ctx.strokeStyle = k % 2 ? 'rgba(201,162,74,0.85)' : 'rgba(70,90,140,0.9)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 120, 46, 0, 0, 7);
        ctx.stroke();
      }
      ctx.fillStyle = '#c9a24a';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, 7);
      ctx.fill();
      ctx.restore();
      for (let i = 0; i < 2400; i += 1) {
        ctx.fillStyle = `rgba(0,0,0,${r() * 0.09})`;
        ctx.fillRect(r() * w, r() * h, 2, 2);
      }
    },
    { wrap: false }
  );
}

/* ── فلز و کاغذ ───────────────────────────────────────────────────────── */

export function metalTexture(repeat = [1, 1]) {
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const r = rand(17);
      ctx.fillStyle = '#2a2f36';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        ctx.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.05})`;
        ctx.fillRect(0, y, w, 1);
      }
      for (let i = 0; i < 14; i += 1) {
        ctx.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.1})`;
        ctx.beginPath();
        ctx.ellipse(r() * w, r() * h, 6 + r() * 26, 4 + r() * 14, 0, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    },
    { repeat }
  );
}

export function paperTexture(title, lines, opts = {}) {
  return canvasTexture(
    opts.w || 512,
    opts.h || 640,
    (ctx, w, h) => {
      const r = rand(opts.seed || 8);
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#efe0bd');
      grad.addColorStop(1, '#d9c391');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i += 1) {
        ctx.fillStyle = `rgba(120,90,50,${r() * 0.05})`;
        ctx.fillRect(r() * w, r() * h, 2, 2);
      }
      ctx.fillStyle = 'rgba(140,96,40,0.2)';
      ctx.beginPath();
      ctx.ellipse(w * 0.82, h * 0.86, 42, 30, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,20,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(16, 16, w - 32, h - 32);
      ctx.fillStyle = 'rgba(120,86,44,0.25)';
      ctx.beginPath();
      ctx.arc(w / 2, 18, 7, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#3a2c16';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';
      ctx.font = `800 ${opts.titleSize || 40}px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif`;
      ctx.fillText(title, w / 2, 62, w - 60);
      if (Array.isArray(lines)) {
        ctx.font = `600 ${opts.lineSize || 24}px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif`;
        let y = 128;
        const lh = opts.lineHeight || 46;
        for (const line of lines) {
          if (y > h - 40) break;
          ctx.fillStyle = 'rgba(58,44,22,0.9)';
          ctx.fillText(line, w / 2, y, w - 70);
          ctx.strokeStyle = 'rgba(90,64,26,0.25)';
          ctx.beginPath();
          ctx.moveTo(40, y + lh / 2 - 6);
          ctx.lineTo(w - 40, y + lh / 2 - 6);
          ctx.stroke();
          y += lh;
        }
      }
      if (opts.blur) {
        ctx.fillStyle = 'rgba(120,96,40,0.12)';
        for (let i = 0; i < 5; i += 1) {
          ctx.fillRect(0, h * (0.3 + i * 0.12), w, 10 + i * 4);
        }
      }
    },
    { wrap: false }
  );
}

/* ── نقاشی و ساعت معمای اتاق ۱ ────────────────────────────────────────── */

export function birdsPaintingTexture() {
  return canvasTexture(
    512,
    384,
    (ctx, w, h) => {
      const r = rand(42);
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#243a56');
      sky.addColorStop(0.55, '#6a5a58');
      sky.addColorStop(1, '#a06a4e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,225,170,0.85)';
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.38, 26, 0, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,235,190,0.14)';
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.38, 60, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#171008';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, h - 30);
      ctx.bezierCurveTo(w * 0.3, h - 90, w * 0.5, h - 40, w * 0.68, h - 8);
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(w * 0.32, h - 62);
      ctx.quadraticCurveTo(w * 0.42, h - 88, w * 0.4, h - 116);
      ctx.stroke();
      const bird = (x, y, flying) => {
        ctx.fillStyle = '#171008';
        ctx.beginPath();
        ctx.ellipse(x, y, 13, 7, flying ? -0.2 : 0, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + (flying ? 2 : 10), y - 5, 4.4, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - 11, y + 1);
        ctx.lineTo(x - 21, y + (flying ? 2 : 5));
        ctx.lineTo(x - 11, y + 4);
        ctx.fill();
        if (flying) {
          ctx.beginPath();
          ctx.moveTo(x - 2, y - 3);
          ctx.quadraticCurveTo(x - 16, y - 18, x - 26, y - 4);
          ctx.quadraticCurveTo(x - 14, y - 8, x - 2, y - 3);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(x + 2, y - 3);
          ctx.quadraticCurveTo(x + 14, y - 18, x + 24, y - 2);
          ctx.quadraticCurveTo(x + 12, y - 8, x + 2, y - 3);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(x - 1, y - 4);
          ctx.quadraticCurveTo(x - 7, y - 14, x - 1, y - 5);
          ctx.fill();
        }
      };
      const sits = [[70, h - 66], [150, h - 78], [215, h - 62], [300, h - 40], [360, h - 30]];
      sits.forEach(([x, y]) => bird(x, y, false));
      bird(w * 0.3, h * 0.3, true);
      bird(w * 0.52, h * 0.24, true);
      bird(w * 0.62, h * 0.36, true);
      for (let i = 0; i < 60; i += 1) {
        ctx.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.05})`;
        ctx.fillRect(r() * w, r() * h, 2 + r() * 6, 1 + r() * 2);
      }
      const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.85);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );
}

export function clockFaceTexture() {
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#efe3c4';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2 - 4, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#3a2c16';
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const big = i % 3 === 0;
        ctx.lineWidth = big ? 5 : 2.4;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(a) * (w / 2 - 12), h / 2 + Math.sin(a) * (w / 2 - 12));
        ctx.lineTo(w / 2 + Math.cos(a) * (w / 2 - (big ? 26 : 20)), h / 2 + Math.sin(a) * (w / 2 - (big ? 26 : 20)));
        ctx.stroke();
      }
      ctx.fillStyle = '#3a2c16';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 34px Georgia, serif';
      ctx.fillText('XII', w / 2, 42);
      ctx.fillText('III', w - 40, h / 2);
      ctx.fillText('VI', w / 2, h - 40);
      ctx.fillText('IX', 40, h / 2);
      ctx.strokeStyle = '#241a08';
      ctx.lineCap = 'round';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2 - w * 0.26, h / 2);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2, h / 2 - w * 0.34);
      ctx.stroke();
      ctx.strokeStyle = '#a3231f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 + 12);
      ctx.lineTo(w / 2 + w * 0.3, h / 2 - 30);
      ctx.stroke();
      ctx.fillStyle = '#241a08';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 7, 0, 7);
      ctx.fill();
    },
    { wrap: false }
  );
}

/* ── کتابخانه: دیوار، قاب نقاشی، کرهٔ جغرافیایی ───────────────────────── */

export function libraryWallTexture(repeat = [3, 1.6]) {
  return canvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const r = rand(123);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#26382c');
      g.addColorStop(0.5, '#2f4536');
      g.addColorStop(1, '#22322a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = 'rgba(255,235,190,0.028)';
        ctx.fillRect(x, 0, 14, h);
      }
      for (let gy = 0; gy < h; gy += 128) {
        for (let gx = 0; gx < w; gx += 128) {
          const cx = gx + 64 + ((gy / 128) % 2 ? 64 : 0);
          const cy = gy + 64;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.strokeStyle = 'rgba(214,178,104,0.16)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, -28);
          ctx.quadraticCurveTo(20, -6, 0, 28);
          ctx.quadraticCurveTo(-20, -6, 0, -28);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 5, 0, 7);
          ctx.fillStyle = 'rgba(214,178,104,0.22)';
          ctx.fill();
          ctx.restore();
        }
      }
      for (let i = 0; i < 1200; i += 1) {
        ctx.fillStyle = `rgba(0,0,0,${r() * 0.05})`;
        ctx.fillRect(r() * w, r() * h, 2, 2);
      }
      const v = ctx.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, 'rgba(0,0,0,0.2)');
      v.addColorStop(0.45, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.24)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, w, h);
    },
    { repeat }
  );
}

export function libraryPaintingTexture() {
  return canvasTexture(
    512,
    320,
    (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
      sky.addColorStop(0, '#2f4460');
      sky.addColorStop(0.55, '#8a6d62');
      sky.addColorStop(1, '#e0a76a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,228,170,0.95)';
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.42, 26, 0, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,220,160,0.18)';
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.42, 60, 0, 7);
      ctx.fill();
      // تپه‌ها
      const hill = (yBase, color, amp, off) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, yBase);
        for (let x = 0; x <= w; x += 16) {
          const y = yBase + Math.sin(x * 0.012 + off) * amp + Math.sin(x * 0.031 + off * 2) * amp * 0.4;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      };
      hill(h * 0.66, '#4a5b4a', 14, 0.4);
      hill(h * 0.76, '#324436', 18, 2.1);
      hill(h * 0.88, '#1f2c24', 12, 4.0);
      // درختان
      const tree = (x, y, s, col) => {
        ctx.fillStyle = col;
        ctx.fillRect(x - s * 2, y - s * 14, s * 4, s * 16);
        ctx.beginPath();
        ctx.arc(x, y - s * 18, s * 8, 0, 7);
        ctx.arc(x - s * 6, y - s * 13, s * 6, 0, 7);
        ctx.arc(x + s * 6, y - s * 13, s * 6, 0, 7);
        ctx.fill();
      };
      tree(w * 0.18, h * 0.85, 2.2, '#1c2a1f');
      tree(w * 0.28, h * 0.87, 1.5, '#22321f');
      tree(w * 0.86, h * 0.86, 1.8, '#1c2a1f');
      // دریاچه
      ctx.fillStyle = 'rgba(120,155,180,0.55)';
      ctx.beginPath();
      ctx.ellipse(w * 0.55, h * 0.9, w * 0.24, 16, 0, 0, 7);
      ctx.fill();
      for (let i = 0; i < 60; i += 1) {
        ctx.fillStyle = `rgba(0,0,0,${0.02 + (i % 4) * 0.01})`;
        ctx.fillRect((i * 53) % w, (i * 31) % h, 10, 2);
      }
      const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.95);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(10,6,2,0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    },
    { wrap: false }
  );
}

export function globeTexture() {
  return canvasTexture(
    512,
    256,
    (ctx, w, h) => {
      const r = rand(321);
      const sea = ctx.createLinearGradient(0, 0, 0, h);
      sea.addColorStop(0, '#1f4a6b');
      sea.addColorStop(0.5, '#2a6288');
      sea.addColorStop(1, '#1c3f5c');
      ctx.fillStyle = sea;
      ctx.fillRect(0, 0, w, h);
      // قاره‌های سبز/خاکی
      const blobs = [
        [70, 80, 46, 30],
        [120, 130, 34, 44],
        [160, 70, 28, 22],
        [250, 90, 40, 34],
        [290, 150, 30, 40],
        [380, 80, 56, 36],
        [420, 150, 40, 30],
        [330, 190, 26, 18],
      ];
      for (const [cx, cy, rx, ry] of blobs) {
        ctx.fillStyle = '#3f7a48';
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 2; a += 0.35) {
          const rr = 0.72 + r() * 0.5;
          const x = cx + Math.cos(a) * rx * rr;
          const y = cy + Math.sin(a) * ry * rr;
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(190,160,90,0.32)';
        ctx.beginPath();
        ctx.ellipse(cx + 4, cy - 4, rx * 0.45, ry * 0.4, 0.4, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      for (let y = 0; y <= h; y += h / 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let x = 0; x <= w; x += w / 12) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      const sheen = ctx.createLinearGradient(0, 0, w, 0);
      sheen.addColorStop(0, 'rgba(0,0,0,0.28)');
      sheen.addColorStop(0.45, 'rgba(255,255,255,0.12)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);
    },
    { repeat: [1, 1] }
  );
}

/* ── پنجرهٔ مهتابی و بنر ───────────────────────────────────────────────── */

export function moonWindowTexture() {
  return canvasTexture(
    256,
    320,
    (ctx, w, h) => {
      const r = rand(55);
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0c1730');
      sky.addColorStop(0.55, '#243c68');
      sky.addColorStop(1, '#4a6390');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 130; i += 1) {
        const s = r() > 0.86 ? 2.4 : 1.2;
        ctx.fillStyle = `rgba(230,240,255,${0.35 + r() * 0.6})`;
        ctx.beginPath();
        ctx.arc(r() * w, r() * h * 0.72, s, 0, 7);
        ctx.fill();
      }
      // هالهٔ ماه
      const mg = ctx.createRadialGradient(w * 0.62, h * 0.34, 6, w * 0.62, h * 0.34, 92);
      mg.addColorStop(0, 'rgba(210,228,255,0.75)');
      mg.addColorStop(0.4, 'rgba(160,190,240,0.28)');
      mg.addColorStop(1, 'rgba(120,160,230,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#eef4ff';
      ctx.beginPath();
      ctx.arc(w * 0.62, h * 0.34, 26, 0, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(190,205,230,0.5)';
      ctx.beginPath();
      ctx.arc(w * 0.59, h * 0.32, 7, 0, 7);
      ctx.arc(w * 0.66, h * 0.38, 5, 0, 7);
      ctx.fill();
      // ابرهای نازک
      for (let i = 0; i < 5; i += 1) {
        ctx.fillStyle = 'rgba(180,200,235,0.08)';
        ctx.beginPath();
        ctx.ellipse(r() * w, h * (0.25 + r() * 0.35), 70 + r() * 50, 10 + r() * 8, 0, 0, 7);
        ctx.fill();
      }
      // سایهٔ پشت‌بام‌ها
      ctx.fillStyle = '#0a1224';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 32) {
        const bh = h * (0.78 + ((x * 7) % 5) * 0.025);
        ctx.lineTo(x, bh);
        ctx.lineTo(x + 16, bh - 12);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 8; i += 1) {
        ctx.fillStyle = 'rgba(255,205,120,0.75)';
        ctx.fillRect(14 + i * 31, h * 0.86 + (i % 3) * 7, 4, 5);
      }
    },
    { wrap: false }
  );
}

export function bannerTexture(icon, { top = '#5a221c', bottom = '#2a0f0c', accent = '#e6b95c' } = {}) {
  return canvasTexture(
    256,
    512,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      // شکل بنر با دنبالهٔ دندانه‌دار
      ctx.beginPath();
      ctx.moveTo(14, 6);
      ctx.lineTo(w - 14, 6);
      ctx.lineTo(w - 14, h - 30);
      ctx.lineTo(w * 0.5, h - 88);
      ctx.lineTo(14, h - 30);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, top);
      g.addColorStop(1, bottom);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230,185,92,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, 22);
      ctx.lineTo(30, h - 58);
      ctx.moveTo(w - 30, 22);
      ctx.lineTo(w - 30, h - 58);
      ctx.stroke();
      ctx.fillStyle = accent;
      for (let y = 40; y < h - 90; y += 46) {
        ctx.beginPath();
        ctx.arc(18, y, 3.5, 0, 7);
        ctx.arc(w - 18, y, 3.5, 0, 7);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(w / 2, 220, 74, 0, 7);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(w / 2, 220, 74, 0, 7);
      ctx.stroke();
      ctx.fillStyle = '#ffe8b8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 96px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillText(icon, w / 2, 226);
      ctx.fillStyle = accent;
      ctx.font = '700 30px Georgia, serif';
      ctx.fillText('✦  ✦  ✦', w / 2, 350);
    },
    { wrap: false }
  );
}

/* ── بوم پویا برای نمایشگرها ──────────────────────────────────────────── */

export function dynamicCanvas(w, h) {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, tex, update() { tex.needsUpdate = true; } };
}

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function labelTexture(text, { w = 256, h = 128, bg = 'rgba(20,16,10,0.9)', fg = '#ffd98a', font = '800 64px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif', size = null } = {}) {
  return canvasTexture(
    w,
    h,
    (ctx) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = bg;
      roundRectPath(ctx, 6, 6, w - 12, h - 12, 18);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';
      ctx.font = size ? `800 ${size}px "Vazirmatn Variable", Vazirmatn, Tahoma, sans-serif` : font;
      ctx.fillText(text, w / 2, h / 2 + 2, w - 26);
    },
    { wrap: false }
  );
}
