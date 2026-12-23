// WebGL2 vertex & fragment shaders for Aurora Crystal Wonderland (800k+ particles).
const qvert = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
  uv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(uv * 2. - 1., 0., 1.);
}`;

const pvert = `#version 300 es
precision highp float;
layout(location=0) in vec4 point;
layout(location=1) in vec4 pigment;
layout(location=2) in vec4 seed;
uniform vec2 viewport;
uniform vec4 clockwork; // time in radians, azimuth, downward tilt, phase of the wish
uniform float zoom;
uniform float visit;
uniform float encore;
uniform vec4 skeleton[48];
out vec3 light;
out vec3 extra;
flat out int kind;

const float pi = 3.14159265, tau = 6.28318531;
float sq(float v){ return v * v; }
float wave(float v){ return .5 + .5 * sin(v); }
mat2 roll(float a){ float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
float skyPath(float x, float hw){ float n = x / hw; return -1.48 + 1.62 * n - .36 * cos(pi * n); }
float segment(vec2 p, vec2 a, vec2 b){
  vec2 pa = p - a, ba = b - a;
  float denom = max(1e-5, dot(ba, ba));
  return length(pa - ba * clamp(dot(pa, ba) / denom, 0., 1.));
}

void main() {
  int k = int(pigment.a + (pigment.a >= 0. ? .5 : -.5));
  kind = k;
  vec3 pos = point.xyz, col = pigment.rgb;
  float size = point.w, a = seed.x, b = seed.y, c = seed.z, d = seed.w, t = clockwork.x;
  float elev = clockwork.z, spin = clockwork.y;
  float unit = min(viewport.y / 10.48, viewport.x / 7.15);
  float f = zoom * unit;
  float pixel = f / 115., un = t / tau;
  float flutter = wave(t * (6. + floor(18. * b)) + a * 62.83);
  float flash = pow(wave(t * (11. + floor(12. * a)) + b * 62.83), 15.);
  float burst = clockwork.w;
  float open = smoothstep(.017 + .11 * a, .315 + .096 * b, burst) *
               (1. - smoothstep(.59 + .106 * b, .868 + .131 * a, burst));
  float magic = sin(pi * open);
  float nearSide = 1., glint = 0.;
  vec2 ndc = vec2(0.);
  bool screen = (k == -5 || k == -4 || k >= 11);
  float unveil = max(encore, smoothstep(.10, 1.94, visit));
  float world = 1. - .163 * unveil;
  float lift = .245 + .78 * unveil;
  float hw = .5 * viewport.x / unit;
  vec4 hub = skeleton[46], pair = skeleton[47];
  float phoenixX = hub.w, team = hub.z;
  bool flying = visit >= 0. && visit < 9.6;

  // --- k == -5: Deep sky stars, Milky Way band & aspect-correct ice crescent moon ---
  if (k == -5) {
    if (c > .5) {
      // Crescent moon placed gracefully in upper-right sky on both 16:9 & 9:16
      float aspect = viewport.x / max(1., viewport.y);
      vec2 moonCenter = vec2(aspect < .85 ? .58 : .68, aspect < .85 ? .76 : .72);
      float moonScale = aspect < .85 ? 1.15 : 1.05;
      vec2 off = pos.xy * moonScale;
      ndc = moonCenter + vec2(off.x / max(.55, aspect), off.y);
      col *= .72 + .24 * flutter + .35 * flash * d;
      if (d > .5 && a > .982) { glint = 1.; size *= 5.2; col *= 1.35; }
    } else {
      ndc = pos.xy * 2. - 1.;
      ndc.x += .006 * pos.z * sin(t + 3. * b);
      col *= .26 + .54 * flutter + flash * .62;
      col *= 1. - smoothstep(.48, .84, -ndc.y);
      if (c < .05 && b > .962) { size *= 6.2; glint = 1.; col *= 1.65; }
    }
  }

  // --- k == -4: Floating 3-curtain aurora dust filaments ---
  if (k == -4) {
    float band = pos.z;
    float u = pos.x;
    float v = pos.y;
    float sway = .10 * sin(u * 3.2 + t * 2.0 + band * 1.9) + .055 * cos(u * 6.4 - t * 3.0 + band);
    float baseH = .14 + band * .11 + sway;
    float height = (.36 + .16 * sin(u * 2.4 - t + band * 2.1)) * (1. + .35 * magic);
    ndc.x = u + .04 * sin(v * 5. + t * 2. + band * 2.3) + .02 * (a - .5);
    ndc.y = baseH + v * height + .03 * sin(t * 2. + u * 5. + a * 6.28);
    float ribbonFade = smoothstep(-1.05, -.65, ndc.x) * (1. - smoothstep(.65, 1.05, ndc.x));
    col *= ribbonFade * (.48 + .42 * flutter + .45 * flash) * (1. + .55 * magic);
    size *= 1. + .28 * magic;
  }

  // --- k == -3: Distant 3D alpine peaks, crystal castle & 8 distant pines ---
  if (k == -3) {
    // Bounded periodic parallax sway: seamless 24s loop & keeps castle/chapel framed inside 9:16 portrait
    pos.xz = roll(-0.10 * sin(spin)) * pos.xz;
    float isWindow = step(.52, c);
    float shimmer = isWindow > .5
      ? (.85 + .35 * flutter + .65 * flash)
      : (.55 + .35 * flutter + .38 * flash);
    // Depth fog attenuation so distant panorama frames the tree richly without competing
    float depthAtten = mix(.56, .95, smoothstep(-13., -7., pos.z));
    col *= shimmer * (isWindow > .5 ? 1.22 : depthAtten * .86);
    if (c > .75) { glint = 1.; size *= 2.6; }
  }

  // --- k == -2: Polar snowfield & lake shore crystals ---
  if (k == -2) {
    pos.y += .032 * sin(pos.x * 2. + pos.z * 7. + t * 3.);
    col *= 1.12 * (.46 + flutter * .55 + flash * .85) * (.72 + .28 * sin(2. * pos.x + 4. * pos.z - t * 2.));
    if (b > .975) { col *= 1.75; size *= 1.55; }
    if (b > .993) { size *= 4.4; glint = 1.; }
  }

  // --- k == -1: Dual-layer counter-rotating star-orbit magic ring ---
  if (k == -1) {
    float dir = d < .5 ? 1. : -1.25;
    if (a > .988) { glint = 1.; size *= 5.6; col *= .58; }
    pos.xz = roll(t * dir) * pos.xz;
    pos.y += .055 * sin(c * 4. + t * 2. + d * 6.);
    col *= (.96 + .75 * flutter + 1.1 * flash) * (.78 + .22 * cos(c * 6. + t * 2.));
    size *= 1.1;
  }

  // --- k == 2, 6: Dual counter-winding aurora starlight ribbons ---
  if (k == 2 || k == 6) {
    float u = pos.x;
    bool second = d >= 4.;
    float turns = second ? -3.25 : 3.92;
    float phaseOff = second ? 2.45 : .37;
    float angle = turns * tau * u + phaseOff + (second ? -spin : spin);
    float radius = (second ? .24 : .20) + (second ? 3.04 : 2.94) * pow(1. - u, 1.02);
    float arch = sin(3. * angle + t * (second ? -2. : 2.) + u * 8.);
    float riff = .040 * sin(31. * u + t * 3. + d * 1.72) + .025 * cos(u * 57. - t * 4. + d);
    float y = -3.28 + 6.62 * u + pos.y + riff + .055 * arch;
    radius += pos.z + .072 * cos(43. * u - t * 2. + d * 1.49) + .056 * sin(t * 3. + u * 18.);
    pos = vec3(sin(angle) * radius, y, cos(angle) * radius);
    nearSide = smoothstep(-.38, .34, cos(angle));
    float chaser = fract(u - (second ? -2. : 3.) * un);
    float rush = exp(-sq((chaser - .86) / .048));
    col *= (.68 + .48 * flutter + flash * .52 + rush * 1.02) * mix(.06, 1., nearSide) * (1. - .72 * smoothstep(.80, 1., u));
    col += (second ? vec3(.22, .14, .18) : vec3(.14, .22, .28)) * rush;
    size *= 1. + .36 * rush;
  }

  // --- k == 0, 1, 3, 4, 5: Trunk/core, 16-level crystal tree, 6 gift boxes, icicles, baubles, lamps ---
  if (k == 0 || k == 1 || k == 3 || k == 4 || k == 5) {
    pos.xz = roll(-spin) * pos.xz;
    float r = .19 + 2.78 * clamp((3.34 - pos.y) / 6.56, 0., 1.);
    float under = clamp(length(pos.xz) / r, 0., 1.);
    if (k != 3 || d < .5) {
      // Gentle polar breeze sway on tree & hanging icicles (gift boxes stay planted on ground)
      pos.x += .024 * sin(pos.y * 1.6 + t * 2. + pos.z) * under;
      pos.y += .034 * cos(t * 3. + pos.x * 1.65 + pos.z) * under;
    }
    float face = pos.z / (.055 + length(pos.xz));
    nearSide = smoothstep(-.20, .72, face);
    if (k == 1) {
      float moving = wave(3.7 * pos.y - 4. * t + pos.x + pos.z * 1.5);
      col *= mix(.14, 1., nearSide) * (.44 + .56 * under) * (.38 + flutter * .34 + .72 * flash + .32 * moving);
      col *= (.64 + .24 * c) * (.62 + .78 * smoothstep(-2.85, 1.7, pos.y));
      // Diamond dispersion micro-spark boost
      if (a > .994) { size *= 1.85; col += vec3(.34, .42, .48) * flash; }
    }
    if (k == 0) {
      col *= d > .5
        ? (.18 + .28 * wave(pos.y * 2.4 - t * 3.)) * (.55 + .45 * nearSide)
        : (.05 + .65 * (1. - smoothstep(-3.68, -2.9, pos.y)));
    }
    if (k == 3) {
      if (d > .5) {
        // 6 rotating 3D luminous crystal gift boxes
        float boxFace = smoothstep(-.55, .65, face);
        col *= mix(.36, 1.05, boxFace) * (.65 + .32 * flutter + .55 * flash);
        if (a > .992) { glint = 1.; size *= 3.8; }
      } else {
        // Hanging icicle tassels & bauble clasps
        nearSide = smoothstep(-.16, .28, face);
        col *= nearSide * (.72 + .35 * flutter + .55 * flash);
        if (nearSide < .02) size = 0.;
      }
    }
    if (k == 4) {
      nearSide = smoothstep(-.13, .23, face);
      col *= nearSide;
      if (nearSide < .02) size = 0.;
    }
    if (k == 5) {
      col *= mix(.08, 1., nearSide) * (.42 + .42 * flutter + 1.38 * flash);
      size *= 1. + flash * .52;
    }
  }

  // --- k == 8: Topper radiating stardust ---
  if (k == 8) {
    float angle = pos.z + 2. * t, rad = fract(2. * un + c);
    pos = vec3(cos(angle), sin(angle), a - .5) * rad * rad * 1.12;
    pos.y += 3.74 + .24 * rad;
    col *= (1. - rad) * (.42 + flutter + flash) * .88;
  }

  // --- k == 7, 9: Dual counter-rotating 6-pointed diamond crystal star topper ---
  if (k == 7 || k == 9) {
    pos.y -= 3.74;
    if (k == 7 && d > .85) {
      // Tilted mini orbital star ring
      pos.xz = roll(t * 2.2) * pos.xz;
      pos.xy = roll(.18 * sin(t * 2.)) * pos.xy;
    } else if (k == 7 && d > .5) {
      // Inner counter-rotating champagne core star
      pos.xy = roll(-.45 * sin(t * 2.) - t * .5) * pos.xy;
      pos.xz = roll(-.38 * sin(t * 2.)) * pos.xz;
    } else {
      pos.xy = roll(.035 * sin(t * 3.)) * pos.xy;
      pos.xz = roll(.36 * sin(t * 2.)) * pos.xz;
    }
    pos *= 1. + .028 * sin(5. * t);
    pos.y += 3.74;
    if (k == 7) col *= .78 + .38 * flutter + .58 * flash;
    else {
      col *= (.78 + flash * .76 + flutter * .24) * (1. - open);
      size *= 1. + .22 * sin(t * 4.) + .36 * flash + 1.5 * magic;
      glint = 1.;
    }
  }

  if (k == 5 || k == 6) {
    glint = b > .76 ? .84 : 0.;
    size *= 5.6;
  }

  // --- WISH MORPH (k in [0..9], burst > 0): Intricate 3D 6-Petal Dendritic Crystal Snowflake ---
  if (k >= 0 && k <= 9 && burst > 0.) {
    float rnd = fract(113.31 * a + 52.98 * b);
    float v = fract(276.43 * a + 843.29 * b);
    float w = fract(491.17 * b + 193.73 * a);
    float arm = floor(a * 6.);
    float ang = arm * (pi / 3.) + pi * .5; // Vertical top/bottom primary tips
    vec2 dir = vec2(cos(ang), sin(ang));
    vec2 perp = vec2(-dir.y, dir.x);
    float side = w < .5 ? 1. : -1.;
    vec3 goal = vec3(0.);
    vec3 flakeCol = vec3(.65, .92, 1.);

    if (rnd < .25) {
      // 6 crisp primary crystal arms with tapered hexagonal spine
      float rArm = .25 + 2.70 * b;
      float halfW = (.095 * (1. - .58 * b) + .045 * exp(-sq((b - .96) / .05)));
      float lat = (v * 2. - 1.) * halfW;
      vec2 p2 = dir * rArm + perp * lat;
      float zRel = (.34 * (1. - .65 * b)) * (1. - abs(v * 2. - 1.)) * (w < .5 ? 1. : -1.);
      goal = vec3(p2, zRel);
      flakeCol = mix(vec3(.42, .90, 1.), vec3(.96, .99, 1.), .45 + .55 * b);
    } else if (rnd < .47) {
      // Tier-1 major 60-deg dendritic branches at r=0.86
      float bAng = ang + side * (pi / 3.);
      vec2 bDir = vec2(cos(bAng), sin(bAng));
      vec2 bPerp = vec2(-bDir.y, bDir.x);
      float len = 1.18 * b;
      float lat = (v * 2. - 1.) * .055 * (1. - .55 * b);
      vec2 p2 = dir * .86 + bDir * len + bPerp * lat;
      goal = vec3(p2, .20 * (1. - b) * (v * 2. - 1.));
      flakeCol = mix(vec3(.24, .82, 1.), vec3(.88, .96, 1.), b);
    } else if (rnd < .66) {
      // Tier-2 mid 60-deg branches at r=1.58
      float bAng = ang + side * (pi / 3.);
      vec2 bDir = vec2(cos(bAng), sin(bAng));
      vec2 bPerp = vec2(-bDir.y, bDir.x);
      float len = .92 * b;
      float lat = (v * 2. - 1.) * .048 * (1. - .5 * b);
      vec2 p2 = dir * 1.58 + bDir * len + bPerp * lat;
      goal = vec3(p2, .16 * (1. - b) * (v * 2. - 1.));
      flakeCol = mix(vec3(.52, .62, 1.), vec3(.94, .98, 1.), b);
    } else if (rnd < .78) {
      // Tier-3 outer tip crystal chevrons at r=2.24
      float bAng = ang + side * (pi / 3.);
      vec2 bDir = vec2(cos(bAng), sin(bAng));
      float len = .52 * b;
      vec2 p2 = dir * 2.24 + bDir * len + vec2(-bDir.y, bDir.x) * (v - .5) * .06;
      goal = vec3(p2, .12 * (v - .5));
      flakeCol = mix(vec3(.68, .88, 1.), vec3(1., .86, .62), b * b);
    } else if (rnd < .89) {
      // Central glowing hexagonal diamond plate & warm champagne-crystal rosette
      float hexA = a * tau;
      float sector = mod(hexA + pi / 6., pi / 3.) - pi / 6.;
      float hexR = .76 / max(.5, cos(sector));
      float fill = v < .48 ? .95 + .05 * b : sqrt(b) * .94;
      vec2 p2 = vec2(cos(hexA), sin(hexA)) * hexR * fill;
      goal = vec3(p2, .38 * (1. - fill * .7) * (w < .5 ? 1. : -1.));
      flakeCol = mix(vec3(1., .92, .72), vec3(.96, .99, 1.), .35 + .65 * fill) * 1.35;
    } else if (rnd < .94) {
      // Delicate circular gossamer stardust halo framing the 6 snowflake tips
      float ringA = a * tau;
      float rRing = 3.06 + (v - .5) * .16;
      goal = vec3(cos(ringA) * rRing, sin(ringA) * rRing, (w - .5) * .22);
      flakeCol = mix(vec3(.22, .90, .92), vec3(.72, .52, 1.), .5 + .5 * sin(ringA * 3.)) * .68;
    } else {
      // Surrounding diamond mist aura
      float auraA = a * tau;
      float auraR = 1.4 + 2.4 * b;
      goal = vec3(cos(auraA) * auraR, sin(auraA) * auraR, (v - .5) * 1.4);
      flakeCol = mix(vec3(.34, .82, 1.), vec3(1., .76, .88), w) * .52;
    }

    float pulse = 1. + .035 * pow(wave(t * 16.), 3.) + .018 * pow(wave(t * 32.), 5.);
    goal.xy = roll(.26 * t) * goal.xy;
    goal.xz = roll(.38 * sin(2.5 * t)) * goal.xz;
    goal *= pulse;
    goal.y += .22 + .09 * sin(t * 4.);

    flakeCol *= (.16 + pow(v, 2.5) * .36 + flash * .35);
    if (k == 5 || k == 6) flakeCol = mix(vec3(.55, .95, 1.), vec3(1., .88, .62), w) * (.58 + flash);
    if (k == 7) flakeCol = vec3(.95, .98, 1.) * .55;

    pos.xz = roll((1.3 + 1.6 * b) * open) * pos.xz;
    pos = mix(pos, goal, open);
    pos += magic * vec3(3.4 * (rnd - .5), 3.6 * (v - .5), 2.5 * (w - .5));
    col = mix(col, flakeCol, open);
    if (k == 1) col *= 1. + .08 * magic - .24 * open;
    if (k == 4 || k == 9) size *= 1. - open;
  }

  // --- k == 10: Rising dual-tone aurora fireflies ---
  if (k == 10) {
    float rad = pow(pos.z, 1.55), angle = 11. * pos.x + tau * a + t;
    float rise = fract(pos.y + un);
    float r = .42 + 2.95 * (1. - rise) + 2.65 * rad;
    pos = vec3(cos(angle) * r, -3.68 + rise * 8.15, sin(angle) * r);
    pos.x += .18 * sin(rise * 22. + b * 6.);
    pos.y += .055 * sin(angle * 6. + t * 5.);
    col *= (.12 + flutter * .48 + .82 * flash) * smoothstep(0., .085, rise) * (1. - smoothstep(.72, 1., rise));
  }

  // --- k == 11: Multi-depth falling snow & foreground bokeh flakes ---
  if (k == 11) {
    float depth = pos.z;
    float h = fract(pos.y - un * (1. + floor(depth * 2.)));
    ndc = vec2(pos.x * 2.12 - 1.06 + .05 * sin(t * 2. + a * 31.) + .06 * cos(h * 5. + t + b * 9.), h * 2.16 - 1.08);
    col *= (.34 + .52 * flutter) * (.26 + .66 * depth);
    if (depth > .90) col *= .36;
  }

  // --- k == 12: 5 staggered dual-color shooting stars ---
  if (k == 12) {
    float h = fract(un * 2. + pos.y * .203);
    float r = pos.x;
    float u = h * 6.8 - r * .34;
    float sideDir = mod(pos.y, 2.) == 1. ? -1. : 1.;
    ndc.x = (1.22 - 1.62 * u) * sideDir;
    ndc.y = 1.08 - .66 * u - pos.y * .11 + pos.z * .004;
    col *= smoothstep(0., .32, u) * (1. - smoothstep(.52, 1.05, u)) * sq(1. - r) * .48;
    size *= 1. - .58 * r;
    if (h > .22) size = 0.;
  }

  // --- Perspective projection for 3D world layers ---
  if (!screen) {
    pos.zy = roll(-elev) * pos.zy;
    float persp = 17.8 / max(2.5, 17.8 - pos.z);
    vec2 plane = pos.xy * persp * world * zoom + vec2(0., lift);
    ndc = 2. * plane * unit / viewport;
    pixel *= world;
    // Soft foreground occlusion mask behind the Aurora Ice Phoenix & wings/tail
    float gap = min(
      segment(plane, hub.xy, pair.xy),
      segment(plane, hub.xy, pair.zw)
    );
    float mask = flying ? 1. - smoothstep(.30 * team, 1.12 * team, gap) : 0.;
    col *= 1. - .82 * mask;
    if (k == 4) nearSide *= 1. - .82 * mask;
    if (k < 0 && k > -3) col *= 1. - .76 * unveil * (1. - smoothstep(-4.15, -2.85, plane.y));
    pixel *= persp;
    if (k == -2) col *= smoothstep(-9.5, -1.2, pos.z);
  }

  // --- k >= 13: Aurora Ice Phoenix, butterflies, stardust wake & signature ---
  if (k >= 13) {
    pixel = unit / 115.;
    if (k <= 15) {
      if (!flying) { gl_Position = vec4(4., 4., 0., 1.); gl_PointSize = 1.; return; }
      vec4 m = skeleton[int(point.z + .5)];
      vec2 local = point.xy;
      if (k == 15) local = vec2(-.18, -.04);
      vec2 plane = m.xy + mat2(m.z, m.w, -m.w, m.z) * local;
      if (k == 13) {
        col *= (.72 + .52 * flutter + .88 * flash);
        if (a > .994) { glint = 1.; size *= 8.6; col *= .88; }
      }
      if (k == 14) {
        glint = c < .5 ? 1. : -1.;
      }
      if (k == 15) {
        float u = fract(point.x + visit * (.72 + .42 * b));
        if (c < .5) {
          plane.x -= u * (.65 + a * 1.35);
          plane.y += -.26 * u + (.08 + .32 * b) * sin(pi * u) + u * point.y * .32;
          col *= sq(1. - u) * (.62 + .68 * flutter + flash);
        } else {
          plane.x = phoenixX - .65 * team - u * 7.6;
          plane.y = skyPath(plane.x, hw) - .24 * team + .18 * u * sin(7.4 * u + visit * 2.6) +
                    .10 * u * sin(14. * u - visit * 6.5 + b * 6.28) + point.y * (.07 + .46 * u);
          col *= 1.18 * sq(1. - u) * (.56 + .48 * flutter + flash) * (1. - smoothstep(8.6, 9.6, visit));
        }
        if (a > .988) { size *= 5.6; glint = 1.; }
      }
      ndc = 2. * plane * unit / viewport;
    } else {
      float lag = phoenixX - point.x;
      if (encore > .5 && lag < 0.) lag = -lag * 1.22;
      if (lag < .65 || visit < 0.) { gl_Position = vec4(4., 4., 0., 1.); gl_PointSize = 1.; return; }
      float settled = smoothstep(.70, 2.55, lag - (.44 * a));
      vec2 plane = point.xy + vec2(0., -3.96);
      float haze = 1. - settled;
      float v = fract(visit * .38 + a);
      if (k == 18) {
        plane.y += v * .72 - .18;
        plane.x += .26 * sin(7. * v + 6.3 * b);
        col *= sin(pi * v) * (.46 + .52 * flutter + flash);
      } else if (k == 17) {
        glint = 1.; col *= .86 + .28 * flutter + flash;
      } else {
        float shine = exp(-sq((point.x - 7. * sin(3. * t)) / .36));
        col *= (.70 + .28 * flutter + .62 * flash);
        col += vec3(1.0, .86, .52) * shine * .52;
        if (d > .997) { size *= 7.6; glint = 1.; }
      }
      vec2 drop = vec2(point.x + .5 * (a - .5), skyPath(point.x, hw) - .32 * team + .3 * (b - .5));
      float fall = settled * settled * (3. - 2. * settled);
      plane = mix(drop, plane, fall) + haze * vec2(.32 * sin(lag * 5. + b * 6.28), .22 * cos(lag * 6.3 + tau * a));
      col *= smoothstep(.65, 1.25, lag) * (.35 + .65 * settled);
      ndc = 2. * plane * unit / viewport;
    }
  }

  // Crisp yet plush crystal sizing across fine detail layers
  if (k == -3) size *= .88;
  else if (k == 1 || k == 13 || k == 16) size *= .96;
  float px = size * pixel;
  float radius = max(px, 1.22);
  if (k != 4) col *= min(1., sq(px / radius) * 1.24);
  if (px <= .015) ndc += vec2(10.);
  gl_Position = vec4(ndc, 0., 1.);
  gl_PointSize = radius;
  light = col;
  extra = vec3(glint, nearSide, k == 11 ? point.z : flash);
}`;

const pfrag = `#version 300 es
precision highp float;
in vec3 light;
in vec3 extra;
flat in int kind;
out vec4 result;
float sq(float v){ return v * v; }

void main(){
  vec2 p = gl_PointCoord * 2. - 1.;
  float r2 = dot(p, p);
  if (r2 >= 1.) discard;
  float r = sqrt(r2);
  vec3 rgb = light;
  float cover = 0.;

  if (kind == 14 && extra.x < 0.) {
    // Dark jewel sapphire phoenix eye with crisp specular dot
    cover = 1. - smoothstep(.72, .99, r);
    rgb *= cover * (.42 + .52 * sqrt(1. - r2));
    rgb += vec3(.82, .96, 1.) * exp(-84. * dot(p + vec2(.21, .28), p + vec2(.21, .28)));
  } else if (kind == 4) {
    // Chromatic Prism Crystal Bauble: ice Fresnel rim + subtle cyan/rose dispersion + diamond glints
    float z = sqrt(1. - r2);
    vec3 n = vec3(p, z);
    float rim = pow(1. - z, 2.2);
    float gloss = dot(n, normalize(vec3(-.38, -.56, .73)));
    float spark = pow(max(0., gloss), 52.);
    float f = dot(n, normalize(vec3(-.60, -.75, .36)));
    vec3 prismRim = mix(vec3(.45, .92, 1.), vec3(1., .68, .88), .5 + .5 * p.x);
    vec3 warmSpec = vec3(1., .90, .72);
    rgb *= .15 + .52 * max(0., f) + .36 * exp(-sq((p.y - .66) / .24)) + .52 * rim;
    rgb += extra.y * (vec3(.96, .99, 1.) * spark * 1.42 + prismRim * (.08 * exp(-sq((p.y + .46) / .09)) + .44 * rim));
    rgb += warmSpec * extra.y * pow(max(0., dot(n, normalize(vec3(.72, .32, .60)))), 88.) * .86;
    cover = (1. - smoothstep(.86, 1., r)) * extra.y;
    rgb *= cover;
  } else if (kind == 5 || kind == 6 || kind == 9 || extra.x > .98) {
    // Sharp 8-ray diamond diffraction star
    float peak = kind == 9 ? .056 : .112;
    float core = exp(-sq(r / peak));
    float halo = exp(-4.8 * r) * .36 + exp(-r * 11.5) * .66;
    vec2 q = abs(p);
    float crossGlow = exp(-min(q.x, q.y) * 86.) + exp(-abs(q.x - q.y) * 56.) * .48;
    float ray = extra.x * crossGlow * sq(1. - r);
    vec3 whiteCore = vec3(min(1., max(light.r, max(light.g, light.b)) * 2.2));
    rgb = (light * (halo + ray * 1.38) + core * mix(light, whiteCore, .55) * 1.18) * (1. - smoothstep(.77, 1., r));
  } else if (kind == 11 && extra.z > .90) {
    // Soft luminous bokeh snow circle
    rgb *= .60 * exp(-2.7 * r2) + .16 * exp(-sq((r - .76) / .16));
  } else {
    // Balanced plush-yet-crisp diamond Gaussian core (full volume without cotton-ball haze)
    rgb *= max(0., exp(-4.85 * r2) - .0078) * 1.18;
  }
  result = vec4(rgb, cover);
}`;
