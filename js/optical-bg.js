/* ============================================================
   Featlis's Portfolio — Real-Time Optical Caustics Engine (03)
   GLSL Fragment Shader (WebGL) + Lightweight Canvas2D Fallback
   Reacts to: Scene (asa/hiru/yuu/yoru), Wavelength Presets,
              Scroll Chapter Shifts, Pointer Lens, Click Ripples
   ============================================================ */
(function () {
    'use strict';

    const reducedMql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.getElementById('opticalCanvas');
    if (!canvas) return;

    // Scene base palettes (c1 = background base, c2 = primary prism, c3 = secondary prism)
    const SCENE_PALETTES = {
        asa:  { light: 1.0, c1: [0.94, 0.97, 1.00], c2: [0.24, 0.72, 0.98], c3: [0.98, 0.48, 0.72] },
        hiru: { light: 1.0, c1: [0.90, 0.97, 1.00], c2: [0.12, 0.68, 0.96], c3: [0.18, 0.84, 0.66] },
        yuu:  { light: 1.0, c1: [0.97, 0.93, 0.98], c2: [0.95, 0.45, 0.72], c3: [0.64, 0.52, 0.96] },
        yoru: { light: 0.0, c1: [0.03, 0.06, 0.14], c2: [0.24, 0.72, 1.00], c3: [0.98, 0.48, 0.76] }
    };

    // Accent wavelength overrides (when hovering/opening works or scrolling chapters)
    const HUE_ACCENTS = {
        cyan:   { c2: [0.18, 0.72, 1.00], c3: [0.96, 0.46, 0.72], nm: 472 },
        sakura: { c2: [0.98, 0.46, 0.74], c3: [0.52, 0.78, 1.00], nm: 620 },
        mint:   { c2: [0.18, 0.86, 0.66], c3: [0.96, 0.54, 0.78], nm: 520 },
        indigo: { c2: [0.46, 0.52, 0.98], c3: [0.26, 0.78, 0.98], nm: 435 },
        amber:  { c2: [0.96, 0.68, 0.24], c3: [0.96, 0.48, 0.70], nm: 585 }
    };

    const state = {
        scene: document.documentElement.getAttribute('data-scene') || 'asa',
        hue: null,
        light: 1.0,
        targetLight: 1.0,
        c1: [0.94, 0.97, 1.00], tc1: [0.94, 0.97, 1.00],
        c2: [0.24, 0.72, 0.98], tc2: [0.24, 0.72, 0.98],
        c3: [0.98, 0.48, 0.72], tc3: [0.98, 0.48, 0.72],
        mx: 0.62, my: 0.44, tmx: 0.62, tmy: 0.44,
        rx: 0.5, ry: 0.5, rt: -10.0,
        nm: 472,
        start: performance.now(),
        paused: false
    };

    let gl = null;
    let ctx2d = null;
    let prog = null;
    let locs = {};
    let hasGL = false;
    let rafId = 0;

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
        updateReadout();
    }

    function updateReadout() {
        const el = document.getElementById('opticalNm');
        if (el) el.textContent = `${state.nm}nm`;
    }

    function initGL() {
        try {
            gl = canvas.getContext('webgl', { antialias: false, alpha: true, powerPreference: 'low-power' });
        } catch (e) {
            gl = null;
        }
        if (!gl) {
            ctx2d = canvas.getContext('2d');
            return false;
        }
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

            float caustic(vec2 p, float t) {
                vec2 i = p;
                float c = 0.0;
                float inten = 0.058;
                for (int n = 0; n < 4; n++) {
                    float fn = float(n + 1);
                    float tt = t * (0.42 - 0.09 / fn);
                    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
                    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
                }
                c /= 4.0;
                c = 1.18 - pow(c, 1.35);
                return clamp(pow(abs(c), 6.8), 0.0, 1.0);
            }

            void main() {
                vec2 uv = gl_FragCoord.xy / u_res;
                vec2 asp = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
                vec2 p = (uv - 0.5) * asp;
                vec2 m = (u_mouse - 0.5) * asp;

                vec2 dm = p - m;
                float dist = length(dm);
                float lens = exp(-dist * dist * 8.5);
                vec2 refractOff = dm * lens * 0.36;

                vec2 dr = p - (u_ripple.xy - 0.5) * asp;
                float rDist = length(dr);
                float rt = u_time - u_ripple.z;
                float wave = 0.0;
                if (rt > 0.0 && rt < 3.4) {
                    wave = sin((rDist - rt * 0.56) * 34.0) * exp(-abs(rDist - rt * 0.56) * 9.0) * exp(-rt * 1.15) * 0.055;
                }
                vec2 wOff = (rDist > 0.001 ? normalize(dr) * wave : vec2(0.0));

                vec2 baseP = (p + refractOff + wOff) * 2.75;
                float disp = 0.042 * lens + abs(wave) * 1.5 + 0.01;
                float cr = caustic(baseP + vec2(disp, 0.0), u_time);
                float cg = caustic(baseP, u_time + 0.05);
                float cb = caustic(baseP - vec2(disp, -disp * 0.5), u_time + 0.10);

                vec3 grad = mix(u_c1, mix(u_c2, u_c3, uv.x * 0.8 + (1.0 - uv.y) * 0.2), mix(0.24, 0.14, u_light));
                vec3 prism = vec3(
                    cr * mix(u_c3.r, 1.0, 0.42),
                    cg * mix(u_c2.g, 1.0, 0.42),
                    cb * mix(u_c2.b, 1.0, 0.48)
                );

                vec3 darkCol = grad + prism * 0.62 + mix(u_c2, u_c3, 0.5) * lens * 0.24;
                vec3 lightCol = grad + prism * 0.28 - (vec3(1.0) - mix(u_c2, u_c3, uv.x)) * (1.0 - cg) * 0.06 + mix(u_c2, u_c3, 0.5) * lens * 0.12;
                vec3 col = mix(darkCol, lightCol, u_light);

                float rim = smoothstep(0.24, 0.17, dist) - smoothstep(0.17, 0.11, dist);
                col += vec3(1.0, 0.97, 1.0) * rim * mix(0.24, 0.34, u_light);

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
        if (!vs || !fs) {
            ctx2d = canvas.getContext('2d');
            return false;
        }
        prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            ctx2d = canvas.getContext('2d');
            return false;
        }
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
        // Slightly lower internal resolution for crisp 60fps across laptops/phones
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
            ctx2d.globalAlpha = state.light > 0.5 ? 0.16 : 0.24;
            for (let i = 0; i < 10; i++) {
                ctx2d.beginPath();
                for (let x = 0; x <= w; x += 24) {
                    const y = h * (0.08 + i * 0.09) + Math.sin(x * 0.01 + t * 0.8 + i) * 26;
                    if (x === 0) ctx2d.moveTo(x, y); else ctx2d.lineTo(x, y);
                }
                ctx2d.strokeStyle = i % 2 === 0 ? rgb(state.c2) : rgb(state.c3);
                ctx2d.lineWidth = 2;
                ctx2d.stroke();
            }
            ctx2d.globalAlpha = 1;
        }
    }

    function loop() {
        if (!state.paused && !reducedMql.matches) {
            drawFrame((performance.now() - state.start) * 0.001);
        }
        rafId = requestAnimationFrame(loop);
    }

    // Public controller for script.js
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

    // Pointer refraction + subtle CSS parallax coords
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
        const nx = e.clientX / Math.max(window.innerWidth, 1);
        const ny = e.clientY / Math.max(window.innerHeight, 1);
        window.OpticalBg.pulse(nx, ny);
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
        state.paused = document.hidden;
    });
    window.addEventListener('resize', resize, { passive: true });
    reducedMql.addEventListener('change', () => {
        if (reducedMql.matches) drawFrame(0.6);
    });

    hasGL = initGL();
    syncTargets();
    state.light = state.targetLight;
    state.c1 = state.tc1.slice();
    state.c2 = state.tc2.slice();
    state.c3 = state.tc3.slice();
    resize();
    drawFrame(0.6);
    rafId = requestAnimationFrame(loop);
})();
