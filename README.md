# Stress and rosette analyser

An interactive web application for two-dimensional stress analysis and strain rosette analysis, written for EMT 5203 Experimental Stress Analysis.

**Live application:** `https://YOUR-USERNAME.github.io/stress-rosette-app/` (replace after deploying)

## What it does

| Part of the brief | Where it is |
|---|---|
| Principal stresses and directions, maximum in-plane shear, stresses on any plane | **2D stress** tab |
| Interactive Mohr's circle and rotated stress element | **2D stress** tab: use the sliders, or drag point N or the x′ arrow |
| Rectangular (0°, 45°, 90°) and delta (0°, 60°, 120°) rosettes | **Strain rosette** tab |
| Strain components, principal strains, directions and principal stresses | **Strain rosette** tab |
| Validation against hand calculations | **Validation** tab and the section below |
| Equations, assumptions and sign conventions | **Theory** tab and the sections below |

Each analysis also shows its working with the current numbers substituted in.

## Running it

Open `index.html` in a browser. There is nothing to install or build. To run the automated checks with Node.js:

```
node tests/run-tests.js
```

## Files

| File | Purpose |
|---|---|
| `index.html`, `css/style.css` | Page layout and appearance |
| `js/mechanics.js` | Every engineering calculation, with no display code |
| `js/graphics.js` | Draws Mohr's circle, the stress element and the rosette as SVG |
| `js/app.js` | Connects inputs, calculations and drawings |
| `js/validation-cases.js` | Validation inputs, hand calculations and expected values |
| `tests/run-tests.js` | Automated checks |

## Sign conventions

- Tension and extension are positive. Compression is negative.
- τxy is positive when it acts in the +y direction on the +x face.
- θ is positive counter-clockwise, from the x-axis to the outward normal of the plane.
- A rotation of θ on the element is 2θ on Mohr's circle.
- Positive τ is plotted downward by default, so the circle turns the same way as the element. It can be switched to upward, where the circle turns the opposite way. The calculated values are the same.
- γxy is **engineering** shear strain (γxy = 2εxy). The strain circle plots γ/2.
- Directions are reported between −90° and 90°, because a plane repeats every 180°.

## Assumptions

- Plane stress: σz = τxz = τyz = 0, as at a free surface.
- The material is homogeneous, isotropic and linear elastic, below yield.
- Strains are small and uniform under the rosette.
- Gauge a lies along the x-axis. There is no correction for transverse sensitivity, temperature or misalignment.

## Equations

### 2D stress

```
C  = (σx + σy)/2
R  = √[ ((σx − σy)/2)² + τxy² ]
σ1 = C + R        σ2 = C − R        τmax (in-plane) = R
2θp1 = atan2(2τxy, σx − σy)         θp2 = θp1 + 90°
θs = θp1 − 45°    (plane carrying +τmax, where σn = C)

σn(θ)  = C + (σx − σy)/2 · cos 2θ + τxy sin 2θ
τnt(θ) = −(σx − σy)/2 · sin 2θ + τxy cos 2θ

τmax (absolute, σ3 = 0) = max(|σ1|, |σ2|, |σ1 − σ2|)/2
```

`atan2` is used instead of `atan` because it keeps the quadrant. θp1 therefore always belongs to σ1, and σx = σy does not cause a division by zero.

### Strain rosettes

Each gauge measures ε(θ) = εx cos²θ + εy sin²θ + γxy sin θ cos θ. Solving the three gauge equations gives:

```
Rectangular:  εx = εa    εy = εc                    γxy = 2εb − εa − εc
Delta:        εx = εa    εy = (2εb + 2εc − εa)/3    γxy = 2(εb − εc)/√3

ε1, ε2 = (εx + εy)/2 ± √[ ((εx − εy)/2)² + (γxy/2)² ]
2θp1 = atan2(γxy, εx − εy)

σ1 = E(ε1 + νε2)/(1 − ν²)      σ2 = E(ε2 + νε1)/(1 − ν²)
```

## Validation

The expected values are typed in from the hand calculations and are not produced by the code. They are rounded to three decimals, so a difference of up to 0.001 is accepted.

### S1. Tension, compression and shear

A general state with a 5-12-13 triangle, so the circle radius is exact.

**Inputs:** σx = 80 MPa, σy = -40 MPa, τxy = 25 MPa, θ = 30°

**Hand calculation**

