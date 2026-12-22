/*
 * graphics.js - draws the three SVG figures from numbers that mechanics.js has
 * already calculated. No engineering calculation happens here.
 */
(function () {
  "use strict";
  const RAD = Math.PI / 180;

  /** Number for display: fixed decimals, true minus sign, never "-0.00". */
  function fmt(v, d = 2) {
    if (v === null || !isFinite(v)) return "–";
    let s = v.toFixed(d);
    if (Number(s) === 0) s = (0).toFixed(d);
    return s.replace("-", "−");
  }

  // ---- small SVG helpers ------------------------------------------------
  const line = (x1, y1, x2, y2, cls) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
  const dot = (x, y, r, cls) => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
  // Greek symbol followed directly by a suffix, e.g. "σx" or "θp1".
  const SUFFIX = /([σετγθ])(max|abs|x′|y′|xy|xz|yz|nt|p1|p2|[xyznpsabc123])(?![a-z])/g;
  const sub = (html) => html.replace(SUFFIX, "$1<sub>$2</sub>");
  const subSvg = (t) => t.replace(SUFFIX, '$1<tspan dy="4" font-size="11">$2</tspan><tspan dy="-4">\u200b</tspan>');
  const text = (x, y, t, cls = "", anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" class="${cls}">${subSvg(t)}</text>`;

  function arrow(x1, y1, x2, y2, cls) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) return "";
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = Math.min(10, L * 0.6), w = h * 0.45;
    const bx = x2 - ux * h, by = y2 - uy * h;
    return line(x1, y1, bx, by, cls) +
      `<polygon class="${cls} head" points="${x2},${y2} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}"/>`;
  }

  /** Arc from angle a to b (degrees, screen angles measured counter-clockwise). */
  function arc(cx, cy, r, a, b, cls) {
    const n = Math.max(2, Math.ceil(Math.abs(b - a) / 4));
    let d = "";
    for (let i = 0; i <= n; i++) {
      const t = (a + ((b - a) * i) / n) * RAD;
      d += `${i ? "L" : "M"}${(cx + r * Math.cos(t)).toFixed(1)},${(cy - r * Math.sin(t)).toFixed(1)}`;
    }
    let head = "";
    if (Math.abs(b - a) > 6) {
      const e = b * RAD, dir = Math.sign(b - a);
      const x = cx + r * Math.cos(e), y = cy - r * Math.sin(e);
      const tx = -Math.sin(e) * dir, ty = -Math.cos(e) * dir;
      head = `<polygon class="${cls} head" points="${x},${y} ${x - tx * 8 - ty * 4},${y - ty * 8 + tx * 4} ${x - tx * 8 + ty * 4},${y - ty * 8 - tx * 4}"/>`;
    }
    return `<path d="${d}" class="${cls}" fill="none"/>` + head;
  }

  function niceStep(span, count) {
    const raw = span / count, p = Math.pow(10, Math.floor(Math.log10(raw)));
    const m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }

  /**
   * Mohr's circle, used for stress and for strain.
   * o = { centre, radius, theta1, isotropic, X:[n,s], Y:[n,s], theta, down,
   *       xLabel, yLabel, names:[max,min], shearName, gauges }
   * Returns the scale, so app.js can turn a pointer position into an angle.
   */
  function mohr(svg, o) {
    const W = svg.clientWidth || 480, H = Math.round(Math.max(330, Math.min(W, 480)));
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.height = H + "px";
    const m = { l: 62, r: 14, t: 14, b: 48 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const size = Math.max(Math.abs(o.centre), o.radius);
    const R = o.radius || (size ? size * 0.25 : 1);   // window size when the circle is a point
    // Show the origin unless that would shrink the circle too much.
    let lo = o.centre - R, hi = o.centre + R;
    if (Math.abs(o.centre) < 2.2 * R) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    const k = Math.min((pw - 84) / (hi - lo), (ph - 84) / (2 * R));  // px per unit, equal on both axes
    const midX = (lo + hi) / 2, sgn = o.down ? 1 : -1;
    const X = (v) => m.l + pw / 2 + (v - midX) * k;
    const Y = (v) => m.t + ph / 2 + sgn * v * k;

    let g = "";
    const step = niceStep(pw / k, W < 420 ? 4 : 6);
    const x0 = midX - pw / 2 / k, x1 = midX + pw / 2 / k, yr = ph / 2 / k;
    const dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    for (let v = Math.ceil(x0 / step) * step; v <= x1; v += step) {
      g += line(X(v), m.t, X(v), m.t + ph, "grid") + text(X(v), m.t + ph + 13, fmt(v, dec), "tick");
    }
    for (let v = Math.ceil(-yr / step) * step; v <= yr; v += step) {
      g += line(m.l, Y(v), m.l + pw, Y(v), "grid") + text(m.l - 7, Y(v), fmt(v, dec), "tick", "end");
    }
    g += line(m.l, Y(0), m.l + pw, Y(0), "axis");
    if (x0 < 0 && x1 > 0) g += line(X(0), m.t, X(0), m.t + ph, "axis");
    g += text(m.l + pw / 2, H - 12, o.xLabel, "axislabel");
    g += `<text transform="translate(12 ${m.t + ph / 2}) rotate(-90)" text-anchor="middle" dominant-baseline="central" class="axislabel">${o.yLabel}</text>`;

    const cx = X(o.centre), cy = Y(0), r = o.radius * k;
    // Screen angle (counter-clockwise) of the plane at element angle t.
    const phiOf = (t) => (o.isotropic ? 0 : 2 * o.theta1 - 2 * t) * (o.down ? -1 : 1);
    const at = (phi, rad) => [cx + rad * Math.cos(phi * RAD), cy - rad * Math.sin(phi * RAD)];
    const out = { X, Y, k, cx, cy, sgn };

    if (o.isotropic) {
      g += dot(cx, cy, 6, "p-principal") + text(cx, cy - 22, "Circle is a single point", "lbl");
      svg.innerHTML = g;
      return out;
    }

    g += `<circle cx="${cx}" cy="${cy}" r="${r}" class="circle"/>`;
    const px = phiOf(0);
    // Diameter through the original x and y faces.
    g += line(...at(px, r), ...at(px + 180, r), "diam");

    // Angle arcs: 2 theta_p1 (small) and 2 theta (larger), both from X.
    const p1end = px + 2 * o.theta1 * (o.down ? 1 : -1);
    if (Math.abs(o.theta1) > 2) {
      g += arc(cx, cy, r * 0.24, px, p1end, "a-principal");
      // A narrow arc has no room inside it, so its label goes just past one end.
      const dir = Math.sign(p1end - px), sameWay = !o.theta || Math.sign(o.theta) === Math.sign(o.theta1);
      const where = Math.abs(p1end - px) > 60 ? (px + p1end) / 2 : sameWay ? px - dir * 32 : p1end + dir * 32;
      g += text(...at(where, r * 0.24 + 20), "2θp1", "lbl t-principal halo");
    }
    if (o.theta !== undefined) {
      const pn = px + 2 * o.theta * (o.down ? 1 : -1);
      g += line(cx, cy, ...at(pn, r), "radius");
      if (Math.abs(o.theta) > 2) {
        const shown = Math.abs(2 * o.theta) > 360 ? px + (2 * o.theta % 360) * (o.down ? 1 : -1) : pn;
        g += arc(cx, cy, r * 0.66, px, shown, "a-plane");
        g += text(...at(Math.abs(shown - px) > 30 ? (px + shown) / 2 : shown + Math.sign(shown - px) * 14, r * 0.66 + 14), "2θ", "lbl t-plane halo");
      }
    }

    // Principal and maximum-shear points.
    g += dot(cx + r, cy, 5, "p-principal") + text(cx + r + 9, cy - 13, o.names[0], "lbl t-principal", "start");
    g += dot(cx - r, cy, 5, "p-principal") + text(cx - r - 9, cy - 13, o.names[1], "lbl t-principal", "end");
    g += dot(cx, cy - r, 4, "p-shear") + dot(cx, cy + r, 4, "p-shear");
    g += text(cx, cy - r - 14, (o.down ? "−" : "+") + o.shearName, "lbl t-shear");
    g += text(cx, cy + r + 14, (o.down ? "+" : "−") + o.shearName, "lbl t-shear");
    g += dot(cx, cy, 3, "p-centre") + text(...at(px + 90, 13), "C", "lbl");

    // Original x and y faces.
    for (const [name, phi] of [["X", px], ["Y", px + 180]]) {
      g += dot(...at(phi, r), 5, "p-face") + text(...at(phi, r - 15), name, "lbl halo");
    }
    // Gauge directions (strain circle only).
    for (const q of o.gauges || []) {
      const phi = phiOf(q.angle);
      g += dot(...at(phi, r), 6, "p-plane") + text(...at(phi, q.angle % 90 ? r - 17 : r + 17), q.name, "lbl t-plane halo");
    }
    // Selected plane, with a large invisible grab area.
    if (o.theta !== undefined) {
      const p = at(phiOf(o.theta), r);
      g += dot(...p, 8, "p-plane") + text(...at(phiOf(o.theta), r + 26), "N", "lbl t-plane halo");
      g += `<circle cx="${p[0]}" cy="${p[1]}" r="24" class="grab" data-grab="plane"/>`;
    }
    svg.innerHTML = g;
    return out;
  }

  /** Stress element rotated by theta. r is the result of analyseStress. */
  function element(svg, r, unit) {
    const W = svg.clientWidth || 480, H = Math.round(Math.max(330, Math.min(W, 480)));
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.height = H + "px";
    const cx = W / 2, cy = H / 2, far = Math.min(W, H) / 2 - 20, a = far * 0.4;
    const th = r.input.theta;
    // Local (x', y') coordinates to screen.
    const c = Math.cos(th * RAD), s = Math.sin(th * RAD);
    const P = (u, v) => [cx + u * c - v * s, cy - (u * s + v * c)];
    const poly = (pts, cls) => `<polygon class="${cls}" points="${pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}"/>`;
    let g = "";

    // Original orientation behind, for reference.
    g += poly([[cx - a, cy - a], [cx + a, cy - a], [cx + a, cy + a], [cx - a, cy + a]], "ghost");
    g += poly([P(-a, -a), P(a, -a), P(a, a), P(-a, a)], "elem");

    // Axes and angle inside the element, where nothing else is drawn.
    const ar = a * 0.8, same = Math.abs(((th % 360) + 360) % 360) < 8 || Math.abs(((th % 360) + 360) % 360) > 352;
    g += arrow(cx, cy, cx + ar, cy, "ref");
    g += arrow(cx, cy, ...P(ar, 0), "rot");
    if (!same) {
      g += text(cx + ar * 0.8, cy + (s >= 0 ? 12 : -12), "x", "lbl");
      g += arc(cx, cy, ar * 0.5, 0, th, "a-plane");
      const mid = (th / 2) * RAD, lr = ar * 0.5 + 13;
      if (Math.abs(th) > 20) g += text(cx + lr * Math.cos(mid), cy - lr * Math.sin(mid), "θ", "lbl t-plane");
    }

    // Arrow lengths share one scale; anything non-zero stays visible.
    const max = Math.max(Math.abs(r.sn), Math.abs(r.st), Math.abs(r.tn), 1e-12);
    const zero = (v) => Math.abs(v) < 1e-6 * Math.max(max, 1e-6);
    const len = (v, full) => full * (0.3 + 0.7 * Math.abs(v) / max);
    const g0 = a + 16, full = far - 22 - g0;

    const normal = (v, map, cls) => {
      if (zero(v)) return "";
      const L = len(v, full);
      let q = "";
      for (const side of [1, -1]) {
        const p = map(side * g0), e = map(side * (g0 + L));
        q += v > 0 ? arrow(...p, ...e, cls) : arrow(...e, ...p, cls);
      }
      return q;
    };
    g += normal(r.sn, (d) => P(d, 0), "s-normal");
    g += normal(r.st, (d) => P(0, d), "s-normal2");

    if (!zero(r.tn)) {
      const L = (len(r.tn, 2 * a * 0.86) / 2) * Math.sign(r.tn), f = a + 8;
      g += arrow(...P(f, -L), ...P(f, L), "s-shear") + arrow(...P(-f, L), ...P(-f, -L), "s-shear");
      g += arrow(...P(-L, f), ...P(L, f), "s-shear") + arrow(...P(L, -f), ...P(-L, -f), "s-shear");
    }

    // Axis names on the positive faces, values beyond the negative faces.
    g += text(...P(far, 0), same ? "x, x′" : "x′", "lbl t-plane halo");
    g += text(...P(0, far), "y′", "lbl halo");
    const halfW = (t) => t.length * 3.7 + 4;
    const label = (u, v, t, cls) => {
      let [x, y] = P(u, v);
      const w = halfW(t);
      x = Math.max(w, Math.min(W - w, x));
      return text(x, Math.max(10, Math.min(H - 10, y)), t, cls + " lbl halo");
    };
    // Keep each value beside its arrow and clear of the element at any angle.
    const tx = `σx′ = ${fmt(r.sn)}`, ty = `σy′ = ${fmt(r.st)}`, ac = Math.abs(c), as = Math.abs(s);
    g += label(-(a + 18 + halfW(tx) * ac + 9 * as), -(7 + 9 * ac + halfW(tx) * as), tx, "t-normal");
    g += label(7 + 9 * as + halfW(ty) * ac, -(a + 24 + halfW(ty) * as + 9 * ac), ty, "t-normal2");
    g += label(a + 34, a + 26, `τ = ${fmt(r.tn)}`, "t-shear");
    g += `<text x="6" y="14" class="tick">Stresses in ${unit}</text>`;

    const h = P(g0 + full * 0.5, 0);
    g += `<circle cx="${h[0]}" cy="${h[1]}" r="30" class="grab" data-grab="element"/>`;
    svg.innerHTML = g;
    return { cx, cy };
  }

  /** Rosette layout with principal strain directions. */
  function rosette(svg, r) {
    const W = svg.clientWidth || 480, H = Math.round(Math.max(330, Math.min(W, 480)));
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.height = H + "px";
    const cx = W / 2, cy = H * 0.56, far = Math.min(W / 2 - 52, H * 0.56 - 24, 190);
    const at = (deg, d) => [cx + d * Math.cos(deg * RAD), cy - d * Math.sin(deg * RAD)];
    let g = line(cx - far - 14, cy, cx + far + 14, cy, "grid") + line(cx, cy - far - 10, cx, cy + far * 0.7, "grid");

    // Principal directions: lines in both senses, named on the lower side.
    if (!r.isotropic) {
      for (const [t, name, v, cls] of [[r.theta1, "ε1", r.e1, "s-normal"], [r.theta2, "ε2", r.e2, "s-normal2"]]) {
        const low = 180 + (((t % 180) + 180) % 180);
        const lowFar = Math.min(far, (H - cy - 26) / Math.max(0.01, Math.abs(Math.sin(low * RAD))));
        g += line(...at(low, lowFar - 14), ...at(low + 180, far * 0.32), cls + " dash");
        let [x, y] = at(low, lowFar);
        x = Math.max(52, Math.min(W - 52, x));
        g += text(x, y, `${name} at ${fmt(t, 1)}°`, "lbl halo t-" + cls.slice(2));
      }
    }
    // Foil gauges.
    const L = far * 0.42, w = Math.max(18, far * 0.15);
    r.angles.forEach((deg, i) => {
      const d0 = far * 0.36, name = "abc"[i], val = [r.input.ea, r.input.eb, r.input.ec][i];
      const [x, y] = at(deg, d0);
      let foil = "";
      for (let j = 0; j < 5; j++) {
        const v = -w / 2 + 4 + (j * (w - 8)) / 4;
        foil += `${j ? "L" : "M"}${j % 2 ? L - 5 : 5},${v}L${j % 2 ? 5 : L - 5},${v}`;
      }
      g += `<g transform="translate(${x} ${y}) rotate(${-deg})"><rect x="0" y="${-w / 2}" width="${L}" height="${w}" rx="3" class="backing"/><path d="${foil}" class="foil"/></g>`;
      let [lx, ly] = at(deg, far * 0.78 + 20 + 14 * Math.abs(Math.cos(deg * RAD)));
      lx = Math.max(30, Math.min(W - 30, lx));
      g += text(lx, ly - 9, `${name}, ${deg}°`, "lbl halo") + text(lx, ly + 9, fmt(val, 0) + " µε", "tick halo");
    });
    g += dot(cx, cy, 3, "p-centre");
    svg.innerHTML = g;
  }

  window.Graphics = { fmt, sub, mohr, element, rosette };
})();
