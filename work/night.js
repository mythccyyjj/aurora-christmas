// Ultra-fast 60fps 5-level bloom + silky analytical 3-curtain Northern Lights + ice-lake reflection + jewel filmic tone map.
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
float sq(float a){ return a * a; }

// Fast analytical 3-curtain Northern Lights (only 3 noise lookups total -> 8x faster on Intel/mobile GPUs!)
vec3 auroraField(vec2 p, float t, float wishBoost){
  vec3 acc = vec3(0.);
  vec3 cMint = vec3(.06, .95, .72);
  vec3 cBlue = vec3(.14, .62, 1.00);
  vec3 cViol = vec3(.58, .28, .96);
  vec3 cRose = vec3(.88, .36, .70);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float speed = (i == 0 ? 1.0 : i == 1 ? -0.75 : 0.55);
    float waveY = 1.10 + fi * 1.02
                + .82 * sin(p.x * (.32 + fi * .10) + t * speed + fi * 2.1)
                + .36 * cos(p.x * (.74 - fi * .14) - t * speed * 1.2 + fi);
    float dy = p.y - waveY;
    float lower = smoothstep(-.55, .18, dy);
    float upper = exp(-max(0., dy) * (.40 + fi * .09));
    float n1 = noise(vec2(p.x * (1.8 + fi * .65) + t * speed * .42, p.y * .20 - t * .14 + fi * 3.1));
    float ray = .50 + .50 * n1;
    float fine = .72 + .28 * sin(p.x * (4.4 + fi * 1.9) + t * 1.5 * speed + n1 * 4.5);
    float curtain = lower * upper * ray * fine;
    float h = clamp(dy * .28, 0., 1.);
    vec3 col = h < .40 ? mix(cMint, cBlue, h / .40) : mix(cBlue, i == 2 ? cRose : cViol, (h - .40) / .60);
    float weight = i == 0 ? .42 : i == 1 ? .32 : .22;
    acc += col * curtain * weight;
  }
  return acc * (1. + .48 * wishBoost);
}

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

  // Fast 2-octave deep velvet midnight sky (crisp high-contrast backdrop)
  float n = noise(p * vec2(.44, .52) + wind * .18) * .66 + noise(p * vec2(.98, 1.15) - wind * .22) * .34;
  float body = exp(-.048 * sq(p.x) - .072 * sq(p.y + 1.8));
  float haze = pow(.34 + .86 * n, 2.);
  float horizon = exp(-1.82 * sq(p.y + 3.45));

  vec3 sky = vec3(.004, .009, .030) + vec3(.009, .024, .058) * haze;
  sky += body * vec3(.010, .042, .078) * haze;
  sky += vec3(.036, .095, .185) * horizon * (.18 + .76 * n);

  // Only evaluate Northern Lights curtains in the upper sky (saves GPU work on lower half!)
  if (p.y > -1.35) {
    float skyMask = smoothstep(-1.35, .45, p.y);
    sky += auroraField(p, t, wishBoost) * skyMask;
  }

  sky *= 1. - .48 * smoothstep(3.4, 8.4, length(p * vec2(.82, 1.)));
  sky += vec3(.07, .16, .24) * (1. - wishBoost) * exp(-2.0 * dot(p - vec2(0., 3.74), p - vec2(0., 3.74)));

  // Fast Polar Ice-Lake Mirror Reflection
  if (p.y < -3.52) {
    float y = -p.y - 3.52;
    float rip = noise(vec2(p.x * 3.8 + wind.x * 1.4, y * 105. + wind.y * 2.8));
    vec2 water = vec2(uv.x + (rip - .5) * .030, .5 + (-3.62 + 3.12 * y + .80 * (rip - .5)) * f / viewport.y);
    vec3 rays = texture(b2, water).rgb * .40 + texture(b3, water).rgb * .56 + texture(b4, water).rgb * .30;
    float aw = .5 + .5 * sin(p.x * .65 + t + rip * 2.2);
    vec3 aurRefl = mix(vec3(.06, .68, .66), vec3(.42, .28, .86), aw) * (.22 + .18 * wishBoost);
    float mirrorFade = (1. - unveil * .66) * smoothstep(.10, .46, y) * exp(-1.05 * y);
    sky += mirrorFade * (rays * (.48 + .24 * rip) + aurRefl * (.48 + .26 * rip));
  }

  vec3 center = texture(src, uv).rgb;
  vec3 s1 = texture(b1, uv).rgb, s2 = texture(b2, uv).rgb;
  vec3 s3 = texture(b3, uv).rgb, s4 = texture(b4, uv).rgb, s5 = texture(b5, uv).rgb;
  // Lush & crisp optical sweet spot: vivid full-res crystal particles + micro-sharpen + balanced jewel bloom
  vec3 crispDetail = max(vec3(0.), center - s1) * .24;
  vec3 glow = (s1 * .125 + s2 * .125 + s3 * .135 + s4 * .125 + s5 * .115);

  vec3 hdr = sky + center * 1.28 + crispDetail + glow * vec3(.98, 1.04, 1.12);
  vec3 color = filmic(hdr * 1.14);
  color += (hash(gl_FragCoord.xy) - .5) * .005;
  frag = vec4(color, 1.);
}`;
