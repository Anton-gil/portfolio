// The 3D world behind the page: a block landscape drawn entirely by a GPU shader, the way
// Minecraft shader packs look. It is cut away like a diorama just behind the page, so underground
// you see the cut face of the rock and the caves running back into the distance. Scrolling lowers
// the camera from the mountain top to the lava. It renders at reduced resolution, adjusts that to
// stay smooth, and gives up (so the painted scenery takes over) if the GPU can't keep up.

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const SCENE = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;
uniform vec3 uCam, uFwd, uRight, uUp;
// uOrtho switches to the tilted diorama view used for the painted-once image:
// parallel rays, uBpp blocks per pixel, and uSkyK spreading the sky across the width.
uniform float uFov, uTime, uNight, uOrtho, uBpp, uSkyK;
uniform vec3 uSunDir, uSunCol, uZenith, uHorizon;
out vec4 outColor;

#define AIR 0
#define GRASS 1
#define DIRT 2
#define STONE 3
#define SNOW 4
#define SAND 5
#define WOOD 6
#define LEAF 7
#define DEEP 8
#define HELL 9
#define BASALT 10
#define LAVA 11
#define DIAMOND 12
#define GOLD 13
#define EMERALD 14
#define RUBY 15
#define GLOW 16
#define EMBER 17

const float TOP = 64.0;      // nothing solid above this
const float WATER = 2.0;     // lake surface
const float LAVA_Y = -104.0; // lava lake surface

float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }

float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}

float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

// Ground height of a column: rolling plains with lakes, a plateau behind them, and the mountain.
float height(vec2 c) {
  float h = 1.0 + 3.2 * noise2(c * 0.06) + 1.6 * noise2(c * 0.17 + 9.0);
  h += 7.0 * smoothstep(-12.0, -20.0, c.y);
  float d = length((c - vec2(18.0, -40.0)) * vec2(1.0, 1.25));
  h += max(0.0, 44.0 - d * 1.7) * (0.9 + 0.15 * noise2(c * 0.21));
  return min(floor(h), TOP - 2.0);
}

int tree(vec3 p) {
  vec2 cell = floor(p.xz / 6.0);
  if (h21(cell + 7.1) < 0.45) return AIR;
  vec2 tp = cell * 6.0 + 1.0 + floor(vec2(h21(cell + 1.3), h21(cell + 2.9)) * 4.0);
  float base = height(tp);
  if (base > 20.0 || base < WATER) return AIR;
  vec2 d = p.xz - tp;
  float y = p.y - base;
  if (d == vec2(0.0) && y >= 1.0 && y <= 4.0) return WOOD;
  vec2 a = abs(d);
  if (a.x <= 2.0 && a.y <= 2.0 && y >= 3.0 && y <= 5.0) {
    if (y == 5.0 && (a.x == 2.0 || a.y == 2.0)) return AIR;
    if (a.x == 2.0 && a.y == 2.0 && h31(p) < 0.6) return AIR;
    return LEAF;
  }
  return AIR;
}

// What's in block p, given the ground height h of its column.
int matAt(vec3 p, float h) {
  if (p.y > h) return (p.y <= h + 6.0 && h < 21.0) ? tree(p) : AIR;

  // Caverns at three depths, closing off toward the back, plus winding tunnels.
  if (p.y < h - 4.0 && p.y < -6.0) {
    float back = max(0.0, -p.z - 26.0) * 0.35;
    float c1 = abs(p.y + 42.0) - (5.0 + 4.0 * noise2(p.xz * 0.08)) + back;
    float c2 = abs(p.y + 70.0) - (5.0 + 4.0 * noise2(p.xz * 0.09 + 3.0)) + back;
    float c3 = abs(p.y + 98.0) - (7.0 + 3.0 * noise2(p.xz * 0.07 + 7.0)) + back;
    bool pillar = noise3(p * vec3(0.18, 0.04, 0.18)) > 0.78;
    bool open = (!pillar && (c1 < 0.0 || c2 < 0.0 || c3 < 0.0)) || noise3(p * 0.11) > 0.75;
    if (open) return p.y <= LAVA_Y ? LAVA : AIR;
  }

  float r = h31(p + 0.5);
  if (p.y >= h - 3.0 && h < 30.0) {
    if (h < WATER) return SAND;
    return p.y == h ? GRASS : DIRT;
  }
  if (p.y == h && h >= 30.0) return SNOW;
  if (p.y < -88.0) return r < 0.05 ? EMBER : (r < 0.16 ? BASALT : HELL);
  if (p.y < -56.0) return r < 0.035 ? GLOW : DEEP;
  if (p.y < -8.0) {
    if (r < 0.010) return DIAMOND;
    if (r < 0.022) return GOLD;
    if (r < 0.030) return EMERALD;
    if (r < 0.038) return RUBY;
  }
  return STONE;
}

int mat(ivec3 ic) {
  if (ic.z > 0) return AIR; // the diorama cut
  vec3 p = vec3(ic);
  if (p.y > TOP) return AIR;
  return matAt(p, height(p.xz));
}

float solid(ivec3 c) { return mat(c) == AIR ? 0.0 : 1.0; }

struct Hit { float t; ivec3 cell; vec3 n; int m; };

