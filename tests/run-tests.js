/* Run with:  node tests/run-tests.js   (no packages needed) */
"use strict";
const M = require("../js/mechanics.js");
const cases = require("../js/validation-cases.js");

let passed = 0, failed = 0;
function check(name, got, want, tol) {
  const ok = Math.abs(got - want) <= tol;
  ok ? passed++ : failed++;
  if (!ok) console.log(`FAIL ${name}: got ${got}, expected ${want}`);
}
function truth(name, ok) { ok ? passed++ : (failed++, console.log("FAIL " + name)); }

// 1. Hand calculations. They are written to 3 decimals, so allow 0.001.
for (const c of cases) {
  const i = c.input;
  const r = c.kind === "stress"
    ? M.analyseStress(i.sx, i.sy, i.txy, i.theta)
    : M.analyseRosette(i.type, i.ea, i.eb, i.ec, i.E, i.nu);
  console.log(`\n${c.id}  ${c.title}`);
  for (const [key, label, want, unit] of c.expected) {
    check(`${c.id} ${label}`, r[key], want, 0.001);
    console.log(`  ${label.padEnd(16)} hand ${want.toFixed(3).padStart(10)}   app ${r[key].toFixed(3).padStart(10)} ${unit}`);
  }
}

// 2. Independent method: full matrix product Q S Q^T instead of 2-theta formulas.
function matrixRotate(x, y, xy, deg) {
  const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
  return {
    n: x * c * c + y * s * s + 2 * xy * s * c,
    t: x * s * s + y * c * c - 2 * xy * s * c,
    nt: (y - x) * s * c + xy * (c * c - s * s),
  };
}
let seed = 5203;
const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
for (let k = 0; k < 500; k++) {
  const x = rnd(-300, 300), y = rnd(-300, 300), xy = rnd(-200, 200), th = rnd(-180, 180);
  const r = M.analyseStress(x, y, xy, th), q = matrixRotate(x, y, xy, th);
  check("random sn", r.sn, q.n, 1e-9);
  check("random st", r.st, q.t, 1e-9);
  check("random tn", r.tn, q.nt, 1e-9);
  // The reported directions really carry the reported values.
  const p = matrixRotate(x, y, xy, r.theta1);
  check("sigma1 on theta1", p.n, r.s1, 1e-9);
  check("no shear on theta1", p.nt, 0, 1e-9);
  check("tauMax on thetaS", matrixRotate(x, y, xy, r.thetaS).nt, r.tauMax, 1e-9);
  check("invariant", r.sn + r.st, x + y, 1e-9);

  // 3. Rosettes: start from a known strain state, make gauge readings, recover it.
  const g = 2 * xy;
  for (const type of ["rectangular", "delta"]) {
    const [a, b, c] = M.ROSETTES[type].angles.map((d) => matrixRotate(x, y, xy, d).n);
    const s = M.analyseRosette(type, a, b, c, 200, 0.3);
    check(type + " ex", s.ex, x, 1e-9);
    check(type + " ey", s.ey, y, 1e-9);
    check(type + " gxy", s.gxy, g, 1e-9);
    // Principal stresses from strains must match those from sx, sy, txy.
    const viaStress = M.analyseStress(s.sx, s.sy, s.txy, 0);
    check(type + " s1", s.s1, viaStress.s1, 1e-9);
    check(type + " s2", s.s2, viaStress.s2, 1e-9);
    // Inverse Hooke's law returns the principal strain.
    check(type + " e1", (s.s1 - 0.3 * s.s2) / 200e3 * 1e6, s.e1, 1e-8);
  }
}

// 4. Special states.
const h = M.analyseStress(50, 50, 0, 20);
truth("equal biaxial: no unique direction", h.isotropic && h.theta1 === null && h.tauMax === 0);
truth("all zero", M.analyseStress(0, 0, 0, 0).isotropic);
const u = M.analyseStress(100, 0, 0, 45);
check("uniaxial sn at 45", u.sn, 50, 1e-9);
check("uniaxial tn at 45", u.tn, -50, 1e-9);
for (const bad of [[0, 0.3], [-5, 0.3], [200, 0.6], [200, -1]]) {
  let threw = false;
  try { M.analyseRosette("delta", 1, 2, 3, bad[0], bad[1]); } catch (e) { threw = true; }
  truth("rejects E, nu = " + bad, threw);
}

console.log(`\n${passed} checks passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
