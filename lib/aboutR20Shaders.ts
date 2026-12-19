/**
 * GLSL for /about r20 Sunflower Silk (components/AboutSunflowerSilk.tsx).
 *
 * Lineage: components/PS3Silk.tsx (bufferless gl_VertexID lattice, soft round
 * point sprites, eased cursor lens). Here the field lattice and the dot lattice
 * are the same grid, so the field is evaluated once per dot in the vertex shader
 * (no field FBO needed). One draw call per frame; nothing is ever cleared
 * without being redrawn in the same task.
 *
 * Strictly filled, soft-edged circles: no outlines, rings, strokes or cutouts.
 * Form comes only from dot radius and opacity on an ordered square lattice.
 */

/** Max text-safe zones (rounded rects, document px). */
export const R20_MAX_ZONES = 20;
/** Max live kick pulses travelling along the petals. */
export const R20_MAX_PULSES = 6;
/** Max simultaneous seed glints (snare / hat transients). */
export const R20_MAX_GLINTS = 3;
/** Keyboard G-buffer bake resolution and the screen-unit window it covers. */
export const R20_KB_TEX = { w: 192, h: 144, spanX: 11, spanY: 8.25 } as const;

// ─────────────────────────────────────────────────────────────────────────────
// Shared GLSL: silk strands (r19 / PS3 XMB), patch envelope, hashing.
// ─────────────────────────────────────────────────────────────────────────────
const COMMON = /* glsl */ `
const float TAU = 6.28318530718;

float sstep(float a, float b, float x) {
  float t = clamp((x - a) / (b - a), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

// Deterministic 0..1 hash of a lattice cell (document-anchored).
float cellHash(ivec2 k, uint salt) {
  uvec2 u = uvec2(k + 65536);
  uint h = (u.x * 374761393u) ^ (u.y * 668265263u) ^ (salt * 1274126177u);
  h = (h ^ (h >> 13u)) * 1103515245u;
  h ^= h >> 16u;
  return float(h) / 4294967296.0;
}

// Four flowing silk strands (cy, amp, freq) / (speed, gain, crisp side).
const vec3 SA[4] = vec3[4](vec3(0.27, 0.10, 3.0), vec3(0.43, 0.13, 4.1), vec3(0.60, 0.09, 5.2), vec3(0.74, 0.075, 3.6));
const vec3 SB[4] = vec3[4](vec3(0.85, 0.92, 1.0), vec3(1.05, 0.62, -1.0), vec3(1.30, 1.00, 1.0), vec3(0.70, 0.55, -1.0));

float silkDensity(vec2 uv, float phase, float seed) {
  float empty = 1.0;
  for (int s = 0; s < 4; s++) {
    vec3 a = SA[s];
    vec3 b = SB[s];
    float fs = float(s);
    float curve = a.x + a.y * sin(uv.x * a.z + phase * b.x + seed + fs * 1.9)
      + 0.035 * cos(uv.x * a.z * 1.65 - phase * 0.55 + seed * 1.4 + fs);
    float dv = uv.y - curve;
    float swell = 0.8 + 0.3 * sin(uv.x * 2.4 - phase * 0.6 + fs * 2.1 + seed);
    float sigma = (dv * b.z < 0.0 ? 0.048 : 0.125) * swell;
    empty *= 1.0 - b.y * exp(-(dv * dv) / (sigma * sigma));
  }
  return 1.0 - empty;
}

// Organic cell dissolution (wandering ellipse + a quiet side facing copy).
float patchEnvelope(vec2 uv, float quietLeft, float seed) {
  vec2 d = (uv - 0.5) * 2.0;
  float a = atan(d.y, d.x);
  float edge = 0.8 + 0.11 * sin(2.0 * a + seed) + 0.07 * sin(3.0 * a + seed * 2.3) + 0.04 * sin(7.0 * a - seed);
  float radial = 1.0 - sstep(edge * 0.08, edge, length(d));
  float wu = uv.x + 0.07 * sin(uv.y * 8.0 + seed);
  float quiet = quietLeft > 0.5 ? sstep(0.04, 0.4, wu) : 1.0 - sstep(0.56, 0.96, wu);
  return radial * quiet;
}

// Wider envelope for the 3D eggs: a soft inset from the cell edges plus the same
// quiet side, so a cropped object (the keyboard's case corner) stays whole.
float eggEnvelope(vec2 uv, float quietLeft, float seed) {
  vec2 e = min(uv, 1.0 - uv);
  float edge = min(e.x, e.y) + 0.025 * sin(uv.y * 9.0 + seed) + 0.02 * sin(uv.x * 7.0 - seed);
  float inset = sstep(0.01, 0.16, edge);
  float wu = uv.x + 0.05 * sin(uv.y * 8.0 + seed);
  float quiet = quietLeft > 0.5 ? sstep(0.06, 0.36, wu) : 1.0 - sstep(0.62, 0.97, wu);
  return inset * quiet;
}
`;

