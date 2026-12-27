/* ============================================================
   Featlis's Portfolio — Silky Iridescent Light-Ribbon Shader (v5.0)
   Apple Liquid Glass-inspired flowing sakura/aqua/lilac silk waves,
   crystal dust bokeh, cursor magnetic refraction, click light rings
   ============================================================ */
(function () {
    'use strict';

    const reducedMql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.getElementById('opticalCanvas');
    if (!canvas) return;

    // 4 Madoiro time-of-day atmospheric palettes
    const SCENE_PALETTES = {
        asa:  { light: 1.0, bg1: [0.985, 0.992, 1.00], bg2: [0.945, 0.965, 1.00], c1: [1.00, 0.56, 0.78], c2: [0.36, 0.80, 1.00], c3: [0.56, 0.94, 0.82] },
        hiru: { light: 1.0, bg1: [0.965, 0.996, 1.00], bg2: [0.910, 0.975, 1.00], c1: [0.24, 0.78, 1.00], c2: [0.38, 0.92, 0.80], c3: [0.68, 0.72, 1.00] },
        yuu:  { light: 1.0, bg1: [0.998, 0.975, 0.99], bg2: [0.985, 0.935, 0.97], c1: [1.00, 0.50, 0.74], c2: [0.74, 0.56, 1.00], c3: [1.00, 0.76, 0.62] },
        yoru: { light: 0.0, bg1: [0.025, 0.032, 0.085], bg2: [0.065, 0.055, 0.155], c1: [1.00, 0.42, 0.72], c2: [0.24, 0.78, 1.00], c3: [0.66, 0.54, 1.00] }
    };

    const HUE_ACCENTS = {
        cyan:   { c1: [0.26, 0.80, 1.00], c2: [0.62, 0.72, 1.00], c3: [0.46, 0.94, 0.84], nm: 472 },
        sakura: { c1: [1.00, 0.52, 0.78], c2: [0.74, 0.62, 1.00], c3: [0.42, 0.84, 1.00], nm: 620 },
        mint:   { c1: [0.36, 0.92, 0.78], c2: [0.34, 0.82, 1.00], c3: [1.00, 0.64, 0.84], nm: 520 },
        indigo: { c1: [0.64, 0.56, 1.00], c2: [0.34, 0.80, 1.00], c3: [1.00, 0.58, 0.82], nm: 435 },
        amber:  { c1: [1.00, 0.72, 0.48], c2: [1.00, 0.54, 0.76], c3: [0.56, 0.82, 1.00], nm: 585 }
    };

    const state = {
        scene: document.documentElement.getAttribute('data-scene') || 'asa',
        hue: null,
        light: 1.0, targetLight: 1.0,
        bg1: [0.985, 0.992, 1.00], tbg1: [0.985, 0.992, 1.00],
        bg2: [0.945, 0.965, 1.00], tbg2: [0.945, 0.965, 1.00],
        c1: [1.00, 0.56, 0.78], tc1: [1.00, 0.56, 0.78],
        c2: [0.36, 0.80, 1.00], tc2: [0.36, 0.80, 1.00],
        c3: [0.56, 0.94, 0.82], tc3: [0.56, 0.94, 0.82],
        mx: 0.52, my: 0.55, tmx: 0.52, tmy: 0.55,
        rx: 0.5, ry: 0.5, rt: -10.0,
        nm: 472,
        start: performance.now(),
        paused: false
    };

    let gl = null, ctx2d = null, prog = null, locs = {}, hasGL = false;

    function syncTargets() {
        const base = SCENE_PALETTES[state.scene] || SCENE_PALETTES.asa;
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
            state.nm = state.scene === 'yuu' ? 610 : state.scene === 'hiru' ? 488 : state.scene === 'yoru' ? 445 : 472;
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
            uniform vec3 u_ripple;
            uniform float u_light;
            uniform vec3 u_bg1;
            uniform vec3 u_bg2;
            uniform vec3 u_c1;
            uniform vec3 u_c2;
            uniform vec3 u_c3;

            // Smooth silky light-ribbon wave (core + wide luminous halo)
            vec2 silkRibbon(vec2 p, float t, float freq, float phase, float yOff, float slope, float width) {
                float curve = yOff
                    + p.x * slope
                    + sin(p.x * freq + t * 0.42 + phase) * 0.19
                    + cos(p.x * (freq * 1.75) - t * 0.30 + phase * 1.4) * 0.075;
                float d = abs(p.y - curve);
                float core = exp(-pow(d / width, 2.0));
                float aura = exp(-d * (2.6 / max(width * 8.0, 0.35)));
                return vec2(core, aura);
            }

            // Delicate floating diamond-dust sparkle lattice
            float sparkle(vec2 uv, float t) {
                vec2 g = uv * 14.0;
                vec2 id = floor(g);
                vec2 gv = fract(g) - 0.5;
                float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
                if (h < 0.86) return 0.0;
                vec2 off = vec2(sin(t * 0.6 + h * 18.0), cos(t * 0.5 + h * 24.0)) * 0.22;
                float dist = length(gv - off);
                float twinkle = 0.5 + 0.5 * sin(t * 2.2 + h * 40.0);
                return smoothstep(0.09, 0.0, dist) * twinkle;
            }

            void main() {
                vec2 uv = gl_FragCoord.xy / u_res;
                vec2 asp = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
                vec2 p = (uv - 0.5) * asp;
                vec2 m = (u_mouse - 0.5) * asp;

                // Gentle cursor liquid lens bend
                vec2 dm = p - m;
                float mDist = length(dm);
                float lens = exp(-mDist * mDist * 4.2);
                vec2 warped = p - dm * lens * 0.14;

                // Click physical expanding light ring
                vec2 dr = p - (u_ripple.xy - 0.5) * asp;
                float rDist = length(dr);
                float rt = u_time - u_ripple.z;
                float ring = 0.0;
                if (rt > 0.0 && rt < 3.2) {
                    float front = rt * 0.62;
                    float wave = sin((rDist - front) * 26.0) * exp(-abs(rDist - front) * 9.0) * exp(-rt * 1.15);
                    warped += (rDist > 0.001 ? normalize(dr) * wave * 0.04 : vec2(0.0));
                    ring = exp(-abs(rDist - front) * 24.0) * exp(-rt * 1.25);
                }

                // Clean porcelain-sky (light) or midnight-sapphire (night) gradient
                vec3 base = mix(u_bg1, u_bg2, smoothstep(0.0, 1.0, uv.y * 0.7 + uv.x * 0.3));

                // 3 sweeping silky iridescent light ribbons (inspired by Liquid Glass keynote waves)
                vec2 r1 = silkRibbon(warped, u_time,        2.25, 0.4,  0.14, -0.18, 0.036);
                vec2 r2 = silkRibbon(warped, u_time * 0.92, 1.95, 2.5, -0.06,  0.22, 0.044);
                vec2 r3 = silkRibbon(warped, u_time * 1.08, 2.60, 4.7, -0.24, -0.12, 0.032);

                // Subtle chromatic ribbon blending along X
                vec3 col1 = mix(u_c1, u_c2, smoothstep(-0.7, 0.7, warped.x));
                vec3 col2 = mix(u_c2, u_c3, smoothstep(-0.7, 0.7, -warped.x));
                vec3 col3 = mix(u_c3, u_c1, smoothstep(-0.6, 0.6, warped.x));

                // Fine prism highlight filament inside each silk ribbon
                float filament = pow(r1.x, 2.8) * 0.55 + pow(r2.x, 2.8) * 0.50 + pow(r3.x, 2.8) * 0.45;
                float glints = sparkle(uv + vec2(u_time * 0.004, -u_time * 0.003), u_time);

                // Light mode: watercolor pastel silk veil + glowing white specular ribbons
                vec3 lightMix = base;
                lightMix = mix(lightMix, mix(col1, vec3(1.0), 0.32), r1.y * 0.34);
                lightMix = mix(lightMix, mix(col2, vec3(1.0), 0.30), r2.y * 0.32);
                lightMix = mix(lightMix, mix(col3, vec3(1.0), 0.36), r3.y * 0.26);
                lightMix += vec3(1.0) * filament * 0.48;
                lightMix += mix(col1, vec3(1.0), 0.55) * ring * 0.38;
                lightMix += vec3(1.0) * glints * 0.55;

                // Night mode: velvety deep cosmos + luminous sakura-aqua-lilac silk aurora!
                vec3 darkMix = base;
                darkMix += col1 * (r1.y * 0.42 + r1.x * 0.46);
                darkMix += col2 * (r2.y * 0.38 + r2.x * 0.42);
                darkMix += col3 * (r3.y * 0.30 + r3.x * 0.34);
                darkMix += vec3(0.98, 0.94, 1.0) * filament * 0.62;
                darkMix += mix(u_c2, u_c1, 0.5) * lens * 0.14;
                darkMix += mix(u_c1, vec3(1.0), 0.5) * ring * 0.55;
                darkMix += mix(vec3(1.0), u_c2, 0.3) * glints * 0.72;

                vec3 col = mix(darkMix, lightMix, u_light);

                // Subtle crystal orb rim around cursor
                float rim = smoothstep(0.20, 0.13, mDist) - smoothstep(0.13, 0.07, mDist);
                col += vec3(1.0) * rim * mix(0.16, 0.26, u_light);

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
        ['u_res', 'u_time', 'u_mouse', 'u_ripple', 'u_light', 'u_bg1', 'u_bg2', 'u_c1', 'u_c2', 'u_c3'].forEach((k) => {
            locs[k] = gl.getUniformLocation(prog, k);
        });
        return true;
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
        const scale = 0.78 * dpr;
        canvas.width = Math.max(1, Math.floor(window.innerWidth * scale));
        canvas.height = Math.max(1, Math.floor(window.innerHeight * scale));
        if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
        if (reducedMql.matches) drawFrame(1.4);
    }

    function lerpVec3(cur, dst, f) {
        cur[0] += (dst[0] - cur[0]) * f;
        cur[1] += (dst[1] - cur[1]) * f;
        cur[2] += (dst[2] - cur[2]) * f;
    }

    function drawFrame(t) {
        const ease = reducedMql.matches ? 1.0 : 0.08;
        state.light += (state.targetLight - state.light) * ease;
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
            [state.c1, state.c2, state.c3].forEach((c, idx) => {
                ctx2d.beginPath();
                for (let x = 0; x <= w; x += 20) {
                    const y = h * (0.28 + idx * 0.22) + Math.sin(x * 0.008 + t * 0.6 + idx * 2) * (h * 0.12);
                    if (x === 0) ctx2d.moveTo(x, y); else ctx2d.lineTo(x, y);
                }
                ctx2d.strokeStyle = rgb(c, state.light > 0.5 ? 0.28 : 0.45);
                ctx2d.lineWidth = Math.max(18, h * 0.06);
                ctx2d.stroke();
            });
        }
    }

    function loop() {
        if (!state.paused && !reducedMql.matches) {
            drawFrame((performance.now() - state.start) * 0.001 + 1.4);
        }
        requestAnimationFrame(loop);
    }

    window.OpticalBg = {
        setScene(scene) {
            state.scene = SCENE_PALETTES[scene] ? scene : 'asa';
            syncTargets();
            if (reducedMql.matches) drawFrame(1.4);
        },
        setHue(hue) {
            state.hue = HUE_ACCENTS[hue] ? hue : null;
            syncTargets();
            if (reducedMql.matches) drawFrame(1.4);
        },
        pulse(nx = 0.5, ny = 0.5) {
            state.rx = nx;
            state.ry = 1.0 - ny;
            state.rt = (performance.now() - state.start) * 0.001 + 1.4;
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

    window.addEventListener('pointerdown', (e) => {
        if (reducedMql.matches) return;
        window.OpticalBg.pulse(
            e.clientX / Math.max(window.innerWidth, 1),
            e.clientY / Math.max(window.innerHeight, 1)
        );
    }, { passive: true });

    document.addEventListener('visibilitychange', () => { state.paused = document.hidden; });
    window.addEventListener('resize', resize, { passive: true });
    reducedMql.addEventListener('change', () => { if (reducedMql.matches) drawFrame(1.4); });

    hasGL = initGL();
    syncTargets();
    state.light = state.targetLight;
    state.bg1 = state.tbg1.slice();
    state.bg2 = state.tbg2.slice();
    state.c1 = state.tc1.slice();
    state.c2 = state.tc2.slice();
    state.c3 = state.tc3.slice();
    resize();
    drawFrame(1.4);
    requestAnimationFrame(loop);
})();
