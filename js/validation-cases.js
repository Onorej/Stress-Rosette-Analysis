/*
 * validation-cases.js - Part 3 of the brief.
 *
 * The `expected` numbers are typed in from the hand calculations (the `hand`
 * lines). They are NOT produced by mechanics.js, so the comparison is a real one.
 * Each expected entry is [result key, label, hand value, unit].
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ValidationCases = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  return [
    {
      id: "S1", kind: "stress",
      title: "Tension, compression and shear",
      why: "A general state with a 5-12-13 triangle, so the circle radius is exact.",
      input: { sx: 80, sy: -40, txy: 25, theta: 30 },
      hand: [
        "C = (80 + (−40))/2 = 20 MPa",
        "(σx − σy)/2 = (80 − (−40))/2 = 60 MPa",
        "R = √(60² + 25²) = √4225 = 65 MPa",
        "σ1 = 20 + 65 = 85 MPa, σ2 = 20 − 65 = −45 MPa",
        "2θp1 = tan⁻¹(25/60) = 22.620° (first quadrant), θp1 = 11.310°, θp2 = 101.310° ≡ −78.690°",
        "σn = 20 + 60 cos 60° + 25 sin 60° = 20 + 30 + 21.651 = 71.651 MPa",
        "τnt = −60 sin 60° + 25 cos 60° = −51.962 + 12.5 = −39.462 MPa",
      ],
      expected: [
        ["s1", "σ1", 85, "MPa"], ["s2", "σ2", -45, "MPa"],
        ["theta1", "θp1", 11.310, "°"], ["theta2", "θp2", -78.690, "°"],
        ["tauMax", "τmax in-plane", 65, "MPa"],
        ["sn", "σn at 30°", 71.651, "MPa"], ["tn", "τnt at 30°", -39.462, "MPa"],
      ],
    },
    {
      id: "S2", kind: "stress",
      title: "σx smaller than σy, negative shear",
      why: "The principal angle falls in the third quadrant. A plain tan⁻¹ would give 18.435° and label σ2 as σ1.",
      input: { sx: -30, sy: 50, txy: -30, theta: -20 },
      hand: [
        "C = (−30 + 50)/2 = 10 MPa",
        "(σx − σy)/2 = (−30 − 50)/2 = −40 MPa",
        "R = √((−40)² + (−30)²) = √2500 = 50 MPa",
        "σ1 = 10 + 50 = 60 MPa, σ2 = 10 − 50 = −40 MPa",
        "tan 2θp = −30/−40, both negative, so third quadrant: 2θp1 = 36.870° − 180° = −143.130°",
        "θp1 = −71.565°, θp2 = 18.435°",
        "σn = 10 − 40 cos(−40°) − 30 sin(−40°) = 10 − 30.642 + 19.284 = −1.358 MPa",
        "τnt = −(−40) sin(−40°) − 30 cos(−40°) = −25.712 − 22.981 = −48.693 MPa",
      ],
      expected: [
        ["s1", "σ1", 60, "MPa"], ["s2", "σ2", -40, "MPa"],
        ["theta1", "θp1", -71.565, "°"], ["theta2", "θp2", 18.435, "°"],
        ["tauMax", "τmax in-plane", 50, "MPa"],
        ["sn", "σn at −20°", -1.358, "MPa"], ["tn", "τnt at −20°", -48.693, "MPa"],
      ],
    },
    {
      id: "S3", kind: "stress",
      title: "Equal normal stresses",
      why: "σx − σy = 0 would divide by zero in the tan 2θp formula. In-plane and absolute maximum shear also differ here.",
      input: { sx: 40, sy: 40, txy: 15, theta: 45 },
      hand: [
        "C = (40 + 40)/2 = 40 MPa, (σx − σy)/2 = 0",
        "R = √(0² + 15²) = 15 MPa",
        "σ1 = 40 + 15 = 55 MPa, σ2 = 40 − 15 = 25 MPa",
        "tan 2θp → +∞, so 2θp1 = 90°, θp1 = 45°, θp2 = 135° ≡ −45°",
        "The 45° plane is therefore the σ1 plane: σn = 40 + 0 + 15 sin 90° = 55 MPa, τnt = 0",
        "Both principal stresses are tensile and σ3 = 0, so absolute τmax = 55/2 = 27.5 MPa",
      ],
      expected: [
        ["s1", "σ1", 55, "MPa"], ["s2", "σ2", 25, "MPa"],
        ["theta1", "θp1", 45, "°"], ["theta2", "θp2", -45, "°"],
        ["tauMax", "τmax in-plane", 15, "MPa"], ["tauAbs", "τmax absolute", 27.5, "MPa"],
        ["sn", "σn at 45°", 55, "MPa"], ["tn", "τnt at 45°", 0, "MPa"],
      ],
    },
    {
      id: "R1", kind: "rosette",
      title: "Rectangular rosette on steel",
      why: "A 3-4-5 triangle gives an exact strain circle radius.",
      input: { type: "rectangular", ea: 600, eb: 500, ec: -200, E: 200, nu: 0.3 },
      hand: [
        "εx = εa = 600 µε, εy = εc = −200 µε",
        "γxy = 2(500) − 600 − (−200) = 600 µε",
        "C = (600 − 200)/2 = 200 µε",
        "R = √(400² + 300²) = 500 µε",
        "ε1 = 200 + 500 = 700 µε, ε2 = 200 − 500 = −300 µε",
        "2θp1 = tan⁻¹(600/800) = 36.870°, θp1 = 18.435°, θp2 = −71.565°",
        "E/(1 − ν²) = 200 000/0.91 = 219 780 MPa",
        "σ1 = 219 780 (700 + 0.3(−300)) × 10⁻⁶ = 219 780 × 610 × 10⁻⁶ = 134.066 MPa",
        "σ2 = 219 780 (−300 + 0.3(700)) × 10⁻⁶ = 219 780 × (−90) × 10⁻⁶ = −19.780 MPa",
      ],
      expected: [
        ["ex", "εx", 600, "µε"], ["ey", "εy", -200, "µε"], ["gxy", "γxy", 600, "µε"],
        ["e1", "ε1", 700, "µε"], ["e2", "ε2", -300, "µε"],
        ["theta1", "θp1", 18.435, "°"], ["theta2", "θp2", -71.565, "°"],
        ["s1", "σ1", 134.066, "MPa"], ["s2", "σ2", -19.780, "MPa"],
      ],
    },
    {
      id: "R2", kind: "rosette",
      title: "Delta rosette on aluminium",
      why: "Checks the 60° equations and a second material.",
      input: { type: "delta", ea: 400, eb: 310, ec: 50, E: 70, nu: 0.33 },
      hand: [
        "εx = εa = 400 µε",
        "εy = (2(310) + 2(50) − 400)/3 = 320/3 = 106.667 µε",
        "γxy = 2(310 − 50)/√3 = 520/1.73205 = 300.222 µε",
        "C = (400 + 106.667)/2 = 253.333 µε",
        "R = √(146.667² + 150.111²) = √44 044.4 = 209.868 µε",
        "ε1 = 253.333 + 209.868 = 463.201 µε, ε2 = 253.333 − 209.868 = 43.466 µε",
        "2θp1 = tan⁻¹(300.222/293.333) = 45.6649°, θp1 = 22.832°, θp2 = −67.168°",
        "E/(1 − ν²) = 70 000/0.8911 = 78 554.6 MPa",
        "σ1 = 78 554.6 (463.201 + 0.33 × 43.466) × 10⁻⁶ = 37.513 MPa",
        "σ2 = 78 554.6 (43.466 + 0.33 × 463.201) × 10⁻⁶ = 15.422 MPa",
      ],
      expected: [
        ["ex", "εx", 400, "µε"], ["ey", "εy", 106.667, "µε"], ["gxy", "γxy", 300.222, "µε"],
        ["e1", "ε1", 463.201, "µε"], ["e2", "ε2", 43.466, "µε"],
        ["theta1", "θp1", 22.832, "°"], ["theta2", "θp2", -67.168, "°"],
        ["s1", "σ1", 37.513, "MPa"], ["s2", "σ2", 15.422, "MPa"],
      ],
    },
  ];
});
