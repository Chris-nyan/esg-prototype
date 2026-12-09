import React, { useEffect, useRef } from 'react';

// Decorative ESG landscape (hills, wind turbines, solar rows, river, trees) drawn at the
// panel's real pixel size. Purely visual: aria-hidden, no text inside.
// avoidRef: element (the hero text) that turbines must not overlap; overlapping ones are skipped.
const AuthScene = ({ avoidRef }) => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    const draw = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      if (!W || !H) return;
      seed = 7;
      const yAt = (y0, amp, f, ph, x) => y0 - amp * Math.sin((x / W) * Math.PI * f + ph) - amp * 0.4 * Math.sin((x / W) * Math.PI * f * 2.3 + ph * 2);
      const hill = (y0, amp, f, ph) => {
        let d = `M0 ${H} L0 ${y0}`;
        for (let x = 0; x <= W; x += 24) d += ` L${x} ${yAt(y0, amp, f, ph, x).toFixed(1)}`;
        return `${d} L${W} ${H} Z`;
      };
      const base = H * 0.72;
      const farY = base - H * 0.06;
      const midY = base + H * 0.05;
      const nearY = base + H * 0.16;

      const turbine = (x, y, h, cls) => {
        const r = h * 0.42;
        const blades = [0, 120, 240].map((a) => `<path d="M${x} ${y - h} L${x - 2.6} ${y - h - r * 0.25} L${x} ${y - h - r} L${x + 2.6} ${y - h - r * 0.25} Z" fill="#ffffff" transform="rotate(${a} ${x} ${y - h})"/>`).join('');
        return `<g><path d="M${x - 2.2} ${y} L${x - 1} ${y - h} L${x + 1} ${y - h} L${x + 2.2} ${y} Z" fill="#e9f3ec"/>
          <g class="auth-blades ${cls}"><circle cx="${x}" cy="${y - h}" r="${r}" fill="none"/>${blades}</g>
          <circle cx="${x}" cy="${y - h}" r="3" fill="#cfe3d5"/></g>`;
      };
      const tree = (x, y, k) => `<g><rect x="${x - 1.5 * k}" y="${y - 10 * k}" width="${3 * k}" height="${10 * k}" fill="#173328"/>
        <path d="M${x} ${y - 36 * k} C${x + 14 * k} ${y - 30 * k} ${x + 13 * k} ${y - 10 * k} ${x} ${y - 9 * k} C${x - 13 * k} ${y - 10 * k} ${x - 14 * k} ${y - 30 * k} ${x} ${y - 36 * k} Z" fill="#3f7f50"/>
        <path d="M${x} ${y - 36 * k} C${x + 14 * k} ${y - 30 * k} ${x + 13 * k} ${y - 10 * k} ${x} ${y - 9 * k} Z" fill="#2f6a41"/></g>`;

      // Area covered by the hero text (relative to the scene), padded a little.
      let avoid = null;
      const av = avoidRef && avoidRef.current;
      if (av && av.offsetParent !== null) {
        // Union of the actual text blocks (headline, paragraph, list) — not the full-width wrapper.
        const sr = el.getBoundingClientRect();
        const rects = [...av.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width && r.height);
        if (rects.length) {
          const pad = 16;
          avoid = {
            l: Math.min(...rects.map((r) => r.left)) - sr.left - pad,
            t: Math.min(...rects.map((r) => r.top)) - sr.top - pad,
            r: Math.max(...rects.map((r) => r.right)) - sr.left + pad,
            b: Math.max(...rects.map((r) => r.bottom)) - sr.top + pad,
          };
        }
      }
      const turbines = [[0.58, 0.9, 'b1'], [0.72, 0.7, 'b2'], [0.86, 0.8, 'b3'], [0.46, 0.55, 'b2']]
        .map(([fx, k, c]) => {
          const x = W * fx;
          const y = yAt(farY, H * 0.03, 1.6, 0.6, x) + 4;
          let h = H * 0.2 * k;
          const reach = 1.42; // tower height + blade radius (0.42 h) above the base
          if (avoid) {
            const r0 = h * 0.42;
            const overlapsX = x - r0 < avoid.r && x + r0 > avoid.l;
            if (overlapsX && y - h * reach < avoid.b && y > avoid.t) {
              // Shrink it so the blades clear the text; drop it if it would get too small.
              h = (y - avoid.b) / reach;
              if (h < 45) return '';
            }
          }
          return turbine(x, y, h, c);
        }).join('');
      const sx = W * 0.08;
      const sy = yAt(midY, H * 0.025, 1.2, 2.1, W * 0.2) + 6;
      let solar = '';
      for (let i = 0; i < 6; i += 1) solar += `<g transform="translate(${sx + i * 26} ${sy - i * 1.2}) skewX(-28)"><rect width="22" height="12" rx="1.5" fill="#2b5876"/><path d="M7.3 0V12M14.6 0V12M0 6H22" stroke="#4f86a8" stroke-width="1"/></g>`;
      let trees = '';
      for (let i = 0; i < 16; i += 1) { const x = rnd() * W; const k = 0.55 + rnd() * 0.6; trees += tree(x, yAt(nearY, H * 0.03, 1.1, 4.2, x) + 10 + rnd() * 14, k); }

      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="100%" style="display:block">
        <defs>
          <linearGradient id="auth-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F4335"/><stop offset="1" stop-color="#2d5e48"/></linearGradient>
          <linearGradient id="auth-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F4335" stop-opacity=".92"/><stop offset=".75" stop-color="#1F4335" stop-opacity=".35"/><stop offset="1" stop-color="#1F4335" stop-opacity="0"/></linearGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#auth-sky)"/>
        <path d="${hill(farY, H * 0.03, 1.6, 0.6)}" fill="#3a7552"/>
        ${turbines}
        <path d="${hill(midY, H * 0.025, 1.2, 2.1)}" fill="#4d9160"/>
        ${solar}
        <path d="${hill(nearY, H * 0.03, 1.1, 4.2)}" fill="#5EA36A"/>
        <path d="M${W * 0.3} ${H} C${W * 0.42} ${H * 0.93} ${W * 0.36} ${nearY + H * 0.08} ${W * 0.52} ${nearY + H * 0.02}" stroke="#a8d4e6" stroke-width="${Math.max(6, W * 0.012)}" fill="none" stroke-linecap="round" opacity=".85"/>
        ${trees}
        <rect width="${W}" height="${H * 0.6}" fill="url(#auth-fade)"/>
      </svg>`;
    };

    // Redraw when the panel resizes or the text block changes size (e.g. language switch).
    const sceneObserver = new ResizeObserver(draw);
    sceneObserver.observe(el);
    if (avoidRef && avoidRef.current) sceneObserver.observe(avoidRef.current);
    return () => sceneObserver.disconnect();
  }, [avoidRef]);

  return <div ref={ref} className="absolute inset-0" aria-hidden="true" />;
};

export default AuthScene;