// ─────────────────────────────────────────────────────────────────────────────
// Camera SDF (Ricoh GR III proportions, 109 × 62 × 33 mm), sphere-traced live
// so the two-tier barrel can extend smoothly on dwell.
// ─────────────────────────────────────────────────────────────────────────────
const CAMERA = /* glsl */ `
const vec2 LENS_C = vec2(0.7, -0.2);

float sdBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float sdCylZ(vec3 p, vec2 c, float rad, float z0, float z1, float rr) {
  float d = length(p.xy - c) - rad + rr;
  float dz = abs(p.z - (z0 + z1) * 0.5) - (z1 - z0) * 0.5 + rr;
  return length(max(vec2(d, dz), 0.0)) + min(max(d, dz), 0.0) - rr;
}
float sdCylY(vec3 p, vec2 cxz, float rad, float y0, float y1, float rr) {
  float d = length(p.xz - cxz) - rad + rr;
  float dy = abs(p.y - (y0 + y1) * 0.5) - (y1 - y0) * 0.5 + rr;
  return length(max(vec2(d, dy), 0.0)) + min(max(d, dy), 0.0) - rr;
}

float camSdf(vec3 p, float ext) {
  float body = sdBox(p, vec3(5.4, 3.0, 1.6), 0.75);
  float grip = sdBox(p - vec3(-4.1, -0.2, 1.45), vec3(1.05, 2.55, 0.55), 0.5);
  float d = min(body, grip);
  // Two-tier barrel: tier 2 telescopes out further than tier 1 (power-on).
  float t1 = sdCylZ(p, LENS_C, 2.45, 1.4, 2.5 + 0.35 * ext, 0.25);
  float t2 = sdCylZ(p, LENS_C, 1.95, 2.3, 3.5 + 0.8 * ext, 0.16);
  d = min(d, min(t1, t2));
  float shutter = sdCylY(p, vec2(2.9, 0.2), 0.5, 2.9, 3.35, 0.1);
  float dial = sdCylY(p, vec2(4.2, -0.2), 0.85, 2.9, 3.55, 0.12);
  return min(d, min(shutter, dial));
}

vec3 camNormal(vec3 p, float ext) {
  const vec2 k = vec2(1.0, -1.0);
  const float e = 0.01;
  return normalize(
    k.xyy * camSdf(p + k.xyy * e, ext) + k.yyx * camSdf(p + k.yyx * e, ext) +
    k.yxy * camSdf(p + k.yxy * e, ext) + k.xxx * camSdf(p + k.xxx * e, ext));
}

// 3/4 view (yaw 24°, pitch -18°), orthographic. s = screen units (x right, y up).
// Returns (coverage 0..1, hit mask 0..1).
vec2 cameraEgg(vec2 s, float ext, float az, float focus, bool dark) {
  const float ya = 0.41888; // 24°
  const float pb = -0.31416; // -18°
  vec3 eyeDir = vec3(-sin(ya) * cos(pb), -sin(pb), cos(ya) * cos(pb));
  vec3 fwd = -eyeDir;
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);
  vec3 ro = s.x * right + s.y * up + eyeDir * 20.0;

  // Bounding sphere (r 7.6) for a cheap miss.
  float b = dot(ro, fwd);
  float c = dot(ro, ro) - 57.76;
  float disc = b * b - c;
  float hit = 0.0;
  vec3 P = ro;
  if (disc > 0.0) {
    float t = -b - sqrt(disc);
    float tEnd = -b + sqrt(disc);
    for (int i = 0; i < 64; i++) {
      P = ro + fwd * t;
      float d = camSdf(P, ext);
      if (d < 0.004) { hit = 1.0; break; }
      t += max(d, 0.006);
      if (t > tEnd) break;
    }
  }

  // Light mostly from above, its azimuth following the cursor.
  float ca = cos(az), sa = sin(az);
  vec3 L = normalize(vec3(-0.35, 0.9, 0.45));
  L = vec3(ca * L.x + sa * L.z, L.y, -sa * L.x + ca * L.z);

  if (hit < 0.5) {
    // Soft contact shadow under the body (dots only), carries the silhouette in light mode.
    vec2 q = vec2((s.x - 0.4) / 6.2, (s.y + 3.75) / 0.75);
    float shadow = exp(-dot(q, q));
    return dark ? vec2(0.0) : vec2(0.32 * shadow, shadow > 0.06 ? shadow : 0.0);
  }

  vec3 N = camNormal(P, ext);
  float lam = max(dot(N, L), 0.0);
  float sh = 1.0;
  float st = 0.06;
  for (int i = 0; i < 20; i++) {
    float dd = camSdf(P + N * 0.01 + L * st, ext);
    sh = min(sh, clamp(8.0 * dd / st, 0.3, 1.0));
    st += clamp(dd, 0.04, 0.45);
    if (st > 9.0) break;
  }
  float lum = clamp(0.05 + 1.0 * lam * sh, 0.0, 1.0);
  if (!dark) lum = clamp(lum + 0.15 * max(dot(N, normalize(vec3(0.85, 0.2, 0.5))), 0.0), 0.0, 1.0);

  // Dense glass with a soft elliptical highlight void; it sharpens as the lens extends.
  float rr = length(P.xy - LENS_C);
  if (rr < 1.55 && P.z > 3.4 + 0.8 * ext) {
    vec2 g = vec2(P.x - LENS_C.x + 0.45, P.y - LENS_C.y - 0.45);
    float ax = mix(0.24, 0.12, focus);
    float ay = mix(0.14, 0.065, focus);
    float hl = exp(-(g.x * g.x / ax + g.y * g.y / ay));
    lum = 0.02 + mix(0.75, 0.95, focus) * hl;
  }

  float cov = dark ? 0.03 + 0.97 * pow(lum, 1.5) : max(0.14, 0.05 + 0.95 * pow(1.0 - lum, 1.3));
  return vec2(cov, 1.0);
}
`;

