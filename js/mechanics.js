/*
 * mechanics.js - all engineering calculations, with no display code.
 *
 * Sign conventions
 *   Normal stress / strain : tension (extension) positive.
 *   Shear stress tau_xy    : positive when it acts in +y on the +x face.
 *   Angles                 : positive counter-clockwise, measured from the
 *                            x-axis to the outward normal of the plane.
 *   Shear strain           : gamma is ENGINEERING shear strain (= 2 * eps_xy).
 *
 * Works in the browser (window.Mechanics) and in Node (require).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Mechanics = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;

  /** A plane repeats every 180 deg, so report directions in (-90, 90]. */
  function wrap90(deg) {
    let a = deg % 180;
    if (a > 90) a -= 180;
    if (a <= -90) a += 180;
    return a;
  }

  /**
   * Principal values of a symmetric 2D tensor.
   * `xy` is the TENSOR shear component: tau_xy for stress, gamma_xy/2 for strain.
   */
  function principal(x, y, xy) {
    const centre = (x + y) / 2;
    const half = (x - y) / 2;
    const radius = Math.hypot(half, xy);
    const scale = Math.max(Math.abs(x), Math.abs(y), Math.abs(xy));
    // Radius zero: every direction is principal, so no angle can be reported.
    const isotropic = radius <= 1e-12 * scale || radius === 0;
    // atan2 keeps the quadrant, so theta1 always belongs to the LARGER value,
    // and x = y does not cause a division by zero.
    const theta1 = isotropic ? null : wrap90((Math.atan2(xy, half) / 2) * DEG);
    return {
      centre, half, radius, isotropic,
      p1: centre + radius,
      p2: centre - radius,
      theta1,
      theta2: isotropic ? null : wrap90(theta1 + 90),
    };
  }

  /** Components of a symmetric 2D tensor on axes rotated by `deg`. */
  function rotate(x, y, xy, deg) {
    const c = Math.cos(2 * deg * RAD);
    const s = Math.sin(2 * deg * RAD);
    const centre = (x + y) / 2;
    const half = (x - y) / 2;
    return {
      n: centre + half * c + xy * s,  // normal to the plane (x')
      t: centre - half * c - xy * s,  // at 90 deg to it (y')
      nt: -half * s + xy * c,         // shear (x'y')
    };
  }

  /** Part 1: full 2D stress analysis. */
  function analyseStress(sx, sy, txy, theta) {
    const p = principal(sx, sy, txy);
    const plane = rotate(sx, sy, txy, theta);
    return {
      input: { sx, sy, txy, theta },
      centre: p.centre,
      radius: p.radius,
      isotropic: p.isotropic,
      s1: p.p1,
      s2: p.p2,
      theta1: p.theta1,
      theta2: p.theta2,
      tauMax: p.radius,
      // tau(theta) = R sin(2 theta1 - 2 theta), so +tauMax is at theta1 - 45.
      thetaS: p.isotropic ? null : wrap90(p.theta1 - 45),
      // Out-of-plane principal stress is zero in plane stress.
      tauAbs: Math.max(Math.abs(p.p1), Math.abs(p.p2), Math.abs(p.p1 - p.p2)) / 2,
      sn: plane.n,
      st: plane.t,
      tn: plane.nt,
    };
  }

  const ROSETTES = {
    rectangular: { name: "Rectangular", angles: [0, 45, 90] },
    delta: { name: "Delta", angles: [0, 60, 120] },
  };

  /**
   * Part 2: strain rosette analysis.
   * Strains in microstrain, E in GPa; stresses are returned in MPa.
   */
  function analyseRosette(type, ea, eb, ec, E, nu) {
    if (!ROSETTES[type]) throw new Error("Unknown rosette type: " + type);
    if (!(E > 0)) throw new Error("Young's modulus must be greater than zero.");
    if (!(nu > -1 && nu <= 0.5)) throw new Error("Poisson's ratio must be above -1 and at most 0.5.");

    let ex, ey, gxy;
    if (type === "rectangular") {
      ex = ea;
      ey = ec;
      gxy = 2 * eb - ea - ec;
    } else {
      ex = ea;
      ey = (2 * eb + 2 * ec - ea) / 3;
      gxy = (2 * (eb - ec)) / Math.sqrt(3);
    }

    const p = principal(ex, ey, gxy / 2);

    // Plane stress Hooke's law. GPa -> MPa is 1e3, microstrain -> strain is 1e-6.
    const Q = (E * 1e3) / (1 - nu * nu);
    const stress = (e, other) => Q * (e + nu * other) * 1e-6;
    const G = E / (2 * (1 + nu));

    return {
      input: { type, ea, eb, ec, E, nu },
      angles: ROSETTES[type].angles,
      ex, ey, gxy,
      centre: p.centre,
      radius: p.radius,
      isotropic: p.isotropic,
      e1: p.p1,
      e2: p.p2,
      theta1: p.theta1,
      theta2: p.theta2,
      gMax: 2 * p.radius,
      ez: nu === 1 ? null : (-nu / (1 - nu)) * (ex + ey),
      Q, G,
      s1: stress(p.p1, p.p2),
      s2: stress(p.p2, p.p1),
      sx: stress(ex, ey),
      sy: stress(ey, ex),
      txy: G * 1e3 * gxy * 1e-6,
    };
  }

  return { RAD, DEG, wrap90, principal, rotate, analyseStress, analyseRosette, ROSETTES };
});
