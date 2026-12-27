/* ============================================================
   Featlis's Portfolio — PRISM WINDOW v4 Interactive Controller
   Features:
     - 4-Scene Madoiro Atmosphere (asa / hiru / yuu / yoru) + FOUC-safe persistence
     - 2-Blade Diagonal Slash PJAX Page Transitions + Fixed Head Meta Sync
     - Expandable Architectural Windowpanes (mouse + keyboard accessible)
     - Scroll-Driven Optical Wavelength Choreography + Manual Wave Controls
     - Command Palette (<dialog>), Live GitHub Console, Filters, Copy, Accordion
   ============================================================ */
(function () {
    'use strict';

    const reducedMql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const darkMql = window.matchMedia('(prefers-color-scheme: dark)');
    const isReduced = () => reducedMql.matches;
    const SCENES = ['asa', 'hiru', 'yuu', 'yoru'];
    const SCENE_LABELS = { asa: '朝', hiru: '昼', yuu: '夕', yoru: '夜' };
    const SCENE_POETIC = { asa: '朝露の窓', hiru: '晴天の窓', yuu: '桜昏の窓', yoru: '星夜の窓' };

    let clockTimer = null;
    let countObserver = null;
    let revealObserver = null;
    let opticalObserver = null;
    let typingTimers = [];
    let navController = null;
    let lockedHue = null;
    let lastRoute = location.pathname + location.search;

    function resolveAppUrl(slug) {
        if (location.protocol === 'file:') {
            return slug === '/' ? './index.html' : './' + slug.replace(/^\//, '') + '.html';
        }
        return slug === '/' ? '/' : '/' + slug.replace(/^\//, '');
    }

    function getStorage(store, key) {
        try { return store.getItem(key); } catch (e) { return null; }
    }
    function setStorage(store, key, val) {
        try { store.setItem(key, val); } catch (e) { /* ignore */ }
    }
    function removeStorage(store, key) {
        try { store.removeItem(key); } catch (e) { /* ignore */ }
    }

    function normalizePath(rawPath) {
        let p = (rawPath || '/').replace(/\/+$/, '');
        if (p === '' || p === '/index' || p === '/index.html') return '/';
        return p.replace(/\.html$/, '');
    }

    /* ---------- 4-Scene Time Atmosphere (asa / hiru / yuu / yoru) ---------- */
    function detectDefaultScene() {
        if (darkMql.matches) return 'yoru';
        try {
            const h = Number(new Intl.DateTimeFormat('en-US', {
                timeZone: 'Asia/Tokyo',
                hour: 'numeric',
                hour12: false
            }).format(new Date())) % 24;
            if (h >= 11 && h < 16) return 'hiru';
            if (h >= 16 && h < 19) return 'yuu';
            return 'asa';
        } catch (e) {
            return 'asa';
        }
    }

    function applyScene(scene, persist = false) {
        const valid = SCENES.includes(scene) ? scene : 'asa';
        const isDark = valid === 'yoru';
        document.documentElement.setAttribute('data-scene', valid);
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute('content', isDark ? 'dark' : 'light');

        if (persist) {
            setStorage(localStorage, 'scene', valid);
            setStorage(localStorage, 'theme', isDark ? 'dark' : 'light');
        }

        document.querySelectorAll('[data-scene-btn]').forEach((btn) => {
            const active = btn.getAttribute('data-scene-btn') === valid;
            btn.classList.toggle('on', active);
            btn.setAttribute('aria-pressed', String(active));
        });

        if (window.OpticalBg) {
            window.OpticalBg.setScene(valid);
            window.OpticalBg.pulse(0.5, 0.35);
        }
        const metaEl = document.getElementById('metaScene');
        if (metaEl) metaEl.textContent = SCENE_POETIC[valid] || SCENE_LABELS[valid] || valid;
    }

    function cycleScene() {
        const cur = document.documentElement.getAttribute('data-scene') || 'asa';
        const next = SCENES[(SCENES.indexOf(cur) + 1) % SCENES.length];
        applyScene(next, true);
        return next;
    }

    function initScenes() {
        const saved = getStorage(localStorage, 'scene');
        const initial = SCENES.includes(saved) ? saved : detectDefaultScene();
        applyScene(initial, false);

        document.querySelectorAll('[data-scene-btn]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const target = btn.getAttribute('data-scene-btn');
                if (target) {
                    applyScene(target, true);
                    showToast(`SCENE: ${SCENE_LABELS[target] || target}`);
                }
            });
        });

        darkMql.addEventListener('change', (e) => {
            if (!getStorage(localStorage, 'scene')) {
                applyScene(e.matches ? 'yoru' : detectDefaultScene(), false);
            }
        });
    }

    /* ---------- 2-Blade Diagonal Slash Curtain ---------- */
    function fireSlash(onMidpoint) {
        const layer = document.getElementById('slashLayer');
        if (!layer || isReduced()) {
            if (typeof onMidpoint === 'function') onMidpoint();
            return;
        }
        layer.classList.remove('is-slashing');
        void layer.offsetWidth;
        layer.classList.add('is-slashing');
        setTimeout(() => {
            if (typeof onMidpoint === 'function') onMidpoint();
        }, 190);
        setTimeout(() => {
            layer.classList.remove('is-slashing');
        }, 540);
    }

    /* ---------- Toast Notification ---------- */
    let toastTimer = null;
    let toastReturnFocus = null;

    function ensureToast() {
        let region = document.getElementById('toastRegion');
        if (!region) {
            region = document.createElement('div');
            region.id = 'toastRegion';
            region.setAttribute('role', 'region');
            region.setAttribute('aria-label', '通知');
            document.body.appendChild(region);
        }
        let live = document.getElementById('toastLive');
        if (!live) {
            live = document.createElement('div');
            live.id = 'toastLive';
            live.className = 'sr-only';
            live.setAttribute('aria-live', 'polite');
            document.body.appendChild(live);
        }
        let toast = document.getElementById('consoleToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'consoleToast';
            toast.className = 'console-toast';
            toast.setAttribute('popover', 'manual');
            toast.setAttribute('role', 'status');

            const msg = document.createElement('span');
            msg.className = 'toast-msg';

            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'toast-close';
            closeBtn.setAttribute('aria-label', '閉じる');
            closeBtn.textContent = '×';
            closeBtn.addEventListener('click', () => hideToast(true));

            toast.append(msg, closeBtn);
            region.appendChild(toast);
        }
        return { toast, live };
    }

    function hideToast(manual = false) {
        const toast = document.getElementById('consoleToast');
        if (!toast) return;
        const hadFocus = toast.contains(document.activeElement);
        clearTimeout(toastTimer);
        if ('popover' in HTMLElement.prototype && typeof toast.hidePopover === 'function') {
            try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch (e) { /* ignore */ }
        }
        toast.classList.remove('is-open');
        if (manual && hadFocus && toastReturnFocus && toastReturnFocus.isConnected) {
            toastReturnFocus.focus();
        }
    }

    function showToast(message) {
        const palette = document.getElementById('palette');
        if (palette && palette.open) return;

        toastReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const { toast, live } = ensureToast();
        const msgEl = toast.querySelector('.toast-msg');
        if (msgEl) msgEl.textContent = message;

        if ('popover' in HTMLElement.prototype && typeof toast.showPopover === 'function') {
            try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch (e) { toast.classList.add('is-open'); }
        } else {
            toast.classList.add('is-open');
        }
        live.textContent = '';
        requestAnimationFrame(() => { live.textContent = message; });

        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => hideToast(false), 2600);
    }

    /* ---------- Clipboard Copy ---------- */
    async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fallback */ }
        }
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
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
                const val = btn.getAttribute('data-copy');
                const label = btn.getAttribute('data-copy-label') || val;
                if (!val) return;
                const ok = await copyText(val);
                if (ok) {
                    btn.classList.add('copied');
                    btn.textContent = 'コピー済み';
                    setTimeout(() => {
                        if (!btn.isConnected) return;
                        btn.classList.remove('copied');
                        btn.textContent = orig;
                    }, 1800);
                    showToast(`COPIED: ${label}`);
                } else {
                    showToast('コピーに失敗しました');
                }
            });
        });
    }

    /* ---------- Kinetic Title Typing ---------- */
    function cleanupTyping() {
        typingTimers.forEach((id) => clearTimeout(id));
        typingTimers = [];
    }

    function initTyping() {
        const el = document.getElementById('typedTitle');
        if (!el) return;
        const text = el.getAttribute('data-text') || el.textContent.trim();
        if (isReduced()) { el.textContent = text; return; }
        el.innerHTML = '<span class="typed"></span><span class="caret">_</span>';
        const out = el.querySelector('.typed');
        let i = 0;
        const step = () => {
            if (!el.isConnected) return;
            out.textContent = text.slice(0, ++i);
            if (i < text.length) {
                typingTimers.push(setTimeout(step, 52));
            } else {
                typingTimers.push(setTimeout(() => {
                    const c = el.querySelector('.caret');
                    if (c) c.remove();
                }, 2200));
            }
        };
        typingTimers.push(setTimeout(step, 160));
    }

    /* ---------- JST Clock & Optical Wavelength Buttons ---------- */
    function initHeroTelemetry() {
        const clockEl = document.getElementById('clock');
        const greetEl = document.getElementById('jstGreeting');
        if (clockEl) {
            const fmt = new Intl.DateTimeFormat('ja-JP', {
                timeZone: 'Asia/Tokyo',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            });
            const hourFmt = new Intl.DateTimeFormat('en-US', {
                timeZone: 'Asia/Tokyo',
                hour: 'numeric',
                hour12: false
            });
            const tick = () => {
                if (!clockEl.isConnected) return;
                const now = new Date();
                clockEl.textContent = fmt.format(now) + ' JST';
                if (greetEl) {
                    const h = Number(hourFmt.format(now)) % 24;
                    greetEl.textContent = h >= 5 && h < 11 ? 'Morning' : h >= 11 && h < 17 ? 'Daylight' : h >= 17 && h < 20 ? 'Twilight' : 'Nocturne';
                }
            };
            tick();
            clockTimer = setInterval(tick, 1000);
        }

        const capsule = document.getElementById('sceneCapsule');
        if (capsule && capsule.dataset.capBound !== '1') {
            capsule.dataset.capBound = '1';
            capsule.addEventListener('click', () => {
                const next = cycleScene();
                showToast(`光景を「${SCENE_POETIC[next] || SCENE_LABELS[next]}」へ切替`);
            });
        }

        // Wavelength preset buttons
        const waveBtns = document.querySelectorAll('[data-wave-btn]');
        waveBtns.forEach((btn) => {
            if (btn.dataset.waveBound === '1') return;
            btn.dataset.waveBound = '1';
            btn.addEventListener('click', () => {
                const hue = btn.getAttribute('data-wave-btn');
                lockedHue = hue === 'auto' ? null : hue;
                waveBtns.forEach((b) => {
                    const on = b === btn;
                    b.classList.toggle('on', on);
                    b.setAttribute('aria-pressed', String(on));
                });
                if (window.OpticalBg) {
                    window.OpticalBg.setHue(lockedHue);
                    window.OpticalBg.pulse(0.5, 0.4);
                }
            });
        });
    }

    /* ---------- Expandable Architectural Windowpanes (04) ---------- */
    function initWindowPanes() {
        const panes = Array.from(document.querySelectorAll('.window-pane'));
        if (!panes.length) return;

        const activate = (targetPane, emitRipple = true) => {
            panes.forEach((p) => {
                const open = p === targetPane;
                p.classList.toggle('is-open', open);
                const spine = p.querySelector('.pane-spine');
                if (spine) spine.setAttribute('aria-expanded', String(open));
            });
            const hue = targetPane.getAttribute('data-hue');
            if (window.OpticalBg && !lockedHue && hue) {
                window.OpticalBg.setHue(hue);
            }
            if (emitRipple && window.OpticalBg) {
                const rect = targetPane.getBoundingClientRect();
                const cx = (rect.left + rect.width * 0.5) / Math.max(window.innerWidth, 1);
                const cy = (rect.top + rect.height * 0.5) / Math.max(window.innerHeight, 1);
                window.OpticalBg.pulse(Math.min(1, Math.max(0, cx)), Math.min(1, Math.max(0, cy)));
            }
            const label = document.getElementById('windowActiveLabel');
            const title = targetPane.getAttribute('data-pane-name');
            if (label && title) label.textContent = title;
        };

        panes.forEach((pane, idx) => {
            if (pane.dataset.paneBound === '1') return;
            pane.dataset.paneBound = '1';
            pane.addEventListener('click', (e) => {
                if (e.target.closest('a, button:not(.pane-spine)')) return;
                if (!pane.classList.contains('is-open')) activate(pane, true);
            });
            const spine = pane.querySelector('.pane-spine');
            if (spine) {
                spine.addEventListener('keydown', (e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        const next = panes[(idx + 1) % panes.length];
                        activate(next, true);
                        const s = next.querySelector('.pane-spine');
                        if (s) s.focus();
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                        e.preventDefault();
                        const prev = panes[(idx - 1 + panes.length) % panes.length];
                        activate(prev, true);
                        const s = prev.querySelector('.pane-spine');
                        if (s) s.focus();
                    }
                });
            }
        });
    }

    /* ---------- Scroll Wavelength Choreography ---------- */
    function initOpticalScroll() {
        const chapters = document.querySelectorAll('[data-optical-hue]');
        if (!chapters.length || !('IntersectionObserver' in window) || !window.OpticalBg) return;

        opticalObserver = new IntersectionObserver((entries) => {
            if (lockedHue) return;
            entries.forEach((en) => {
                if (en.isIntersecting) {
                    const hue = en.target.getAttribute('data-optical-hue');
                    window.OpticalBg.setHue(hue === 'auto' ? null : hue);
                }
            });
        }, { rootMargin: '-32% 0px -48% 0px', threshold: 0.01 });

        chapters.forEach((c) => opticalObserver.observe(c));
    }

    /* ---------- Count-up & Scroll Reveal ---------- */
    function initCounts() {
        const nums = document.querySelectorAll('[data-count]');
        if (!nums.length) return;
        if (isReduced() || !('IntersectionObserver' in window)) {
            nums.forEach((el) => { el.textContent = el.getAttribute('data-count'); });
            return;
        }
        countObserver = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (!en.isIntersecting) return;
                countObserver.unobserve(en.target);
                const target = parseFloat(en.target.getAttribute('data-count'));
                const t0 = performance.now();
                const step = (now) => {
                    if (!en.target.isConnected) return;
                    const p = Math.min((now - t0) / 820, 1);
                    en.target.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
                    if (p < 1) requestAnimationFrame(step);
                };
                requestAnimationFrame(step);
            });
        }, { threshold: 0.4 });
        nums.forEach((n) => countObserver.observe(n));
    }

    function initReveal() {
        const targets = document.querySelectorAll('.plate, .work-panel, .bot-strip, .split-2');
        if (!targets.length || isReduced() || !('IntersectionObserver' in window)) return;
        const cutoff = window.innerHeight * 0.96;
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
                    document.querySelectorAll(`[data-cat-group="${group}"]`).forEach((item) => {
                        const cats = (item.getAttribute('data-cat') || '').split(/\s+/);
                        item.style.display = (val === 'all' || cats.includes(val)) ? '' : 'none';
                    });
                });
            });
        });
    }

    /* ---------- Live GitHub Console ---------- */
    function renderGithubConsole(data) {
        const reposEl = document.getElementById('ghRepos');
        const starsEl = document.getElementById('ghStars');
        const followersEl = document.getElementById('ghFollowers');
        const barEl = document.getElementById('ghLangBar');
        const legendEl = document.getElementById('ghLangLegend');
        const listEl = document.getElementById('ghRepoList');
        if (!reposEl || !barEl || !legendEl || !listEl) return;

        if (typeof data.publicRepos === 'number') reposEl.textContent = String(data.publicRepos);
        if (typeof data.totalStars === 'number' && starsEl) starsEl.textContent = String(data.totalStars);
        if (typeof data.followers === 'number' && followersEl) followersEl.textContent = String(data.followers);

        if (Array.isArray(data.langs) && data.langs.length) {
            barEl.textContent = '';
            legendEl.textContent = '';
            const total = data.langs.reduce((s, l) => s + l.count, 0) || 1;
            data.langs.forEach((item, idx) => {
                const pct = Math.round((item.count / total) * 100);
                const seg = document.createElement('span');
                seg.className = `gh-lang-seg seg-${idx % 6}`;
                seg.style.width = `${(item.count / total) * 100}%`;
                seg.title = `${item.name} ${pct}%`;
                barEl.appendChild(seg);

                const leg = document.createElement('span');
                const dot = document.createElement('i');
                dot.className = `gh-lang-dot seg-${idx % 6}`;
                leg.append(dot, document.createTextNode(`${item.name} ${pct}%`));
                legendEl.appendChild(leg);
            });
        }

        if (Array.isArray(data.recentRepos) && data.recentRepos.length) {
            listEl.textContent = '';
            data.recentRepos.forEach((repo) => {
                const a = document.createElement('a');
                a.className = 'gh-repo';
                a.href = repo.url;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';

                const name = document.createElement('span');
                name.className = 'gh-repo-name';
                name.textContent = repo.name;
                a.appendChild(name);

                if (repo.lang) {
                    const pill = document.createElement('span');
                    pill.className = 'gh-lang-pill';
                    pill.textContent = repo.lang;
                    a.appendChild(pill);
                }

                const date = document.createElement('span');
                date.className = 'gh-repo-date';
                date.textContent = `${repo.updated} ↗`;
                a.appendChild(date);

                listEl.appendChild(a);
            });
        }
    }

    async function initGithubConsole() {
        const root = document.getElementById('ghConsole');
        if (!root) return;
        const cacheKey = 'ghConsoleV4';
        try {
            const raw = getStorage(sessionStorage, cacheKey);
            if (raw) {
                const cached = JSON.parse(raw);
                if (cached && Date.now() - cached.ts < 10 * 60 * 1000) {
                    renderGithubConsole(cached.data);
                    return;
                }
            }
        } catch (e) { /* ignore */ }

        try {
            const [uRes, rRes] = await Promise.all([
                fetch('https://api.github.com/users/featlis'),
                fetch('https://api.github.com/users/featlis/repos?per_page=100&sort=pushed')
            ]);
            if (!uRes.ok || !rRes.ok) return;
            const user = await uRes.json();
            const repos = await rRes.json();
            if (!Array.isArray(repos)) return;

            const own = repos.filter((r) => !r.fork && !r.archived);
            const totalStars = repos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
            const counts = new Map();
            own.forEach((r) => {
                if (r.language) counts.set(r.language, (counts.get(r.language) || 0) + 1);
            });
            const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
            const topLangs = sorted.slice(0, 4).map(([name, count]) => ({ name, count }));
            const other = sorted.slice(4).reduce((s, [, c]) => s + c, 0);
            if (other > 0) topLangs.push({ name: 'Other', count: other });

            const recentRepos = own.slice(0, 4).map((r) => ({
                name: r.name,
                lang: r.language || null,
                updated: (r.pushed_at || r.updated_at || '').slice(0, 10),
                url: r.html_url
            }));

            const data = {
                publicRepos: user.public_repos,
                followers: user.followers,
                totalStars,
                langs: topLangs,
                recentRepos
            };
            if (root.isConnected) renderGithubConsole(data);
            setStorage(sessionStorage, cacheKey, JSON.stringify({ ts: Date.now(), data }));
        } catch (e) {
            /* Keep static fallback */
        }
    }

    /* ---------- Command Palette (<dialog>) ---------- */
    function buildPaletteItems() {
        return [
            { type: 'link', label: 'トップ (Portfolio)', href: resolveAppUrl('/'), hint: 'PAGE', kw: 'home top index' },
            { type: 'link', label: 'アプリ・OS・ツール一覧', href: resolveAppUrl('featlis-apps'), hint: 'PAGE', kw: 'apps windows android os madoiro phylona botdeck equake' },
            { type: 'link', label: 'Discord Bot 配布ページ', href: resolveAppUrl('featlis-discordbot'), hint: 'PAGE', kw: 'bot discord ocr translate' },
            { type: 'link', label: 'ClipFlyout v2.2 詳細・配布', href: resolveAppUrl('clipflyout'), hint: 'APP', kw: 'clipboard ocr wsl' },
            { type: 'link', label: 'Project Tsubomi（つぼみ）', href: resolveAppUrl('tsubomi'), hint: 'AI', kw: 'ai tsubomi つぼみ' },
            { type: 'link', label: 'TwitterTranslateBOT', href: resolveAppUrl('twitter-translate-bot'), hint: 'BOT', kw: 'translate twitter x' },
            { type: 'link', label: 'FindTrends（トレンド検索 Bot）', href: resolveAppUrl('find-trends'), hint: 'BOT', kw: 'trends news' },
            { type: 'link', label: 'TimeSignal（時報 Bot）', href: resolveAppUrl('time-signal'), hint: 'BOT', kw: 'time signal' },
            { type: 'link', label: 'PrintTweet（ツイート画像化 Bot）', href: resolveAppUrl('print-tweet'), hint: 'BOT', kw: 'tweet print' },
            { type: 'action', label: '時間帯シーン切替（朝 → 昼 → 夕 → 夜）', action: 'cycle-scene', hint: 'SCENE', kw: 'theme dark light scene 朝 昼 夕 夜' },
            { type: 'action', label: 'Discord ID をコピー (featlis)', action: 'copy-discord', hint: 'CMD', kw: 'discord id copy コピー' },
            { type: 'action', label: 'ページの先頭へ戻る', action: 'scroll-top', hint: 'CMD', kw: 'top scroll 先頭' },
            { type: 'link', label: 'GitHub (@featlis)', href: 'https://github.com/featlis', hint: 'EXT', ext: true, kw: 'github' },
            { type: 'link', label: 'GitHub Sponsors', href: 'https://github.com/sponsors/featlis', hint: 'EXT', ext: true, kw: 'sponsor support' }
        ];
    }

    let paletteSel = 0;

    function runPaletteAction(action) {
        closePalette();
        if (action === 'cycle-scene') {
            const next = cycleScene();
            showToast(`SCENE: ${SCENE_LABELS[next] || next}`);
        } else if (action === 'copy-discord') {
            copyText('featlis').then((ok) => {
                showToast(ok ? 'COPIED: Discord ID (featlis)' : 'コピーに失敗しました');
            });
        } else if (action === 'scroll-top') {
            window.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' });
        }
    }

    function updatePaletteSelection(list, nextSel) {
        const rows = list.querySelectorAll('.palette-row');
        if (!rows.length) return;
        paletteSel = (nextSel + rows.length) % rows.length;
        rows.forEach((row, i) => {
            const active = i === paletteSel;
            row.classList.toggle('sel', active);
            row.setAttribute('aria-selected', String(active));
        });
        rows[paletteSel].scrollIntoView({ block: 'nearest' });
    }

    function renderPalette(q) {
        const list = document.getElementById('paletteList');
        if (!list) return;
        const query = q.trim().toLowerCase();
        const items = buildPaletteItems().filter((it) => {
            if (!query) return true;
            return it.label.toLowerCase().includes(query) ||
                it.hint.toLowerCase().includes(query) ||
                (it.kw && it.kw.toLowerCase().includes(query));
        });
        list.textContent = '';
        if (!items.length) {
            paletteSel = 0;
            const empty = document.createElement('div');
            empty.className = 'palette-empty';
            empty.textContent = '見つかりませんでした';
            list.appendChild(empty);
            return;
        }
        paletteSel = Math.min(paletteSel, items.length - 1);
        items.forEach((it, i) => {
            const el = document.createElement(it.type === 'action' ? 'button' : 'a');
            el.className = 'palette-row' + (i === paletteSel ? ' sel' : '');
            el.setAttribute('role', 'option');
            el.setAttribute('aria-selected', String(i === paletteSel));

            if (it.type === 'action') {
                el.type = 'button';
                el.addEventListener('click', () => runPaletteAction(it.action));
            } else {
                el.href = it.href;
                if (it.ext) {
                    el.target = '_blank';
                    el.rel = 'noopener noreferrer';
                    el.dataset.pjaxSkip = '1';
                }
                el.addEventListener('click', () => closePalette());
            }

            const bar = document.createElement('span');
            bar.className = 'p-bar';
            const hint = document.createElement('span');
            hint.className = 'hint';
            hint.textContent = it.hint;
            el.append(bar, document.createTextNode(it.label), hint);
            list.appendChild(el);
        });
    }

    function openPalette() {
        const p = document.getElementById('palette');
        if (!p) return;
        if (!p.open) {
            if (typeof p.showModal === 'function') p.showModal();
            else p.setAttribute('open', '');
        }
        paletteSel = 0;
        const input = document.getElementById('paletteInput');
        if (input) {
            input.value = '';
            renderPalette('');
            setTimeout(() => input.focus(), 20);
        }
    }

    function closePalette() {
        const p = document.getElementById('palette');
        if (!p || !p.open) return;
        if (typeof p.close === 'function') p.close();
        else p.removeAttribute('open');
    }

    function initPalette() {
        const p = document.getElementById('palette');
        if (!p) return;
        const input = document.getElementById('paletteInput');
        const list = document.getElementById('paletteList');
        const closeBtn = document.getElementById('paletteClose');

        if (input && list) {
            input.addEventListener('input', () => { paletteSel = 0; renderPalette(input.value); });
            input.addEventListener('keydown', (e) => {
                if (e.isComposing || e.keyCode === 229) return;
                const rows = list.querySelectorAll('.palette-row');
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (!rows.length) return;
                    updatePaletteSelection(list, paletteSel + (e.key === 'ArrowDown' ? 1 : -1));
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const cur = list.querySelector('.palette-row.sel');
                    if (cur) cur.click();
                }
            });
        }
        if (closeBtn) closeBtn.addEventListener('click', closePalette);

        if (!('closedBy' in HTMLDialogElement.prototype)) {
            p.addEventListener('click', (event) => {
                if (event.target !== p) return;
                const rect = p.getBoundingClientRect();
                const inside = rect.top <= event.clientY && event.clientY <= rect.top + rect.height &&
                    rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
                if (!inside) closePalette();
            });
        }

        const btn = document.getElementById('paletteBtn');
        if (btn) btn.addEventListener('click', openPalette);

        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                if (p.open) closePalette();
                else openPalette();
            }
        });
    }

    /* ---------- Chrome, Scroll Progress, Accordion ---------- */
    function updateScrollUi() {
        const bar = document.getElementById('progressBar');
        const toTop = document.getElementById('toTop');
        const h = document.documentElement;
        const max = h.scrollHeight - h.clientHeight;
        if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
        if (toTop) toTop.classList.toggle('show', h.scrollTop > 420);
    }

    function updateActiveNav(urlStr = location.href) {
        let curPath = '/';
        try { curPath = normalizePath(new URL(urlStr, location.href).pathname); }
        catch (e) { curPath = normalizePath(location.pathname); }
        const botSubs = ['/find-trends', '/print-tweet', '/time-signal', '/twitter-translate-bot'];
        const isBotSub = botSubs.includes(curPath);

        document.querySelectorAll('.topbar nav a').forEach((a) => {
            a.classList.remove('now');
            a.removeAttribute('aria-current');
            const href = a.getAttribute('href');
            if (!href) return;
            let targetPath = '/';
            try { targetPath = normalizePath(new URL(href, location.href).pathname); } catch (e) { return; }
            if (targetPath === curPath) {
                a.classList.add('now');
                a.setAttribute('aria-current', 'page');
            } else if (isBotSub && targetPath === '/featlis-discordbot') {
                a.classList.add('now');
            }
        });
    }

    function syncAccordionBtn(accordion) {
        if (!accordion || !accordion.id) return;
        const btn = document.querySelector(`[commandfor="${CSS.escape(accordion.id)}"][command="--toggle-all"]`);
        if (!btn) return;
        const items = accordion.querySelectorAll(':scope > details');
        btn.setAttribute('aria-expanded', String(items.length > 0 && Array.prototype.every.call(items, (d) => d.open)));
    }

    function initAccordionOnce() {
        const toggleAll = (container, trigger) => {
            if (!container || !trigger) return;
            const expand = trigger.getAttribute('aria-expanded') !== 'true';
            for (const d of container.querySelectorAll(':scope > details')) d.open = expand;
            syncAccordionBtn(container);
        };
        document.addEventListener('command', (e) => {
            if (e.command !== '--toggle-all') return;
            toggleAll(e.target, e.source);
        }, { capture: true });
        if (!Object.hasOwn(HTMLButtonElement.prototype, 'commandForElement')) {
            document.addEventListener('click', (e) => {
                const btn = e.target.closest('button[command="--toggle-all"][commandfor]');
                if (!btn) return;
                toggleAll(document.getElementById(btn.getAttribute('commandfor')), btn);
            });
        }
        document.addEventListener('toggle', (e) => {
            const d = e.target;
            if (!(d instanceof HTMLDetailsElement)) return;
            const acc = d.parentElement;
            if (acc && acc.classList.contains('phase-accordion')) syncAccordionBtn(acc);
        }, { capture: true });
    }

    /* ---------- Page Lifecycle ---------- */
    function cleanupPage() {
        if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
        if (countObserver) { countObserver.disconnect(); countObserver = null; }
        if (revealObserver) { revealObserver.disconnect(); revealObserver = null; }
        if (opticalObserver) { opticalObserver.disconnect(); opticalObserver = null; }
        cleanupTyping();
    }

    /* ---------- VisionOS / Liquid Glass Specular Pointer Reflection ---------- */
    function initSpecularGlass() {
        if (isReduced()) return;
        const els = document.querySelectorAll('.topbar, .hero-dock, .window-pane, .work-panel, .plate, .bot-strip-row, .split-cell, .page-hero');
        els.forEach((el) => {
            if (el.dataset.specBound === '1') return;
            el.dataset.specBound = '1';
            el.addEventListener('pointermove', (e) => {
                const rect = el.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                el.style.setProperty('--mx', x.toFixed(1) + '%');
                el.style.setProperty('--my', y.toFixed(1) + '%');
            }, { passive: true });
        });
    }

    function initPage() {
        initTyping();
        initHeroTelemetry();
        initWindowPanes();
        initOpticalScroll();
        initSpecularGlass();
        initCounts();
        initFilters();
        initCopyButtons();
        initGithubConsole();
        document.querySelectorAll('.phase-accordion').forEach(syncAccordionBtn);
        initReveal();

        const y = document.getElementById('year');
        if (y) y.textContent = String(new Date().getFullYear());

        // Set page-specific hue if not locked
        if (window.OpticalBg && !lockedHue) {
            const pageHue = document.body.getAttribute('data-page-hue');
            window.OpticalBg.setHue(pageHue || null);
        }
    }

    /* ---------- PJAX with 2-Blade Diagonal Slash & Complete Meta Sync ---------- */
    function syncHeadMeta(doc) {
        const copyAttr = (sel, attr) => {
            const src = doc.querySelector(sel);
            const dst = document.querySelector(sel);
            if (src && dst) dst.setAttribute(attr, src.getAttribute(attr) || '');
        };
        copyAttr('meta[name="description"]', 'content');
        copyAttr('meta[property="og:title"]', 'content');
        copyAttr('meta[property="og:description"]', 'content');
        copyAttr('meta[property="og:url"]', 'content');
        copyAttr('meta[property="og:image"]', 'content');
        copyAttr('meta[name="twitter:image"]', 'content');
        copyAttr('link[rel="canonical"]', 'href');
    }

    async function loadPage(url, push = true) {
        if (navController) navController.abort();
        navController = new AbortController();
        const signal = navController.signal;

        try {
            const res = await fetch(url, { signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const html = await res.text();
            if (signal.aborted) return;

            const doc = new DOMParser().parseFromString(html, 'text/html');
            const newContainer = doc.querySelector('.container');
            const curContainer = document.querySelector('.container');
            if (!newContainer || !curContainer) throw new Error('container missing');

            const swap = () => {
                cleanupPage();
                // Push URL BEFORE replacing DOM so relative images/links resolve against the new path
                if (push) history.pushState({ pjax: true }, '', url);
                lastRoute = location.pathname + location.search;

                curContainer.replaceWith(newContainer);
                document.title = doc.title;
                document.body.className = doc.body.className;
                const hue = doc.body.getAttribute('data-page-hue');
                if (hue) document.body.setAttribute('data-page-hue', hue);
                else document.body.removeAttribute('data-page-hue');
                syncHeadMeta(doc);

                updateActiveNav(location.href);
                if (location.hash) {
                    const target = document.getElementById(location.hash.slice(1));
                    if (target) target.scrollIntoView({ behavior: 'auto' });
                    else window.scrollTo(0, 0);
                } else {
                    window.scrollTo(0, 0);
                }
                updateScrollUi();
                initPage();

                const main = document.querySelector('main');
                if (main) {
                    main.setAttribute('tabindex', '-1');
                    main.focus({ preventScroll: true });
                }
            };

            fireSlash(swap);
        } catch (e) {
            if (e && e.name === 'AbortError') return;
            window.location.href = url;
        }
    }

    function initPjax() {
        document.addEventListener('click', (e) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = e.target.closest('a');
            if (!a) return;
            const href = a.getAttribute('href');
            if (!href || a.getAttribute('target') === '_blank' || a.hasAttribute('download') || a.dataset.pjaxSkip === '1') return;
            if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
            if (location.protocol === 'file:') return;

            let target;
            try { target = new URL(href, location.href); } catch (err) { return; }
            if (target.origin !== location.origin) return;
            if (target.pathname === location.pathname && target.search === location.search && target.hash) return;

            e.preventDefault();
            loadPage(target.href, true);
        });

        window.addEventListener('popstate', () => {
            const nextRoute = location.pathname + location.search;
            if (nextRoute === lastRoute) return;
            loadPage(location.href, false);
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        initScenes();
        initPalette();
        initAccordionOnce();
        window.addEventListener('scroll', updateScrollUi, { passive: true });
        const toTop = document.getElementById('toTop');
        if (toTop) {
            toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' }));
        }
        updateScrollUi();
        updateActiveNav(location.href);
        initPage();
        initPjax();
    });
})();