// Steps through the block grid one cell at a time until it hits something.
bool march(vec3 ro, vec3 rd, float tMax, int steps, out Hit h) {
  ivec3 cell = ivec3(floor(ro));
  ivec3 stp = ivec3(sign(rd));
  vec3 inv = 1.0 / max(abs(rd), vec3(1e-6));
  vec3 tNext = mix(ro - vec3(cell), vec3(cell) + 1.0 - ro, step(0.0, rd)) * inv;
  vec3 n = vec3(0.0, 0.0, 1.0);
  float t = 0.0;
  // A column's ground height only changes on sideways steps, so it's worked out once per column.
  float hc = height(vec2(cell.xz));
  for (int i = 0; i < 256; i++) {
    if (i >= steps || t > tMax) break;
    int m = cell.z > 0 || float(cell.y) > TOP ? AIR : matAt(vec3(cell), hc);
    if (m != AIR) { h.t = t; h.cell = cell; h.n = n; h.m = m; return true; }
    if (tNext.x < tNext.y && tNext.x < tNext.z) { t = tNext.x; tNext.x += inv.x; cell.x += stp.x; n = vec3(-float(stp.x), 0.0, 0.0); hc = height(vec2(cell.xz)); }
    else if (tNext.y < tNext.z) { t = tNext.y; tNext.y += inv.y; cell.y += stp.y; n = vec3(0.0, -float(stp.y), 0.0); }
    else { t = tNext.z; tNext.z += inv.z; cell.z += stp.z; n = vec3(0.0, 0.0, -float(stp.z)); hc = height(vec2(cell.xz)); }
    if (float(cell.y) > TOP && rd.y >= 0.0) break;
    if (cell.z < -150) break;
  }
  h.t = t;
  return false;
}

// Each face gets a 16x16 pixel texture made from hashes, so blocks read like blocks up close.
// lod fades the per-pixel speckle out with distance, so far-off blocks don't shimmer.
vec3 texColor(int m, vec3 cell, vec2 uv, vec3 n, float lod, out vec3 emit) {
  emit = vec3(0.0);
  // In the diorama a block is only ~20 pixels wide, so its texture uses 8x8 detail there instead of 16x16;
  // finer detail would land at single-pixel size and read as grain. px stays in 16-grid units either way.
  float res = uOrtho > 0.5 ? 8.0 : 16.0;
  vec2 px = floor(uv * res) * (16.0 / res);
  float r = mix(0.5, h31(cell * 17.0 + vec3(px, n.x + 2.0 * n.y + 3.0 * n.z)), lod);
  float r2 = h31(cell * 13.0 + vec3(px.yx, 7.0));
  float v = 0.8 + 0.4 * r;
  if (m == GRASS) {
    if (n.y > 0.5) return vec3(0.33, 0.64, 0.19) * v;
    if (n.y < -0.5) m = DIRT;
    else if (px.y >= 12.0 + floor(r2 * 2.0)) return vec3(0.31, 0.6, 0.18) * v;
    else m = DIRT;
  }
  if (m == DIRT) return vec3(0.5, 0.33, 0.2) * v;
  if (m == SAND) return vec3(0.74, 0.64, 0.42) * (0.88 + 0.18 * r);
  if (m == SNOW) return vec3(0.93, 0.96, 1.0) * (0.92 + 0.1 * r);
  if (m == WOOD) {
    if (abs(n.y) > 0.5) return vec3(0.64, 0.5, 0.31) * v;
    return vec3(0.4, 0.28, 0.15) * (0.72 + 0.45 * h21(vec2(px.x, cell.x)));
  }
  if (m == LEAF) return vec3(0.16, 0.46, 0.13) * (r2 < 0.15 ? 0.5 : v);
  if (m == LAVA) {
    float f = noise2(cell.xz * 1.7 + uv * 3.0 + vec2(uTime * 0.6, uTime * 0.25));
    vec3 c = mix(vec3(0.95, 0.26, 0.02), vec3(1.0, 0.72, 0.22), f);
    emit = c * 0.95;
    return c * 0.35;
  }
  vec3 base = vec3(0.49, 0.5, 0.55) * (0.7 + 0.5 * r);
  if (m == DEEP || m == GLOW) base = vec3(0.22, 0.23, 0.29) * (0.72 + 0.48 * r);
  if (m == HELL || m == EMBER) base = vec3(0.4, 0.13, 0.13) * (0.68 + 0.5 * r);
  if (m == BASALT) return vec3(0.17, 0.17, 0.2) * (0.7 + 0.5 * h21(vec2(px.x, cell.y)));
  if (m >= DIAMOND && r2 > 0.7 && px.x > 2.0 && px.x < 13.0 && px.y > 2.0 && px.y < 13.0) {
    vec3 c = m == DIAMOND ? vec3(0.35, 0.95, 1.0) : m == GOLD ? vec3(1.0, 0.8, 0.22)
      : m == EMERALD ? vec3(0.2, 0.95, 0.45) : m == RUBY ? vec3(1.0, 0.22, 0.3)
      : m == GLOW ? vec3(0.25, 1.0, 0.8) : vec3(1.0, 0.6, 0.15);
    emit = c * (m == GLOW || m == EMBER ? 1.5 : 0.7);
    return c;
  }
  return base;
}

