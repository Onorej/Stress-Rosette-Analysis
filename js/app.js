/*
 * app.js - connects the inputs, mechanics.js and graphics.js.
 */
(function () {
  "use strict";
  const M = window.Mechanics, G = window.Graphics, CASES = window.ValidationCases;
  const fmt = G.fmt, sub = G.sub;
  const $ = (id) => document.getElementById(id);
  const br = (v, d = 2) => (v < 0 ? `(${fmt(v, d)})` : fmt(v, d)); // bracket negatives in working

  // ---- State -------------------------------------------------------------
  const DEFAULTS = {
    sx: 80, sy: -40, txy: 25, theta: 30, unit: "MPa", down: "down",
    type: "rectangular", ea: 600, eb: 500, ec: -200, E: 200, nu: 0.3,
  };
  const NUMERIC = ["sx", "sy", "txy", "theta", "ea", "eb", "ec", "E", "nu"];
  const RANGE = { sx: 200, sy: 200, txy: 200, theta: 180, ea: 1500, eb: 1500, ec: 1500 };
  const MATERIALS = [
    ["Steel", 200, 0.3], ["Aluminium", 70, 0.33], ["Copper", 117, 0.34],
    ["Titanium alloy", 114, 0.34], ["Acrylic", 3, 0.35],
  ];
  const KEY = "stress-rosette-inputs";
  let state = { ...DEFAULTS };
  try { // keep the last inputs in this browser only
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    for (const k in DEFAULTS) if (typeof saved[k] === typeof DEFAULTS[k]) state[k] = saved[k];
  } catch (e) { /* storage unavailable: use the defaults */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } };

  let mohrScale = null, elementCentre = null;

  // ---- Inputs --------------------------------------------------------------
  function readNumber(key) {
    const box = $("in-" + key), v = box.value.trim() === "" ? NaN : Number(box.value);
    let ok = Number.isFinite(v) && Math.abs(v) <= 1e9;
    if (key === "E") ok = ok && v > 0;
    if (key === "nu") ok = ok && v > -1 && v <= 0.5;
    box.setAttribute("aria-invalid", String(!ok));
    return ok ? v : null;
  }
  function fitRange(key) {
    const r = $("in-" + key + "-range");
    if (!r) return;
    const v = Math.abs(state[key]);
    const lim = key === "theta" ? 180 : Math.max(RANGE[key], Math.ceil(v * 1.5));
    r.min = -lim; r.max = lim;
    r.step = key === "theta" ? 0.5 : lim > 400 ? 5 : 1;
    r.value = state[key];
  }
  function pushInputs() { // state -> controls
    for (const k of NUMERIC) {
      $("in-" + k).value = +state[k].toFixed(4);
      $("in-" + k).setAttribute("aria-invalid", "false");
      fitRange(k);
    }
    $("in-unit").value = state.unit;
    $("in-down").value = state.down;
    $("in-type").value = state.type;
    const m = MATERIALS.findIndex(([, E, nu]) => E === state.E && nu === state.nu);
    $("in-material").value = m < 0 ? "" : String(m);
  }
  const invalid = (keys) => keys.some((k) => $("in-" + k).getAttribute("aria-invalid") === "true");

  // ---- Rendering -----------------------------------------------------------
  const cells = (list) => list.map(([name, v, note = ""]) => `<div><span>${sub(name)}</span><b>${v}</b> <small>${note}</small></div>`).join("");
  const steps = (list) => list.map(([t, ...eq]) => `<li><strong>${t}</strong>${eq.map((e) => `<span class="eq">${sub(e)}</span>`).join("")}</li>`).join("");

  function renderStress() {
    const bad = invalid(["sx", "sy", "txy", "theta"]);
    $("stress-error").textContent = bad ? "Enter a number in the marked box. The results below are for the last valid inputs." : "";
    $("stress-results").classList.toggle("stale", bad);
    if (bad) return;

    const { sx, sy, txy, theta, unit } = state, down = state.down === "down";
    const r = M.analyseStress(sx, sy, txy, theta);
    const ang = (a) => (a === null ? "any direction" : `at ${fmt(a)}°`);

    if (!$("view-stress").hidden) {
      mohrScale = G.mohr($("fig-mohr"), {
        centre: r.centre, radius: r.radius, theta1: r.theta1, isotropic: r.isotropic, theta, down,
        xLabel: `Normal stress σ (${unit}), tension positive`,
        yLabel: `Shear stress τ (${unit}), positive ${down ? "down ↓" : "up ↑"}`,
        names: ["σ1", "σ2"], shearName: "τmax",
      });
      elementCentre = G.element($("fig-element"), r, unit);
    }
    $("mohr-note").textContent = `X and Y are the original faces and N is the plane at θ. Here 2θ turns ${down ? "the same way as" : "the opposite way to"} the element.`;

    $("stress-results").innerHTML = cells([
      ["Maximum principal stress σ1", fmt(r.s1), `${unit} ${ang(r.theta1)}`],
      ["Minimum principal stress σ2", fmt(r.s2), `${unit} ${ang(r.theta2)}`],
      ["Maximum in-plane shear", fmt(r.tauMax), r.isotropic ? unit : `${unit} at ${fmt(r.thetaS)}°`],
      [`Normal stress on plane, θ = ${fmt(theta, 1)}°`, fmt(r.sn), unit],
      [`Shear stress on plane, θ = ${fmt(theta, 1)}°`, fmt(r.tn), unit],
      ["Absolute maximum shear, σ3 = 0", fmt(r.tauAbs), unit],
    ]);

    const half = (sx - sy) / 2, t2 = 2 * theta;
    $("stress-steps").innerHTML = steps([
      ["Centre of the circle", "C = (σx + σy)/2", `= (${br(sx)} + ${br(sy)})/2 = ${fmt(r.centre)} ${unit}`],
      ["Radius of the circle", "R = √[((σx − σy)/2)² + τxy²]", `= √[${br(half)}² + ${br(txy)}²] = ${fmt(r.radius)} ${unit}`],
      ["Principal stresses", `σ1 = C + R = ${fmt(r.centre)} + ${fmt(r.radius)} = ${fmt(r.s1)} ${unit}`, `σ2 = C − R = ${fmt(r.centre)} − ${fmt(r.radius)} = ${fmt(r.s2)} ${unit}`],
      r.isotropic
        ? ["Principal directions", "R = 0, so every plane is a principal plane and there is no shear on any of them."]
        : ["Principal directions", "2θp1 = atan2(2τxy, σx − σy)", `= atan2(${fmt(2 * txy)}, ${fmt(sx - sy)}) = ${fmt(2 * r.theta1)}°`, `θp1 = ${fmt(r.theta1)}°, θp2 = ${fmt(r.theta2)}°`],
      ["Maximum in-plane shear", `τmax = R = ${fmt(r.tauMax)} ${unit}`, r.isotropic ? "" : `θs = θp1 − 45° = ${fmt(r.thetaS)}°, where σn = C = ${fmt(r.centre)} ${unit}`],
      ["Normal stress on the plane", "σn = C + (σx − σy)/2 · cos 2θ + τxy sin 2θ", `= ${fmt(r.centre)} + ${br(half)} cos ${br(t2)}° + ${br(txy)} sin ${br(t2)}° = ${fmt(r.sn)} ${unit}`],
      ["Shear stress on the plane", "τnt = −(σx − σy)/2 · sin 2θ + τxy cos 2θ", `= −${br(half)} sin ${br(t2)}° + ${br(txy)} cos ${br(t2)}° = ${fmt(r.tn)} ${unit}`],
      ["Check: the sum of normal stresses is constant", `σx′ + σy′ = ${fmt(r.sn)} + ${br(r.st)} = ${fmt(r.sn + r.st)}`, `σx + σy = ${fmt(sx + sy)} ${unit}`],
    ]);
  }

  function renderRosette() {
    const angles = M.ROSETTES[state.type].angles;
    ["ea", "eb", "ec"].forEach((k, i) => { $("lab-" + k).innerHTML = sub(`Strain ε${"abc"[i]} at ${angles[i]}°, µε`); });

    const bad = invalid(["ea", "eb", "ec", "E", "nu"]);
    $("rosette-error").textContent = bad ? "Check the marked box. E must be above 0, and ν above −1 and at most 0.5. The results below are for the last valid inputs." : "";
    $("rosette-results").classList.toggle("stale", bad);
    $("send-stress").disabled = bad;
    if (bad) return;

    const { type, ea, eb, ec, E, nu } = state, down = state.down === "down";
    const r = M.analyseRosette(type, ea, eb, ec, E, nu);
    const ang = (a) => (a === null ? "any direction" : `at ${fmt(a)}°`);

    if (!$("view-rosette").hidden) {
      G.rosette($("fig-rosette"), r);
      G.mohr($("fig-strain"), {
        centre: r.centre, radius: r.radius, theta1: r.theta1, isotropic: r.isotropic, down,
        xLabel: "Normal strain ε (µε), extension positive",
        yLabel: `Half shear strain γ/2 (µε), positive ${down ? "down ↓" : "up ↑"}`,
        names: ["ε1", "ε2"], shearName: "γmax/2",
        gauges: angles.map((angle, i) => ({ angle, name: "abc"[i] })),
      });
    }
    $("strain-note").textContent = "Points a, b and c are the gauge directions. The vertical axis is γ/2, half the engineering shear strain.";

    $("rosette-results").innerHTML = cells([
      ["Normal strain εx", fmt(r.ex), "µε"],
      ["Normal strain εy", fmt(r.ey), "µε"],
      ["Engineering shear strain γxy", fmt(r.gxy), "µε"],
      ["Principal strain ε1", fmt(r.e1), `µε ${ang(r.theta1)}`],
      ["Principal strain ε2", fmt(r.e2), `µε ${ang(r.theta2)}`],
      ["Maximum shear strain γmax", fmt(r.gMax), "µε"],
      ["Principal stress σ1", fmt(r.s1), `MPa ${ang(r.theta1)}`],
      ["Principal stress σ2", fmt(r.s2), `MPa ${ang(r.theta2)}`],
    ]);

    const rect = type === "rectangular";
    $("rosette-steps").innerHTML = steps([
      ["Normal strains", `εx = εa = ${fmt(r.ex)} µε`, rect
        ? `εy = εc = ${fmt(r.ey)} µε`
        : `εy = (2εb + 2εc − εa)/3 = (2${"×"}${br(eb)} + 2${"×"}${br(ec)} − ${br(ea)})/3 = ${fmt(r.ey)} µε`],
      ["Engineering shear strain", rect
        ? `γxy = 2εb − εa − εc = 2×${br(eb)} − ${br(ea)} − ${br(ec)} = ${fmt(r.gxy)} µε`
        : `γxy = 2(εb − εc)/√3 = 2(${fmt(eb)} − ${br(ec)})/√3 = ${fmt(r.gxy)} µε`],
      ["Centre and radius", `C = (εx + εy)/2 = ${fmt(r.centre)} µε`, `R = √[((εx − εy)/2)² + (γxy/2)²] = √[${br((r.ex - r.ey) / 2)}² + ${br(r.gxy / 2)}²] = ${fmt(r.radius)} µε`],
      ["Principal strains", `ε1 = C + R = ${fmt(r.e1)} µε`, `ε2 = C − R = ${fmt(r.e2)} µε`],
      r.isotropic
        ? ["Principal directions", "R = 0, so every direction is principal."]
        : ["Principal directions", "2θp1 = atan2(γxy, εx − εy)", `= atan2(${fmt(r.gxy)}, ${fmt(r.ex - r.ey)}) = ${fmt(2 * r.theta1)}°`, `θp1 = ${fmt(r.theta1)}°, θp2 = ${fmt(r.theta2)}°`],
      ["Plane stress stiffness", `E/(1 − ν²) = ${fmt(E * 1000, 0)}/(1 − ${br(nu, 3)}²) = ${fmt(r.Q, 1)} MPa`],
      ["Principal stresses", `σ1 = E(ε1 + νε2)/(1 − ν²) = ${fmt(r.Q, 1)} × (${fmt(r.e1)} + ${br(nu, 3)} × ${br(r.e2)}) × 10⁻⁶ = ${fmt(r.s1)} MPa`, `σ2 = E(ε2 + νε1)/(1 − ν²) = ${fmt(r.Q, 1)} × (${fmt(r.e2)} + ${br(nu, 3)} × ${br(r.e1)}) × 10⁻⁶ = ${fmt(r.s2)} MPa`],
      ["Stresses on the x and y axes", `σx = ${fmt(r.sx)}, σy = ${fmt(r.sy)}, τxy = Gγxy = ${fmt(r.txy)} MPa`, `with G = E/[2(1 + ν)] = ${fmt(r.G)} GPa, and εz = ${fmt(r.ez)} µε`],
    ]);
  }

  function renderValidation() {
    let total = 0, good = 0;
    $("cases").innerHTML = CASES.map((c) => {
      const i = c.input, stress = c.kind === "stress";
      const r = stress ? M.analyseStress(i.sx, i.sy, i.txy, i.theta) : M.analyseRosette(i.type, i.ea, i.eb, i.ec, i.E, i.nu);
      const inputs = stress
        ? `σx = ${fmt(i.sx, 0)}, σy = ${fmt(i.sy, 0)}, τxy = ${fmt(i.txy, 0)} MPa, θ = ${fmt(i.theta, 0)}°`
        : `εa = ${fmt(i.ea, 0)}, εb = ${fmt(i.eb, 0)}, εc = ${fmt(i.ec, 0)} µε, E = ${i.E} GPa, ν = ${i.nu}`;
      const rows = c.expected.map(([key, label, want, unit]) => {
        const diff = Math.abs(r[key] - want), ok = diff <= 0.001;
        total++; if (ok) good++;
        return `<tr><td>${sub(label)} (${unit})</td><td>${fmt(want, 3)}</td><td>${fmt(r[key], 3)}</td><td>${fmt(diff, 4)}</td><td class="${ok ? "pass" : "fail"}">${ok ? "Pass" : "Fail"}</td></tr>`;
      }).join("");
      return `<article class="case"><div class="head-row"><div><h3>${c.id}. ${sub(c.title)}</h3><p>${sub(inputs)}</p></div><button data-load="${c.id}">Open in the analyser</button></div>
        <div><strong>Hand calculation</strong><p class="soft">${sub(c.why)}</p><ol>${c.hand.map((h) => `<li>${sub(h)}</li>`).join("")}</ol></div>
        <div class="scroll"><table><thead><tr><th>Quantity</th><th>Hand</th><th>App</th><th>Diff.</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></article>`;
    }).join("");
    $("verdict").innerHTML = `<span class="${good === total ? "pass" : "fail"}">${good} of ${total} results match</span> across ${CASES.length} cases`;
  }

  function render() { renderStress(); renderRosette(); save(); }

  // ---- Changing the state ----------------------------------------------------
  function set(changes) { Object.assign(state, changes); pushInputs(); render(); }
  const tidy = (a) => +a.toFixed(4);

  for (const k of NUMERIC) {
    const box = $("in-" + k), range = $("in-" + k + "-range");
    box.addEventListener("input", () => {
      const v = readNumber(k);
      if (v !== null) { state[k] = v; fitRange(k); }
      if (k === "E" || k === "nu") {
        const m = MATERIALS.findIndex(([, E, nu]) => E === state.E && nu === state.nu);
        $("in-material").value = m < 0 ? "" : String(m);
      }
      render();
    });
    if (range) range.addEventListener("input", () => {
      state[k] = Number(range.value);
      box.value = range.value;
      box.setAttribute("aria-invalid", "false");
      render();
    });
  }
  for (const k of ["unit", "down", "type"]) $("in-" + k).addEventListener("change", (e) => { state[k] = e.target.value; render(); });

  $("in-material").innerHTML += MATERIALS.map(([n, E, nu], i) => `<option value="${i}">${n}: ${E} GPa, ${nu}</option>`).join("");
  $("in-material").addEventListener("change", (e) => {
    if (e.target.value !== "") { const [, E, nu] = MATERIALS[e.target.value]; set({ E, nu }); }
  });

  const PRESETS = [
    ["Uniaxial tension", { sx: 100, sy: 0, txy: 0, theta: 45 }],
    ["Pure shear", { sx: 0, sy: 0, txy: 60, theta: 45 }],
    ["Equal biaxial tension", { sx: 70, sy: 70, txy: 0, theta: 30 }],
    ["Thin cylinder, hoop and axial", { sx: 60, sy: 120, txy: 0, theta: 30 }],
    ...CASES.filter((c) => c.kind === "stress").map((c) => [`Validation ${c.id}`, c.input]),
  ];
  $("in-preset").innerHTML += PRESETS.map(([n], i) => `<option value="${i}">${n}</option>`).join("");
  $("in-preset").addEventListener("change", (e) => {
    if (e.target.value !== "") set({ ...PRESETS[e.target.value][1] });
    e.target.value = "";
  });

  const now = () => M.analyseStress(state.sx, state.sy, state.txy, state.theta);
  $("go-zero").onclick = () => set({ theta: 0 });
  $("go-p1").onclick = () => { const r = now(); if (!r.isotropic) set({ theta: r.theta1 }); };
  $("go-p2").onclick = () => { const r = now(); if (!r.isotropic) set({ theta: r.theta2 }); };
  $("go-shear").onclick = () => { const r = now(); if (!r.isotropic) set({ theta: r.thetaS }); };

  $("send-stress").onclick = () => {
    const r = M.analyseRosette(state.type, state.ea, state.eb, state.ec, state.E, state.nu);
    set({ sx: tidy(r.sx), sy: tidy(r.sy), txy: tidy(r.txy), theta: 0, unit: "MPa" });
    location.hash = "stress";
  };
  $("cases").addEventListener("click", (e) => {
    const id = e.target.dataset.load;
    if (!id) return;
    const c = CASES.find((q) => q.id === id);
    set(c.kind === "stress" ? { ...c.input, unit: "MPa" } : { ...c.input });
    location.hash = c.kind;
  });

  // ---- Dragging --------------------------------------------------------------
  /** Nearest angle to `ref` that describes the same thing, given its period. */
  const nearest = (a, ref, period) => a + period * Math.round((ref - a) / period);
  function clampTheta(a, period) {
    while (a > 180) a -= period;
    while (a < -180) a += period;
    return Math.round(a * 2) / 2; // half-degree steps while dragging
  }
  function drag(svg, toTheta) {
    svg.addEventListener("pointerdown", (e) => {
      if (!e.target.dataset.grab) return;
      e.preventDefault();
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const box = svg.getBoundingClientRect();
        const t = toTheta(ev.clientX - box.left, ev.clientY - box.top);
        if (t !== null && t !== state.theta) set({ theta: t });
      };
      const stop = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", stop);
        window.removeEventListener("pointercancel", stop);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", stop);
      window.addEventListener("pointercancel", stop);
    });
  }
  // On the circle: sigma = C + R cos(p), tau = R sin(p), with p = 2 theta1 - 2 theta.
  drag($("fig-mohr"), (x, y) => {
    const r = now(), s = mohrScale;
    if (r.isotropic || !s) return null;
    const p = Math.atan2(s.sgn * (y - s.cy), x - s.cx) * M.DEG;
    return clampTheta(nearest(r.theta1 - p / 2, state.theta, 180), 180);
  });
  // On the element: the x' arrow points at the pointer.
  drag($("fig-element"), (x, y) => {
    const c = elementCentre;
    return clampTheta(nearest(Math.atan2(c.cy - y, x - c.cx) * M.DEG, state.theta, 360), 360);
  });
  // A finger that starts on a handle turns it instead of scrolling the page.
  for (const id of ["fig-mohr", "fig-element"]) {
    $(id).addEventListener("touchstart", (e) => { if (e.target.dataset.grab) e.preventDefault(); }, { passive: false });
  }

  // ---- Tabs --------------------------------------------------------------------
  const VIEWS = ["stress", "rosette", "validation", "theory"];
  function route() {
    const h = location.hash.slice(1), view = VIEWS.includes(h) ? h : "stress";
    for (const v of VIEWS) $("view-" + v).hidden = v !== view;
    document.querySelectorAll("nav a").forEach((a) => {
      if (a.hash === "#" + view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  // ---- Start --------------------------------------------------------------------
  // Set the subscripts in the fixed text of the page.
  document.querySelectorAll("label, button, .theory li, .theory p, .theory .eq").forEach((e) => { e.innerHTML = sub(e.innerHTML); });
  pushInputs();
  renderValidation();
  route();
  let width = window.innerWidth;
  window.addEventListener("resize", () => { if (window.innerWidth !== width) { width = window.innerWidth; render(); } });
})();