// ─────────────────────────────────────────────────────────────────────────────
// Point pass: the whole field, per lattice dot.
// ─────────────────────────────────────────────────────────────────────────────
export const R20_POINT_VS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
${COMMON}
${CAMERA}

uniform vec2  uView;        // viewport, CSS px
uniform float uDpr;
uniform float uScroll;
uniform float uPitch;
uniform vec2  uBase;        // document px of lattice index (0, 0)
uniform ivec2 uFirst;       // first lattice index drawn
uniform int   uCols;
uniform float uTime;
uniform float uShimmer;
uniform float uDust;
uniform int   uDark;
uniform int   uCompact;
uniform vec2  uSheetY;      // sheet top / bottom, document px

// Heart (album cover)
uniform vec2  uHeart;       // cover centre, document px
uniform vec2  uHalf;        // half frame (cover or live photo), px
uniform float uHaloReach;   // idle halo reach beyond the frame, px
uniform float uRightFade;   // 1 = fade before the desktop tracklist
uniform float uQuiet;       // photo hover quiets the field (0..1)
uniform float uIdleShape;   // idle halo petal shaping
uniform vec3  uEdge[8];     // cover-edge inks by angle
uniform vec3  uNeutral;     // neutral ink with a whisper of the track
uniform vec3  uEggInk;

// Light / opacity calibration
uniform float uPeak;        // heart + wake peak opacity
uniform float uPatchPeak;   // silk-in-cells peak opacity
uniform float uCeil;        // idle ceiling
uniform float uPlayCeil;    // ceiling near the player while playing

// Flower
uniform float uGrowth;      // log-radius growth phase (crossings stream outward)
uniform float uCotPsi;
uniform float uSinPsi;
uniform vec2  uPair;        // floret families
uniform vec2  uPairSign;
uniform vec4  uFam;         // (8 petals, arms A, arms B, 34 fine)
uniform float uFloret;      // floret weight
uniform float uFloretCap;

// Music
uniform float uPlay;        // reactive playing presence 0..1
uniform float uWakeR;       // wake radius, px
uniform float uFar;         // far-field silk level
uniform float uFarSpan;     // > 0: far field only within this many px of the heart (phones)
uniform float uBody;        // bass body envelope
uniform float uKickHeart;   // decaying kick impulse at the heart
uniform vec4  uPulses[${R20_MAX_PULSES}]; // (front px, sigma px, amp, -)
uniform vec4  uGlints[${R20_MAX_GLINTS}]; // (doc x, doc y, amp, -)
uniform float uBloomPx;     // kick dot growth at the heart, px
uniform float uFlux;

// Silk
uniform float uPhase;
uniform float uParallax;    // px