// eye is where the clouds are seen from.
vec3 skyCol(vec3 rd, vec3 eye) {
  float y = max(rd.y, 0.0);
  vec3 c = mix(uHorizon, uZenith, pow(y, 0.55));
  // A square sun (or moon) with a soft halo. The diorama view lights from the front,
  // so its sun is drawn mirrored into the sky ahead.
  vec3 s = uOrtho > 0.5 ? normalize(vec3(uSunDir.x, uSunDir.y * 0.5, -abs(uSunDir.z))) : uSunDir;
  vec3 sx = normalize(cross(s, vec3(0.0, 1.0, 0.001)));
  vec3 sy = cross(sx, s);
  float dd = dot(rd, s);
  if (dd > 0.0) {
    vec2 q = vec2(dot(rd, sx), dot(rd, sy)) / dd;
    float m = max(abs(q.x), abs(q.y));
    float size = mix(0.075, 0.05, uNight);
    c += uSunCol * (step(m, size) * 1.5 + exp(-m * 8.0) * 0.3);
  }
  if (uNight > 0.01) c += step(0.9975, h31(floor(rd * 170.0))) * uNight * 0.9 * smoothstep(0.0, 0.2, y);
  // Flat, blocky clouds drifting overhead.
  if (rd.y > 0.02) {
    float t = (70.0 - eye.y) / rd.y;
    if (t > 0.0) {
      vec2 cp = (eye.xz + rd.xz * t) / 9.0 + vec2(uTime * 0.04, 0.0);
      float cl = step(0.6, noise2(floor(cp) * 0.33));
      vec3 cloud = mix(uHorizon, vec3(1.0), 0.65) * (0.35 + 0.7 * clamp(uSunDir.y + 0.2, 0.0, 1.0));
      c = mix(c, cloud, cl * exp(-t * 0.004) * 0.85);
    }
  }
  return c;
}

vec3 shade(Hit h, vec3 ro, vec3 rd) {
  vec3 hp = ro + rd * h.t;
  vec3 cell = vec3(h.cell);
  vec2 uv = abs(h.n.x) > 0.5 ? fract(hp.zy) : abs(h.n.y) > 0.5 ? fract(hp.xz) : fract(hp.xy);
  vec3 emit;
  vec3 alb = texColor(h.m, cell, uv, h.n, clamp(1.0 - h.t / 50.0, 0.2, 1.0) * (uOrtho > 0.5 ? 0.6 : 1.0), emit);

  // Soft shading where blocks meet, from the four neighbours around the face.
  float ao = 1.0;
  if (h.t < 45.0) {
    ivec3 air = h.cell + ivec3(h.n);
    ivec3 U = abs(h.n.x) > 0.5 ? ivec3(0, 0, 1) : ivec3(1, 0, 0);
    ivec3 V = abs(h.n.y) > 0.5 ? ivec3(0, 0, 1) : ivec3(0, 1, 0);
    float o = solid(air + U) * uv.x * uv.x + solid(air - U) * (1.0 - uv.x) * (1.0 - uv.x)
            + solid(air + V) * uv.y * uv.y + solid(air - V) * (1.0 - uv.y) * (1.0 - uv.y);
    ao = 1.0 - 0.5 * clamp(o, 0.0, 1.0);
  }

  // Sunlight, with real shadows near the surface.
  float sunUp = smoothstep(-0.05, 0.12, uSunDir.y);
  float ndl = max(dot(h.n, uSunDir), 0.0);
  float sun = 0.0;
  if (ndl > 0.0 && sunUp > 0.0 && hp.y > -10.0) {
    Hit sh;
    sun = h.t < 70.0 && march(hp + h.n * 0.01, uSunDir, 48.0, 48, sh) ? 0.0 : 1.0;
  }
  float daylight = clamp((hp.y + 14.0) / 16.0, 0.0, 1.0);
  vec3 light = uSunCol * ndl * sun * sunUp;
  light += mix(uHorizon, uZenith, 0.5 + 0.5 * h.n.y) * 0.6 * daylight * ao;
  // The cut face is open to the viewer, like a lit diorama: soft front light that fades with depth.
  if (h.n.z > 0.5 && h.cell.z == 0) light += uHorizon * 0.5 * clamp(1.0 + hp.y / 45.0, 0.0, 1.0) * (1.0 - daylight * 0.6);

  // Underground, a lantern in front of the cut lights the face evenly and fades into the caves behind it.
  vec3 L = vec3(hp.x - 4.0, hp.y + 4.0, 20.0) - hp;
  float d2 = dot(L, L);
  L *= inversesqrt(d2);
  float flick = 0.93 + 0.07 * sin(uTime * 7.0) * sin(uTime * 3.1);
  float underground = clamp((6.0 - hp.y) / 22.0, 0.0, 1.0);
  light += vec3(1.0, 0.74, 0.48) * max(dot(h.n, L), 0.0) * 640.0 / (d2 + 80.0) * underground * flick * ao;
  // Lava lights everything near it from below.
  light += vec3(1.0, 0.38, 0.12) * exp(-(hp.y - LAVA_Y) * 0.1) * (0.45 + 0.45 * max(-h.n.y, 0.0) + 0.25 * max(h.n.z, 0.0)) * 0.85;
  // A faint cold glow in the deep.
  light += vec3(0.1, 0.5, 0.45) * 0.28 * smoothstep(-52.0, -62.0, hp.y) * smoothstep(-92.0, -86.0, hp.y) * ao;
  light += 0.025 * ao;

  vec3 col = alb * light + emit;

  // Fog: hazy sky colour outdoors, near-black underground, ember red near the lava.
  float under = clamp(-hp.y / 20.0, 0.0, 1.0);
  vec3 fogCol = mix(uHorizon, vec3(0.02, 0.02, 0.035), under);
  fogCol = mix(fogCol, vec3(0.3, 0.06, 0.02), smoothstep(-80.0, -100.0, hp.y));
  return mix(col, fogCol, 1.0 - exp(-h.t * mix(0.0035, 0.024, under)));
}

