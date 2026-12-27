/* ============================================================
   Featlis's Portfolio — Stellar Gemstone Prism Shader (v8.0)
   Deep starlight cosmos + glowing sakura/aqua/amethyst prism rays
   + 4-point diamond star flares (✦) + crystal facet shimmer
   + scroll unfurl + pointer lens + click shockwave rings
   ============================================================ */
(function () {
    'use strict';

    const reducedMql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.getElementById('opticalCanvas');
    if (!canvas) return;

    const MODE_PALETTES = {
        nocturne: { light: 0.0, bg1: [0.020, 0.026, 0.072], bg2: [0.055, 0.036, 0.138], c1: [1.00, 0.40, 0.74], c2: [0.22, 0.84, 1.00], c3: [0.64, 0.48, 1.00] },
        daylight: { light: 1.0, bg1: [0.975, 0.986, 1.00],  bg2: [0.935, 0.950, 1.00],  c1: [1.00, 0.50, 0.78], c2: [0.26, 0.80, 1.00], c3: [0.52, 0.92, 0.82] }
    };

    const HUE_ACCENTS = {
        sakura: { c1: [1.00, 0.38, 0.74], c2: [0.78, 0.48, 1.00], c3: [0.28, 0.84, 1.00], nm: 620 },
        cyan:   { c1: [0.18, 0.84, 1.00], c2: [0.56, 0.62, 1.00], c3: [0.38, 0.96, 0.84], nm: 472 },
        mint:   { c1: [0.28, 0.95, 0.78], c2: [0.22, 0.82, 1.00], c3: [1.00, 0.54, 0.80], nm: 520 },
        violet: { c1: [0.68, 0.50, 1.00], c2: [1.00, 0.46, 0.78], c3: [0.28, 0.84, 1.00], nm: 435 }
    };

    const state = {
        mode: document.documentElement.getAttribute('data-theme') === 'light' ? 'daylight' : 'nocturne',
        hue: null,
        light: 0.0, targetLight: 0.0,
        bg1: [0.020, 0.026, 0.072], tbg1: [0.020, 0.026, 0.072],
        bg2: [0.055, 0.036, 0.138], tbg2: [0.055, 0.036, 0.138],
        c1: [1.00, 0.40, 0.74], tc1: [1.00, 0.40, 0.74],
        c2: [0.22, 0.84, 1.00], tc2: [0.22, 0.84, 1.00],
        c3: [0.64, 0.48, 1.00], tc3: [0.64, 0.48, 1.00],
        mx: 0.58, my: 0.50, tmx: 0.58, tmy: 0.50,
        scroll: 0.0, tScroll: 0.0,
        rx: 0.5, ry: 0.5, rt: -10.0,
        nm: 472,
        start: performance.now(),
        paused: false
    };

    let gl = null, ctx2d = null, prog = null, locs = {}, hasGL = false;

    function syncTargets() {
        const base = MODE_PALETTES[state.mode] || MODE_PALETTES.nocturne;
        state.targetLight = base.light;
        state.tbg1 = base.bg1.slice();
        state.tbg2 = base.bg2.slice();
        if (state.hue && HUE_ACCENTS[state.hue]) {
            state.tc1 = HUE_ACCENTS[state.hue].c1.slice();
            state.tc2 = HUE_ACCENTS[state.hue].c2.slice();
            state.tc3 = HUE_ACCENTS[state.hue].c3.slice();
            state.nm = HUE_ACCENTS[state.hue].nm;
        } else {
            state.tc1 = base.c1.slice();
            state.tc2 = base.c2.slice();
            state.tc3 = base.c3.slice();
            state.nm = state.mode === 'daylight' ? 488 : 472;
        }
        const el = document.getElementById('opticalNm');
        if (el) el.textContent = `${state.nm}nm`;
    }

    function initGL() {
        try {
            gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
        } catch (e) { gl = null; }
        if (!gl) { ctx2d = canvas.getContext('2d'); return false; }

        const vsSrc = 'attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }';
        const fsSrc = `
            precision mediump float;
            uniform vec2 u_res;
            uniform float u_time;
            uniform vec2 u_mouse;
            uniform float u_scroll;
            uniform vec3 u_ripple;
            uniform float u_light;
            uniform vec3 u_bg1;
            uniform vec3 u_bg2;
            uniform vec3 u_c1;
            uniform vec3 u_c2;
            uniform vec3 u_c3;

            vec2 prismRibbon(vec2 p, float t, float freq, float phase, float yOff, float slope, float width) {
                float curve = yOff
                    + p.x * slope
                    + sin(p.x * freq + t * 0.42 + phase) * 0.22
                    + cos(p.x * (freq * 1.6) - t * 0.28 + phase * 1.3) * 0.07;
                float d = abs(p.y - curve);
                float core = exp(-pow(d / width, 2.0));
                float bloom = exp(-d * (2.6 / max(width * 9.5, 0.30)));
                return vec2(core, bloom);
            }

            // Sparkling 4-point diamond star flare (✦ anime jewel glint!)
            float diamondStar(vec2 uv, float t) {
                vec2 g = uv * 9.5;
                vec2 id = floor(g);
                vec2 gv = fract(g) - 0.5;
                float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
                if (h < 0.80) return 0.0;
                vec2 off = vec2(sin(t * 0.35 + h * 19.0), cos(t * 0.32 + h * 27.0)) * 0.22;
                vec2 d = abs(gv - off);
                float flare = exp(-d.x * 46.0) * exp(-d.y * 8.0) + exp(-d.y * 46.0) * exp(-d.x * 8.0);
                float core = exp(-length(d) * 26.0);
                float tw = 0.40 + 0.60 * sin(t * 2.4 + h * 50.0);
                return clamp((flare * 0.55 + core) * tw, 0.0, 1.0);
            }

            // Subtle faceted crystal diagonal sheen planes
            float facetPlanes(vec2 p, float t) {
                float a = sin((p.x * 4.2 + p.y * 3.1) + t * 0.16);
                float b = cos((p.x * 3.0 - p.y * 4.8) - t * 0.12);
                return smoothstep(0.65, 0.98, abs(a * b));
            }

            void main() {
                vec2 uv = gl_FragCoord.xy / u_res;
                vec2 asp = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
                vec2 p = (uv - 0.5) * asp;
                vec2 m = (u_mouse - 0.5) * asp;

                float sc = u_scroll * 0.45;
                vec2 ps = p + vec2(sc * 0.18, -sc * 0.26);

                // Pointer gem refraction lens
                vec2 dm = p - m;
                float mDist = length(dm);
                float lens = exp(-mDist * mDist * 4.2);
                vec2 w = ps - dm * lens * 0.15;

                // Click expanding jewel shockwave ring
                vec2 dr = p - (u_ripple.xy - 0.5) * asp;
                float rDist = length(dr);
                float rt = u_time - u_ripple.z;
                float ring = 0.0;
                if (rt > 0.0 && rt < 3.0) {
                    float front = rt * 0.68;
                    float wave = sin((rDist - front) * 28.0) * exp(-abs(rDist - front) * 9.5) * exp(-rt * 1.15);
                    w += (rDist > 0.001 ? normalize(dr) * wave * 0.045 : vec2(0.0));
                    ring = exp(-abs(rDist - front) * 26.0) * exp(-rt * 1.2);
                }

                vec3 base = mix(u_bg1, u_bg2, smoothstep(0.0, 1.0, uv.y * 0.6 + uv.x * 0.4));

                // Sweeping jewel prism beams + RGB dispersion edge
                vec2 s1 = prismRibbon(w, u_time + sc,        2.05, 0.3,  0.18, -0.25, 0.020);
                vec2 s2 = prismRibbon(w, u_time * 0.90 + sc, 1.80, 2.5, -0.10,  0.22, 0.024);
                vec2 s3 = prismRibbon(w, u_time * 1.10 + sc, 2.40, 4.7, -0.26, -0.12, 0.016);

                vec3 col1 = mix(u_c1, u_c2, smoothstep(-0.72, 0.72, w.x));
                vec3 col2 = mix(u_c2, u_c3, smoothstep(-0.72, 0.72, -w.x));
                vec3 col3 = mix(u_c3, u_c1, smoothstep(-0.65, 0.65, w.x));

                float specCore = pow(s1.x, 2.2) * 0.52 + pow(s2.x, 2.2) * 0.44 + pow(s3.x, 2.2) * 0.36;
                float stars = diamondStar(uv + vec2(u_time * 0.003, -u_time * 0.002 - sc * 0.04), u_time);
                float facets = facetPlanes(w, u_time);

                // Starlight Jewel Mode (Default): deep sapphire-velvet + glowing gemstones & diamond flares
                vec3 darkCol = base;
                darkCol += col1 * (s1.y * 0.42 + s1.x * 0.52);
                darkCol += col2 * (s2.y * 0.34 + s2.x * 0.42);
                darkCol += col3 * (s3.y * 0.24 + s3.x * 0.32);
                darkCol += mix(u_c2, u_c1, 0.5) * facets * 0.09;
                darkCol += vec3(1.0, 0.97, 1.0) * specCore * 0.50;
                darkCol += mix(vec3(1.0), u_c2, 0.35) * stars * 0.95;
                darkCol += mix(u_c1, vec3(1.0), 0.5) * ring * 0.65;

                // Daylight Crystal Mode: bright pastel prism silk + diamond glints
                vec3 lightCol = base;
                lightCol = mix(lightCol, mix(col1, vec3(1.0), 0.34), s1.y * 0.34);
                lightCol = mix(lightCol, mix(col2, vec3(1.0), 0.34), s2.y * 0.32);
                lightCol = mix(lightCol, mix(col3, vec3(1.0), 0.38), s3.y * 0.24);
                lightCol += vec3(1.0) * (specCore * 0.45 + stars * 0.68 + facets * 0.10);
                lightCol += mix(col1, vec3(1.0), 0.45) * ring * 0.38;

                vec3 col = mix(darkCol, lightCol, u_light);
                float rim = smoothstep(0.18, 0.11, mDist) - smoothstep(0.11, 0.06, mDist);
                col += vec3(1.0) * rim * mix(0.18, 0.24, u_light);

                gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
            }
        `;
        const compile = (type, src) => {
            const s = gl.createShader(type);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
        };
        const vs = compile(gl.VERTEX_SHADER, vsSrc);
        const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
        if (!vs || !fs) { ctx2d = canvas.getContext('2d'); return false; }
        prog = gl.createProgram();
        gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { ctx2d = canvas.getContext('2d'); return false; }
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'a_pos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ['u_res', 'u_time', 'u_mouse', 'u_scroll', 'u_ripple', 'u_light', 'u_bg1', 'u_bg2', 'u_c1', 'u_c2', 'u_c3'].forEach((k) => {
            locs[k] = gl.getUniformLocation(prog, k);
        });
        return true;
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
        const scale = 0.80 * dpr;
        canvas.width = Math.max(1, Math.floor(window.innerWidth * scale));
        canvas.height = Math.max(1, Math.floor(window.innerHeight * scale));
        if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
        if (reducedMql.matches) drawFrame(1.5);
    }

    function lerpVec3(cur, dst, f) {
        cur[0] += (dst[0] - cur[0]) * f;
        cur[1] += (dst[1] - cur[1]) * f;
        cur[2] += (dst[2] - cur[2]) * f;
    }

    function drawFrame(t) {
        const ease = reducedMql.matches ? 1.0 : 0.08;
        state.light += (state.targetLight - state.light) * ease;
        state.scroll += (state.tScroll - state.scroll) * 0.08;
        lerpVec3(state.bg1, state.tbg1, ease);
        lerpVec3(state.bg2, state.tbg2, ease);
        lerpVec3(state.c1, state.tc1, ease);
        lerpVec3(state.c2, state.tc2, ease);
        lerpVec3(state.c3, state.tc3, ease);
        state.mx += (state.tmx - state.mx) * 0.09;
        state.my += (state.tmy - state.my) * 0.09;

        if (hasGL && gl) {
            gl.uniform2f(locs.u_res, canvas.width, canvas.height);
            gl.uniform1f(locs.u_time, t);
            gl.uniform2f(locs.u_mouse, state.mx, state.my);
            gl.uniform1f(locs.u_scroll, state.scroll);
            gl.uniform3f(locs.u_ripple, state.rx, state.ry, state.rt);
            gl.uniform1f(locs.u_light, state.light);
            gl.uniform3fv(locs.u_bg1, state.bg1);
            gl.uniform3fv(locs.u_bg2, state.bg2);
            gl.uniform3fv(locs.u_c1, state.c1);
            gl.uniform3fv(locs.u_c2, state.c2);
            gl.uniform3fv(locs.u_c3, state.c3);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
        } else if (ctx2d) {
            const w = canvas.width, h = canvas.height;
            const rgb = (v, a = 1) => `rgba(${Math.round(v[0] * 255)},${Math.round(v[1] * 255)},${Math.round(v[2] * 255)},${a})`;
            const grad = ctx2d.createLinearGradient(0, 0, w, h);
            grad.addColorStop(0, rgb(state.bg1));
            grad.addColorStop(1, rgb(state.bg2));
            ctx2d.fillStyle = grad;
            ctx2d.fillRect(0, 0, w, h);
        }
    }

    function loop() {
        if (!state.paused && !reducedMql.matches) {
            drawFrame((performance.now() - state.start) * 0.001 + 1.5);
        }
        requestAnimationFrame(loop);
    }

    window.OpticalBg = {
        setMode(mode) {
            state.mode = mode === 'daylight' ? 'daylight' : 'nocturne';
            syncTargets();
            if (reducedMql.matches) drawFrame(1.5);
        },
        setHue(hue) {
            state.hue = HUE_ACCENTS[hue] ? hue : null;
            syncTargets();
            if (reducedMql.matches) drawFrame(1.5);
        },
        pulse(nx = 0.5, ny = 0.5) {
            state.rx = nx;
            state.ry = 1.0 - ny;
            state.rt = (performance.now() - state.start) * 0.001 + 1.5;
        }
    };

    window.addEventListener('pointermove', (e) => {
        if (reducedMql.matches) return;
        const nx = e.clientX / Math.max(window.innerWidth, 1);
        const ny = e.clientY / Math.max(window.innerHeight, 1);
        state.tmx = nx;
        state.tmy = 1.0 - ny;
        document.documentElement.style.setProperty('--px', ((nx - 0.5) * 20).toFixed(1) + 'px');
        document.documentElement.style.setProperty('--py', ((ny - 0.5) * 14).toFixed(1) + 'px');
    }, { passive: true });

    window.addEventListener('scroll', () => {
        const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        state.tScroll = window.scrollY / maxS;
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
        if (reducedMql.matches) return;
        window.OpticalBg.pulse(
            e.clientX / Math.max(window.innerWidth, 1),
            e.clientY / Math.max(window.innerHeight, 1)
        );
    }, { passive: true });

    document.addEventListener('visibilitychange', () => { state.paused = document.hidden; });
    window.addEventListener('resize', resize, { passive: true });
    reducedMql.addEventListener('change', () => { if (reducedMql.matches) drawFrame(1.5); });

    hasGL = initGL();
    syncTargets();
    state.light = state.targetLight;
    state.bg1 = state.tbg1.slice();
    state.bg2 = state.tbg2.slice();
    state.c1 = state.tc1.slice();
    state.c2 = state.tc2.slice();
    state.c3 = state.tc3.slice();
    resize();
    drawFrame(1.5);
    requestAnimationFrame(loop);
})();
