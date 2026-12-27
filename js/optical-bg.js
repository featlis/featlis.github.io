/* ============================================================
   FEATLIS v9.0 — LIVING IRIDESCENT CRYSTAL DEWDROP WALLPAPER
   Smooth 60fps floating pearl-rainbow crystal bubbles + click ripples
   ============================================================ */
(function () {
    'use strict';

    const canvas = document.getElementById('dewWall');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0;
    let H = 0;

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = Math.max(1, Math.floor(window.innerWidth * dpr));
        H = Math.max(1, Math.floor(window.innerHeight * dpr));
        canvas.width = W;
        canvas.height = H;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const drops = Array.from({ length: 15 }, (_, i) => ({
        x: (i * 0.173 + 0.06) % 1,
        y: (i * 0.271 + 0.09) % 1,
        r: 20 + (i % 5) * 16,
        sp: 0.00014 + (i % 4) * 0.00007,
        hue: (i * 46 + 195) % 360
    }));

    const ripples = [];
    let t = 0;

    function isDark() {
        return document.documentElement.getAttribute('data-mode') === 'dark';
    }

    function drawFrame() {
        t += 0.01;
        const dark = isDark();
        ctx.clearRect(0, 0, W, H);

        for (let i = 0; i < drops.length; i++) {
            const d = drops[i];
            if (!reduceMotion) {
                d.y -= d.sp;
                if (d.y < -0.12) d.y = 1.12;
            }
            const px = (d.x + Math.sin(t + d.hue) * 0.015) * W;
            const py = d.y * H;
            const rr = d.r * dpr * 0.88;

            const g = ctx.createRadialGradient(px - rr * 0.3, py - rr * 0.3, rr * 0.08, px, py, rr);
            g.addColorStop(0, dark ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.92)');
            g.addColorStop(0.55, `hsla(${d.hue}, 88%, ${dark ? 65 : 78}%, ${dark ? 0.14 : 0.16})`);
            g.addColorStop(0.90, `hsla(${(d.hue + 55) % 360}, 92%, ${dark ? 62 : 72}%, ${dark ? 0.22 : 0.25})`);
            g.addColorStop(1, 'rgba(255, 255, 255, 0)');

            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, rr, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = `hsla(${d.hue}, 85%, ${dark ? 72 : 70}%, ${dark ? 0.26 : 0.30})`;
            ctx.lineWidth = 1.1 * dpr;
            ctx.stroke();
        }

        // Expanding translucent crystal click ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += 4.5 * dpr;
            rp.alpha *= 0.94;
            if (rp.alpha < 0.02) {
                ripples.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.strokeStyle = dark
                ? `rgba(96, 205, 255, ${rp.alpha})`
                : `rgba(0, 103, 192, ${rp.alpha * 0.7})`;
            ctx.lineWidth = 1.6 * dpr;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        if (!reduceMotion) requestAnimationFrame(drawFrame);
    }

    drawFrame();

    window.DewWall = {
        pulse(clientX, clientY) {
            if (reduceMotion) return;
            ripples.push({
                x: (clientX != null ? clientX : window.innerWidth * 0.5) * dpr,
                y: (clientY != null ? clientY : window.innerHeight * 0.5) * dpr,
                r: 8 * dpr,
                alpha: 0.55
            });
            if (ripples.length > 6) ripples.shift();
        },
        redraw() {
            if (reduceMotion) drawFrame();
        }
    };
})();