void main() {
  vec3 rd, ro, skyDir, eye;
  if (uOrtho > 0.5) {
    // Diorama view: parallel rays from a tilted plane. uCam is this tile's centre on that plane.
    vec2 pix = gl_FragCoord.xy - uRes * 0.5;
    vec3 P = uCam + uRight * (pix.x * uBpp) + uUp * (pix.y * uBpp);
    rd = uFwd;
    ro = P - rd * 140.0;
    // Parallel rays all see the same sky, so the sky gets its own spread of directions.
    skyDir = normalize(vec3((P.x - uCam.x) * uSkyK, (dot(P, uUp) - 38.0) * 0.022, -1.0));
    eye = vec3(P.x, -60.0, 24.0);
  } else {
    vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
    rd = normalize(uFwd + (uv.x * uRight + uv.y * uUp) * uFov);
    ro = uCam;
    skyDir = rd;
    eye = uCam;
  }
  if (rd.z > -1e-4) { outColor = vec4(skyCol(skyDir, eye) * 0.5, 1.0); return; }
  // Start the ray at the diorama cut, skipping the empty space in front of it.
  ro += rd * (max(ro.z, 0.0) / -rd.z + 0.001);

  Hit h;
  bool hit = march(ro, rd, 150.0, uOrtho > 0.5 ? 200 : 160, h);
  vec3 col;
  float skyMask = 0.0;
  if (hit) col = shade(h, ro, rd);
  else { col = skyCol(skyDir, eye); skyMask = 1.0; }

  // Where the cut slices through a lake, show the water in cross-section above the sand.
  if (ro.y < WATER && ro.y > -1.0 && floor(ro.y) > height(floor(ro.xz))) {
    float d = hit ? h.t : 30.0;
    col = mix(col, vec3(0.06, 0.24, 0.42) * (0.5 + 0.5 * clamp(ro.y - 0.5, 0.0, 1.0)), 0.55 + 0.4 * (1.0 - exp(-d * 0.3)));
    skyMask = 0.0;
  }

  // Lakes: reflect the sky, show the bottom through the water, and catch the sun.
  float tw = rd.y < 0.0 ? (WATER - ro.y) / rd.y : -1.0;
  if (tw > 0.0 && (!hit || tw < h.t)) {
    vec3 wp = ro + rd * tw;
    if (wp.z <= 0.0 && height(floor(wp.xz)) < WATER) {
      vec3 rr = reflect(rd, vec3(0.0, 1.0, 0.0));
      float depth = hit ? h.t - tw : 30.0;
      vec3 below = mix(col, vec3(0.04, 0.17, 0.3), 1.0 - exp(-depth * 0.35));
      float fres = 0.04 + 0.96 * pow(1.0 - max(-rd.y, 0.0), 5.0);
      float rip = (noise2(wp.xz * 1.6 + uTime * 0.7) - 0.5) * 0.1;
      col = mix(below, skyCol(reflect(skyDir, vec3(0.0, 1.0, 0.0)), eye), clamp(fres + rip, 0.0, 1.0));
      col += uSunCol * pow(max(dot(rr, uSunDir), 0.0), 140.0) * 2.0;
      skyMask = 0.0;
    }
  }
  // Stored at half brightness so lights can go past white for the bloom pass.
  outColor = vec4(col * 0.5, skyMask);
}`;

const POST = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uRes, uSun;
uniform float uRays, uTime, uSoft, uVignette;
uniform vec3 uSunCol;
out vec4 outColor;

vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 px = 1.0 / uRes;
  // Live mode renders at low resolution, so a gentle blur takes the stair-step edges off.
  // The painted-once image is full resolution and stays sharp.
  vec3 sharp = texture(uScene, uv).rgb * 2.0;
  vec3 soft = (texture(uScene, uv).rgb * 4.0
    + texture(uScene, uv + vec2(px.x, 0.0)).rgb + texture(uScene, uv - vec2(px.x, 0.0)).rgb
    + texture(uScene, uv + vec2(0.0, px.y)).rgb + texture(uScene, uv - vec2(0.0, px.y)).rgb) * 0.25;
  vec3 col = mix(sharp, soft, uSoft);

  // Bloom: whatever is brighter than white leaks into its neighbours.
  vec3 bloom = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    vec2 d = vec2(cos(float(i) * 0.5236), sin(float(i) * 0.5236));
    bloom += max(texture(uScene, uv + d * px * 3.0).rgb * 2.0 - 0.9, 0.0);
    bloom += max(texture(uScene, uv + d * px * 8.0).rgb * 2.0 - 0.9, 0.0) * 0.6;
  }
  col += bloom * 0.07;

  // Light shafts: walk toward the sun, gathering open sky along the way.
  if (uRays > 0.01) {
    vec2 dir = (uSun - uv) / 28.0;
    vec2 p = uv;
    float w = 1.0, acc = 0.0;
    for (int i = 0; i < 28; i++) { p += dir; acc += texture(uScene, p).a * w; w *= 0.95; }
    col += uSunCol * acc * 0.012 * uRays;
  }

  col = aces(col * 1.05);
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, 1.15);
  vec2 q = uv - 0.5;
  col *= 1.0 - dot(q, q) * 0.55 * uVignette;
  outColor = vec4(col, 1.0);
}`;

type Vec3 = [number, number, number];

interface Light {
  sun: Vec3;
  color: Vec3;
  zenith: Vec3;
  horizon: Vec3;
  night: number;
}

const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const scaled = (v: Vec3, s: number): Vec3 => [v[0] * s, v[1] * s, v[2] * s];

