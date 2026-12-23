// 5-level mipmap bloom + 3-layer real-time procedural Northern Lights + ice-lake reflection + filmic tone map.
const blur = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform sampler2D src;
void main(){
  vec2 d = 1. / vec2(textureSize(src, 0));
  vec2 q = d * 1.38;
  vec3 s = texture(src, uv).rgb * .2;
  s += .12 * (texture(src, uv + vec2(q.x, 0.)).rgb + texture(src, uv - vec2(q.x, 0.)).rgb +
              texture(src, uv + vec2(0., q.y)).rgb + texture(src, uv - vec2(0., q.y)).rgb);
  s += .08 * (texture(src, uv + q).rgb + texture(src, uv - q).rgb +
              texture(src, uv + vec2(q.x, -q.y)).rgb + texture(src, uv + vec2(-q.x, q.y)).rgb);
  frag = vec4(s, 1.);
}`;

const finish = `#version 300 es
precision highp float;
uniform sampler2D src, b1, b2, b3, b4, b5;
uniform vec2 viewport;
uniform vec4 clockwork;
uniform float zoom;
uniform float visit;
uniform float encore;
in vec2 uv;
out vec4 frag;

float hash(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .103, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p){
  vec2 g = floor(p), u = fract(p);
  u = u * u * (3. - 2. * u);
  return mix(mix(hash(g), hash(g + vec2(1., 0.)), u.x),
             mix(hash(g + vec2(0., 1.)), hash(g + vec2(1., 1.)), u.x), u.y);
}
float fbm(vec2 v){
  mat2 m = mat2(1.75, 1.25, -1.25, 1.75);
  float n = noise(v) * .54;
  v = m * v + 4.1; n += noise(v) * .27;
  v = m * v + 4.1; n += noise(v) * .13;
  v = m * v + 4.1; n += noise(v) * .06;
  return n;
}
float sq(float a){ return a * a; }

// Procedural 3-curtain Northern Lights ribbon field in world-plane coordinates
vec3 auroraField(vec2 p, float t, float wishBoost){
  vec3 acc = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float speed = (i == 0 ? 1.0 : i == 1 ? -0.75 : 0.55);
    float waveY = 1.65 + fi * 1.15
                + .68 * sin(p.x * (.42 + fi * .14) + t * speed + fi * 2.1)
                + .34 * cos(p.x * (.95 - fi * .18) - t * speed * 1.3 + fi);
    float dy = p.y - waveY;
    // Sharp bright lower edge, silky tall vertical curtain fading upward
    float lower = smoothstep(-.45, .14, dy);
    float upper = exp(-max(0., dy) * (.48 + fi * .11));
    // Vertical glowing aurora striations
    float ray = .48 + .52 * fbm(vec2(p.x * (2.6 + fi * .9) + t * speed * .45, p.y * .22 - t * .15 + fi * 3.1));
    float fine = .62 + .38 * sin(p.x * (7.5 + fi * 3.2) + t * 2. * speed + fbm(p * .6 + fi) * 5.0);
    float curtain = lower * upper * ray * fine;
    // Height color gradient: emerald-cyan rim -> ice blue mid -> aurora violet top
    float h = clamp(dy * .32, 0., 1.);
    vec3 cMint = vec3(.06, .88, .66);
    vec3 cBlue = vec3(.14, .54, .98);
    vec3 cViol = vec3(.52, .22, .88);
    vec3 cRose = vec3(.78, .30, .62);
    vec3 col = h < .42 ? mix(cMint, cBlue, h / .42) : mix(cBlue, i == 2 ? cRose : cViol, (h - .42) / .58);
    float weight = i == 0 ? .26 : i == 1 ? .20 : .14;
    acc += col * curtain * weight;
  }
  return acc * (1. + .45 * wishBoost);
}

// Smooth ACES-inspired filmic compression to keep 800k additive particles jewel-bright without white clipping
vec3 filmic(vec3 c){
  vec3 a = c * (c + .0245786) - .000090537;
  vec3 b = c * (.983729 * c + .4329510) + .238081;
  return clamp(a / b, 0., 1.);
}

void main(){
  float f = zoom * min(viewport.y / 10.48, viewport.x / 7.15);
  float unveil = max(encore, smoothstep(.10, 1.94, visit));
  vec2 p = ((uv - .5) * viewport / f - vec2(0., (.245 + .78 * unveil) / zoom)) / (1. - .163 * unveil);
  float t = clockwork.x;
  float wishBoost = sin(clockwork.w * 3.14159265);
  vec2 wind = vec2(cos(t), sin(t));

  // Deep polar midnight zenith + alpine horizon glow
  float n = fbm(p * vec2(.42, .50) + wind * .18);
  float body = exp(-.042 * sq(p.x) - .062 * sq(p.y + 1.8));
  float haze = pow(.36 + .92 * n, 2.);
  float horizon = exp(-1.65 * sq(p.y + 3.40));

  vec3 sky = vec3(.007, .014, .044) + vec3(.014, .036, .080) * haze;
  sky += body * vec3(.018, .085, .145) * haze;
  sky += vec3(.048, .125, .240) * horizon * (.18 + .78 * n);
  // Real-time 3-curtain Northern Lights above the alpine peaks
  float skyMask = smoothstep(-2.4, -.5, p.y);
  vec3 aurora = auroraField(p, t, wishBoost) * skyMask;
  sky += aurora;

  // Vignette framing
  sky *= 1. - .52 * smoothstep(3.2, 8.2, length(p * vec2(.82, 1.)));
  // Subtle crystal star halo glow behind tree topper
  sky += vec3(.10, .20, .28) * (1. - wishBoost) * exp(-1.55 * dot(p - vec2(0., 3.74), p - vec2(0., 3.74)));

  // Dual-layer Polar Ice-Lake Mirror Reflection (reflects blurred scene particles + aurora!)
  if (p.y < -3.52) {
    float y = -p.y - 3.52;
    float rip = noise(vec2(p.x * 3.8 + wind.x * 1.4, y * 105. + wind.y * 2.8));
    vec2 water = vec2(uv.x + (rip - .5) * .034, .5 + (-3.62 + 3.12 * y + .88 * (rip - .5)) * f / viewport.y);
    vec3 rays = texture(b2, water).rgb * .34 + texture(b3, water).rgb * .56 + texture(b4, water).rgb * .34;
    vec3 aurRefl = auroraField(vec2(p.x + (rip - .5) * .6, 2.2 + y * 1.4), t, wishBoost) * .62;
    float mirrorFade = (1. - unveil * .78) * smoothstep(.14, .52, y) * exp(-1.12 * y);
    sky += mirrorFade * (rays * (.42 + .26 * rip) + aurRefl * (.55 + .30 * rip));
  }

  vec3 center = texture(src, uv).rgb;
  vec3 s1 = texture(b1, uv).rgb, s2 = texture(b2, uv).rgb;
  vec3 s3 = texture(b3, uv).rgb, s4 = texture(b4, uv).rgb, s5 = texture(b5, uv).rgb;
  vec3 glow = (s1 * .16 + s2 * .17 + s3 * .21 + s4 * .22 + s5 * .25);

  vec3 hdr = sky + center * .88 + glow * vec3(.98, 1.04, 1.12);
  // Apply filmic tone-map scaled for vibrant crystal richness without whiteout
  vec3 color = filmic(hdr * 1.16);
  color += (hash(gl_FragCoord.xy) - .5) * .007;
  frag = vec4(color, 1.);
}`;