// Easter egg cells: (doc x, doc y, w, h); w = 0 disables
uniform vec4  uCellIntro;
uniform vec4  uCellCareer;
uniform vec4  uCam;         // (reveal peak, light azimuth rad, lens ext 0..1, focus 0..1)
uniform vec4  uKb;          // (reveal peak, light azimuth rad, -, -)
uniform sampler2D uKbA;     // nx, ny, ao, mask
uniform sampler2D uKbB;     // shadow at -25°, 0°, +25°
uniform vec4  uKbSpan;      // (spanX, spanY, -, -)
uniform vec3  uCamFrame;    // camera centre in its cell (px) + px per unit
uniform vec3  uKbFrame;     // keyboard view centre in its cell (px) + px per unit

// Pointer lens (view px)
uniform vec2  uPtr;
uniform float uPull;
uniform float uPtrR;

// Text-safe zones (document px rects x0, y0, x1, y1)
uniform vec4  uZones[${R20_MAX_ZONES}];
uniform int   uZoneCount;
uniform float uGuard;
uniform float uFeather;
uniform int   uDebug;

out vec3  vColor;
out float vAlpha;
out float vRadius;

float famWave(float F, float sgn, float ph, float th, float lr) {
  return 0.5 + 0.5 * cos(sgn * F * th - F * uCotPsi * (lr - uGrowth) + ph);
}
// Log-spiral arms only where their spacing is >= 4..6 lattice pitches
// (anti-moiré: higher families take over at larger radii, as in a real head).
float nyq(float F, float r) {
  float s = uPitch * F / (TAU * uSinPsi);
  return sstep(4.0 * s, 6.0 * s, r);
}

float haloEnv(vec2 d, vec2 hw, float reach, float phase) {
  float boxDist = length(max(abs(d) - hw, 0.0));
  float roundDist = max(0.0, length(d / hw) - 1.06) * sqrt(hw.x * hw.y);
  float a = atan(d.y, d.x);
  float lobe = 1.0 + 0.3 * sin(2.0 * a + phase * 0.5 + 0.8) + 0.22 * sin(3.0 * a - phase * 0.35 + 2.1)
    + 0.14 * sin(5.0 * a + phase * 0.6);
  return exp(-pow((0.3 * boxDist + 0.7 * roundDist) / (reach * lobe), 1.8));
}

void cull() {
  gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
  gl_PointSize = 0.0;
  vColor = vec3(0.0);
  vAlpha = 0.0;
  vRadius = 0.0;
}