1. C = (80 + (−40))/2 = 20 MPa
2. (σx − σy)/2 = (80 − (−40))/2 = 60 MPa
3. R = √(60² + 25²) = √4225 = 65 MPa
4. σ1 = 20 + 65 = 85 MPa, σ2 = 20 − 65 = −45 MPa
5. 2θp1 = tan⁻¹(25/60) = 22.620° (first quadrant), θp1 = 11.310°, θp2 = 101.310° ≡ −78.690°
6. σn = 20 + 60 cos 60° + 25 sin 60° = 20 + 30 + 21.651 = 71.651 MPa
7. τnt = −60 sin 60° + 25 cos 60° = −51.962 + 12.5 = −39.462 MPa

| Quantity | Expected (hand) | Computed (app) | Difference |
|---|---:|---:|---:|
| σ1 (MPa) | 85.000 | 85.000 | 0.0000 |
| σ2 (MPa) | -45.000 | -45.000 | 0.0000 |
| θp1 (°) | 11.310 | 11.310 | 0.0001 |
| θp2 (°) | -78.690 | -78.690 | 0.0001 |
| τmax in-plane (MPa) | 65.000 | 65.000 | 0.0000 |
| σn at 30° (MPa) | 71.651 | 71.651 | 0.0004 |
| τnt at 30° (MPa) | -39.462 | -39.462 | 0.0005 |

### S2. σx smaller than σy, negative shear

The principal angle falls in the third quadrant. A plain tan⁻¹ would give 18.435° and label σ2 as σ1.

**Inputs:** σx = -30 MPa, σy = 50 MPa, τxy = -30 MPa, θ = -20°

**Hand calculation**

1. C = (−30 + 50)/2 = 10 MPa
2. (σx − σy)/2 = (−30 − 50)/2 = −40 MPa
3. R = √((−40)² + (−30)²) = √2500 = 50 MPa
4. σ1 = 10 + 50 = 60 MPa, σ2 = 10 − 50 = −40 MPa
5. tan 2θp = −30/−40, both negative, so third quadrant: 2θp1 = 36.870° − 180° = −143.130°
6. θp1 = −71.565°, θp2 = 18.435°
7. σn = 10 − 40 cos(−40°) − 30 sin(−40°) = 10 − 30.642 + 19.284 = −1.358 MPa
8. τnt = −(−40) sin(−40°) − 30 cos(−40°) = −25.712 − 22.981 = −48.693 MPa

| Quantity | Expected (hand) | Computed (app) | Difference |
|---|---:|---:|---:|
| σ1 (MPa) | 60.000 | 60.000 | 0.0000 |
| σ2 (MPa) | -40.000 | -40.000 | 0.0000 |
| θp1 (°) | -71.565 | -71.565 | 0.0001 |
| θp2 (°) | 18.435 | 18.435 | 0.0001 |
| τmax in-plane (MPa) | 50.000 | 50.000 | 0.0000 |
| σn at −20° (MPa) | -1.358 | -1.358 | 0.0001 |
| τnt at −20° (MPa) | -48.693 | -48.693 | 0.0002 |

### S3. Equal normal stresses

σx − σy = 0 would divide by zero in the tan 2θp formula. In-plane and absolute maximum shear also differ here.

**Inputs:** σx = 40 MPa, σy = 40 MPa, τxy = 15 MPa, θ = 45°

**Hand calculation**

1. C = (40 + 40)/2 = 40 MPa, (σx − σy)/2 = 0
2. R = √(0² + 15²) = 15 MPa
3. σ1 = 40 + 15 = 55 MPa, σ2 = 40 − 15 = 25 MPa
4. tan 2θp → +∞, so 2θp1 = 90°, θp1 = 45°, θp2 = 135° ≡ −45°
5. The 45° plane is therefore the σ1 plane: σn = 40 + 0 + 15 sin 90° = 55 MPa, τnt = 0
6. Both principal stresses are tensile and σ3 = 0, so absolute τmax = 55/2 = 27.5 MPa

| Quantity | Expected (hand) | Computed (app) | Difference |
|---|---:|---:|---:|
| σ1 (MPa) | 55.000 | 55.000 | 0.0000 |
| σ2 (MPa) | 25.000 | 25.000 | 0.0000 |
| θp1 (°) | 45.000 | 45.000 | 0.0000 |
| θp2 (°) | -45.000 | -45.000 | 0.0000 |
| τmax in-plane (MPa) | 15.000 | 15.000 | 0.0000 |
| τmax absolute (MPa) | 27.500 | 27.500 | 0.0000 |
| σn at 45° (MPa) | 55.000 | 55.000 | 0.0000 |
| τnt at 45° (MPa) | 0.000 | 0.000 | 0.0000 |