// Sky and sun for each time of day, matching the painted sky's phases.
const PHASES: Record<string, Light> = {
  day: { sun: norm([0.45, 0.75, 0.5]), color: scaled([1, 0.95, 0.85], 2.6), zenith: [0.14, 0.36, 0.86], horizon: [0.6, 0.77, 0.95], night: 0 },
  dawn: { sun: norm([0.8, 0.16, 0.45]), color: scaled([1, 0.62, 0.36], 2.3), zenith: [0.18, 0.2, 0.45], horizon: [1, 0.62, 0.45], night: 0 },
  // The dusk sun sits low in front of the camera, so the scene is backlit and the light shafts show.
  dusk: { sun: norm([-0.45, 0.12, -0.85]), color: scaled([1, 0.5, 0.28], 2.2), zenith: [0.1, 0.08, 0.28], horizon: [0.95, 0.46, 0.36], night: 0.3 },
  night: { sun: norm([-0.4, 0.6, 0.5]), color: scaled([0.45, 0.55, 0.9], 0.7), zenith: [0.01, 0.015, 0.04], horizon: [0.06, 0.08, 0.16], night: 1 },
};

// Where the live camera sits for each section, top to bottom, in blocks.
const SHOTS = [
  { x: 0, y: 34, pitch: -0.05 },
  { x: 4, y: 17, pitch: -0.2 },
  { x: 9, y: 7, pitch: -0.14 },
  { x: 12, y: -18, pitch: 0 },
  { x: 16, y: -42, pitch: 0 },
  { x: 20, y: -70, pitch: 0 },
  { x: 24, y: -96, pitch: 0.05 },
];
const CAM_Z = 24;
const FOV = Math.tan((58 * Math.PI) / 360);

// The painted-once image is a tilted diorama view, looking down at about 18 degrees.
const PITCH = -0.32;
const ORTHO_FWD: Vec3 = [0, Math.sin(PITCH), -Math.cos(PITCH)];
const ORTHO_UP: Vec3 = [0, Math.cos(PITCH), Math.sin(PITCH)];
const ORTHO_RIGHT: Vec3 = [1, 0, 0];
// It runs from above the mountain top to below the lava, measured in blocks up the tilted view.
const V_TOP = 82;
const V_BOTTOM = -110;
// Which height in the image sits in the middle of the screen for each section.
const FOCUS = [50, 30, 10, -22, -42, -67, -95];
const CENTRE_X = 10; // world x at the middle of the screen
const PIXEL_BUDGET = 9_000_000; // the most pixels the image may have, to keep memory sane on phones
const CHUNK = 2048; // rows per canvas in the stack
const TILE = 64; // rows painted at a time
const MARGIN = 12; // extra rows around each tile, so the bloom has neighbours to read
const FRAME_BUDGET = 10; // milliseconds of painting per frame, so the page never freezes
const BAKE_TIME = 2.0; // the moment the lava and lantern are frozen at
// Painted images are saved in the browser for instant return visits. Bump this whenever the
// shader or the view changes, so everyone repaints instead of seeing the old image.
const WORLD_VERSION = 1;

export type Mode = 'baked' | 'live';

export interface World {
  /** Starts the world in a mode. Returns false if this device can't run it. */
  start(mode: Mode): boolean;
  stop(): void;
}

interface Bake {
  cssWidth: number;
  width: number;
  rows: number;
  blocks: number;
  bpp: number;
  phase: string;
  holder: HTMLElement;
  chunks: CanvasRenderingContext2D[];
  pending: Set<number>;
}