void main() {
  int col = gl_VertexID % uCols;
  int row = gl_VertexID / uCols;
  ivec2 k = uFirst + ivec2(col, row);
  vec2 doc = uBase + vec2(k) * uPitch;
  vec2 view = vec2(doc.x, doc.y - uScroll);
  bool dark = uDark == 1;

  // Inside the sheet only (vertically); phones / desktop margins stay open.
  float sheetM = sstep(uSheetY.x - 40.0, uSheetY.x + 40.0, doc.y) * (1.0 - sstep(uSheetY.y - 160.0, uSheetY.y - 40.0, doc.y));

  // ── Heart geometry
  vec2 d = doc - uHeart;
  float distOut = length(max(abs(d) - uHalf, 0.0));
  bool hasHeart = uHalf.x > 1.0;
  if (hasHeart && distOut < 0.75) { cull(); return; } // hidden under the cover / photo
  float r = length(d);
  float th = atan(d.y, d.x);
  float lr = log(max(r, 1.0));

  // ── Text-safe zones
  float zone = 0.0;
  for (int i = 0; i < ${R20_MAX_ZONES}; i++) {
    if (i >= uZoneCount) break;
    vec4 z = uZones[i];
    vec2 c = (z.xy + z.zw) * 0.5;
    vec2 hz = (z.zw - z.xy) * 0.5;
    vec2 q = abs(doc - c) - hz + 6.0;
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 6.0;
    zone = max(zone, 1.0 - sstep(0.0, uFeather, sd));
  }
  float open = 1.0 - zone;

  // ── Sunflower: counter-rotating Fibonacci log-spiral families
  float a8 = famWave(8.0, -1.0, 0.7, th, lr) * nyq(8.0, r);
  float aA = famWave(uPair.x, uPairSign.x, 0.0, th, lr) * nyq(uPair.x, r);
  float aB = famWave(uPair.y, uPairSign.y, 1.3, th, lr) * nyq(uPair.y, r);
  float a34 = famWave(34.0, 1.0, 2.1, th, lr) * nyq(34.0, r);
  // Sharp arms over empty gaps (floor subtracted): a flower, never a flat screen.
  float florets = pow(aA * aB, 1.6);
  float flower = uFam.x * a8 * a8 * a8 + uFloret * uFloretCap * florets
    + uFam.y * pow(aA, 5.0) + uFam.z * pow(aB, 5.0) + uFam.w * pow(a34, 6.0);
  flower = clamp((flower * (1.0 + 0.35 * uFlux) - 0.1) / 0.9, 0.0, 1.0);

  // Kick pulses travel outward, masked by the 8 petals (exponent 2): a flower
  // unfurling, never a ring. Distance from the cover acts as delay + low-pass.
  float petal = famWave(8.0, -1.0, 0.7, th, lr);
  petal *= petal;
  float pulse = 0.0;
  for (int i = 0; i < ${R20_MAX_PULSES}; i++) {
    vec4 P = uPulses[i];
    if (P.z > 0.001) {
      float x = (r - P.x) / P.y;
      pulse += P.z * exp(-x * x);
    }
  }
  float throb = uKickHeart * exp(-pow(distOut / 72.0, 2.0)) * (0.35 + 0.65 * petal);
  float glint = 0.0;
  for (int i = 0; i < ${R20_MAX_GLINTS}; i++) {
    vec4 G = uGlints[i];
    if (G.z > 0.001) glint += G.z * (1.0 - sstep(0.6 * uPitch, 1.25 * uPitch, length(doc - G.xy)));
  }
  float beat = clamp((pulse * petal + throb) * uPlay + glint, 0.0, 1.6) * open;

  // ── Layers: idle halo at the heart, playing wake, far-field silk, egg cells.
  // Idle: the halo reaches further along the 8 petals, so a faint flower shows.
  float halo = hasHeart ? haloEnv(d, uHalf, uHaloReach * (1.0 + uIdleShape * (petal - 0.35)), uPhase) : 0.0;
  if (uRightFade > 0.5 && hasHeart) {
    float fx0 = uHeart.x + uHalf.x + 8.0;
    halo *= 1.0 - sstep(fx0, fx0 + 34.0, doc.x);
  }
  float near = hasHeart ? uPlay * exp(-pow(r / uWakeR, 1.5)) * sheetM : 0.0;
  float quietK = 1.0 - 0.6 * uQuiet;
  float heartPres = max(halo, near) * quietK;
  // Dust only in the idle halo; the wake shows arms and florets, never a flat screen.
  float heartDens = max(halo * (0.1 * uDust + 0.9 * flower), near * flower) * quietK;

  // Far field: only the silk strands themselves, breathing with the phrase.
  float farSilk = silkDensity(vec2(view.x / uView.x, fract(doc.y / 1150.0)), uPhase * 0.8, 2.6);
  float farPres = uFar * sheetM;
  if (uFarSpan > 0.0) farPres *= 1.0 - sstep(uFarSpan * 0.8, uFarSpan, abs(d.y));
  float farDens = farPres * sstep(0.12, 0.9, farSilk) * farSilk;

  float patchPres = 0.0;
  float patchDens = 0.0;
  float eggM = 0.0;
  float eggCov = 0.0;
  float eggPeak = 0.0;
  for (int i = 0; i < 2; i++) {
    vec4 cell = i == 0 ? uCellIntro : uCellCareer;
    if (cell.z < 1.0) continue;
    vec2 lp = doc - cell.xy;
    vec2 uv = lp / cell.zw;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) continue;
    float seed = i == 0 ? 1.15 : 4.85;
    float env = patchEnvelope(uv, i == 0 ? 1.0 : 0.0, seed);
    float silk = silkDensity(vec2(uv.x, uv.y + uParallax / cell.w), uPhase, seed);
    float eggEnv = eggEnvelope(uv, i == 0 ? 1.0 : 0.0, seed);

    vec2 egg = vec2(0.0);
    float peak = 0.0;
    float silkCut = 0.0;
    if (i == 0 && uCam.x > 0.0) {
      float sc = uCamFrame.z;
      vec2 s = vec2((lp.x - uCamFrame.x) / sc, -(lp.y - uCamFrame.y) / sc + 0.3);
      if (abs(s.x) < 8.5 && abs(s.y) < 6.0) egg = cameraEgg(s, uCam.z, uCam.y, uCam.w, dark);
      peak = uCam.x;
      // The camera keeps its own silhouette (never cropped by the cell), and the
      // silk around it clears so the body reads against the page.
      eggEnv = 1.0 - sstep(0.95, 1.25, length(s / vec2(7.0, 4.7)));
      silkCut = 0.85 * exp(-pow(length(s / vec2(7.4, 5.0)), 4.0));
    } else if (i == 1 && uKb.x > 0.0) {
      float sc = uKbFrame.z;
      vec2 s = vec2((lp.x - uKbFrame.x) / sc, -(lp.y - uKbFrame.y) / sc);
      vec2 st = vec2(s.x / uKbSpan.x + 0.5, s.y / uKbSpan.y + 0.5);
      if (st.x > 0.0 && st.y > 0.0 && st.x < 1.0 && st.y < 1.0) {
        vec4 A = texture(uKbA, st);
        vec4 B = texture(uKbB, st);
        float mask = sstep(0.35, 0.75, A.w);
        if (mask > 0.0) {
          vec2 nxy = A.xy * 2.0 - 1.0;
          vec3 N = vec3(nxy, sqrt(max(0.0, 1.0 - dot(nxy, nxy))));
          float az = uKb.y;
          vec3 L0 = normalize(vec3(-0.55, 0.5, 0.75));
          float ca = cos(az), sa = sin(az);
          vec3 L = vec3(ca * L0.x - sa * L0.y, sa * L0.x + ca * L0.y, L0.z);
          float t = clamp(az / 0.43633, -1.0, 1.0);
          float sh = t < 0.0 ? mix(B.y, B.x, -t) : mix(B.y, B.z, t);
          float lum = clamp(0.06 + 1.05 * max(dot(N, L), 0.0) * sh * A.z, 0.0, 1.0);
          float cov = dark ? 0.03 + 0.97 * pow(lum, 1.6) : 0.05 + 0.95 * pow(1.0 - lum, 1.35);
          egg = vec2(cov, mask);
        }
      }
      peak = uKb.x;
      silkCut = 0.8 * eggEnv;
    }
    silk *= 1.0 - silkCut;
    patchPres = max(patchPres, env);
    patchDens = max(patchDens, pow(env, 0.6) * (0.09 * uDust * (1.0 - silkCut) + 0.91 * silk));
    float m = egg.y * eggEnv;
    if (m > eggM) {
      eggM = m;
      eggCov = egg.x;
      eggPeak = peak;
    }
  }

  // ── Compose: soft-max of the layers (weights ~ density^4, so no seams).
  float wP = pow(patchDens, 4.0) + 1e-6;
  float wH = pow(heartDens, 4.0) + 1e-6;
  float wF = pow(farDens, 4.0) + 1e-6;
  float dens = max(max(patchDens, heartDens), farDens);
  float wSum = wP + wH + wF;
  // The flower is crisp near the heart and lighter as it reaches into the page.
  float layerPeak = (wP * uPatchPeak + wH * uPeak * (0.45 + 0.55 * heartPres) * (1.0 + 0.35 * uPlay * uBody) + wF * uPeak * 0.85) / wSum;
  float heartShare = wH / wSum;
  float pres = max(max(patchPres, heartPres), farPres);
  pres = max(pres, beat * 0.8);

  // Pinpoint dust belongs to the silk; the flower's gaps stay empty.
  float vis = sstep(mix(0.015, 0.08, heartShare * uPlay), 0.13, dens + beat * 0.5);
  float tone = pow(clamp(dens, 0.0, 1.0), 1.2);
  // Idle tone tops out at 82% of the radius range: headroom for the music.
  float rMin = 0.14 + 0.16 * uDust;
  float rad = uPitch * 0.5 * (rMin + (0.94 - rMin) * tone * 0.82);
  rad *= 0.45 + 0.55 * sstep(0.0, 0.4, pres);

  float wave = uShimmer > 0.0
    ? sin(uTime * (0.5 + cellHash(k, 2u) * 0.6) + cellHash(k, 1u) * TAU)
    : 0.0;
  if (dark) rad *= 1.0 + uShimmer * 0.3 * wave;

  float alpha = layerPeak * vis * (0.55 + 0.45 * tone) * (1.0 + uShimmer * wave);
  // Music: kicks grow dots near the heart (>= +1.1px, >= +0.15 opacity at default).
  rad += uBloomPx * beat;
  alpha += 0.2 * beat;
  float ceilNow = mix(uCeil, uPlayCeil, clamp(max(near, beat) * uPlay, 0.0, 1.0));
  alpha = min(alpha, ceilNow);

  vec3 ink = uNeutral;
  if (hasHeart) {
    float turn = fract(th / TAU + 1.0);
    float at = turn * 8.0 - 0.5;
    float s0 = floor(at);
    int i0 = int(mod(s0, 8.0));
    int i1 = int(mod(s0 + 1.0, 8.0));
    vec3 edge = mix(uEdge[i0], uEdge[i1], at - s0);
    float inkW = clamp(max(halo, uPlay * exp(-pow(r / (uWakeR * 0.75), 1.4))) * heartShare * 1.25, 0.0, 1.0);
    ink = mix(uNeutral, edge, inkW);
  }

  // ── Easter eggs take over the same lattice (shading only, true halftone r ∝ √coverage).
  if (eggM > 0.0) {
    float eggR = uPitch * 0.5 * sqrt(clamp(eggCov, 0.0, 1.0)) * 0.98;
    rad = mix(rad, eggR, eggM);
    alpha = mix(alpha, eggPeak, eggM);
    ink = mix(ink, uEggInk, eggM);
  }

  // Text zones: dim, shrink, no audio displacement (applied above via open).
  alpha *= 1.0 - uGuard * zone;
  rad *= 1.0 - 0.4 * zone;

  if (uDebug == 1 && zone > 0.02) {
    ink = vec3(0.86, 0.2, 0.25);
    alpha = max(alpha, 0.35 * zone);
    rad = max(rad, uPitch * 0.3);
  }

  rad = min(rad, uPitch * 0.49);
  if (alpha < 0.004 || rad < 0.2) { cull(); return; }

  // PS3Silk lens: dots near the cursor lean toward it (static, eased, no ripple).
  vec2 pos = view;
  if (uPull > 0.0) {
    vec2 dp = uPtr - view;
    pos += dp / (uPtrR * 0.4289) * exp(-dot(dp, dp) / (uPtrR * uPtrR)) * uPull;
  }
  gl_Position = vec4(pos.x / uView.x * 2.0 - 1.0, 1.0 - pos.y / uView.y * 2.0, 0.0, 1.0);
  gl_PointSize = (uPitch + 2.0) * uDpr;
  vColor = ink / 255.0;
  vAlpha = clamp(alpha, 0.0, 1.0);
  vRadius = rad * uDpr;
}`;

export const R20_POINT_FS = /* glsl */ `#version 300 es
precision highp float;

