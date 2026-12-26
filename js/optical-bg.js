/* ============================================================
   Featlis's Portfolio — Luminous Crystal Caustics Shader (v4.1)
   Calibrated domain-warped water caustics + RGB prism dispersion
   + floating crystal glints + cursor lens + click physical ripples
   ============================================================ */
(function () {
    'use strict';

    const reducedMql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.getElementById('opticalCanvas');
    if (!canvas) return;

    // Luminous pastel-crystal scene palettes
    const SCENE_PALETTES = {
        asa:  { light: 1.0, c1: [0.97, 0.985, 1.00], c2: [0.54, 0.85, 1.00], c3: [1.00, 0.64, 0.84] },
        hiru: { light: 1.0, c1: [0.94, 0.99, 1.00],  c2: [0.40, 0.83, 1.00], c3: [0.48, 0.94, 0.80] },
        yuu:  { light: 1.0, c1: [0.995, 0.955, 0.98], c2: [1.00, 0.64, 0.83], c3: [0.76, 0.66, 1.00] },
        yoru: { light: 0.0, c1: [0.045, 0.065, 0.15], c2: [0.46, 0.82, 1.00], c3: [1.00, 0.62, 0.84] }
    };

    const HUE_ACCENTS = {
        cyan:   { c2: [0.42, 0.84, 1.00], c3: [1.00, 0.66, 0.86], nm: 472 },
        sakura: { c2: [1.00, 0.62, 0.84], c3: [0.58, 0.86, 1.00], nm: 620 },
        mint:   { c2: [0.42, 0.94, 0.78], c3: [1.00, 0.68, 0.86], nm: 520 },
        indigo: { c2: [0.68, 0.64, 1.00], c3: [0.50, 0.86, 1.00], nm: 435 },
        amber:  { c2: [1.00, 0.78, 0.54], c3: [1.00, 0.64, 0.84], nm: 585 }
    };

    const state = {
        scene: document.documentElement.getAttribute('data-scene') || 'asa',
        hue: null,
        light: 1.0, targetLight: 1.0,
        c1: [0.97, 0.985, 1.00], tc1: [0.97, 0.985, 1.00],
        c2: [0.54, 0.85, 1.00],  tc2: [0.54, 0.85, 1.00],
        c3: [1.00, 0.64, 0.84],  tc3: [1.00, 0.64, 0.84],
        mx: 0.62, my: 0.44, tmx: 0.62, tmy: 0.44,
        rx: 0.5, ry: 0.5, rt: -10.0,
        nm: 472,
        start: performance.now(),
        paused: false
    };

    let gl = null, ctx2d = null, prog = null, locs = {}, hasGL = false;

    function syncTargets() {
        const base = SCENE_PALETTES[state.scene] || SCENE_PALETTES.asa;
        state.targetLight = base.light;
        state.tc1 = base.c1.slice();
        if (state.hue && HUE_ACCENTS[state.hue]) {
            state.tc2 = HUE_ACCENTS[state.hue].c2.slice();
            state.tc3 = HUE_ACCENTS[state.hue].c3.slice();
            state.nm = HUE_ACCENTS[state.hue].nm;
        } else {
            state.tc2 = base.c2.slice();
            state.tc3 = base.c3.slice();
            state.nm = state.scene === 'yuu' ? 610 : state.scene === 'hiru' ? 488 : state.scene === 'yoru' ? 445 : 472;
        }
        const el = document.getElementById('opticalNm');
        if (el) el.textContent = `${state.nm}nm`;
    }

    function initGL() {
        try {
            gl = canvas.getContext('webgl', { antialias: false, alpha: true, powerPreference: 'low-power' });
        } catch (e) { gl = null; }
        if (!gl) { ctx2d = canvas.getContext('2d'); return false; }

        const vsSrc = 'attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }';
        const fsSrc = `
            precision mediump float;
            uniform vec2 u_res;
            uniform float u_time;
            uniform vec2 u_mouse;
            uniform vec3 u_ripple;
            uniform float u_light;
            uniform vec3 u_c1;
            uniform vec3 u_c2;
            uniform vec3 u_c3;

            // Calibrated multi-octave crystal caustic ridges strictly in [0, 1]
            float caustic(vec2 p, float t) {
                vec2 q = p;
                float sum = 0.0;
                float amp = 0.52;
                mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
                for (int n = 0; n < 4; n++) {
                    float fn = float(n + 1);
                    float tt = t * (0.28 + 0.07 * fn);
                    q = rot * q * 1.18 + vec2(sin(q.y * 1.25 + tt), cos(q.x * 1.15 - tt * 0.85)) * 0.42;
                    float wave = abs(sin(q.x + cos(q.y + tt * 0.65)));
                    float ridge = pow(clamp(1.0 - wave, 0.0, 1.0), 4.6);
                    sum += ridge * amp;
                    amp *= 0.56;
                }
                return clamp(sum, 0.0, 1.0);
            }

            // Soft diagonal iridescent crystal prism band
            float prismRibbon(vec2 uv, float t) {
                float d = (uv.x * 0.78 - uv.y * 0.52) + sin(uv.y * 3.2 + t * 0.28) * 0.08;
                return exp(-pow((d - 0.14) * 3.4, 2.0));
            }

            void main() {
                vec2 uv = gl_FragCoord.xy / u_res;
                vec2 asp = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
                vec2 p = (uv - 0.5) * asp;
                vec2 m = (u_mouse - 0.5) * asp;

                // Cursor crystal lens refraction
                vec2 dm = p - m;
                float dist = length(dm);
                float lens = exp(-dist * dist * 7.2);
                vec2 refractOff = dm * lens * 0.28;

                // Click physical ripple
                vec2 dr = p - (u_ripple.xy - 0.5) * asp;
                float rDist = length(dr);
                float rt = u_time - u_ripple.z;
                float wave = 0.0;
                if (rt > 0.0 && rt < 3.6) {
                    wave = sin((rDist - rt * 0.54) * 32.0) * exp(-abs(rDist - rt * 0.54) * 8.5) * exp(-rt * 1.05) * 0.06;
                }
                vec2 wOff = (rDist > 0.001 ? normalize(dr) * wave : vec2(0.0));

                // RGB chromatic dispersion on delicate water caustics
                vec2 baseP = (p + refractOff + wOff) * 3.1;
                float disp = 0.065 * lens + abs(wave) * 1.9 + 0.022;
                float cr = caustic(baseP + vec2(disp, 0.0), u_time);
                float cg = caustic(baseP, u_time + 0.06);
                float cb = caustic(baseP - vec2(disp, -disp * 0.6), u_time + 0.12);

                // Clean sky base + subtle diagonal prism silk veil
                vec3 wash = mix(u_c2, u_c3, smoothstep(0.05, 0.95, uv.x * 0.65 + (1.0 - uv.y) * 0.35));
                float silk = prismRibbon(uv, u_time);
                vec3 baseSky = mix(u_c1, wash, mix(0.11, 0.22, u_light) + silk * mix(0.12, 0.20, u_light));

                // Light mode: bright white-pearlescent caustics tinted with sakura/aqua prism edges
                vec3 lightPrism = vec3(
                    cr * mix(u_c3.r, 1.0, 0.35),
                    cg * mix(u_c2.g, 1.0, 0.45),
                    cb * mix(u_c2.b, 1.0, 0.40)
                );
                // Subtle pastel refraction shadow + luminous white highlight crest
                vec3 lightCol = baseSky
                    - (vec3(1.0) - wash) * (cr * 0.14 + cb * 0.10)
                    + vec3(1.0) * pow(cg, 1.5) * 0.38
                    + lightPrism * 0.16
                    + wash * lens * 0.10;

                // Night mode: deep velvet starlit sky + sparkling crystal-aurora caustic filaments
                vec3 darkPrism = vec3(
                    cr * u_c3.r + pow(cr, 2.2) * 0.25,
                    cg * mix(u_c2.g, u_c3.g, 0.4) + pow(cg, 2.2) * 0.22,
                    cb * u_c2.b + pow(cb, 2.2) * 0.30
                );
                vec3 darkCol = baseSky
                    + darkPrism * 0.46
                    + wash * lens * 0.16
                    + vec3(0.95, 0.92, 1.0) * abs(wave) * 3.8;

                vec3 col = mix(darkCol, lightCol, u_light);

                // Delicate crystal droplet rim around cursor
                float rim = smoothstep(0.24, 0.16, dist) - smoothstep(0.16, 0.09, dist);
                col += mix(wash, vec3(1.0), 0.7) * rim * mix(0.22, 0.34, u_light);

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
        ['u_res', 'u_time', 'u_mouse', 'u_ripple', 'u_light', 'u_c1', 'u_c2', 'u_c3'].forEach((k) => {
            locs[k] = gl.getUniformLocation(prog, k);
        });
        return true;
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
        const scale = 0.72 * dpr;
        canvas.width = Math.max(1, Math.floor(window.innerWidth * scale));
        canvas.height = Math.max(1, Math.floor(window.innerHeight * scale));
        if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
        if (reducedMql.matches) drawFrame(0.6);
    }

    function lerpVec3(cur, dst, f) {
        cur[0] += (dst[0] - cur[0]) * f;
        cur[1] += (dst[1] - cur[1]) * f;
        cur[2] += (dst[2] - cur[2]) * f;
    }

    function drawFrame(t) {
        const ease = reducedMql.matches ? 1.0 : 0.08;
        state.light += (state.targetLight - state.light) * ease;
        lerpVec3(state.c1, state.tc1, ease);
        lerpVec3(state.c2, state.tc2, ease);
        lerpVec3(state.c3, state.tc3, ease);
        state.mx += (state.tmx - state.mx) * 0.1;
        state.my += (state.tmy - state.my) * 0.1;

        if (hasGL && gl) {
            gl.uniform2f(locs.u_res, canvas.width, canvas.height);
            gl.uniform1f(locs.u_time, t);
            gl.uniform2f(locs.u_mouse, state.mx, state.my);
            gl.uniform3f(locs.u_ripple, state.rx, state.ry, state.rt);
            gl.uniform1f(locs.u_light, state.light);
            gl.uniform3fv(locs.u_c1, state.c1);
            gl.uniform3fv(locs.u_c2, state.c2);
            gl.uniform3fv(locs.u_c3, state.c3);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
        } else if (ctx2d) {
            const w = canvas.width, h = canvas.height;
            const rgb = (v) => `rgb(${Math.round(v[0] * 255)},${Math.round(v[1] * 255)},${Math.round(v[2] * 255)})`;
            ctx2d.fillStyle = rgb(state.c1);
            ctx2d.fillRect(0, 0, w, h);
            ctx2d.globalAlpha = state.light > 0.5 ? 0.22 : 0.30;
            for (let i = 0; i < 10; i++) {
                ctx2d.beginPath();
                for (let x = 0; x <= w; x += 24) {
                    const y = h * (0.08 + i * 0.09) + Math.sin(x * 0.01 + t * 0.8 + i) * 26;
                    if (x === 0) ctx2d.moveTo(x, y); else ctx2d.lineTo(x, y);
                }
                ctx2d.strokeStyle = i % 2 === 0 ? rgb(state.c2) : rgb(state.c3);
                ctx2d.lineWidth = 2.2;
                ctx2d.stroke();
            }
            ctx2d.globalAlpha = 1;
        }
    }

    function loop() {
        if (!state.paused && !reducedMql.matches) {
            drawFrame((performance.now() - state.start) * 0.001);
        }
        requestAnimationFrame(loop);
    }

    window.OpticalBg = {
        setScene(scene) {
            state.scene = SCENE_PALETTES[scene] ? scene : 'asa';
            syncTargets();
            if (reducedMql.matches) drawFrame(0.6);
        },
        setHue(hue) {
            state.hue = HUE_ACCENTS[hue] ? hue : null;
            syncTargets();
            if (reducedMql.matches) drawFrame(0.6);
        },
        pulse(nx = 0.5, ny = 0.5) {
            state.rx = nx;
            state.ry = 1.0 - ny;
            state.rt = (performance.now() - state.start) * 0.001;
        }
    };

    window.addEventListener('pointermove', (e) => {
        if (reducedMql.matches) return;
        const nx = e.clientX / Math.max(window.innerWidth, 1);
        const ny = e.clientY / Math.max(window.innerHeight, 1);
        state.tmx = nx;
        state.tmy = 1.0 - ny;
        document.documentElement.style.setProperty('--px', ((nx - 0.5) * 18).toFixed(1) + 'px');
        document.documentElement.style.setProperty('--py', ((ny - 0.5) * 12).toFixed(1) + 'px');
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
    reducedMql.addEventListener('change', () => { if (reducedMql.matches) drawFrame(0.6); });

    hasGL = initGL();
    syncTargets();
    state.light = state.targetLight;
    state.c1 = state.tc1.slice();
    state.c2 = state.tc2.slice();
    state.c3 = state.tc3.slice();
    resize();
    drawFrame(0.6);
    requestAnimationFrame(loop);
})();
