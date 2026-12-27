/* ============================================================
   Featlis's Portfolio — Madoiro Atelier Kinetic Engine (v6.0)
   - 4-Scene Time Switcher (朝 / 昼 / 夕 / 夜) + Madoiro Swatch Sync
   - Floating Bottom Liquid Glass Dock + Live Spectrum Gem Cycle
   - Interactive Hero ClipFlyout Live Preview Chips
   - Spatial Showcase Theatre Switcher (01–05) + Keyboard Arrows
   - Subtle 3D Glass Tilt + VisionOS Specular Pointer Highlight
   - Live GitHub Console + Ctrl+K Command Palette + PJAX
   ============================================================ */
(function () {
    'use strict';

    const SCENES = ['asa', 'hiru', 'yuu', 'yoru'];
    const SCENE_LABELS = { asa: '朝', hiru: '昼', yuu: '夕', yoru: '夜' };
    const SCENE_POETIC = { asa: '朝露の窓', hiru: '晴天の窓', yuu: '桜昏の窓', yoru: '星夜の窓' };
    const HUE_CYCLE = [null, 'cyan', 'sakura', 'mint', 'indigo'];
    const HUE_NAMES = { auto: '自動', cyan: '蒼光', sakura: '桜光', mint: '若葉', indigo: '星藍' };

    let toastTimer = null;
    let clockTimer = null;
    let typingTimers = [];
    let countObserver = null;
    let revealObserver = null;
    let opticalObserver = null;
    let lockedHue = null;
    let isNavigating = false;

    const isReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFileProtocol = () => location.protocol === 'file:';

    function resolveAppUrl(slug) {
        if (!slug || slug === './' || slug === 'index') return isFileProtocol() ? 'index.html' : './';
        const [base, hash] = slug.split('#');
        const target = isFileProtocol() ? `${base}.html` : base;
        return hash ? `${target}#${hash}` : target;
    }

    function getStorage(store, key) { try { return store.getItem(key); } catch (e) { return null; } }
    function setStorage(store, key, val) { try { store.setItem(key, val); } catch (e) { /* noop */ } }
    function removeStorage(store, key) { try { store.removeItem(key); } catch (e) { /* noop */ } }

    function normalizePath(rawPath) {
        let p = rawPath.split('?')[0].split('#')[0];
        p = p.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
        const seg = p.split('/').filter(Boolean).pop();
        return seg || 'index';
    }

    /* ---------- 4-Scene Time Switcher ---------- */
    function detectDefaultScene() {
        const saved = getStorage(localStorage, 'scene');
        if (SCENES.includes(saved)) return saved;
        if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'yoru';
        try {
            const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', hour: 'numeric', hour12: false }).format(new Date())) % 24;
            if (h >= 5 && h < 11) return 'asa';
            if (h >= 11 && h < 17) return 'hiru';
            if (h >= 17 && h < 20) return 'yuu';
            return 'asa';
        } catch (e) { return 'asa'; }
    }

    function applyScene(scene, persist = false) {
        const valid = SCENES.includes(scene) ? scene : 'asa';
        const isDark = valid === 'yoru';
        document.documentElement.setAttribute('data-scene', valid);
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        const metaCS = document.querySelector('meta[name="color-scheme"]');
        if (metaCS) metaCS.content = isDark ? 'dark' : 'light';
        if (persist) setStorage(localStorage, 'scene', valid);

        document.querySelectorAll('[data-scene-btn]').forEach((btn) => {
            const active = btn.getAttribute('data-scene-btn') === valid;
            btn.classList.toggle('on', active);
            btn.setAttribute('aria-pressed', String(active));
        });

        const metaEl = document.getElementById('metaScene');
        if (metaEl) metaEl.textContent = SCENE_POETIC[valid] || SCENE_LABELS[valid];

        if (window.OpticalBg) {
            window.OpticalBg.setScene(valid);
            window.OpticalBg.pulse(0.72, 0.14);
        }
    }

    function cycleScene() {
        const cur = document.documentElement.getAttribute('data-scene') || 'asa';
        const next = SCENES[(SCENES.indexOf(cur) + 1) % SCENES.length];
        applyScene(next, true);
        return next;
    }

    function syncWaveButtons(hue) {
        const key = hue || 'auto';
        document.querySelectorAll('[data-wave-btn]').forEach((b) => {
            const on = b.getAttribute('data-wave-btn') === key;
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', String(on));
        });
    }

    function setSpectrumHue(hue, toast = false) {
        lockedHue = hue === 'auto' || !hue ? null : hue;
        syncWaveButtons(lockedHue);
        if (window.OpticalBg) {
            window.OpticalBg.setHue(lockedHue);
            window.OpticalBg.pulse(0.5, 0.52);
        }
        if (toast) {
            const lbl = HUE_NAMES[lockedHue || 'auto'] || '自動';
            showToast(`背景の光色を「${lbl}」に切替`);
        }
    }

    function initGlobalChrome() {
        applyScene(detectDefaultScene(), false);
        document.addEventListener('click', (e) => {
            const sBtn = e.target.closest('[data-scene-btn]');
            if (sBtn) {
                const target = sBtn.getAttribute('data-scene-btn');
                applyScene(target, true);
                showToast(`光景を「${SCENE_POETIC[target] || SCENE_LABELS[target]}」へ切替`);
                return;
            }
            const dockHue = e.target.closest('#dockSpectrumBtn');
            if (dockHue) {
                const idx = HUE_CYCLE.indexOf(lockedHue);
                const next = HUE_CYCLE[(idx + 1) % HUE_CYCLE.length];
                setSpectrumHue(next, true);
            }
        });
    }

    /* ---------- Silky Crystal Veil Transition (PJAX) ---------- */
    function fireSlash(onMidpoint) {
        const layer = document.getElementById('slashLayer');
        if (!layer || isReduced()) { if (onMidpoint) onMidpoint(); return; }
        layer.classList.remove('is-slashing');
        void layer.offsetWidth;
        layer.classList.add('is-slashing');
        setTimeout(() => { if (onMidpoint) onMidpoint(); }, 230);
        setTimeout(() => { layer.classList.remove('is-slashing'); }, 580);
    }

    /* ---------- Toast ---------- */
    function ensureToast() {
        let toast = document.getElementById('consoleToast');
        if (toast) return toast;
        toast = document.createElement('div');
        toast.id = 'consoleToast';
        toast.className = 'console-toast';
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.setAttribute('aria-atomic', 'true');
        if ('popover' in HTMLElement.prototype) toast.setAttribute('popover', 'manual');
        const msg = document.createElement('span');
        msg.className = 'toast-msg';
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'toast-close';
        close.setAttribute('aria-label', '閉じる');
        close.textContent = '×';
        close.addEventListener('click', () => hideToast(true));
        toast.append(msg, close);
        (document.getElementById('toastRegion') || document.body).appendChild(toast);
        return toast;
    }

    function hideToast(manual = false) {
        if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
        const toast = document.getElementById('consoleToast');
        if (!toast) return;
        if (typeof toast.hidePopover === 'function') {
            try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch (e) { /* noop */ }
        }
        toast.classList.remove('is-open');
        if (manual) toast.querySelector('.toast-msg').textContent = '';
    }

    function showToast(message) {
        const toast = ensureToast();
        const msg = toast.querySelector('.toast-msg');
        msg.textContent = '';
        requestAnimationFrame(() => { msg.textContent = message; });
        if (typeof toast.showPopover === 'function') {
            try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch (e) { toast.classList.add('is-open'); }
        } else {
            toast.classList.add('is-open');
        }
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => hideToast(false), 3200);
    }

    async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fallback */ }
        }
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        ta.remove();
        return ok;
    }

    function initCopyButtons() {
        document.querySelectorAll('[data-copy]').forEach((btn) => {
            if (btn.dataset.copyBound === '1') return;
            btn.dataset.copyBound = '1';
            const orig = btn.textContent;
            btn.addEventListener('click', async () => {
                const text = btn.getAttribute('data-copy') || '';
                const ok = await copyText(text);
                if (ok) {
                    btn.classList.add('copied');
                    btn.textContent = 'コピー完了';
                    showToast(`コピーしました: ${text}`);
                    setTimeout(() => { btn.classList.remove('copied'); btn.textContent = orig; }, 1600);
                } else {
                    showToast('コピーに失敗しました');
                }
            });
        });
    }

    /* ---------- Hero Clock, Capsule & Live Interactive Demos ---------- */
    function cleanupTyping() {
        typingTimers.forEach(clearTimeout);
        typingTimers = [];
    }

    function initHeroInteractive() {
        const clockEl = document.getElementById('clock');
        if (clockEl) {
            const fmt = new Intl.DateTimeFormat('ja-JP', {
                timeZone: 'Asia/Tokyo',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            });
            const tick = () => {
                if (!clockEl.isConnected) return;
                clockEl.textContent = fmt.format(new Date()) + ' JST';
            };
            tick();
            clockTimer = setInterval(tick, 1000);
        }

        const capsule = document.getElementById('sceneCapsule');
        if (capsule && capsule.dataset.capBound !== '1') {
            capsule.dataset.capBound = '1';
            capsule.addEventListener('click', () => {
                const next = cycleScene();
                showToast(`光景を「${SCENE_POETIC[next]}」へ切替`);
            });
        }

        // Wavelength gem buttons
        document.querySelectorAll('[data-wave-btn]').forEach((btn) => {
            if (btn.dataset.waveBound === '1') return;
            btn.dataset.waveBound = '1';
            btn.addEventListener('click', () => {
                setSpectrumHue(btn.getAttribute('data-wave-btn'), false);
            });
        });

        // Interactive Hero ClipFlyout Mini-Flyout Demo Chips!
        const demoBtns = document.querySelectorAll('[data-cf-demo]');
        const demoOut = document.getElementById('cfDemoOutput');
        const demoLabel = document.getElementById('cfDemoType');
        const DEMO_DATA = {
            color: { type: 'Color · HEX → HSL', out: 'hsl(331°, 100%, 74%) · Contrast AAA', hue: 'sakura' },
            unix:  { type: 'Timestamp · Unix → JST', out: '2026-12-27 15:42:00 +09:00', hue: 'cyan' },
            wsl:   { type: 'Path · Win → WSL', out: '/mnt/c/Users/featlis/Projects', hue: 'mint' },
            ocr:   { type: 'Image · Windows OCR', out: '「透明な手触りを、仕組みごとつくる。」', hue: 'indigo' }
        };
        demoBtns.forEach((btn) => {
            if (btn.dataset.demoBound === '1') return;
            btn.dataset.demoBound = '1';
            btn.addEventListener('click', () => {
                const key = btn.getAttribute('data-cf-demo');
                const entry = DEMO_DATA[key];
                if (!entry) return;
                demoBtns.forEach((b) => {
                    const on = b === btn;
                    b.classList.toggle('on', on);
                    b.setAttribute('aria-pressed', String(on));
                });
                if (demoLabel) demoLabel.textContent = entry.type;
                if (demoOut) demoOut.textContent = entry.out;
                if (window.OpticalBg && !lockedHue) {
                    window.OpticalBg.setHue(entry.hue);
                    window.OpticalBg.pulse(0.74, 0.34);
                }
            });
        });
    }

    /* ---------- Spatial Showcase Theatre (01–05 Interactive Rail + Stage) ---------- */
    function initShowcaseTheatre() {
        const tabs = Array.from(document.querySelectorAll('[data-stage-tab]'));
        const panels = Array.from(document.querySelectorAll('[data-stage-panel]'));
        if (!tabs.length || !panels.length) return;

        const activate = (id, pulse = true) => {
            tabs.forEach((t) => {
                const on = t.getAttribute('data-stage-tab') === id;
                t.classList.toggle('is-active', on);
                t.setAttribute('aria-selected', String(on));
                t.setAttribute('tabindex', on ? '0' : '-1');
            });
            let activeHue = null;
            panels.forEach((p) => {
                const on = p.getAttribute('data-stage-panel') === id;
                p.classList.toggle('is-active', on);
                p.hidden = !on;
                if (on) activeHue = p.getAttribute('data-hue');
            });
            if (pulse && window.OpticalBg && !lockedHue && activeHue) {
                window.OpticalBg.setHue(activeHue);
                window.OpticalBg.pulse(0.62, 0.54);
            }
        };

        tabs.forEach((tab, idx) => {
            if (tab.dataset.tabBound === '1') return;
            tab.dataset.tabBound = '1';
            tab.addEventListener('click', () => activate(tab.getAttribute('data-stage-tab'), true));
            tab.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    const next = tabs[(idx + 1) % tabs.length];
                    activate(next.getAttribute('data-stage-tab'), true);
                    next.focus();
                } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
                    activate(prev.getAttribute('data-stage-tab'), true);
                    prev.focus();
                }
            });
        });
    }

    /* ---------- Scroll-Driven Optical Hue ---------- */
    function initOpticalScroll() {
        const chapters = document.querySelectorAll('[data-optical-hue]');
        if (!chapters.length || !('IntersectionObserver' in window) || !window.OpticalBg) return;
        opticalObserver = new IntersectionObserver((entries) => {
            if (lockedHue) return;
            entries.forEach((en) => {
                if (!en.isIntersecting) return;
                const hue = en.target.getAttribute('data-optical-hue');
                window.OpticalBg.setHue(hue === 'auto' ? null : hue);
            });
        }, { threshold: 0.35 });
        chapters.forEach((c) => opticalObserver.observe(c));
    }

    /* ---------- VisionOS Specular Glass & Subtle 3D Tilt ---------- */
    function initSpecularAndTilt() {
        if (isReduced()) return;
        const specEls = document.querySelectorAll('.dock-nav, .corner-pill, .glass-card, .hero-spotlight, .mini-bento-tile, .stage-canvas, .bot-bento-card, .work-panel, .plate, .page-hero');
        specEls.forEach((el) => {
            if (el.dataset.specBound === '1') return;
            el.dataset.specBound = '1';
            const hasTilt = el.hasAttribute('data-tilt');
            el.addEventListener('pointermove', (e) => {
                const rect = el.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const px = (e.clientX - rect.left) / rect.width;
                const py = (e.clientY - rect.top) / rect.height;
                el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
                el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
                if (hasTilt) {
                    const rx = (0.5 - py) * 5.5;
                    const ry = (px - 0.5) * 5.5;
                    el.style.setProperty('--rx', rx.toFixed(2) + 'deg');
                    el.style.setProperty('--ry', ry.toFixed(2) + 'deg');
                }
            }, { passive: true });
            if (hasTilt) {
                el.addEventListener('pointerleave', () => {
                    el.style.setProperty('--rx', '0deg');
                    el.style.setProperty('--ry', '0deg');
                }, { passive: true });
            }
        });
    }

    /* ---------- Count-up & Scroll Reveal ---------- */
    function initCounts() {
        const nums = document.querySelectorAll('[data-count]');
        if (!nums.length) return;
        if (isReduced() || !('IntersectionObserver' in window)) {
            nums.forEach((n) => { n.textContent = n.getAttribute('data-count'); });
            return;
        }
        countObserver = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (!en.isIntersecting) return;
                const el = en.target;
                countObserver.unobserve(el);
                const end = Number(el.getAttribute('data-count') || '0');
                const t0 = performance.now();
                const dur = 680;
                const run = (now) => {
                    const k = Math.min(1, (now - t0) / dur);
                    el.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 3))));
                    if (k < 1) requestAnimationFrame(run);
                };
                requestAnimationFrame(run);
            });
        }, { threshold: 0.35 });
        nums.forEach((n) => countObserver.observe(n));
    }

    function initReveal() {
        const targets = document.querySelectorAll('.bot-bento-card, .work-panel, .split-reveal');
        if (!targets.length || isReduced() || !('IntersectionObserver' in window)) return;
        const cutoff = window.innerHeight * 0.98;
        const pending = [];
        targets.forEach((el) => {
            if (el.getBoundingClientRect().top > cutoff) {
                el.classList.add('reveal-pending');
                pending.push(el);
            }
        });
        if (!pending.length) return;
        revealObserver = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (!en.isIntersecting) return;
                en.target.classList.add('is-revealed');
                revealObserver.unobserve(en.target);
            });
        }, { threshold: 0.05 });
        pending.forEach((el) => revealObserver.observe(el));
    }

    /* ---------- Filter Chips (Skills & Apps Catalog) ---------- */
    function initFilters() {
        document.querySelectorAll('[data-filter-group]').forEach((bar) => {
            if (bar.dataset.filterBound === '1') return;
            bar.dataset.filterBound = '1';
            const group = bar.getAttribute('data-filter-group');
            const buttons = bar.querySelectorAll('[data-filter]');
            buttons.forEach((btn) => {
                btn.addEventListener('click', () => {
                    const val = btn.getAttribute('data-filter');
                    buttons.forEach((b) => {
                        const active = b === btn;
                        b.classList.toggle('on', active);
                        b.setAttribute('aria-pressed', String(active));
                    });
                    document.querySelectorAll(`[data-group="${group}"]`).forEach((item) => {
                        const cats = (item.getAttribute('data-cat') || '').split(/\s+/);
                        item.hidden = !(val === 'all' || cats.includes(val));
                    });
                });
            });
        });
    }

    /* ---------- Live GitHub Console ---------- */
    function renderGithubConsole(data) {
        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
        setTxt('ghRepoCount', data.public_repos ?? 28);
        setTxt('ghFollowers', data.followers ?? 24);
        setTxt('ghStars', data.stars ?? 7);

        const bar = document.getElementById('ghLangBar');
        const legend = document.getElementById('ghLangLegend');
        if (bar && legend && Array.isArray(data.langs) && data.langs.length) {
            bar.innerHTML = '';
            legend.innerHTML = '';
            const total = data.langs.reduce((a, b) => a + b[1], 0) || 1;
            data.langs.slice(0, 6).forEach(([lang, cnt], i) => {
                const pct = Math.max(4, Math.round((cnt / total) * 100));
                const seg = document.createElement('span');
                seg.className = `gh-lang-seg seg-${i}`;
                seg.style.width = `${pct}%`;
                seg.title = `${lang}: ${cnt}`;
                bar.appendChild(seg);
                const item = document.createElement('span');
                const dot = document.createElement('i');
                dot.className = `gh-lang-dot seg-${i}`;
                item.append(dot, document.createTextNode(`${lang} ${pct}%`));
                legend.appendChild(item);
            });
        }

        const list = document.getElementById('ghRecentRepos');
        if (list && Array.isArray(data.recent) && data.recent.length) {
            list.innerHTML = '';
            data.recent.slice(0, 5).forEach((r) => {
                const a = document.createElement('a');
                a.className = 'gh-repo';
                a.href = r.url;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                const name = document.createElement('span');
                name.className = 'gh-repo-name';
                name.textContent = r.name;
                a.appendChild(name);
                if (r.lang) {
                    const pill = document.createElement('span');
                    pill.className = 'gh-lang-pill';
                    pill.textContent = r.lang;
                    a.appendChild(pill);
                }
                const dt = document.createElement('span');
                dt.className = 'gh-repo-date';
                dt.textContent = r.updated || '';
                a.appendChild(dt);
                list.appendChild(a);
            });
        }
    }

    async function initGithubConsole() {
        if (!document.getElementById('ghConsole')) return;
        const CACHE_KEY = 'gh_console_v6';
        const cachedRaw = getStorage(sessionStorage, CACHE_KEY);
        if (cachedRaw) {
            try {
                const cached = JSON.parse(cachedRaw);
                if (cached && Date.now() - cached.ts < 30 * 60 * 1000) { renderGithubConsole(cached.data); return; }
            } catch (e) { removeStorage(sessionStorage, CACHE_KEY); }
        }
        try {
            const [uRes, rRes] = await Promise.all([
                fetch('https://api.github.com/users/featlis', { headers: { Accept: 'application/vnd.github+json' } }),
                fetch('https://api.github.com/users/featlis/repos?per_page=100&sort=pushed', { headers: { Accept: 'application/vnd.github+json' } })
            ]);
            if (!uRes.ok || !rRes.ok) return;
            const user = await uRes.json();
            const repos = await rRes.json();
            if (!Array.isArray(repos)) return;
            const langMap = {};
            let stars = 0;
            repos.forEach((r) => {
                if (r.fork) return;
                stars += r.stargazers_count || 0;
                if (r.language) langMap[r.language] = (langMap[r.language] || 0) + 1;
            });
            const langs = Object.entries(langMap).sort((a, b) => b[1] - a[1]);
            const recent = repos.filter((r) => !r.fork).slice(0, 5).map((r) => ({
                name: r.name,
                url: r.html_url,
                lang: r.language || '',
                updated: (r.pushed_at || '').slice(0, 10)
            }));
            const data = { public_repos: user.public_repos, followers: user.followers, stars, langs, recent };
            setStorage(sessionStorage, CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
            renderGithubConsole(data);
        } catch (e) { /* keep static fallback */ }
    }

    /* ---------- Command Palette (Ctrl+K) ---------- */
    let paletteSel = 0;
    let paletteItems = [];

    function buildPaletteItems() {
        return [
            { label: 'トップ（Madoiro Atelier）', kw: 'home top index トップ ホーム', url: resolveAppUrl('./'), hint: 'PAGE' },
            { label: 'アプリ・OS一覧（全10作品）', kw: 'apps os madoiro phylona botdeck equake ocr アプリ', url: resolveAppUrl('featlis-apps'), hint: 'PAGE' },
            { label: 'ClipFlyout v2.2（Windows 11）', kw: 'clipflyout clipboard ocr wsl fluent クリップボード', url: resolveAppUrl('clipflyout'), hint: 'APP' },
            { label: 'Project Tsubomi（ボトムアップ型AI）', kw: 'tsubomi ai phase3 android つぼみ', url: resolveAppUrl('tsubomi'), hint: 'AI' },
            { label: 'Discord Bot 一覧（5種）', kw: 'discord bot list ボット', url: resolveAppUrl('featlis-discordbot'), hint: 'PAGE' },
            { label: 'TwitterTranslateBOT', kw: 'twitter x translate bot 翻訳', url: resolveAppUrl('twitter-translate-bot'), hint: 'BOT' },
            { label: 'FindTrends（トレンド監視Bot）', kw: 'trends graph トレンド', url: resolveAppUrl('find-trends'), hint: 'BOT' },
            { label: 'TimeSignal（自動時報Bot）', kw: 'time signal 時報', url: resolveAppUrl('time-signal'), hint: 'BOT' },
            { label: 'PrintTweet（ツイート画像化Bot）', kw: 'print tweet 画像化', url: resolveAppUrl('print-tweet'), hint: 'BOT' },
            { label: '光景を切替（朝 → 昼 → 夕 → 夜）', kw: 'scene theme dark light 朝 昼 夕 夜 光景', action: 'scene', hint: 'SCENE' },
            { label: '背景の光色スペクトル切替', kw: 'color hue spectrum 蒼 桜 若葉 星藍', action: 'hue', hint: 'OPTICAL' },
            { label: 'GitHub (@featlis)', kw: 'github repo ソース', url: 'https://github.com/featlis', ext: true, hint: 'EXT' },
            { label: 'X / Twitter (@featlis)', kw: 'x twitter contact 連絡', url: 'https://x.com/featlis', ext: true, hint: 'EXT' },
            { label: 'GitHub Sponsors で応援', kw: 'sponsor 支援 応援', url: 'https://github.com/sponsors/featlis', ext: true, hint: 'EXT' }
        ];
    }

    function runPaletteAction(action) {
        if (action === 'scene') {
            const next = cycleScene();
            showToast(`光景を「${SCENE_POETIC[next]}」へ切替`);
        } else if (action === 'hue') {
            const idx = HUE_CYCLE.indexOf(lockedHue);
            setSpectrumHue(HUE_CYCLE[(idx + 1) % HUE_CYCLE.length], true);
        }
    }

    function renderPalette(q) {
        const list = document.getElementById('paletteList');
        if (!list) return;
        const term = (q || '').trim().toLowerCase();
        const all = buildPaletteItems();
        paletteItems = term ? all.filter((it) => `${it.label} ${it.kw}`.toLowerCase().includes(term)) : all;
        paletteSel = 0;
        list.innerHTML = '';
        if (!paletteItems.length) {
            const empty = document.createElement('div');
            empty.className = 'palette-empty';
            empty.textContent = '一致する項目がありません';
            list.appendChild(empty);
            return;
        }
        paletteItems.forEach((it, idx) => {
            const el = document.createElement(it.url ? 'a' : 'button');
            el.className = 'palette-row' + (idx === 0 ? ' sel' : '');
            if (it.url) {
                el.href = it.url;
                if (it.ext) { el.target = '_blank'; el.rel = 'noopener noreferrer'; }
                el.addEventListener('click', () => closePalette());
            } else {
                el.type = 'button';
                el.addEventListener('click', () => { closePalette(); runPaletteAction(it.action); });
            }
            const bar = document.createElement('span'); bar.className = 'p-bar';
            const lbl = document.createElement('span'); lbl.textContent = it.label;
            const hint = document.createElement('span'); hint.className = 'hint'; hint.textContent = it.hint;
            el.append(bar, lbl, hint);
            list.appendChild(el);
        });
    }

    function openPalette() {
        const dlg = document.getElementById('palette');
        const input = document.getElementById('paletteInput');
        if (!dlg) return;
        renderPalette('');
        if (typeof dlg.showModal === 'function') {
            if (!dlg.open) dlg.showModal();
        } else {
            dlg.setAttribute('open', '');
        }
        if (input) { input.value = ''; requestAnimationFrame(() => input.focus()); }
    }

    function closePalette() {
        const dlg = document.getElementById('palette');
        if (!dlg) return;
        if (typeof dlg.close === 'function') { if (dlg.open) dlg.close(); }
        else dlg.removeAttribute('open');
    }

    function initPalette() {
        const dlg = document.getElementById('palette');
        const input = document.getElementById('paletteInput');
        const btn = document.getElementById('paletteBtn');
        const closeBtn = document.getElementById('paletteClose');
        if (btn) btn.addEventListener('click', openPalette);
        if (closeBtn) closeBtn.addEventListener('click', closePalette);
        if (dlg) dlg.addEventListener('click', (e) => { if (e.target === dlg) closePalette(); });
        if (input) {
            input.addEventListener('input', () => renderPalette(input.value));
            input.addEventListener('keydown', (e) => {
                const list = document.getElementById('paletteList');
                if (!list || !paletteItems.length) return;
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    paletteSel = (paletteSel + 1) % paletteItems.length;
                    list.querySelectorAll('.palette-row').forEach((r, i) => r.classList.toggle('sel', i === paletteSel));
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    paletteSel = (paletteSel - 1 + paletteItems.length) % paletteItems.length;
                    list.querySelectorAll('.palette-row').forEach((r, i) => r.classList.toggle('sel', i === paletteSel));
                } else if (e.key === 'Enter') {
                    const row = list.querySelectorAll('.palette-row')[paletteSel];
                    if (row) { e.preventDefault(); row.click(); }
                }
            });
        }
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                if (dlg && dlg.open) closePalette(); else openPalette();
            }
        });
    }

    /* ---------- Scroll UI & Active Navigation (Top + Floating Bottom Dock) ---------- */
    function updateScrollUi() {
        const bar = document.getElementById('progressBar');
        const h = document.documentElement.scrollHeight - window.innerHeight;
        if (bar) bar.style.width = `${h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0}%`;
        const toTop = document.getElementById('toTop');
        if (toTop) toTop.classList.toggle('show', window.scrollY > 360);
    }

    function updateActiveNav(urlStr = location.href) {
        const curKey = normalizePath(new URL(urlStr, location.href).pathname);
        const botPages = ['featlis-discordbot', 'twitter-translate-bot', 'find-trends', 'time-signal', 'print-tweet'];
        const navLinks = Array.from(document.querySelectorAll('.dock-nav a, .topbar nav a'));
        const hasMatch = navLinks.some((a) => {
            const targetKey = normalizePath(new URL(a.getAttribute('href') || './', location.href).pathname);
            return targetKey === curKey || (targetKey === 'featlis-discordbot' && botPages.includes(curKey));
        });
        if (hasMatch) {
            navLinks.forEach((a) => {
                const targetKey = normalizePath(new URL(a.getAttribute('href') || './', location.href).pathname);
                const active = targetKey === curKey || (targetKey === 'featlis-discordbot' && botPages.includes(curKey));
                a.classList.toggle('now', active);
                if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
            });
        }
        document.querySelectorAll('.side-nav a').forEach((a) => {
            const targetKey = normalizePath(new URL(a.getAttribute('href') || './', location.href).pathname);
            a.classList.toggle('active', targetKey === curKey);
        });
    }

    /* ---------- Accordion Toggle (Tsubomi) ---------- */
    function syncAccordionBtn(accordion) {
        if (!accordion || !accordion.id) return;
        const btn = document.querySelector(`[command="--toggle-all"][commandfor="${accordion.id}"]`);
        if (!btn) return;
        const items = accordion.querySelectorAll(':scope > details');
        btn.setAttribute('aria-expanded', String(items.length > 0 && Array.from(items).every((d) => d.open)));
    }

    function initAccordionOnce() {
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('[command="--toggle-all"][commandfor]');
            if (!btn) return;
            const acc = document.getElementById(btn.getAttribute('commandfor'));
            if (!acc) return;
            const openAll = btn.getAttribute('aria-expanded') !== 'true';
            acc.querySelectorAll(':scope > details').forEach((d) => { d.open = openAll; });
            syncAccordionBtn(acc);
        });
        document.addEventListener('toggle', (e) => {
            if (e.target && e.target.matches('.phase-accordion > details')) syncAccordionBtn(e.target.parentElement);
        }, true);
    }

    /* ---------- Page Lifecycle & PJAX ---------- */
    function cleanupPage() {
        if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
        if (countObserver) { countObserver.disconnect(); countObserver = null; }
        if (revealObserver) { revealObserver.disconnect(); revealObserver = null; }
        if (opticalObserver) { opticalObserver.disconnect(); opticalObserver = null; }
        cleanupTyping();
    }

    function initPage() {
        initHeroInteractive();
        initShowcaseTheatre();
        initOpticalScroll();
        initSpecularAndTilt();
        initCounts();
        initFilters();
        initCopyButtons();
        initGithubConsole();
        document.querySelectorAll('.phase-accordion').forEach(syncAccordionBtn);
        initReveal();

        const y = document.getElementById('year');
        if (y) y.textContent = String(new Date().getFullYear());
        const metaEl = document.getElementById('metaScene');
        if (metaEl) {
            const cur = document.documentElement.getAttribute('data-scene') || 'asa';
            metaEl.textContent = SCENE_POETIC[cur] || SCENE_LABELS[cur];
        }

        if (window.OpticalBg && !lockedHue) {
            const pageHue = document.body.getAttribute('data-page-hue');
            window.OpticalBg.setHue(pageHue || null);
        }
    }

    function syncHeadMeta(doc) {
        const copyAttr = (sel, attr) => {
            const src = doc.querySelector(sel);
            const dst = document.querySelector(sel);
            if (src && dst) dst.setAttribute(attr, src.getAttribute(attr) || '');
        };
        document.title = doc.title;
        copyAttr('meta[name="description"]', 'content');
        copyAttr('link[rel="canonical"]', 'href');
        copyAttr('meta[property="og:title"]', 'content');
        copyAttr('meta[property="og:description"]', 'content');
        copyAttr('meta[property="og:url"]', 'content');
        copyAttr('meta[property="og:image"]', 'content');
        copyAttr('meta[name="twitter:image"]', 'content');
    }

    async function loadPage(url, push = true) {
        if (isNavigating) return;
        isNavigating = true;
        try {
            const res = await fetch(url, { credentials: 'same-origin' });
            if (!res.ok) { location.href = url; return; }
            const html = await res.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const nextMain = doc.querySelector('main#main');
            const curMain = document.querySelector('main#main');
            if (!nextMain || !curMain) { location.href = url; return; }

            const targetUrl = new URL(url, location.href);
            if (push) history.pushState({ url: targetUrl.href }, '', targetUrl.href);

            fireSlash(() => {
                cleanupPage();
                syncHeadMeta(doc);
                document.body.className = doc.body.className;
                const hue = doc.body.getAttribute('data-page-hue');
                if (hue) document.body.setAttribute('data-page-hue', hue);
                else document.body.removeAttribute('data-page-hue');

                curMain.replaceWith(nextMain);
                updateActiveNav(targetUrl.href);
                if (targetUrl.hash) {
                    const anchor = document.getElementById(targetUrl.hash.slice(1));
                    if (anchor) anchor.scrollIntoView({ behavior: 'auto' }); else window.scrollTo(0, 0);
                } else {
                    window.scrollTo(0, 0);
                }
                initPage();
                updateScrollUi();
                const focusTarget = document.querySelector('main#main');
                if (focusTarget) {
                    focusTarget.setAttribute('tabindex', '-1');
                    focusTarget.focus({ preventScroll: true });
                }
            });
        } catch (e) {
            location.href = url;
        } finally {
            setTimeout(() => { isNavigating = false; }, 420);
        }
    }

    function initPjax() {
        if (isFileProtocol()) return;
        document.addEventListener('click', (e) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = e.target.closest('a[href]');
            if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
            const raw = a.getAttribute('href') || '';
            if (!raw || raw.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(raw)) return;
            const u = new URL(a.href, location.href);
            if (u.origin !== location.origin) return;
            if (normalizePath(u.pathname) === normalizePath(location.pathname)) {
                if (u.hash) return;
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' });
                return;
            }
            e.preventDefault();
            loadPage(u.href, true);
        });
        window.addEventListener('popstate', () => loadPage(location.href, false));
    }

    /* ---------- Boot ---------- */
    initGlobalChrome();
    initPalette();
    initAccordionOnce();
    initPjax();
    updateActiveNav();
    initPage();
    updateScrollUi();

    const toTop = document.getElementById('toTop');
    if (toTop) {
        toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' }));
    }
    window.addEventListener('scroll', updateScrollUi, { passive: true });
})();
