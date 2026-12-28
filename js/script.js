/* ============================================================
   FEATLIS v9.0 — WINDOWS 11 PRISM DESKTOP & CELESTIAL ORRERY ENGINE
   - Light Mica (光彩) ⇄ Dark Mica (星夜) with persistent localStorage
   - Celestial Crystal Orrery synced to Windows 11 Inspector + Taskbar
   - Authentic Windows 11 Caption Controls ([─][□][✕]) + Titlebar Drag
   - Live GitHub Telemetry + ClipFlyout Live Acrylic + Start Menu Search
   - Smooth PJAX Page Switching preserving #dewWall & Taskbar
   ============================================================ */
(function () {
    'use strict';

    const MODE_KEY = 'win11_prism_mode';
    const GH_CACHE_KEY = 'featlis_gh_cache_v9';

    function safeGet(storage, key) {
        try { return storage.getItem(key); } catch { return null; }
    }
    function safeSet(storage, key, val) {
        try { storage.setItem(key, val); } catch { /* noop */ }
    }

    function detectDefaultMode() {
        const saved = safeGet(localStorage, MODE_KEY);
        if (saved === 'light' || saved === 'dark') return saved;
        const preset = document.documentElement.getAttribute('data-mode');
        if (preset === 'light' || preset === 'dark') return preset;
        return 'light';
    }

    function applyMode(mode, persist = false) {
        const valid = mode === 'dark' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-mode', valid);
        document.documentElement.setAttribute('data-theme', valid);
        const metaCS = document.querySelector('meta[name="color-scheme"]');
        if (metaCS) metaCS.content = valid;
        if (persist) safeSet(localStorage, MODE_KEY, valid);

        const modeBtn = document.getElementById('modeToggleBtn');
        if (modeBtn) modeBtn.textContent = valid === 'dark' ? '☾ 星夜' : '☀ 光彩';
        const skyLbl = document.getElementById('tbSkyLabel');
        if (skyLbl) skyLbl.textContent = valid === 'dark' ? '星夜 Mica' : '光彩 Mica';
        if (window.DewWall && typeof window.DewWall.redraw === 'function') window.DewWall.redraw();
    }

    function toggleMode() {
        const cur = document.documentElement.getAttribute('data-mode') || 'light';
        const next = cur === 'dark' ? 'light' : 'dark';
        applyMode(next, true);
        showToast(next === 'dark' ? '星夜 Mica モードへ切替' : '光彩 Mica モードへ切替');
    }

    /* ---------- Windows 11 Fluent Toast ---------- */
    let toastTimer = null;
    function showToast(msg) {
        const region = document.getElementById('toastRegion');
        const live = document.getElementById('toastLive');
        if (live) live.textContent = msg;
        if (!region) return;
        region.innerHTML = `<div class="win-toast">${msg}</div>`;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { region.innerHTML = ''; }, 2400);
    }

    /* ---------- Live JST Clock in System Tray ---------- */
    function startClock() {
        const tick = () => {
            const el = document.getElementById('winClock');
            if (!el) return;
            const now = new Date();
            const hm = now.toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' });
            const ymd = now.toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' });
            el.innerHTML = `${hm}<span>${ymd}</span>`;
        };
        tick();
        setInterval(tick, 15000);
    }

    /* ---------- Project Catalog Data (Used by Orrery & Start Menu) ---------- */
    const WORKS = {
        cf: {
            no: '01', kicker: 'ORBIT 01 · WIN11', meta: 'WINDOWS 11 · .NET 10 WPF · GPLv3', title: 'ClipFlyout v2.2',
            short: 'コピーした瞬間に画面端から DWM アクリルで展開。18データ型自動変換と画像 OCR を完全ローカル処理。',
            emblem: '<img src="assets/clipflyout/app-icon.png" alt="ClipFlyout">', bg: '',
            ac: 'var(--accent)', tint: 'rgba(186,230,253,0.52)', tintDark: 'rgba(56,189,248,0.34)', glow: 'rgba(0,103,192,0.22)',
            specs: [
                ['18データ型自動判定', 'カラー・JSON・Unix日時・WSLパス・JWT・画像OCR'],
                ['完全ローカル保護設計', '外部送信ゼロ、パスワード管理ツールからのコピー自動除外'],
                ['Fluent 2 ネイティブUI', 'DWM アクリル・Mica設定画面・タスクバー常駐ピル']
            ],
            link: 'clipflyout', gh: 'https://github.com/featlis/ClipFlyout'
        },
        madoiro: {
            no: '02', kicker: 'ORBIT 02 · ANDROID', meta: 'ANDROID LAUNCHER · KOTLIN · COMPOSE', title: 'Madoiro（窓色）',
            short: 'OKLab 色空間補間で朝・昼・夕・夜の窓の光を描くミニマル多機能 Android ホームアプリ。',
            emblem: '窓', bg: 'linear-gradient(135deg,#f472b6,#fb923c)',
            ac: 'var(--rose)', tint: 'rgba(251,207,232,0.56)', tintDark: 'rgba(244,114,182,0.34)', glow: 'rgba(190,18,92,0.22)',
            specs: [
                ['OKLab 時間帯パレット', '朝・昼・夕・夜で透明感が自然に連続遷移'],
                ['日本語あいまい検索＆次の一手', 'ローマ字/かな曖昧一致と状況に応じたショートカット提案'],
                ['最小権限＆セーフモード', 'Room/DataStoreローカル完結、安全なフォールバック起動']
            ],
            link: 'featlis-apps#madoiro', gh: 'https://github.com/featlis/madoiro'
        },
        tsubomi: {
            no: '03', kicker: 'ORBIT 03 · AI LAB', meta: 'BOTTOM-UP AI · PHASE 3 · .NET 9 WPF', title: 'Project Tsubomi',
            short: 'PC 画面・操作・UI 要素を 3 層観察し、経験と根拠付き長期記憶から育つボトムアップ型 AI。',
            emblem: '<img src="assets/tsubomi/app-icon.webp" alt="Tsubomi">', bg: '',
            ac: 'var(--emerald)', tint: 'rgba(167,243,208,0.54)', tintDark: 'rgba(52,211,153,0.30)', glow: 'rgba(4,120,87,0.22)',
            specs: [
                ['DXGI・UIA 3層観察', '視覚・操作・UIツリーを統合し安全マスクで秘匿保護'],
                ['根拠付き長期記憶', '推測ではなく観察記録に紐づく経験学習'],
                ['隔離 VM 検証＆Android連携', 'オフライン検証環境とモバイルレビュー展開を進行']
            ],
            link: 'tsubomi', gh: 'https://github.com/featlis'
        },
        phylona: {
            no: '04', kicker: 'ORBIT 04 · C / OS', meta: 'CUSTOM SERVER OS · C · UEFI x86_64', title: 'Phylona OS',
            short: 'UEFI ブート〜x86_64 カーネル・AHCI・NIC・WireGuard・GUI まで C 言語でゼロ自作。',
            emblem: '核', bg: 'linear-gradient(135deg,#4f46e5,#0284c7)',
            ac: 'var(--iris)', tint: 'rgba(199,210,254,0.56)', tintDark: 'rgba(129,140,248,0.34)', glow: 'rgba(79,70,229,0.24)',
            specs: [
                ['A/B スロット SSD インストーラ', '安全なシステム更新とロールバック構造'],
                ['独自ドライバ＆ネットワーク', 'AHCI・3系統 NIC・DHCP・WireGuard+キルスイッチ実装'],
                ['xHCI USB HID & 実機起動', '自作 GUI を含め実機での起動・動作を確認済み']
            ],
            link: 'featlis-apps#phylona', gh: 'https://github.com/featlis'
        },
        botdeck: {
            no: '05', kicker: 'ORBIT 05 · AVALONIA', meta: 'CROSS-PLATFORM · .NET 10 · SKIA', title: 'BotDeck',
            short: 'WebView ゼロの Skia 描画 Fluent 2 UI で Windows・Linux・Android から複数 Bot を管理。',
            emblem: 'BD', bg: 'linear-gradient(135deg,#059669,#38bdf8)',
            ac: 'var(--amber)', tint: 'rgba(253,230,138,0.52)', tintDark: 'rgba(251,191,36,0.28)', glow: 'rgba(180,83,9,0.22)',
            specs: [
                ['WebView ゼロ純ネイティブ', 'Skia 描画による高速・低メモリな Fluent Design 2 UI'],
                ['複数 Bot 統合管理', '起動/停止・リアルタイムログ・/health 死活監視'],
                ['Android コンパニオン', 'スマホからの安全なリモート操作に対応開発中']
            ],
            link: 'featlis-apps#botdeck', gh: 'https://github.com/featlis'
        },
        bots: {
            no: '06', kicker: 'ORBIT 06 · 5 BOTS', meta: 'DISCORD.PY · INDRA ONNX · PYTHON', title: 'Discord Bot 群（5体）',
            short: 'TwitterTranslateBOT、Indra ONNX 数式OCR翻訳、FindTrends、TimeSignal、PrintTweet を運用。',
            emblem: '訳', bg: 'linear-gradient(135deg,#e11d74,#8b5cf6)',
            ac: 'var(--rose)', tint: 'rgba(245,208,254,0.56)', tintDark: 'rgba(232,121,249,0.30)', glow: 'rgba(190,18,92,0.22)',
            specs: [
                ['TwitterTranslateBOT', 'Xリンク自動翻訳・国旗リアクション・右クリック・9コマンド'],
                ['OCRTranslateforDiscord', '英語論文・数式画像を CPU ~230ms/page で LaTeX 保持翻訳'],
                ['FindTrends / TimeSignal / PrintTweet', 'トレンドグラフ配信・外部NTP精密時報・高精細画像カード化']
            ],
            link: 'featlis-discordbot', gh: 'https://github.com/featlis/TwitterTranslateBOTforDiscord'
        }
    };

    /* ---------- Live GitHub Telemetry (cached 30 min) ---------- */
    let ghData = {
        repos: 28, followers: 24, stars: 7,
        langs: [
            ['Python', 38], ['C#', 22], ['HTML', 18], ['JavaScript', 10], ['Kotlin', 7], ['GLSL', 5]
        ],
        recent: [
            ['featlis.github.io', 'HTML', '2026-12'],
            ['madoiro', 'Kotlin', '2026-12'],
            ['ClipFlyout', 'C#', '2026-11'],
            ['TwitterTranslateBOTforDiscord', 'Python', '2026-11']
        ]
    };

    async function loadGitHubTelemetry(onUpdate) {
        try {
            const cached = JSON.parse(safeGet(sessionStorage, GH_CACHE_KEY) || 'null');
            if (cached && Date.now() - cached.ts < 1800000) {
                ghData = cached.data;
                if (onUpdate) onUpdate();
                return;
            }
            const [uRes, rRes] = await Promise.all([
                fetch('https://api.github.com/users/featlis'),
                fetch('https://api.github.com/users/featlis/repos?per_page=100&sort=updated')
            ]);
            if (!uRes.ok || !rRes.ok) return;
            const u = await uRes.json();
            const repos = (await rRes.json()).filter(r => !r.fork);
            const stars = repos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
            const counts = {};
            repos.forEach(r => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
            const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
            const langs = Object.entries(counts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([l, c]) => [l, Math.max(4, Math.round((c / total) * 100))]);
            const recent = repos.slice(0, 4).map(r => [r.name, r.language || 'Code', (r.pushed_at || '').slice(0, 10)]);
            ghData = { repos: u.public_repos || 28, followers: u.followers || 24, stars, langs, recent };
            safeSet(sessionStorage, GH_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: ghData }));
            if (onUpdate) onUpdate();
        } catch { /* fallback to static data */ }
    }

    /* ---------- Desktop Orrery + Portfolio Window (index.html) ---------- */
    let curWork = null;
    let curTab = 'home';

    function initDesktopStage() {
        const mainWin = document.getElementById('mainWin');
        const pane = document.getElementById('winPane');
        const lens = document.getElementById('crystalLens');
        if (!mainWin || !pane || !lens) return;

        function setPortfolioLens() {
            curWork = null;
            const stamp = document.getElementById('stampIdx');
            if (stamp) stamp.textContent = 'HOME';
            const lK = document.getElementById('lKicker');
            const lE = document.getElementById('lEmblem');
            const lT = document.getElementById('lTitle');
            const lD = document.getElementById('lDesc');
            const lBtn = document.getElementById('lensFocusWin');
            if (lK) lK.textContent = 'PORTFOLIO · 2026';
            if (lE) { lE.className = 'lens-emblem chip-home'; lE.style.color = '#ffffff'; lE.innerHTML = 'F'; }
            if (lT) lT.textContent = 'Featlis';
            if (lD) lD.textContent = '透き通る道具と、観察から育つ知性。アプリ・自作OS・AI・Discord Bot を制作しています。';
            if (lBtn) lBtn.textContent = 'ポートフォリオを見る ▸';
            lens.style.setProperty('--lens-ac', 'var(--accent)');
            lens.style.setProperty('--lens-tint', 'rgba(186,230,253,0.52)');
            lens.style.setProperty('--lens-tint-dark', 'rgba(56,189,248,0.34)');
            lens.style.setProperty('--lens-glow', 'rgba(0,103,192,0.22)');

            const tbIc = document.getElementById('tbIc');
            const tbTitle = document.getElementById('tbTitle');
            if (tbIc) { tbIc.className = 'win11-tb-ic chip-home'; tbIc.innerHTML = '✦'; }
            if (tbTitle) tbTitle.textContent = "Featlis's Portfolio — ホーム";
            document.querySelectorAll('[data-work]').forEach(el => el.classList.remove('on'));
        }

        function renderPane() {
            document.querySelectorAll('.w-nav-btn').forEach(b => b.classList.toggle('on', b.dataset.tab === curTab));

            if (curTab === 'home') {
                const tbIc = document.getElementById('tbIc');
                const tbTitle = document.getElementById('tbTitle');
                if (tbIc) { tbIc.className = 'win11-tb-ic chip-home'; tbIc.innerHTML = '✦'; }
                if (tbTitle) tbTitle.textContent = "Featlis's Portfolio — ホーム";
                pane.innerHTML = `
                    <div class="pane-head">
                        <div class="pane-app-ic chip-home">F</div>
                        <div><div class="pane-meta">PORTFOLIO · SOFTWARE / OS / AI / VR</div><h2>Featlis's Portfolio</h2></div>
                    </div>
                    <p class="pane-desc">Windows 11 ネイティブアクリルツールから、時間帯で光が移ろう Android ランチャー、観察から育つボトムアップ型 AI、C言語自作 OS、Discord Bot 群まで。「触って気持ちいい透明な仕組み」を個人制作しています。</p>
                    <div class="gh-mini-grid">
                        <div class="gh-mini-stat"><b>10</b><span>WORKS</span></div>
                        <div class="gh-mini-stat"><b>5</b><span>BOTS</span></div>
                        <div class="gh-mini-stat"><b id="homeRepoCount">${ghData.repos}</b><span>REPOS</span></div>
                    </div>
                    <div class="fluent-list">
                        <a href="featlis-apps" class="fluent-card fluent-card-btn"><div><strong>アプリ・OS・ツール一覧</strong><small>ClipFlyout v2.2 / Madoiro / Project Tsubomi / Phylona OS / BotDeck 他</small></div><span class="fluent-badge">10 WORKS →</span></a>
                        <a href="featlis-discordbot" class="fluent-card fluent-card-btn"><div><strong>Discord Bot 配布一覧</strong><small>TwitterTranslateBOT / Indra ONNX 数式OCR / FindTrends / TimeSignal / PrintTweet</small></div><span class="fluent-badge">5 BOTS →</span></a>
                    </div>
                    <div class="win-btn-row">
                        <a href="#portfolio-all" class="w11-btn w11-btn-accent">ポートフォリオ全体 ↓</a>
                        <a href="https://github.com/featlis" target="_blank" rel="noopener noreferrer" class="w11-btn">GitHub ↗</a>
                        <a href="https://x.com/featlis" target="_blank" rel="noopener noreferrer" class="w11-btn">𝕏 @featlis ↗</a>
                        <a href="https://github.com/sponsors/featlis" target="_blank" rel="noopener noreferrer" class="w11-btn">♥ Sponsor</a>
                    </div>`;
            } else if (curTab === 'work' && curWork && WORKS[curWork]) {
                const w = WORKS[curWork];
                pane.innerHTML = `
                    <div class="pane-head">
                        <div class="pane-app-ic" style="${w.bg ? 'background:' + w.bg : ''}">${w.emblem}</div>
                        <div><div class="pane-meta">${w.meta}</div><h2>${w.title}</h2></div>
                    </div>
                    <p class="pane-desc">${w.short}</p>
                    <div class="fluent-list">
                        ${w.specs.map(([k, v]) => `<div class="fluent-card"><div><strong>${k}</strong><small>${v}</small></div><span class="fluent-badge">SPEC</span></div>`).join('')}
                    </div>
                    <div class="win-btn-row">
                        <a href="${w.link}" class="w11-btn w11-btn-accent">詳細ページを開く →</a>
                        <a href="${w.gh}" target="_blank" rel="noopener noreferrer" class="w11-btn">GitHub ↗</a>
                        <button type="button" class="w11-btn" id="backHomeTabBtn">← ポートフォリオへ</button>
                    </div>`;
                const backBtn = document.getElementById('backHomeTabBtn');
                if (backBtn) backBtn.addEventListener('click', () => { setPortfolioLens(); curTab = 'home'; renderPane(); });
            } else if (curTab === 'apps') {
                const all = [
                    ['cf', 'ClipFlyout v2.2', 'Windows 11 DWM Acrylic 常駐変換・画像OCR', '.NET 10'],
                    ['madoiro', 'Madoiro（窓色）', 'OKLab 時間帯パレット Android ホームアプリ', 'Kotlin'],
                    ['tsubomi', 'Project Tsubomi', 'DXGI・UIA 3層観察 × 根拠付き長期記憶 AI', 'Phase 3'],
                    ['phylona', 'Phylona OS', 'C言語 UEFI x86_64 自作サーバー OS', 'C / UEFI'],
                    ['botdeck', 'BotDeck', 'Avalonia Skia マルチ Discord Bot 管理 GUI', 'Avalonia'],
                    ['cf', 'EQuake-Monitor / 他4作', '地震モニタ・EdgeStash・Strata Scene・MAA-Shader・気象台', '+5 Works']
                ];
                pane.innerHTML = `
                    <div class="pane-meta">ALL APPLICATIONS &amp; OS (10 WORKS)</div>
                    <div class="fluent-list">
                        ${all.map(([k, t, d, b]) => `<button type="button" class="fluent-card fluent-card-btn" data-jump-work="${k}"><div><strong>${t}</strong><small>${d}</small></div><span class="fluent-badge">${b}</span></button>`).join('')}
                    </div>
                    <div class="win-btn-row"><a href="featlis-apps" class="w11-btn w11-btn-accent">全10作品アーカイブを開く →</a></div>`;
                pane.querySelectorAll('[data-jump-work]').forEach(el => {
                    el.addEventListener('click', () => { selectWork(el.dataset.jumpWork, true); });
                });
            } else if (curTab === 'bots') {
                const bots = [
                    ['TwitterTranslateBOT', 'Xリンク自動翻訳・国旗リアクション・9コマンド', '主力', 'twitter-translate-bot'],
                    ['OCRTranslateforDiscord', '英語論文・LaTeX数式を CPU ~230ms/page OCR翻訳', 'Indra ONNX', 'https://github.com/featlis/OCRTranslateforDiscord'],
                    ['FindTrends', '急上昇ワード・時系列トレンドグラフ配信', 'Graph', 'find-trends'],
                    ['TimeSignal', '外部NTP同期の毎時00分精密時報', 'NTP', 'time-signal'],
                    ['PrintTweet', '余白ゼロの高精細ツイート画像カード化', 'Image', 'print-tweet']
                ];
                pane.innerHTML = `
                    <div class="pane-meta">DISCORD BOT MODULES (5 BOTS)</div>
                    <div class="fluent-list">
                        ${bots.map(([t, d, b, href]) => `<a class="fluent-card fluent-card-btn" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}><div><strong>${t}</strong><small>${d}</small></div><span class="fluent-badge">${b}</span></a>`).join('')}
                    </div>
                    <div class="win-btn-row"><a href="featlis-discordbot" class="w11-btn w11-btn-accent">Discord Bot 配布一覧 →</a></div>`;
            } else if (curTab === 'skills') {
                pane.innerHTML = `
                    <div class="pane-meta">SKILL STACK &amp; GITHUB LIVE TELEMETRY</div>
                    <div class="gh-mini-grid">
                        <div class="gh-mini-stat"><b>${ghData.repos}</b><span>REPOS</span></div>
                        <div class="gh-mini-stat"><b>${ghData.followers}</b><span>FOLLOWERS</span></div>
                        <div class="gh-mini-stat"><b>${ghData.stars}</b><span>STARS</span></div>
                    </div>
                    <div class="gh-lang-bar">
                        ${ghData.langs.map(([, pct], i) => `<span class="gh-lang-seg seg-${i % 6}" style="width:${pct}%"></span>`).join('')}
                    </div>
                    <div class="gh-lang-legend">
                        ${ghData.langs.map(([l, pct], i) => `<span><i class="gh-lang-dot seg-${i % 6}"></i>${l} ${pct}%</span>`).join('')}
                    </div>
                    <div class="fluent-list">
                        <div class="fluent-card"><div><strong>Desktop / Mobile / OS</strong><small>C# .NET 10 WPF · Avalonia · Kotlin Compose · C UEFI x86_64</small></div><span class="fluent-badge">CORE</span></div>
                        <div class="fluent-card"><div><strong>Bot / AI / Shaders</strong><small>Python discord.py · ONNX Runtime · DXGI/UIA · WebGL GLSL</small></div><span class="fluent-badge">AI/FX</span></div>
                    </div>
                    <div class="win-btn-row"><a href="https://github.com/featlis" target="_blank" rel="noopener noreferrer" class="w11-btn w11-btn-accent">GitHub プロフィール ↗</a></div>`;
            } else {
                pane.innerHTML = `
                    <div class="pane-meta">CREATOR PROFILE</div>
                    <img src="https://raw.githubusercontent.com/SAWARATSUKI/KawaiiLogos/main/IamSeries/png/IamProgrammer!.png" width="156" height="78" alt="I am Programmer!" class="about-logo" decoding="async">
                    <p class="pane-desc">普段使いの小さな便利ツールから、低レイヤの OS 実装、ボトムアップ型 AI、VRChat の体験づくりまで、ジャンルを横断しながら「触って気持ちいい透明な仕組み」を形にしています。</p>
                    <div class="fluent-card">
                        <div><strong>GitHub Sponsors で開発を応援</strong><small>オープンソースツール・Discord Bot 群の継続開発をご支援いただけます。</small></div>
                        <a href="https://github.com/sponsors/featlis" target="_blank" rel="noopener noreferrer" class="w11-btn w11-btn-accent">♥ Sponsor</a>
                    </div>
                    <div class="win-btn-row">
                        <a href="https://x.com/featlis" target="_blank" rel="noopener noreferrer" class="w11-btn">𝕏 @featlis ↗</a>
                        <a href="https://github.com/featlis" target="_blank" rel="noopener noreferrer" class="w11-btn">GitHub ↗</a>
                        <button type="button" class="copy-btn" data-copy="featlis">Discord ID をコピー</button>
                    </div>`;
                bindCopyButtons(pane);
            }
        }

        function selectWork(key, openWin = true) {
            const w = WORKS[key];
            if (!w) return;
            curWork = key;
            const stamp = document.getElementById('stampIdx');
            if (stamp) stamp.textContent = `ORBIT ${w.no}/06`;
            const lK = document.getElementById('lKicker');
            const lE = document.getElementById('lEmblem');
            const lT = document.getElementById('lTitle');
            const lD = document.getElementById('lDesc');
            const lBtn = document.getElementById('lensFocusWin');
            if (lK) lK.textContent = w.kicker;
            if (lE) { lE.className = 'lens-emblem'; lE.style.color = ''; lE.innerHTML = w.emblem; }
            if (lT) lT.textContent = w.title;
            if (lD) lD.textContent = w.short;
            if (lBtn) lBtn.textContent = '詳細ウィンドウへ ▸';
            lens.style.setProperty('--lens-ac', w.ac);
            lens.style.setProperty('--lens-tint', w.tint);
            lens.style.setProperty('--lens-tint-dark', w.tintDark);
            lens.style.setProperty('--lens-glow', w.glow);

            const tbIc = document.getElementById('tbIc');
            const tbTitle = document.getElementById('tbTitle');
            if (tbIc) { tbIc.className = 'win11-tb-ic'; tbIc.innerHTML = w.emblem; }
            if (tbTitle) tbTitle.textContent = `Featlis's Portfolio — ${w.title}`;

            document.querySelectorAll('[data-work]').forEach(el => {
                el.classList.toggle('on', el.dataset.work === key);
            });

            if (openWin) {
                mainWin.classList.remove('is-hidden');
                curTab = 'work';
                renderPane();
            }
        }

        // Mobile pills mirror (includes Portfolio Home pill first!)
        const mobPills = document.getElementById('orbMobilePills');
        if (mobPills && !mobPills.children.length) {
            const homeP = document.createElement('button');
            homeP.type = 'button';
            homeP.className = 'm-orb-pill on';
            homeP.textContent = '✦ ホーム';
            homeP.addEventListener('click', () => {
                setPortfolioLens();
                curTab = 'home';
                renderPane();
                mobPills.querySelectorAll('.m-orb-pill').forEach(p => p.classList.toggle('on', p === homeP));
            });
            mobPills.appendChild(homeP);
            Object.entries(WORKS).forEach(([k, w]) => {
                const mp = document.createElement('button');
                mp.type = 'button';
                mp.className = 'm-orb-pill';
                mp.dataset.work = k;
                mp.textContent = `${w.no} ${w.title.split(' ')[0]}`;
                mobPills.appendChild(mp);
            });
        }

        document.querySelectorAll('[data-work]').forEach(el => {
            if (el.dataset.boundWork) return;
            el.dataset.boundWork = '1';
            el.addEventListener('click', (e) => {
                if (document.getElementById('mainWin')) {
                    e.preventDefault();
                    selectWork(el.dataset.work, true);
                    closeStartMenu();
                }
            });
        });

        const stampBtn = document.getElementById('stampHomeBtn');
        if (stampBtn) {
            stampBtn.addEventListener('click', () => {
                mainWin.classList.remove('is-hidden');
                setPortfolioLens();
                curTab = 'home';
                renderPane();
            });
        }

        const focusBtn = document.getElementById('lensFocusWin');
        if (focusBtn) {
            focusBtn.addEventListener('click', () => {
                mainWin.classList.remove('is-hidden');
                renderPane();
                mainWin.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
        }
        document.querySelectorAll('.w-nav-btn').forEach(b => {
            b.addEventListener('click', () => {
                curTab = b.dataset.tab;
                if (curTab === 'home') setPortfolioLens();
                renderPane();
            });
        });

        // Quick Launch Chips (Secondary utility window)
        const QL = {
            portfolio: ['FEATLIS · PRISM DESKTOP PORTFOLIO', '左の天体儀メダル or 上のチップ選択で各作品の詳細を即表示 · Ctrl+K で全ページ検索'],
            cf: ['CLIPFLYOUT v2.2 · #FF74C6 → HSL / OCR', 'hsl(326°, 100%, 73%) · Contrast AAA · 18データ型自動変換 & Windows OCR'],
            madoiro: ['MADOIRO（窓色）· ANDROID OKLAB LAUNCHER', '朝・昼・夕・夜の窓の光パレット · 日本語あいまい検索 · 次の一手エンジン'],
            tsubomi: ['PROJECT TSUBOMI · BOTTOM-UP AI PHASE 3', 'DXGI / UIA 3層観察 · 根拠付き長期記憶 · 隔離 VM 検証 & Android 連携'],
            phylona: ['PHYLONA OS · C / UEFI x86_64 SERVER OS', 'A/B SSD インストーラ · AHCI / 3 NIC · WireGuard + キルスイッチ · 実機起動済']
        };
        document.querySelectorAll('.cf-chip[data-ql]').forEach(b => {
            b.addEventListener('click', () => {
                document.querySelectorAll('.cf-chip[data-ql]').forEach(x => x.classList.remove('on'));
                b.classList.add('on');
                const key = b.dataset.ql;
                const [k, v] = QL[key] || QL.portfolio;
                const kEl = document.getElementById('cfKind');
                const oEl = document.getElementById('cfOut');
                if (kEl) kEl.textContent = k;
                if (oEl) oEl.textContent = v;
                if (key === 'portfolio') { setPortfolioLens(); curTab = 'home'; renderPane(); }
                else if (WORKS[key]) { selectWork(key, true); }
            });
        });

        setPortfolioLens();
        curTab = 'home';
        renderPane();
        loadGitHubTelemetry(() => {
            const rc = document.getElementById('homeRepoCount');
            if (rc) rc.textContent = String(ghData.repos);
            if (curTab === 'skills') renderPane();
        });
    }

    /* ---------- Windows 11 Caption Controls & Titlebar Drag ---------- */
    function initWin11Chrome() {
        document.querySelectorAll('[data-act]').forEach(btn => {
            if (btn.dataset.boundCap) return;
            btn.dataset.boundCap = '1';
            btn.addEventListener('click', e => {
                e.stopPropagation();
                const targetId = btn.dataset.target;
                const win = document.getElementById(targetId);
                const act = btn.dataset.act;
                if (!win) return;
                if (act === 'close' && btn.dataset.closeHref) {
                    navigateTo(btn.dataset.closeHref);
                    return;
                }
                if (act === 'close' || act === 'min') {
                    win.classList.add('is-hidden');
                    win.classList.remove('is-maximized');
                    showToast('タスクバーまたは天体儀から再表示できます');
                }
                if (act === 'max') {
                    win.classList.toggle('is-maximized');
                }
            });
        });

        document.querySelectorAll('[data-drag]').forEach(bar => {
            if (bar.dataset.boundDrag) return;
            bar.dataset.boundDrag = '1';
            let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
            const win = document.getElementById(bar.dataset.drag);
            if (!win) return;
            bar.addEventListener('pointerdown', e => {
                if (e.target.closest('button') || e.target.closest('a') || win.classList.contains('is-maximized')) return;
                dragging = true;
                sx = e.clientX - ox;
                sy = e.clientY - oy;
                bar.setPointerCapture(e.pointerId);
            });
            bar.addEventListener('pointermove', e => {
                if (!dragging) return;
                ox = Math.max(-220, Math.min(220, e.clientX - sx));
                oy = Math.max(-140, Math.min(180, e.clientY - sy));
                win.style.transform = `translate(${ox}px, ${oy}px)`;
            });
            bar.addEventListener('pointerup', () => { dragging = false; });
            bar.addEventListener('dblclick', e => {
                if (e.target.closest('button')) return;
                win.classList.toggle('is-maximized');
            });
        });
    }

    /* ---------- Start Menu Flyout & Live Search ---------- */
    function closeStartMenu() {
        const sm = document.getElementById('startMenu');
        if (sm) sm.classList.remove('open');
    }

    function initStartMenu() {
        const startMenu = document.getElementById('startMenu');
        const startBtn = document.getElementById('startBtn');
        const searchBtn = document.getElementById('tbSearchBtn');
        const searchInput = document.getElementById('startSearch');
        const grid = document.getElementById('startGrid');
        if (!startMenu || !startBtn || !grid) return;

        const toggleStart = (e) => {
            e.stopPropagation();
            const open = startMenu.classList.toggle('open');
            if (open && searchInput) {
                searchInput.value = '';
                grid.querySelectorAll('.start-item').forEach(it => { it.style.display = ''; });
                setTimeout(() => searchInput.focus(), 40);
            }
        };
        startBtn.addEventListener('click', toggleStart);
        if (searchBtn) searchBtn.addEventListener('click', toggleStart);

        if (searchInput) {
            searchInput.addEventListener('input', () => {
                const q = searchInput.value.trim().toLowerCase();
                grid.querySelectorAll('.start-item').forEach(it => {
                    const hay = (it.textContent + ' ' + (it.dataset.kw || '')).toLowerCase();
                    it.style.display = !q || hay.includes(q) ? '' : 'none';
                });
            });
        }

        document.addEventListener('click', e => {
            if (startMenu.classList.contains('open') && !e.target.closest('#startMenu') && !e.target.closest('#startBtn') && !e.target.closest('#tbSearchBtn')) {
                closeStartMenu();
            }
        });

        document.addEventListener('keydown', e => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                toggleStart(e);
            } else if (e.key === 'Escape') {
                closeStartMenu();
            }
        });
    }

    /* ---------- Subpage Controls: Filters, Copy Buttons, Accordion ---------- */
    function bindCopyButtons(scope = document) {
        scope.querySelectorAll('.copy-btn[data-copy]').forEach(btn => {
            if (btn.dataset.boundCopy) return;
            btn.dataset.boundCopy = '1';
            btn.addEventListener('click', async () => {
                const val = btn.getAttribute('data-copy') || '';
                try {
                    await navigator.clipboard.writeText(val);
                    const orig = btn.textContent;
                    btn.classList.add('copied');
                    btn.textContent = 'コピーしました ✓';
                    showToast(`「${val}」をコピーしました`);
                    setTimeout(() => { btn.classList.remove('copied'); btn.textContent = orig; }, 1600);
                } catch {
                    showToast(`ID: ${val}`);
                }
            });
        });
    }

    function initSubpageControls() {
        // Category Filters (featlis-apps.html)
        document.querySelectorAll('.filter-bar[data-filter-group]').forEach(bar => {
            const grp = bar.getAttribute('data-filter-group');
            const items = document.querySelectorAll(`[data-cat-group="${grp}"]`);
            bar.querySelectorAll('button[data-filter]').forEach(btn => {
                if (btn.dataset.boundFilter) return;
                btn.dataset.boundFilter = '1';
                btn.addEventListener('click', () => {
                    const cat = btn.getAttribute('data-filter');
                    bar.querySelectorAll('button[data-filter]').forEach(b => {
                        const on = b === btn;
                        b.classList.toggle('on', on);
                        b.setAttribute('aria-pressed', String(on));
                    });
                    items.forEach(item => {
                        const cats = (item.getAttribute('data-cat') || '').split(/\s+/);
                        item.hidden = cat !== 'all' && !cats.includes(cat);
                    });
                });
            });
        });

        // Tsubomi Phase Accordion Toggle-All
        document.querySelectorAll('[command="--toggle-all"]').forEach(btn => {
            if (btn.dataset.boundAcc) return;
            btn.dataset.boundAcc = '1';
            btn.addEventListener('click', () => {
                const target = document.getElementById(btn.getAttribute('commandfor') || '');
                if (!target) return;
                const openAll = btn.getAttribute('aria-expanded') !== 'true';
                target.querySelectorAll('details').forEach(d => { d.open = openAll; });
                btn.setAttribute('aria-expanded', String(openAll));
            });
        });

        bindCopyButtons(document);

        const yEl = document.getElementById('year');
        if (yEl) yEl.textContent = String(new Date().getFullYear());
    }

    /* ---------- Active Taskbar Highlight & Smooth PJAX ---------- */
    function normalizePage(raw) {
        let p = raw.split('?')[0].split('#')[0];
        p = p.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
        const seg = p.split('/').filter(Boolean).pop();
        return seg || 'index';
    }

    function updateTaskbarActive() {
        const curKey = normalizePage(location.pathname);
        const links = Array.from(document.querySelectorAll('.win11-taskbar a.tb-icon'));
        const hasMatch = links.some(a => normalizePage(new URL(a.href, location.href).pathname) === curKey);
        if (!hasMatch) return; // preserve static active class in preview page.html
        links.forEach(a => {
            const k = normalizePage(new URL(a.href, location.href).pathname);
            const on = k === curKey;
            a.classList.toggle('active', on);
            if (on) a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
        });
    }

    let navigating = false;
    async function navigateTo(href, push = true) {
        if (navigating || location.protocol === 'file:') {
            location.href = href;
            return;
        }
        const url = new URL(href, location.href);
        if (url.origin !== location.origin) { location.href = href; return; }
        if (url.pathname === location.pathname && url.hash) {
            const target = document.getElementById(url.hash.slice(1));
            if (target) target.scrollIntoView({ behavior: 'smooth' });
            return;
        }
        navigating = true;
        const root = document.getElementById('pjaxRoot');
        try {
            if (root) root.classList.add('is-swapping');
            const res = await fetch(url.href, { credentials: 'same-origin' });
            if (!res.ok) { location.href = url.href; return; }
            const html = await res.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const nextRoot = doc.getElementById('pjaxRoot');
            if (!root || !nextRoot) { location.href = url.href; return; }
            document.title = doc.title;
            document.body.className = doc.body.className;
            root.innerHTML = nextRoot.innerHTML;
            if (push) history.pushState({}, '', url.href);
            closeStartMenu();
            initDesktopStage();
            initWin11Chrome();
            initSubpageControls();
            updateTaskbarActive();
            if (url.hash) {
                const t = document.getElementById(url.hash.slice(1));
                if (t) t.scrollIntoView();
            } else {
                window.scrollTo({ top: 0 });
            }
        } catch {
            location.href = url.href;
        } finally {
            if (root) root.classList.remove('is-swapping');
            navigating = false;
        }
    }

    function initPjax() {
        document.addEventListener('click', e => {
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            const a = e.target.closest('a[href]');
            if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
            const raw = a.getAttribute('href');
            if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('http')) return;
            if (location.protocol === 'file:') return;
            e.preventDefault();
            navigateTo(a.href, true);
        });
        window.addEventListener('popstate', () => navigateTo(location.href, false));
    }

    /* ---------- Boot ---------- */
    function boot() {
        applyMode(detectDefaultMode(), false);
        startClock();
        initDesktopStage();
        initWin11Chrome();
        initStartMenu();
        initSubpageControls();
        updateTaskbarActive();
        initPjax();

        const modeBtn = document.getElementById('modeToggleBtn');
        const weatherBtn = document.getElementById('tbWeatherBtn');
        if (modeBtn) modeBtn.addEventListener('click', toggleMode);
        if (weatherBtn) weatherBtn.addEventListener('click', toggleMode);

        // Subtle crystal ripple on open desktop wallpaper click
        document.addEventListener('pointerdown', e => {
            if (!e.target.closest('.win11-window, .win11-taskbar, .start-menu, .orb-node, .crystal-lens')) {
                if (window.DewWall) window.DewWall.pulse(e.clientX, e.clientY);
            }
        }, { passive: true });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