### R1. Rectangular rosette on steel

A 3-4-5 triangle gives an exact strain circle radius.

**Inputs:** rectangular rosette, εa = 600 µε, εb = 500 µε, εc = -200 µε, E = 200 GPa, ν = 0.3

**Hand calculation**

1. εx = εa = 600 µε, εy = εc = −200 µε
2. γxy = 2(500) − 600 − (−200) = 600 µε
3. C = (600 − 200)/2 = 200 µε
4. R = √(400² + 300²) = 500 µε
5. ε1 = 200 + 500 = 700 µε, ε2 = 200 − 500 = −300 µε
6. 2θp1 = tan⁻¹(600/800) = 36.870°, θp1 = 18.435°, θp2 = −71.565°
7. E/(1 − ν²) = 200 000/0.91 = 219 780 MPa
8. σ1 = 219 780 (700 + 0.3(−300)) × 10⁻⁶ = 219 780 × 610 × 10⁻⁶ = 134.066 MPa
9. σ2 = 219 780 (−300 + 0.3(700)) × 10⁻⁶ = 219 780 × (−90) × 10⁻⁶ = −19.780 MPa

| Quantity | Expected (hand) | Computed (app) | Difference |
|---|---:|---:|---:|
| εx (µε) | 600.000 | 600.000 | 0.0000 |
| εy (µε) | -200.000 | -200.000 | 0.0000 |
| γxy (µε) | 600.000 | 600.000 | 0.0000 |
| ε1 (µε) | 700.000 | 700.000 | 0.0000 |
| ε2 (µε) | -300.000 | -300.000 | 0.0000 |
| θp1 (°) | 18.435 | 18.435 | 0.0001 |
| θp2 (°) | -71.565 | -71.565 | 0.0001 |
| σ1 (MPa) | 134.066 | 134.066 | 0.0001 |
| σ2 (MPa) | -19.780 | -19.780 | 0.0002 |

### R2. Delta rosette on aluminium

Checks the 60° equations and a second material.

**Inputs:** delta rosette, εa = 400 µε, εb = 310 µε, εc = 50 µε, E = 70 GPa, ν = 0.33

**Hand calculation**

1. εx = εa = 400 µε
2. εy = (2(310) + 2(50) − 400)/3 = 320/3 = 106.667 µε
3. γxy = 2(310 − 50)/√3 = 520/1.73205 = 300.222 µε
4. C = (400 + 106.667)/2 = 253.333 µε
5. R = √(146.667² + 150.111²) = √44 044.4 = 209.868 µε
6. ε1 = 253.333 + 209.868 = 463.201 µε, ε2 = 253.333 − 209.868 = 43.466 µε
7. 2θp1 = tan⁻¹(300.222/293.333) = 45.6649°, θp1 = 22.832°, θp2 = −67.168°
8. E/(1 − ν²) = 70 000/0.8911 = 78 554.6 MPa
9. σ1 = 78 554.6 (463.201 + 0.33 × 43.466) × 10⁻⁶ = 37.513 MPa
10. σ2 = 78 554.6 (43.466 + 0.33 × 463.201) × 10⁻⁶ = 15.422 MPa

| Quantity | Expected (hand) | Computed (app) | Difference |
|---|---:|---:|---:|
| εx (µε) | 400.000 | 400.000 | 0.0000 |
| εy (µε) | 106.667 | 106.667 | 0.0003 |
| γxy (µε) | 300.222 | 300.222 | 0.0001 |
| ε1 (µε) | 463.201 | 463.201 | 0.0000 |
| ε2 (µε) | 43.466 | 43.466 | 0.0003 |
| θp1 (°) | 22.832 | 22.832 | 0.0005 |
| θp2 (°) | -67.168 | -67.168 | 0.0005 |
| σ1 (MPa) | 37.513 | 37.513 | 0.0003 |
| σ2 (MPa) | 15.422 | 15.422 | 0.0000 |

### Additional automated checks

`tests/run-tests.js` also:

- compares 500 random stress states with a direct cos²θ, sin²θ transformation, which does not use the 2θ formulas;
- confirms that shear is zero on the reported principal plane and equals τmax on the reported shear plane;
- generates gauge readings from known strain states and checks that both rosette types recover them;
- checks uniaxial, equal biaxial and zero stress, and rejects invalid E and ν.

## Limits on inputs

E must be greater than 0, and ν must be above −1 and at most 0.5. The stress unit selector only changes the label and does not convert values.

## Use of AI

This application was developed with AI assistance (Claude), as the brief permits.
