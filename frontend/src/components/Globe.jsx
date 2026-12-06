import { useEffect, useRef } from 'react';

/**
 * Animated dotted globe.
 *  - on load every dot starts scattered around the screen and flies in to form the globe
 *  - the globe then rotates slowly; blue/navy particles drift and twinkle around it
 *  - moving the mouse over it scatters nearby dots, which spring back
 *  - clicking it "explodes" the globe and it re-assembles
 *  - colours follow the light/dark theme (data-theme on <html>)
 *  - respects prefers-reduced-motion (draws the finished globe, no motion)
 */

// 180 x 90 land/ocean bitmap (2 degree cells), packed 1 bit per cell, base64
const LAND_B64 =
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf4AP/AAAAAAAAAAAAAAAAAAAAAAAAX/z///+AAAAAAAABAAAAAAAAAAAAAYd8P///wAA+AAAAAA8AAAAAAAAAAAwAnw////4AAIAAAAAAGAAAAAAAAAAADivwAf//wAAAAADAAf/wAHYAAAAAADoi3sAP//gAAAAAMAD///sAAAAgBgACfwz/AD/+gAAAwAEHf///+/8gBAP/7/nJdjwD/+AAAH/AA7f///////f4P//////h8H/gAAAf/6//f////////Mf/////9H4D8AeAA+ev///////////AP/////4A0B4AAAD5/////////////Af3////gHgA4AAAH5///////////LwAHgH///gHkAAAAAH4/////////+CIAABAB///4D+AAAAGCx/////////4A8AAIAAf///n/gAAAOCD/////////wA4AAAAAf///n/wAAAbP///////////AgAAAAAP/////wAAADf//////////9AAAAAAAF////0YAAAB///////////9AAAAAAAD////8EAAAB///////////5AAAAAAAD////2AAAAB/f5fP//////wAAAAAAAD////gAAAAfxnwPP//////jAAAAAAAD////AAAAAPCb3/n/////+CAAAAAAAD///8AAAAAfALf/n////+ECAAAAAAAB///8AAAAAGHQP/n/////mMAAAAAAAA///8AAAAAH+Ai///////E8AAAAAAAAf//wAAAAAP/AA///////BgAAAAAAAAP//gAAAAAf/73///////gAAAAAAAAAD/AQAAAAAf////f/////gAAAAAAAAAF+AQAAAAB///+/n/////AAAAAAAAAAC+AAAAAAB///+f0H////AAAAAAAAAAAeAwAAAAD////f/B///8gAAAAAAAAAAeGEAAAAH////v+B/z/AAAAAAAAAAAAPMAgAAAD////n+A/B+gAAAAAAAAAAAD8AAAAAD////n4AeB/AgAAAAAAAAAAAPAAAAAH////3gAcAfAgAAAAAAAAAAADAAAAAD////6AAcAfggAAAAAAAAAAABDwAAAD////8wAMATAIAAAAAAAAAAAAr/AAAB/////gAKASAAAAAAAAAAAAAAH/gAAA/////gACAAAIAAAAAAAAAAAAH/8AAAaH///AAAAsGAAAAAAAAAAAAAH/+AAAAB//+AAAAUOAAAAAAAAAAAAAP/+AAAAB//8AAAAYegAAAAAAAAAAAAP//gAAAD//4AAAAMeBgAAAAAAAAAAAP//8AAAB//wAAAAGdiuAAAAAAAAAAAf///AAAA//wAAAACAQHgAAAAAAAAAAP///gAAA//wAAAABwAHwgAAAAAAAAAH///AAAA//wAAAAACIDQIAAAAAAAAAH//+AAAAf/wAAAAAAAAAAAAAAAAAAAD//+AAAA//wgAAAAABxAAAAAAAAAAAD//+AAAA//wgAAAAAPxgBAAAAAAAAAA//8AAAA//jgAAAAAf5gAAAAAAAAAAAf/8AAAA//DgAAAAAf/gAAAAAAAAAAAf/8AAAAf/DAAAAAD//4CAAAAAAAAAAf/wAAAAf/DAAAAAH//4AAAAAAAAAAAf/AAAAAf+CAAAAAH//8AAAAAAAAAAAf/AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAH4AAAAAAD//+AAAAAAAAAAA/8AAAAAHwAAAAAADwf8AAAAAAAAAAA/gAAAAAAAAAAAAACAH4AIAAAAAAAAB/wAAAAAAAAAAAAAAAD4AEAAAAAAAAB+AAAAAAAAAAAAAAAAAAAGAAAAAAAAB6AAAAAAAAAAAAAAAAAwAMAAAAAAAAA8AAAAAAAAAAAAAAAAAQAYAAAAAAAAB4AAAAAAAAAAAAAAAAAAAwAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAACAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