export function initWorld(canvas: HTMLCanvasElement, strip: HTMLElement, onSlow: () => void): World {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let gl: WebGL2RenderingContext | null = null;
  let failed = false;
  let scene: WebGLProgram;
  let post: WebGLProgram;
  let fbo: WebGLFramebuffer;
  let tex: WebGLTexture;
  const loc: Record<string, WebGLUniformLocation | null> = {};
  let mode: Mode | null = null;

  // ---------------------------------------------------------------- shared GPU setup

  function compile(type: number, source: string): WebGLShader | null {
    const shader = gl!.createShader(type)!;
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    if (gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) return shader;
    console.warn('World shader failed to compile', gl!.getShaderInfoLog(shader));
    return null;
  }

  function program(fragment: string): WebGLProgram | null {
    const vs = compile(gl!.VERTEX_SHADER, VERTEX);
    const fs = compile(gl!.FRAGMENT_SHADER, fragment);
    if (!vs || !fs) return null;
    const p = gl!.createProgram()!;
    gl!.attachShader(p, vs);
    gl!.attachShader(p, fs);
    gl!.linkProgram(p);
    if (gl!.getProgramParameter(p, gl!.LINK_STATUS)) return p;
    console.warn('World shader failed to link', gl!.getProgramInfoLog(p));
    return null;
  }

  function setup(): boolean {
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    const s = program(SCENE);
    const p = program(POST);
    if (!s || !p) return false;
    scene = s;
    post = p;
    for (const name of ['uRes', 'uCam', 'uFwd', 'uRight', 'uUp', 'uFov', 'uTime', 'uNight', 'uOrtho', 'uBpp', 'uSkyK', 'uSunDir', 'uSunCol', 'uZenith', 'uHorizon']) {
      loc[`s.${name}`] = gl.getUniformLocation(scene, name);
    }
    for (const name of ['uScene', 'uRes', 'uSun', 'uRays', 'uTime', 'uSunCol', 'uSoft', 'uVignette']) {
      loc[`p.${name}`] = gl.getUniformLocation(post, name);
    }
    tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fbo = gl.createFramebuffer()!;
    gl.bindVertexArray(gl.createVertexArray());
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      failed = true;
      stop();
      onSlow();
    });
    return true;
  }

  /** Sizes the drawing canvas and the offscreen texture the scene pass draws into. */
  function target(w: number, h: number) {
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, w, h, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, tex, 0);
  }

  function setLight(l: Light) {
    gl!.uniform1f(loc['s.uNight'], l.night);
    gl!.uniform3fv(loc['s.uSunDir'], l.sun);
    gl!.uniform3fv(loc['s.uSunCol'], l.color);
    gl!.uniform3fv(loc['s.uZenith'], l.zenith);
    gl!.uniform3fv(loc['s.uHorizon'], l.horizon);
  }

  /** The finishing pass: bloom, light shafts, tone mapping and colour. */
  function finish(w: number, h: number, l: Light, rays: number, sun: [number, number], soft: number, time: number) {
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, w, h);
    gl!.useProgram(post);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.uniform1i(loc['p.uScene'], 0);
    gl!.uniform2f(loc['p.uRes'], w, h);
    gl!.uniform2f(loc['p.uSun'], sun[0], sun[1]);
    gl!.uniform1f(loc['p.uRays'], rays);
    gl!.uniform1f(loc['p.uTime'], time);
    gl!.uniform3fv(loc['p.uSunCol'], l.color);
    gl!.uniform1f(loc['p.uSoft'], soft);
    gl!.uniform1f(loc['p.uVignette'], soft);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  // Section positions on the page, for turning the scroll position into a spot in the world.
  let tops: number[] = [];
  let pageEnd = 1;
  function measure() {
    tops = [...document.querySelectorAll<HTMLElement>('[data-sec]')].map((s) => s.getBoundingClientRect().top + scrollY);
    pageEnd = root.scrollHeight;
  }

  /** Which section the middle of the screen is in, and how far through it. */
  function progress() {
    const probe = scrollY + root.clientHeight / 2;
    let index = 0;
    for (let i = 0; i < tops.length; i++) if (probe >= tops[i]) index = i;
    const end = tops[index + 1] ?? pageEnd;
    return { index, through: Math.max(0, Math.min(1, (probe - tops[index]) / Math.max(1, end - tops[index]))) };
  }

  // ---------------------------------------------------------------- painted once, then scrolled

  let bake: Bake | null = null;
  let shown: Bake | null = null;
  let bakeRaf = 0;
  let placeQueued = false;
  let lastScroll = 0;

  function plan() {
    const cssWidth = root.clientWidth;
    const blocks = Math.min(72, Math.max(36, cssWidth / 10));
    let width = Math.round(cssWidth * Math.min(devicePixelRatio || 1, 2));
    let rows = Math.ceil(((V_TOP - V_BOTTOM) * width) / blocks);
    if (width * rows > PIXEL_BUDGET) {
      const f = Math.sqrt(PIXEL_BUDGET / (width * rows));
      width = Math.round(width * f);
      rows = Math.ceil(((V_TOP - V_BOTTOM) * width) / blocks);
    }
    const holder = document.createElement('div');
    holder.className = 'strip-image';
    const chunks: CanvasRenderingContext2D[] = [];
    for (let y = 0; y < rows; y += CHUNK) {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = Math.min(CHUNK, rows - y);
      holder.append(c);
      chunks.push(c.getContext('2d')!);
    }
    const pending = new Set<number>();
    for (let r = 0; r < rows; r += TILE) pending.add(r);
    bake = { cssWidth, width, rows, blocks, bpp: blocks / width, phase: root.dataset.phase ?? 'dusk', holder, chunks, pending };
    target(width, TILE + 2 * MARGIN);
    const b = bake;
    // A returning visitor gets the image they already painted, instantly.
    void restore(b).then((ok) => {
      if (bake !== b) return;
      if (ok) complete(b, false);
      else if (!bakeRaf) bakeRaf = requestAnimationFrame(bakeStep);
    });
  }

  const cacheKey = (b: Bake) => `/__world/v${WORLD_VERSION}/${b.phase}/${b.width}x${b.rows}`;

  async function restore(b: Bake): Promise<boolean> {
    if (!('caches' in window)) return false;
    try {
      const cache = await caches.open('world');
      const parts = await Promise.all(b.chunks.map((_, i) => cache.match(`${cacheKey(b)}/${i}`)));
      if (parts.some((p) => !p)) return false;
      const images = await Promise.all(parts.map(async (p) => createImageBitmap(await p!.blob())));
      if (bake !== b) return false;
      images.forEach((image, i) => b.chunks[i].drawImage(image, 0, 0));
      return true;
    } catch {
      return false;
    }
  }

  /** Keeps just this one image, replacing any saved for another screen size or time of day. */
  async function save(b: Bake) {
    if (!('caches' in window)) return;
    try {
      const cache = await caches.open('world');
      for (const old of await cache.keys()) if (!old.url.includes(cacheKey(b))) await cache.delete(old);
      await Promise.all(
        b.chunks.map(
          (ctx, i) =>
            new Promise<void>((resolve) =>
              ctx.canvas.toBlob(
                async (blob) => {
                  if (blob) await cache.put(`${cacheKey(b)}/${i}`, new Response(blob, { headers: { 'Content-Type': blob.type } }));
                  resolve();
                },
                'image/webp',
                0.9,
              ),
            ),
        ),
      );
    } catch {
      // saving is a bonus; the page works without it
    }
  }

  /** Swaps a finished image in, and saves it if it was freshly painted. */
  function complete(b: Bake, fresh: boolean) {
    strip.replaceChildren(b.holder);
    shown = b;
    bake = null;
    root.classList.add('world-on', 'world-baked');
    place();
    if (fresh) void save(b);
  }

  /** The image row at the middle of the screen, so painting starts with what's visible. */
  function centreRow(b: Bake) {
    const { index, through } = progress();
    const focus = FOCUS[index] + ((FOCUS[index + 1] ?? FOCUS[index]) - FOCUS[index]) * through;
    return ((V_TOP - focus) / b.bpp) | 0;
  }

  function paintTile(b: Bake, r0: number) {
    const g = gl!;
    const h = TILE + 2 * MARGIN;
    const vc = V_TOP - (r0 + TILE / 2) * b.bpp;
    // Looking down at the diorama, a sun behind the scene would leave everything facing us in shadow,
    // so the painted image is lit from the front, low and to the side.
    const phase = PHASES[b.phase] ?? PHASES.dusk;
    const l: Light = { ...phase, sun: norm([phase.sun[0], Math.max(phase.sun[1], 0.28), Math.abs(phase.sun[2])]) };
    g.bindFramebuffer(g.FRAMEBUFFER, fbo);
    g.viewport(0, 0, b.width, h);
    g.useProgram(scene);
    g.uniform2f(loc['s.uRes'], b.width, h);
    g.uniform3f(loc['s.uCam'], CENTRE_X, ORTHO_UP[1] * vc, ORTHO_UP[2] * vc);
    g.uniform3fv(loc['s.uFwd'], ORTHO_FWD);
    g.uniform3fv(loc['s.uRight'], ORTHO_RIGHT);
    g.uniform3fv(loc['s.uUp'], ORTHO_UP);
    g.uniform1f(loc['s.uOrtho'], 1);
    g.uniform1f(loc['s.uBpp'], b.bpp);
    g.uniform1f(loc['s.uSkyK'], 2.2 / b.blocks);
    g.uniform1f(loc['s.uTime'], BAKE_TIME);
    setLight(l);
    g.drawArrays(g.TRIANGLES, 0, 3);
    finish(b.width, h, l, 0, [0.5, 0.5], 0, BAKE_TIME);
    // Copy the tile, minus its margins, into its place in the stack.
    const rows = Math.min(TILE, b.rows - r0);
    b.chunks[(r0 / CHUNK) | 0].drawImage(canvas, 0, MARGIN, b.width, rows, 0, r0 % CHUNK, b.width, rows);
  }

  function bakeStep() {
    bakeRaf = 0;
    const b = bake;
    if (!b || mode !== 'baked') return;
    // Painting pauses while the visitor scrolls, so scrolling always has the frame to itself.
    if (performance.now() - lastScroll < 160) {
      bakeRaf = requestAnimationFrame(bakeStep);
      return;
    }
    const start = performance.now();
    const centre = centreRow(b);
    while (b.pending.size && performance.now() - start < FRAME_BUDGET) {
      let next = -1;
      let best = Infinity;
      for (const r of b.pending) {
        const d = Math.abs(r + TILE / 2 - centre);
        if (d < best) {
          best = d;
          next = r;
        }
      }
      b.pending.delete(next);
      const t = performance.now();
      paintTile(b, next);
      // A single tile taking this long means the GPU can't manage it: use the painted scenery.
      if (performance.now() - t > 400) {
        stop();
        failed = true;
        onSlow();
        return;
      }
    }
    if (b.pending.size) {
      bakeRaf = requestAnimationFrame(bakeStep);
      return;
    }
    complete(b, true);
  }

  /** Slides the image so the right part of the world sits behind the section on screen. */
  function place() {
    placeQueued = false;
    const b = shown;
    if (!b) return;
    const view = root.clientHeight;
    const cssPerBlock = b.cssWidth / b.blocks;
    const height = (b.rows / b.width) * b.cssWidth;
    const { index, through } = progress();
    const focus = FOCUS[index] + ((FOCUS[index + 1] ?? FOCUS[index]) - FOCUS[index]) * through;
    const y = Math.min(0, Math.max(view - height, view / 2 - (V_TOP - focus) * cssPerBlock));
    strip.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
  }

  function queuePlace() {
    if (placeQueued || !shown) return;
    placeQueued = true;
    requestAnimationFrame(place);
  }

  function rebake() {
    if (mode !== 'baked') return;
    cancelAnimationFrame(bakeRaf);
    bakeRaf = 0;
    plan();
  }

  addEventListener(
    'scroll',
    () => {
      lastScroll = performance.now();
      queuePlace();
    },
    { passive: true },
  );
  // Phone address bars change the height all the time; only a real width change needs a new image.
  let resizeTimer = 0;
  addEventListener('resize', () => {
    measure();
    if (mode === 'live') resizeLive();
    if (mode !== 'baked') return;
    queuePlace();
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (shown && Math.abs(root.clientWidth - shown.cssWidth) > 30) rebake();
    }, 300);
  });
  // A new time of day means a new image.
  new MutationObserver(() => {
    if (mode === 'baked' && (bake ?? shown)?.phase !== root.dataset.phase) rebake();
  }).observe(root, { attributes: true, attributeFilter: ['data-phase'] });
  new ResizeObserver(() => {
    measure();
    queuePlace();
  }).observe(document.body);

  // ---------------------------------------------------------------- live (Ultra)

  let raf = 0;
  let last = 0;
  const born = performance.now();
  let scale = innerWidth < 700 ? 0.36 : 0.45;
  const MIN_SCALE = 0.26;
  const MAX_SCALE = 0.55;
  let width = 1;
  let height = 1;
  let frames = 0;
  let spent = 0;
  let warmup = 20;
  const light: Light = { ...PHASES.dusk, sun: [...PHASES.dusk.sun], color: [...PHASES.dusk.color], zenith: [...PHASES.dusk.zenith], horizon: [...PHASES.dusk.horizon] };
  const cam = { x: 0, y: 34, pitch: -0.05, yaw: 0 };
  const mouse = { x: 0.5, y: 0.5 };

  function resizeLive() {
    width = Math.max(1, Math.round(canvas.clientWidth * scale));
    height = Math.max(1, Math.round(canvas.clientHeight * scale));
    target(width, height);
  }

  function shot() {
    const { index, through } = progress();
    const a = SHOTS[Math.min(index, SHOTS.length - 1)];
    const b = SHOTS[Math.min(index + 1, SHOTS.length - 1)];
    // Hold on each section for a moment, then glide to the next.
    const k = Math.max(0, Math.min(1, (through - 0.35) / 0.65));
    const e = k * k * (3 - 2 * k);
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, pitch: a.pitch + (b.pitch - a.pitch) * e };
  }

  function ease(from: Vec3, to: Vec3, k: number) {
    for (let i = 0; i < 3; i++) from[i] += (to[i] - from[i]) * k;
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!gl) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    // Keep it smooth: lower the resolution when frames run long, raise it when there's room.
    if (warmup > 0) warmup--;
    else {
      frames++;
      spent += dt;
      if (frames === 40) {
        const avg = (spent / frames) * 1000;
        frames = 0;
        spent = 0;
        if (avg > 26) {
          if (scale <= MIN_SCALE + 0.001) {
            if (avg > 45) {
              stop();
              onSlow();
              return;
            }
          } else {
            scale = Math.max(MIN_SCALE, scale * 0.85);
            resizeLive();
          }
        } else if (avg < 17.5 && scale < MAX_SCALE) {
          scale = Math.min(MAX_SCALE, scale * 1.06);
          resizeLive();
        }
      }
    }

    const goalLight = PHASES[root.dataset.phase ?? 'dusk'] ?? PHASES.dusk;
    const k = 1 - Math.exp(-dt * 3);
    ease(light.sun, goalLight.sun, k);
    light.sun = norm(light.sun);
    ease(light.color, goalLight.color, k);
    ease(light.zenith, goalLight.zenith, k);
    ease(light.horizon, goalLight.horizon, k);
    light.night += (goalLight.night - light.night) * k;

    const goal = shot();
    const c = 1 - Math.exp(-dt * 12);
    cam.x += (goal.x - cam.x) * c;
    cam.y += (goal.y - cam.y) * c;
    cam.pitch += (goal.pitch + (0.5 - mouse.y) * 0.04 - cam.pitch) * c;
    cam.yaw += ((mouse.x - 0.5) * 0.08 - cam.yaw) * c;

    const fwd = norm([Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch)]);
    const right = norm([-fwd[2], 0, fwd[0]]);
    const up: Vec3 = [
      right[1] * fwd[2] - right[2] * fwd[1],
      right[2] * fwd[0] - right[0] * fwd[2],
      right[0] * fwd[1] - right[1] * fwd[0],
    ];
    const time = reduced.matches || root.dataset.motion === 'off' ? 0 : (now - born) / 1000;

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, width, height);
    gl.useProgram(scene);
    gl.uniform2f(loc['s.uRes'], width, height);
    gl.uniform3f(loc['s.uCam'], cam.x, cam.y, CAM_Z);
    gl.uniform3fv(loc['s.uFwd'], fwd);
    gl.uniform3fv(loc['s.uRight'], right);
    gl.uniform3fv(loc['s.uUp'], up);
    gl.uniform1f(loc['s.uFov'], FOV);
    gl.uniform1f(loc['s.uOrtho'], 0);
    gl.uniform1f(loc['s.uTime'], time);
    setLight(light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Where the sun lands on screen, for the light shafts.
    const sx = light.sun[0] * right[0] + light.sun[1] * right[1] + light.sun[2] * right[2];
    const sy = light.sun[0] * up[0] + light.sun[1] * up[1] + light.sun[2] * up[2];
    const sz = light.sun[0] * fwd[0] + light.sun[1] * fwd[1] + light.sun[2] * fwd[2];
    let rays = 0;
    let su = 0.5;
    let sv = 0.5;
    if (sz > 0.05) {
      su = 0.5 + ((sx / (sz * FOV)) * height) / (2 * width);
      sv = 0.5 + sy / (sz * FOV) / 2;
      const under = Math.max(0, Math.min(1, (6 - cam.y) / 22));
      const onScreen = Math.max(Math.abs(su - 0.5), Math.abs(sv - 0.5));
      rays = (1 - under) * (1 - Math.max(0, Math.min(1, (onScreen - 0.6) / 0.5))) * Math.max(0, Math.min(1, light.sun[1] * 6));
    }
    finish(width, height, light, rays, [su, sv], 1, time);
  }

  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      mouse.x = event.clientX / innerWidth;
      mouse.y = event.clientY / innerHeight;
    },
    { passive: true },
  );

  // ---------------------------------------------------------------- switching

  function start(next: Mode): boolean {
    if (failed) return false;
    if (!gl && !setup()) {
      failed = true;
      return false;
    }
    if (mode === next) return true;
    stop();
    mode = next;
    measure();
    if (next === 'live') {
      root.classList.add('world-on', 'world-live');
      resizeLive();
      const s = shot();
      cam.x = s.x;
      cam.y = s.y;
      cam.pitch = s.pitch;
      warmup = 20;
      frames = 0;
      spent = 0;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else {
      // The painted scenery stays up until the image is ready, then the image takes over.
      plan();
    }
    return true;
  }

  function stop() {
    cancelAnimationFrame(raf);
    cancelAnimationFrame(bakeRaf);
    raf = 0;
    bakeRaf = 0;
    mode = null;
    bake = null;
    shown = null;
    strip.replaceChildren();
    root.classList.remove('world-on', 'world-baked', 'world-live');
  }

  return { start, stop };
}