uniform float uPitch;
uniform float uDpr;

in vec3  vColor;
in float vAlpha;
in float vRadius;
out vec4 fragColor;

void main() {
  float size = (uPitch + 2.0) * uDpr;
  vec2 p = (gl_PointCoord - 0.5) * size;
  float soft = 0.55 * uDpr;
  float dotVal = 1.0 - smoothstep(vRadius - soft, vRadius + soft, length(p));
  // Clipped to its own cell, so neighbours never merge into lines.
  float clip = clamp(uPitch * 0.5 * uDpr + 0.5 - max(abs(p.x), abs(p.y)), 0.0, 1.0);
  float a = dotVal * clip * vAlpha;
  if (a < 0.002) discard;
  fragColor = vec4(vColor * a, a);
}`;

// ─────────────────────────────────────────────────────────────────────────────
// One-off bake: the GSKT-00 60% keyboard as a ray-marched heightfield.
// Writes a small G-buffer (normal, occlusion, mask, shadows at 3 light azimuths)
// that the point pass relights every frame.
// ─────────────────────────────────────────────────────────────────────────────
export const R20_BAKE_VS = /* glsl */ `#version 300 es
precision highp float;
void main() {
  vec2 pos = vec2(float((gl_VertexID & 1) << 2) - 1.0, float((gl_VertexID & 2) << 1) - 1.0);
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

export const R20_BAKE_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;
uniform vec2 uSpan;
layout(location = 0) out vec4 outA;
layout(location = 1) out vec4 outB;

float sstep(float a, float b, float x) {
  float t = clamp((x - a) / (b - a), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}
float sdRR(vec2 p, vec2 c, vec2 h, float r) {
  vec2 q = abs(p - c) - h + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// ANSI 60%: [1×13, 2] [1.5, 1×12, 1.5] [1.75, 1×11, 2.25] [2.25, 1×10, 2.75] [1.25×3, 6.25, 1.25×4]
int rowCount(int r) { return r == 0 ? 14 : r == 1 ? 14 : r == 2 ? 13 : r == 3 ? 12 : 8; }
float keyW(int r, int i) {
  if (r == 0) return i == 13 ? 2.0 : 1.0;
  if (r == 1) return (i == 0 || i == 13) ? 1.5 : 1.0;
  if (r == 2) return i == 0 ? 1.75 : (i == 12 ? 2.25 : 1.0);
  if (r == 3) return i == 0 ? 2.25 : (i == 11 ? 2.75 : 1.0);
  return i == 3 ? 6.25 : 1.25;
}
// Sculpted (Cherry-like) row heights.
float rowTop(int r) { return r == 0 ? 1.62 : r == 1 ? 1.56 : r == 2 ? 1.52 : r == 3 ? 1.55 : 1.6; }

float kbH(vec2 p) {
  float caseD = sdRR(p, vec2(7.5, 2.5), vec2(8.05, 3.05), 0.35);
  float h = caseD < 0.0 ? sstep(0.0, 0.45, -caseD) : 0.0;     // bevelled case
  float well = sdRR(p, vec2(7.5, 2.5), vec2(7.58, 2.58), 0.08);
  if (well < 0.0) h = min(h, 0.72);                          // recessed plate
  int r = int(floor(p.y));
  if (r < 0 || r > 4) return h;
  float x0 = 0.0;
  int n = rowCount(r);
  for (int i = 0; i < 14; i++) {
    if (i >= n) break;
    float w = keyW(r, i);
    if (p.x < x0 + w) {
      vec2 c = vec2(x0 + w * 0.5, float(r) + 0.5);
      float inside = -sdRR(p, c, vec2(w * 0.5 - 0.05, 0.45), 0.08);
      if (inside > 0.0) {
        float top = rowTop(r);
        float cap = 0.72 + (top - 0.72) * sstep(0.0, 0.17, inside);
        vec2 e = (p - c) / vec2(w * 0.5, 0.5);
        float dish = 0.04 * clamp(1.0 - dot(e, e), 0.0, 1.0);
        if (inside > 0.17) cap -= dish;
        h = max(h, cap);
      }
      break;
    }
    x0 += w;
  }
  return h;
}

float shadowAt(vec3 S, vec3 L) {
  for (int k = 1; k < 56; k++) {
    vec3 Q = S + L * float(k) * 0.06;
    if (Q.z > 1.75) break;
    if (Q.z < kbH(Q.xy) - 0.01) return 0.35;
  }
  return 1.0;
}

vec3 rotZ(vec3 v, float a) {
  float c = cos(a), s = sin(a);
  return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z);
}

void main() {
  vec2 sxy = (gl_FragCoord.xy / uRes - 0.5) * uSpan; // screen units, y up
  // Orthographic view: tilt 44° from top-down, yaw -24°, cropped to the
  // left corner (Esc → T) so each key gets ~6 dots.
  const float tlt = 0.76794;  // 44°
  const float yw = -0.41888;  // -24°
  vec3 fwd = vec3(-sin(yw) * sin(tlt), -cos(yw) * sin(tlt), -cos(tlt));
  vec3 right = vec3(cos(yw), -sin(yw), 0.0);
  vec3 up = normalize(cross(right, fwd));
  vec3 center = vec3(3.7, 2.15, 0.8);
  vec3 O = center + sxy.x * right + sxy.y * up - fwd * 12.0;

  // March from the slab top down to the ground, then bisect.
  float t = (O.z - 1.75) / -fwd.z;
  float tGround = (O.z + 0.01) / -fwd.z;
  bool hit = false;
  float tPrev = t;
  for (int i = 0; i < 260; i++) {
    vec3 P = O + fwd * t;
    if (P.z <= kbH(P.xy)) { hit = true; break; }
    tPrev = t;
    t += 0.014;
    if (t > tGround) break;
  }
  if (hit) {
    float lo = tPrev, hi = t;
    for (int j = 0; j < 7; j++) {
      float mid = 0.5 * (lo + hi);
      vec3 P = O + fwd * mid;
      if (P.z <= kbH(P.xy)) hi = mid; else lo = mid;
    }
    t = hi;
  } else {
    t = tGround;
  }
  vec3 P = O + fwd * t;
  float hb = kbH(P.xy);
  bool onboard = hb > 0.02;

  const float e = 0.03;
  float hx = (kbH(P.xy + vec2(e, 0.0)) - kbH(P.xy - vec2(e, 0.0))) / (2.0 * e);
  float hy = (kbH(P.xy + vec2(0.0, e)) - kbH(P.xy - vec2(0.0, e))) / (2.0 * e);
  vec3 N = normalize(vec3(-hx, -hy, 1.0));

  // Height-difference occlusion darkens the gaps between caps.
  float occ = 0.0;
  for (int a = 0; a < 8; a++) {
    float ang = float(a) * 0.785398;
    vec2 dir = vec2(cos(ang), sin(ang));
    occ += max(0.0, kbH(P.xy + dir * 0.12) - hb) / 0.12;
    occ += max(0.0, kbH(P.xy + dir * 0.25) - hb) / 0.25;
  }
  float ao = clamp(1.0 - occ / 16.0 * 0.9, 0.25, 1.0);

  // Cast shadows for three light azimuths; the point pass blends between them.
  vec3 L0 = normalize(vec3(-0.55, 0.5, 0.75));
  vec3 S = P + N * 0.02;
  float shL = shadowAt(S, rotZ(L0, -0.43633));
  float sh0 = shadowAt(S, L0);
  float shR = shadowAt(S, rotZ(L0, 0.43633));

  outA = vec4(N.xy * 0.5 + 0.5, ao, onboard ? 1.0 : 0.0);
  outB = vec4(shL, sh0, shR, 1.0);
}`;