const LAND = (() => {
  const bin = atob(LAND_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
})();

const isLand = (latDeg, lonDeg) => {
  const r = Math.min(89, Math.max(0, Math.floor((90 - latDeg) / 2)));
  const c = Math.min(179, Math.max(0, Math.floor((lonDeg + 180) / 2)));
  const i = r * 180 + c;
  return (LAND[i >> 3] >> (7 - (i & 7))) & 1;
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

const TILT = 0.38; // axial tilt (radians)
const INTRO = 2.6; // seconds for the dots to emerge

function Globe({ className = '' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0;
    let H = 0;
    let R = 0;
    let dpr = 1;
    let raf = 0;
    let start = performance.now();
    let last = start;
    let burstAt = -10;
    const mouse = { x: -9999, y: -9999, active: false };

    // ---- build the sphere points (fibonacci sphere -> keep land, a few ocean dots) ----
    const N = 16000;
    const pts = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const rad = Math.sqrt(1 - y * y);
      const th = golden * i;
      const x = Math.cos(th) * rad;
      const z = Math.sin(th) * rad;
      const lat = (Math.asin(y) * 180) / Math.PI;
      const lon = (Math.atan2(x, z) * 180) / Math.PI;
      const land = isLand(lat, lon);
      if (!land && Math.random() > 0.035) continue; // sparse ocean dots
      const a = Math.random() * Math.PI * 2;
      const b = Math.acos(2 * Math.random() - 1);
      const dist = 1.3 + Math.random() * 2.4; // how far it starts from the globe (x radius)
      pts.push({
        lon: (lon * Math.PI) / 180,
        lat: (lat * Math.PI) / 180,
        land,
        // scattered start offset (in radii)
        sx: Math.sin(b) * Math.cos(a) * dist,
        sy: Math.sin(b) * Math.sin(a) * dist,
        delay: Math.random() * 0.9,
        dur: 1.2 + Math.random() * 0.7,
        // scatter spring state (pixels)
        ox: 0, oy: 0, vx: 0, vy: 0,
        size: land ? 1.9 + Math.random() * 0.6 : 1.1,
      });
    }

    // ---- ambient floating particles ----
    const floaters = Array.from({ length: 34 }, (_, i) => {
      const a = Math.random() * Math.PI * 2;
      const rr = 0.95 + Math.random() * 0.75;
      return {
        a,
        rr,
        blue: i % 3 !== 0,
        size: 1.6 + Math.random() * 3.2,
        speed: (Math.random() - 0.5) * 0.12,
        phase: Math.random() * 10,
        delay: 0.4 + Math.random() * 1.6,
        ox: 0, oy: 0, vx: 0, vy: 0,
      };
    });

    // ---- orbit rings ----
    const rings = [
      { rx: 1.38, ry: 0.3, rot: -0.1, speed: 0.35, off: 0 },
      { rx: 1.2, ry: 0.26, rot: 0.16, speed: -0.28, off: 2 },
    ];

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) * 0.4;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };
    const onLeave = () => { mouse.active = false; mouse.x = mouse.y = -9999; };
    const onClick = () => { burstAt = (performance.now() - start) / 1000; };
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerleave', onLeave);
    wrap.addEventListener('click', onClick);

    const readTheme = () => {
      const dark = document.documentElement.getAttribute('data-theme') === 'codespace-dark';
      return dark
        ? { land: [226, 232, 255], ocean: [150, 165, 215], blue: [96, 126, 255], navy: [170, 185, 245], ring: [140, 160, 255] }
        : { land: [12, 14, 20], ocean: [60, 70, 100], blue: [10, 60, 255], navy: [10, 16, 70], ring: [60, 70, 140] };
    };
    const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';

    const drawRing = (ring, cx, cy, t, introA, front) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ring.rot);
      ctx.beginPath();
      if (front) ctx.ellipse(0, 0, ring.rx * R, ring.ry * R, 0, 0, Math.PI);
      else ctx.ellipse(0, 0, ring.rx * R, ring.ry * R, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = rgba(theme.ring, (front ? 0.55 : 0.35) * introA);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    };

    let theme = readTheme();
    let themeCheck = 0;

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = reduce ? 99 : (now - start) / 1000;
      if (now - themeCheck > 400) { theme = readTheme(); themeCheck = now; }

      ctx.clearRect(0, 0, W, H);
      const cx = W / 2;
      const cy = H / 2;
      const spin = reduce ? 0.6 : t * 0.16;
      const cosS = Math.cos(spin);
      const sinS = Math.sin(spin);
      const cosT = Math.cos(TILT);
      const sinT = Math.sin(TILT);
      const introA = clamp01(t / 1.2);

      // click burst: 0 -> 1 -> 0 over ~1.6s
      const bt = t - burstAt;
      const burst = bt >= 0 && bt < 1.6 ? Math.sin((bt / 1.6) * Math.PI) : 0;

      // soft glow behind the globe
      const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.15);
      g.addColorStop(0, rgba(theme.blue, 0.07 * introA));
      g.addColorStop(1, rgba(theme.blue, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // rings (back half)
      rings.forEach((r) => drawRing(r, cx, cy, t, introA, false));

      // ---- globe dots ----
      const mr = Math.max(70, R * 0.38); // mouse influence radius
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const prog = clamp01((t - p.delay) / p.dur);
        if (prog <= 0) continue;
        const e = easeOut(prog);

        // rotate on Y, then tilt on X
        const x0 = Math.cos(p.lat) * Math.sin(p.lon + spin);
        const z0 = Math.cos(p.lat) * Math.cos(p.lon + spin);
        const y0 = Math.sin(p.lat);
        const y1 = y0 * cosT - z0 * sinT;
        const z1 = y0 * sinT + z0 * cosT;

        // fly in from the scattered start; click burst pushes it outward
        const k = (1 - e) + burst * 0.9;
        const bx = x0 + p.sx * k;
        const by = y1 + p.sy * k;

        let px = cx + bx * R + p.ox;
        let py = cy - by * R + p.oy;

        // mouse scatter + spring back
        if (!reduce && prog >= 1) {
          if (mouse.active) {
            const dx = px - mouse.x;
            const dy = py - mouse.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < mr * mr && d2 > 0.01) {
              const d = Math.sqrt(d2);
              const f = (1 - d / mr) * 5.5;
              p.vx += (dx / d) * f;
              p.vy += (dy / d) * f;
            }
          }
          p.vx += -p.ox * 0.06;
          p.vy += -p.oy * 0.06;
          p.vx *= 0.86;
          p.vy *= 0.86;
          p.ox += p.vx;
          p.oy += p.vy;
        }

        const front = z1 > 0;
        const depth = front ? 0.45 + 0.55 * z1 : 0.12;
        const a = (p.land ? 1 : 0.4) * depth * clamp01(prog * 2.2);
        const col = p.land ? theme.land : theme.ocean;
        ctx.fillStyle = rgba(col, a);
        const s = p.size * (front ? 0.8 + 0.5 * z1 : 0.6) * (1 + (1 - e) * 0.6);
        ctx.fillRect(px - s / 2, py - s / 2, s, s);
      }

      // atmosphere rim: thin dotted outline
      ctx.save();
      ctx.setLineDash([1.5, 5]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = rgba(theme.land, 0.35 * introA);
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.005, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // rings (front half) + a small dot travelling on each ring
      rings.forEach((r) => {
        drawRing(r, cx, cy, t, introA, true);
        const ang = (t * r.speed + r.off) % (Math.PI * 2);
        const lx = Math.cos(ang) * r.rx * R;
        const ly = Math.sin(ang) * r.ry * R;
        const rx = cx + lx * Math.cos(r.rot) - ly * Math.sin(r.rot);
        const ry = cy + lx * Math.sin(r.rot) + ly * Math.cos(r.rot);
        ctx.fillStyle = rgba(theme.blue, introA);
        ctx.beginPath();
        ctx.arc(rx, ry, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // ---- floating particles (scatter in from the globe's centre) ----
      for (let i = 0; i < floaters.length; i++) {
        const f = floaters[i];
        const prog = clamp01((t - f.delay) / 1.4);
        if (prog <= 0) continue;
        const e = easeOutBack(prog);
        const ang = f.a + t * f.speed * (reduce ? 0 : 1);
        const wob = reduce ? 0 : Math.sin(t * 0.9 + f.phase) * 0.03;
        const rad = (f.rr + wob + burst * 0.6) * R * 1.35 * e;
        let px = cx + Math.cos(ang) * rad * 1.1 + f.ox;
        let py = cy + Math.sin(ang) * rad * 0.85 + f.oy;

        if (!reduce) {
          if (mouse.active) {
            const dx = px - mouse.x;
            const dy = py - mouse.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 120 * 120 && d2 > 0.01) {
              const d = Math.sqrt(d2);
              const fo = (1 - d / 120) * 3;
              f.vx += (dx / d) * fo;
              f.vy += (dy / d) * fo;
            }
          }
          f.vx += -f.ox * 0.04;
          f.vy += -f.oy * 0.04;
          f.vx *= 0.9;
          f.vy *= 0.9;
          f.ox += f.vx;
          f.oy += f.vy;
        }

        const tw = reduce ? 1 : 0.65 + 0.35 * Math.sin(t * 1.6 + f.phase);
        ctx.fillStyle = rgba(f.blue ? theme.blue : theme.navy, clamp01(prog * 1.5) * tw);
        ctx.beginPath();
        ctx.arc(px, py, f.size * (0.4 + 0.6 * e), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
      wrap.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <div ref={wrapRef} className={'cs-globe ' + className} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}

export default Globe;