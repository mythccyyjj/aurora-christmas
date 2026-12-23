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
    float waveY = 1.15 + fi * 1.05
                + .82 * sin(p.x * (.32 + fi * .10) + t * speed + fi * 2.1)
                + .38 * cos(p.x * (.72 - fi * .14) - t * speed * 1.2 + fi);
    float dy = p.y - waveY;
    // Luminous silky lower aurora rim fading smoothly upward into violet-rose veil
    float lower = smoothstep(-.55, .18, dy);
    float upper = exp(-max(0., dy) * (.40 + fi * .09));
    float ray = .52 + .48 * fbm(vec2(p.x * (1.6 + fi * .6) + t * speed * .40, p.y * .18 - t * .14 + fi * 3.1));
    float fine = .72 + .28 * sin(p.x * (4.2 + fi * 2.0) + t * 1.6 * speed + fbm(p * .45 + fi) * 4.2);
    float curtain = lower * upper * ray * fine;
    float h = clamp(dy * .28, 0., 1.);
    vec3 cMint = vec3(.06, .95, .70);
    vec3 cBlue = vec3(.14, .60, 1.00);
    vec3 cViol = vec3(.58, .26, .94);
    vec3 cRose = vec3(.86, .34, .68);
    vec3 col = h < .40 ? mix(cMint, cBlue, h / .40) : mix(cBlue, i == 2 ? cRose : cViol, (h - .40) / .60);
    float weight = i == 0 ? .44 : i == 1 ? .34 : .24;
    acc += col * curtain * weight;
  }
  return acc * (1. + .48 * wishBoost);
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
    vec3 rays = texture(b2, water).rgb * .44 + texture(b3, water).rgb * .68 + texture(b4, water).rgb * .40;
    vec3 aurRefl = auroraField(vec2(p.x + (rip - .5) * .6, 2.0 + y * 1.4), t, wishBoost) * .68;
    float mirrorFade = (1. - unveil * .66) * smoothstep(.10, .46, y) * exp(-1.02 * y);
    sky += mirrorFade * (rays * (.48 + .28 * rip) + aurRefl * (.58 + .30 * rip));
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
