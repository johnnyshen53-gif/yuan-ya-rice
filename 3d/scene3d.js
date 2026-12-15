/* 原鴨米 — 3D 沉浸式農場漫遊引擎（WebGL2 程式生成 3D 場景 + 3D 站點鏡頭推進 + 平面版切換）
   零外部 3D 模型、零第三方引擎、無 CORS 問題，支援滑鼠滾輪／觸控滑動／方向鍵／3D-平面切換。 */
(function () {
  const STATION_COUNT = 5;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- WebGL2 Procedural 3D Sanxing Valley Renderer ----------
  const VS = `#version 300 es
  in vec2 aPos;
  out vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }`;

  const FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;

  uniform vec2 uRes;
  uniform float uTime;
  uniform float uProg;   // 0.0 .. 4.0 across 5 stations
  uniform vec2 uMouse;   // -1 .. 1

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  // Smooth multi-stop color interpolation across uProg (0..4)
  vec3 mix5(vec3 c0, vec3 c1, vec3 c2, vec3 c3, vec3 c4, float t) {
    if (t < 1.0) return mix(c0, c1, smoothstep(0.0, 1.0, t));
    if (t < 2.0) return mix(c1, c2, smoothstep(0.0, 1.0, t - 1.0));
    if (t < 3.0) return mix(c2, c3, smoothstep(0.0, 1.0, t - 2.0));
    return mix(c3, c4, smoothstep(0.0, 1.0, t - 3.0));
  }

  // Layered Xueshan mountain profile
  float mountain(float x, float freq, float amp, float seed) {
    float n = sin(x * freq + seed) * 0.48
            + sin(x * freq * 2.17 + seed * 1.9) * 0.28
            + sin(x * freq * 4.31 + seed * 3.1) * 0.14
            + (fbm(vec2(x * freq * 1.4 + seed, seed)) - 0.5) * 0.32;
    return max(0.0, n * 0.5 + 0.5) * amp;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    float t = uTime;
    float prog = clamp(uProg, 0.0, 4.0);

    // Subtle 3D camera sway + forward pitch shifts across stations
    float horizon = 0.06 - uMouse.y * 0.045 - sin(prog * 0.65) * 0.025;
    float yaw = uMouse.x * 0.14 + prog * 0.18;

    // Sky palette across 5 times of day:
    // 0: Dawn peach/indigo -> 1: Fresh Sanxing morning -> 2: Warm mill afternoon -> 3: Harvest gold -> 4: Starry dusk
    vec3 skyTop = mix5(
      vec3(0.13, 0.17, 0.34),
      vec3(0.24, 0.49, 0.68),
      vec3(0.32, 0.52, 0.63),
      vec3(0.42, 0.36, 0.46),
      vec3(0.11, 0.10, 0.22),
      prog
    );
    vec3 skyMid = mix5(
      vec3(0.45, 0.39, 0.52),
      vec3(0.62, 0.80, 0.86),
      vec3(0.76, 0.82, 0.76),
      vec3(0.86, 0.62, 0.42),
      vec3(0.27, 0.19, 0.34),
      prog
    );
    vec3 skyHor = mix5(
      vec3(0.95, 0.73, 0.54),
      vec3(0.95, 0.94, 0.85),
      vec3(0.97, 0.90, 0.74),
      vec3(0.98, 0.80, 0.52),
      vec3(0.58, 0.31, 0.38),
      prog
    );

    float skyT = clamp((p.y - horizon) / 0.55, 0.0, 1.0);
    vec3 col = mix(skyHor, mix(skyMid, skyTop, smoothstep(0.18, 0.92, skyT)), smoothstep(0.0, 0.55, skyT));

    // Sun position arcs off-center so it frames headlines instead of glaring behind text
    vec2 sunPos = vec2(
      mix(0.36, -0.38, prog / 4.0) - uMouse.x * 0.06,
      horizon + mix(0.11, 0.28, sin(clamp(prog / 3.4, 0.0, 1.0) * 3.14159)) - max(0.0, prog - 3.1) * 0.22
    );
    float sunDist = length(p - sunPos);
    float sunVis = (1.0 - smoothstep(3.35, 4.0, prog)) * (1.0 - 0.35 * exp(-pow(prog - 2.0, 2.0) * 2.5));
    vec3 sunCol = mix(vec3(1.0, 0.88, 0.65), vec3(1.0, 0.66, 0.40), smoothstep(2.0, 3.6, prog));
    col += sunCol * exp(-sunDist * 5.2) * 0.48 * sunVis;
    col += vec3(1.0, 0.96, 0.86) * smoothstep(0.055, 0.02, sunDist) * 0.72 * sunVis;

    // Soft drifting clouds
    if (p.y > horizon - 0.02) {
      vec2 cuv = vec2((p.x + yaw * 0.4) * 1.4 + t * 0.014, (p.y - horizon) * 4.5);
      float cl = smoothstep(0.52, 0.78, fbm(cuv)) * smoothstep(0.0, 0.14, p.y - horizon) * smoothstep(0.55, 0.18, p.y - horizon);
      vec3 clCol = mix(skyHor * 1.08, vec3(1.0, 0.97, 0.90), 0.45);
      col = mix(col, clCol, cl * (0.42 - 0.28 * smoothstep(3.0, 4.0, prog)));
    }

    // Twinkling stars at dawn (prog~0) and dusk (prog~4)
    float starAmt = max(1.0 - smoothstep(0.0, 0.85, prog), smoothstep(3.15, 3.95, prog));
    if (starAmt > 0.01 && p.y > horizon + 0.06) {
      vec2 sg = floor((p + vec2(yaw * 0.25, 0.0)) * 95.0);
      vec2 sf = fract((p + vec2(yaw * 0.25, 0.0)) * 95.0) - 0.5;
      float r = hash(sg);
      if (r > 0.965) {
        float tw = 0.55 + 0.45 * sin(t * (2.0 + r * 4.0) + r * 60.0);
        float star = smoothstep(0.14, 0.01, length(sf)) * tw * starAmt * smoothstep(horizon + 0.06, horizon + 0.28, p.y);
        col += vec3(1.0, 0.97, 0.88) * star;
      }
    }

    // 3 layered Xueshan mountain silhouettes
    float mX = p.x + yaw * 0.55;
    float mFar = horizon + mountain(mX, 2.2, 0.22, 1.3);
    float mMid = horizon + mountain(mX * 1.18 + 0.7, 2.9, 0.145, 4.2);
    float mNear = horizon + mountain(mX * 1.35 - 0.4, 3.6, 0.085, 7.8);

    vec3 mFarCol = mix(skyHor, mix(vec3(0.32, 0.44, 0.52), vec3(0.18, 0.17, 0.30), smoothstep(2.6, 4.0, prog)), 0.55);
    vec3 mMidCol = mix(skyHor, mix(vec3(0.24, 0.40, 0.36), vec3(0.14, 0.13, 0.24), smoothstep(2.6, 4.0, prog)), 0.72);
    vec3 mNearCol = mix(vec3(0.20, 0.36, 0.22), vec3(0.12, 0.11, 0.20), smoothstep(2.5, 4.0, prog));

    if (p.y < mFar && p.y >= horizon) col = mix(col, mFarCol, smoothstep(mFar, mFar - 0.008, p.y));
    if (p.y < mMid && p.y >= horizon) col = mix(col, mMidCol, smoothstep(mMid, mMid - 0.006, p.y));
    if (p.y < mNear && p.y >= horizon) col = mix(col, mNearCol, smoothstep(mNear, mNear - 0.005, p.y));

    // Distant warm-lit rice mill silhouette at station 2..4
    if (p.y >= horizon && p.y < horizon + 0.065) {
      float mx = (p.x + yaw * 0.65) - 0.24;
      if (abs(mx) < 0.055 && p.y < horizon + 0.038) {
        vec3 millCol = mix(vec3(0.32, 0.25, 0.20), vec3(0.13, 0.11, 0.20), smoothstep(2.5, 4.0, prog));
        col = millCol;
        // Warm glowing windows in dusk/mill stations
        float winGlow = smoothstep(1.8, 3.6, prog);
        float wx = fract((mx + 0.05) * 48.0);
        if (winGlow > 0.05 && p.y > horizon + 0.012 && p.y < horizon + 0.025 && wx > 0.25 && wx < 0.72) {
          col = mix(col, vec3(1.0, 0.84, 0.46), winGlow * 0.92);
        }
      }
      // Pitched roof
      float roofH = horizon + 0.038 + max(0.0, 0.022 - abs(mx) * 0.38);
      if (abs(mx) < 0.062 && p.y >= horizon + 0.037 && p.y < roofH) {
        col = mix(vec3(0.45, 0.27, 0.18), vec3(0.11, 0.09, 0.17), smoothstep(2.5, 4.0, prog));
      }
    }

    // ---------- 3D Perspective Rice Paddy & Water Ground Plane ----------
    if (p.y < horizon) {
      float dy = max(horizon - p.y, 0.0025);
      float z = 0.24 / dy;                      // true perspective depth
      float camZ = prog * 3.8 + t * 0.28;       // gliding forward through the valley
      float wx = (p.x + uMouse.x * 0.16) * z * 1.25;
      float wz = z + camZ;

      // Wind ripples on water & rice
      float wind = sin(wz * 1.4 - t * 1.9 + sin(wx * 0.9) * 1.2);
      float ripple = sin(wz * 14.0 - t * 3.0 + wx * 4.0) * 0.5 + 0.5;

      // Alternating terraced rice ridges & reflective water channels
      float ridgeFreq = 2.6;
      float lane = fract(wx * ridgeFreq + wind * 0.045);
      float crossBund = smoothstep(0.92, 0.97, fract(wz * 0.16)); // field bunds
      float isRice = smoothstep(0.18, 0.34, lane) * smoothstep(0.86, 0.70, lane);

      // Crop color transitions: fresh spring green (0..1.5) -> ripened harvest gold (2.2..3.3) -> twilight deep green/indigo (4.0)
      vec3 riceFresh = vec3(0.32, 0.52, 0.20) + 0.08 * wind;
      vec3 riceGold  = vec3(0.76, 0.56, 0.19) + 0.10 * wind;
      vec3 riceDusk  = vec3(0.16, 0.22, 0.19);
      vec3 riceCol = mix(riceFresh, riceGold, smoothstep(1.3, 2.8, prog));
      riceCol = mix(riceCol, riceDusk, smoothstep(3.2, 4.0, prog));
      // Sunlit tips on swaying stalks
      float stalkTex = noise(vec2(wx * 18.0, wz * 5.0 - t * 0.8));
      riceCol *= 0.82 + 0.35 * stalkTex;

      // Reflective paddy water reflecting the sky + sun shimmer path
      vec3 waterCol = mix(skyHor, skyMid, clamp(dy * 2.2, 0.0, 1.0)) * 0.76;
      float sunPath = exp(-abs(p.x - sunPos.x) * (10.0 + dy * 14.0)) * sunVis;
      waterCol += sunCol * sunPath * (0.45 + 0.35 * ripple);

      // Combine water & rice rows
      vec3 ground = mix(waterCol, riceCol, isRice * (1.0 - crossBund * 0.45));
      // Earthy bund path dividers
      vec3 bundCol = mix(vec3(0.38, 0.31, 0.22), vec3(0.14, 0.12, 0.18), smoothstep(2.8, 4.0, prog));
      ground = mix(ground, bundCol, crossBund * 0.65);

      // Atmospheric horizon mist fading ground smoothly into sky
      float fog = exp(-dy * 9.5);
      col = mix(ground, skyHor * 0.96, clamp(fog, 0.0, 1.0));
    }

    // Subtle floating golden pollen (day) / fireflies (dawn & dusk) in 3D depth
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float seed = hash(vec2(fi, 9.13));
      float depth = 0.4 + fract(seed * 7.3 + prog * 0.22) * 1.4;
      vec2 fp = vec2(
        (fract(seed * 3.7 + sin(t * 0.15 + fi) * 0.04) - 0.5) * aspect * 1.15 - uMouse.x * 0.12 / depth,
        (fract(seed * 5.9 + t * (0.015 + seed * 0.012)) - 0.5) * 0.82 - uMouse.y * 0.08 / depth
      );
      float d = length(p - fp);
      float glow = smoothstep(0.018 / depth, 0.002 / depth, d);
      float pulse = 0.5 + 0.5 * sin(t * (1.8 + seed * 3.0) + fi * 4.0);
      vec3 moteCol = mix(vec3(1.0, 0.94, 0.72), vec3(0.95, 0.96, 0.52), smoothstep(2.8, 4.0, prog));
      col += moteCol * glow * pulse * (0.45 + 0.45 * smoothstep(2.8, 4.0, prog));
    }

    // Gentle cinematic vignette for crisp UI text legibility
    float vig = smoothstep(1.28, 0.25, length(p * vec2(0.85, 1.1)));
    col *= 0.84 + 0.16 * vig;

    fragColor = vec4(col, 1.0);
  }`;

  function initWebGL(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('Shader error:', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }

    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uProg = gl.getUniformLocation(prog, 'uProg');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    }
    resize();
    window.addEventListener('resize', resize);

    return {
      render(timeSec, progress, mx, my) {
        gl.useProgram(prog);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, timeSec);
        gl.uniform1f(uProg, progress);
        gl.uniform2f(uMouse, mx, my);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
    };
  }

  // ---------- 3D Station Controller & UI Wiring ----------
  let flatMode = false;
  let targetIdx = 0;
  let smoothProg = 0;
  let mouseX = 0, mouseY = 0, smoothMX = 0, smoothMY = 0;
  let wheelLock = 0;
  let touchY = null;

  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('stage3d');
    const stations = [...document.querySelectorAll('.station')];
    const dots = [...document.querySelectorAll('.rail-dot')];
    const progFill = document.getElementById('railFill');
    const prevBtn = document.getElementById('stepPrev');
    const nextBtn = document.getElementById('stepNext');
    const btn3d = document.getElementById('mode3d');
    const btnFlat = document.getElementById('modeFlat');
    const loader = document.getElementById('loader');

    const renderer = canvas ? initWebGL(canvas) : null;
    if (!renderer) {
      flatMode = true;
      document.body.classList.add('flat-mode');
    }

    function setMode(isFlat) {
      flatMode = isFlat || !renderer;
      document.body.classList.toggle('flat-mode', flatMode);
      if (btn3d) btn3d.classList.toggle('on', !flatMode);
      if (btnFlat) btnFlat.classList.toggle('on', flatMode);
      if (flatMode) {
        stations.forEach((el) => {
          el.style.transform = '';
          el.style.opacity = '';
          el.style.pointerEvents = '';
          el.classList.add('active');
        });
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        goTo(targetIdx, true);
      }
    }

    function goTo(idx, immediate) {
      targetIdx = Math.max(0, Math.min(STATION_COUNT - 1, idx));
      if (immediate) smoothProg = targetIdx;
      dots.forEach((d, i) => d.classList.toggle('on', i === targetIdx));
      if (prevBtn) prevBtn.disabled = targetIdx === 0;
      if (nextBtn) nextBtn.disabled = targetIdx === STATION_COUNT - 1;
      if (!flatMode && stations[targetIdx]) {
        stations[targetIdx].scrollTop = 0;
      }
      if (flatMode && stations[targetIdx]) {
        stations[targetIdx].scrollIntoView({ behavior: 'smooth' });
      }
    }

    if (btn3d) btn3d.addEventListener('click', () => setMode(false));
    if (btnFlat) btnFlat.addEventListener('click', () => setMode(true));
    dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
    if (prevBtn) prevBtn.addEventListener('click', () => goTo(targetIdx - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(targetIdx + 1));

    document.querySelectorAll('[data-go]').forEach((el) => {
      el.addEventListener('click', () => goTo(parseInt(el.dataset.go, 10) || 0));
    });

    // Pointer parallax
    window.addEventListener('pointermove', (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    // Modal open check
    const anyModalOpen = () =>
      !document.getElementById('bookModal').hidden ||
      !document.getElementById('lightbox').hidden ||
      !document.getElementById('orderModal').hidden;

    // Wheel navigation in 3D mode (respecting scrollable sub-containers like shop grid)
    window.addEventListener('wheel', (e) => {
      if (flatMode || anyModalOpen()) return;
      const scroller = e.target.closest('.scroll-box');
      if (scroller) {
        const atTop = scroller.scrollTop <= 2;
        const atBot = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
        if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBot)) return;
      }
      if (Math.abs(e.deltaY) < 18) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelLock < 650) return;
      wheelLock = now;
      goTo(targetIdx + (e.deltaY > 0 ? 1 : -1));
    }, { passive: false });

    // Touch swipe navigation in 3D mode (respects inner vertical scrolling on phones)
    let touchStartTop = 0;
    let touchScroller = null;
    window.addEventListener('touchstart', (e) => {
      if (flatMode || anyModalOpen()) return;
      touchY = e.touches[0].clientY;
      touchScroller = e.target.closest('.scroll-box') || stations[targetIdx];
      touchStartTop = touchScroller ? touchScroller.scrollTop : 0;
    }, { passive: true });
    window.addEventListener('touchend', (e) => {
      if (flatMode || anyModalOpen() || touchY === null) return;
      const dy = touchY - e.changedTouches[0].clientY;
      touchY = null;
      if (Math.abs(dy) < 58) return;
      if (touchScroller && touchScroller.scrollHeight > touchScroller.clientHeight + 8) {
        const atTop = touchStartTop <= 4 && touchScroller.scrollTop <= 4;
        const atBot = touchStartTop + touchScroller.clientHeight >= touchScroller.scrollHeight - 6 &&
                      touchScroller.scrollTop + touchScroller.clientHeight >= touchScroller.scrollHeight - 6;
        if ((dy > 0 && !atBot) || (dy < 0 && !atTop)) return;
      }
      goTo(targetIdx + (dy > 0 ? 1 : -1));
    }, { passive: true });

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (flatMode || anyModalOpen()) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goTo(targetIdx + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goTo(targetIdx - 1);
      }
    });

    // Expose jump helper (used for verification & external triggers)
    window.Yuanya3D = { goTo, setMode, getIndex: () => targetIdx };

    // Animation loop
    const startMs = performance.now();
    function tick(now) {
      const timeSec = reduceMotion ? 0 : (now - startMs) * 0.001;
      smoothMX += (mouseX - smoothMX) * 0.06;
      smoothMY += (mouseY - smoothMY) * 0.06;

      if (flatMode) {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        smoothProg = (window.scrollY / maxScroll) * (STATION_COUNT - 1);
      } else {
        smoothProg += (targetIdx - smoothProg) * (reduceMotion ? 1 : 0.085);
      }

      if (renderer) {
        renderer.render(timeSec, smoothProg, reduceMotion ? 0 : smoothMX, reduceMotion ? 0 : smoothMY);
      }

      if (progFill) {
        progFill.style.height = ((smoothProg / (STATION_COUNT - 1)) * 100).toFixed(2) + '%';
      }

      if (!flatMode) {
        stations.forEach((el, i) => {
          const delta = i - smoothProg; // 0 when active, +1 ahead, -1 behind
          const absD = Math.abs(delta);
          const visible = absD < 0.92;
          el.classList.toggle('active', absD < 0.38);
          el.style.pointerEvents = absD < 0.35 ? 'auto' : 'none';

          if (!visible) {
            el.style.opacity = '0';
            el.style.visibility = 'hidden';
            return;
          }
          el.style.visibility = 'visible';
          const op = Math.max(0, 1 - absD * 1.45);
          el.style.opacity = op.toFixed(3);

          const tz = -delta * 420;
          const ty = delta * 34;
          const rx = reduceMotion ? 0 : (-smoothMY * 2.2);
          const ry = reduceMotion ? 0 : (smoothMX * 3.2);
          const sc = Math.max(0.72, 1 - absD * 0.14);
          el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        });
      }

      requestAnimationFrame(tick);
    }

    goTo(0, true);
    requestAnimationFrame(tick);

    // Dismiss entrance loader smoothly
    if (loader) {
      setTimeout(() => loader.classList.add('out'), 450);
      setTimeout(() => { loader.hidden = true; }, 1050);
    }

    // ---------- Lightbox (video + real farm gallery) ----------
    const lb = document.getElementById('lightbox');
    const lbStage = lb.querySelector('.lb-stage');
    const lbTitle = lb.querySelector('.lb-title');
    const lbCap = lb.querySelector('.lb-cap');
    const lbClose = lb.querySelector('.lb-close');

    const GALLERY = [
      { type: 'video', src: '../assets/harvest.mp4', poster: '../assets/harvest-poster.jpg', title: '金黃稻浪｜收割季節', cap: '三星鄉日夜溫差大、吹西風，稻穗飽滿熟成。' },
      { type: 'img', src: '../assets/ducks.jpg', title: '稻鴨共生｜田裡最勤勞的員工', cap: '禾鴨在水田裡除蟲除草、腳蹼攪土促進稻作生長。' },
      { type: 'img', src: '../assets/paddy.jpg', title: '行健有機村｜雪山山脈水源', cap: '宜蘭第一個有機村，一年一作、順應節氣。' },
      { type: 'img', src: '../assets/cypress.jpg', title: '落羽松與有機稻田', cap: '18 公頃農地全數通過有機驗證，守護生態平衡。' },
      { type: 'img', src: '../assets/mill-door.jpg', title: '有機米無塵碾米館', cap: '收成稻穀在自家碾米館碾製包裝，歡迎預約導覽。' },
      { type: 'img', src: '../assets/garden.jpg', title: '原鴨生態菜園認養區', cap: '約 12 坪畦面、150 棵玉米種子，120 天體驗農夫生活。' },
    ];
    let lbIdx = 0;

    function showLightbox(idx) {
      lbIdx = (idx + GALLERY.length) % GALLERY.length;
      const item = GALLERY[lbIdx];
      lbStage.innerHTML = '';
      if (item.type === 'video') {
        const v = document.createElement('video');
        v.src = item.src;
        v.poster = item.poster;
        v.controls = true;
        v.autoplay = true;
        v.loop = true;
        v.playsInline = true;
        lbStage.appendChild(v);
        if (window.YuanyaAmbient) window.YuanyaAmbient.duck(true);
      } else {
        const img = document.createElement('img');
        img.src = item.src;
        img.alt = item.title;
        lbStage.appendChild(img);
        if (window.YuanyaAmbient) window.YuanyaAmbient.duck(false);
      }
      lbTitle.textContent = item.title;
      lbCap.textContent = item.cap;
      lb.hidden = false;
      requestAnimationFrame(() => lb.classList.add('open'));
    }

    function closeLightbox() {
      lb.classList.remove('open');
      if (window.YuanyaAmbient) window.YuanyaAmbient.duck(false);
      setTimeout(() => {
        lb.hidden = true;
        lbStage.innerHTML = '';
      }, 240);
    }

    lbClose.addEventListener('click', closeLightbox);
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
    lb.querySelector('.lb-prev').addEventListener('click', () => showLightbox(lbIdx - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => showLightbox(lbIdx + 1));
    document.querySelectorAll('[data-lightbox]').forEach((el) => {
      el.addEventListener('click', () => showLightbox(parseInt(el.dataset.lightbox, 10) || 0));
    });

    // ---------- Order / DIY Modal ----------
    const om = document.getElementById('orderModal');
    const tabBtns = om.querySelectorAll('[data-otab]');
    const panes = om.querySelectorAll('[data-opane]');
    const prodSel = document.getElementById('m-prod');
    const qtyIn = document.getElementById('m-qty');
    const shipRadios = om.querySelectorAll('input[name="mship"]');
    const addrWrap = document.getElementById('m-addrWrap');
    const addrIn = document.getElementById('m-addr');
    const boxHint = document.getElementById('m-boxHint');
    const shipNote = document.getElementById('m-shipNote');
    const totalEl = document.getElementById('m-total');
    const courseSel = document.getElementById('m-course');
    const thanksBox = om.querySelector('.om-thanks');
    const formWrap = om.querySelector('.om-forms');

    function switchOrderTab(tab) {
      thanksBox.hidden = true;
      formWrap.hidden = false;
      tabBtns.forEach((b) => b.classList.toggle('on', b.dataset.otab === tab));
      panes.forEach((p) => p.classList.toggle('on', p.dataset.opane === tab));
    }

    function calcOrder() {
      const opt = prodSel.selectedOptions[0];
      const price = Number(opt.dataset.price || 0);
      const box = Number(opt.dataset.box || 0);
      const qty = Math.max(1, Number(qtyIn.value) || 1);
      const ship = [...shipRadios].find((r) => r.checked).value;
      const sub = price * qty;
      const freeBox = box > 0 && qty >= box;

      addrWrap.hidden = ship === 'pickup';
      addrIn.required = ship !== 'pickup';

      let fee = 0;
      let note = '到農場自取免運';
      if (ship !== 'pickup') {
        if (freeBox) {
          fee = ship === 'cod' ? 30 : 0;
          note = ship === 'cod' ? '已達整箱免運（貨到付款 +NT$30）' : '已達整箱免運！';
        } else {
          fee = ship === 'cod' ? 180 : 150;
          note = ship === 'cod' ? '宅配 NT$150 + 貨到付款 NT$30' : '宅配運費 NT$150';
        }
      }
      boxHint.textContent = box > 0
        ? (freeBox ? `已滿 ${box} 包整箱門檻，享免運優惠` : `再加 ${box - qty} 包（滿 ${box} 包）即享整箱免運`)
        : '本品項不適用整箱免運規則';
      shipNote.textContent = note;
      totalEl.textContent = 'NT$' + (sub + fee).toLocaleString('zh-Hant');
    }

    function openOrder(tab, preset) {
      switchOrderTab(tab || 'order');
      if (tab === 'order' && preset) {
        prodSel.value = preset;
      } else if (tab === 'diy' && preset) {
        courseSel.value = preset;
      }
      calcOrder();
      om.hidden = false;
      requestAnimationFrame(() => om.classList.add('open'));
    }

    function closeOrder() {
      om.classList.remove('open');
      setTimeout(() => { om.hidden = true; }, 240);
    }

    window.YuanyaUI = { openOrder, closeOrder, showLightbox };

    tabBtns.forEach((b) => b.addEventListener('click', () => switchOrderTab(b.dataset.otab)));
    [prodSel, qtyIn, ...shipRadios].forEach((el) => el.addEventListener('change', calcOrder));
    qtyIn.addEventListener('input', calcOrder);
    om.querySelector('.om-close').addEventListener('click', closeOrder);
    om.addEventListener('click', (e) => { if (e.target === om) closeOrder(); });

    om.querySelectorAll('form').forEach((f) => {
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        formWrap.hidden = true;
        thanksBox.hidden = false;
      });
    });

    document.querySelectorAll('[data-order]').forEach((btn) => {
      btn.addEventListener('click', () => openOrder('order', btn.dataset.order));
    });
    document.querySelectorAll('[data-diy]').forEach((btn) => {
      btn.addEventListener('click', () => openOrder('diy', btn.dataset.diy));
    });
    document.querySelectorAll('[data-open-order]').forEach((btn) => {
      btn.addEventListener('click', () => openOrder(btn.dataset.openOrder));
    });

    // Shop category filter
    const filterBtns = document.querySelectorAll('[data-filter]');
    const shopCards = document.querySelectorAll('.s-card');
    filterBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const cat = b.dataset.filter;
        filterBtns.forEach((x) => x.classList.toggle('on', x === b));
        shopCards.forEach((c) => {
          c.hidden = cat !== 'all' && c.dataset.cat !== cat;
        });
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!lb.hidden) closeLightbox();
        if (!om.hidden) closeOrder();
      }
    });
  });
})();
