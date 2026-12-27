# Featlis Portfolio Design System v9.0 — Prism Desktop (Windows 11 Fluent 2 × Celestial Orrery)

## 1. Visual Identity & Architecture
- **Concept**: Authentic **Windows 11 Fluent 2 Acrylic / Mica Desktop** fused with an open-air **Celestial Crystal Orrery** floating over iridescent pearl-rainbow dewdrops.
- **Polarity**: **Light Mica (`光彩`, default)** ⇄ **Dark Mica (`星夜`, 1-click System Tray toggle)** persisted in `localStorage` (`win11_prism_mode`).
- **Desktop Home (`index.html`)**:
  - Left: Open-air **Celestial Crystal Orrery** (`6` orbiting crystal medallions + spherical water-crystal lens + concentric rotating SVG orbits).
  - Right: Draggable **Windows 11 Fluent 2 Acrylic Inspector Window** (`[─][□][✕]` caption controls, `3px` vertical NavigationView accent pill, Live GitHub API Telemetry) + **ClipFlyout v2.2 Live Acrylic Preview Window**.
  - Bottom: Unified **Windows 11 Bottom Mica Taskbar** (`48px`), 4-pane crystal Start Button + searchable **Start Menu Flyout (`Ctrl+K`)**, active bottom accent pills, and stacked JST Clock/Date.
- **All 9 Subpages**: Centered spacious **Windows 11 Fluent 2 Acrylic Application Windows** over the shared living `#dewWall` wallpaper + smooth PJAX navigation preserving wallpaper & taskbar continuity.

## 2. Unified 6-Design-System Token Scale
| System | Adopted Rule | Implementation (`css/style.css`) |
| --- | --- | --- |
| **Fluent 2** | `4px` spacing ramp, `6–10px` window chrome, `3px` vertical Nav indicator, Acrylic/Mica layers | `--space-1`..`--space-20`, `--radius-sm/md`, `.win11-window`, `.w-nav-btn.on::before` |
| **Apple HIG** | Clear separation between functional chrome & content materials, specular glass top rim | `--win-bg`, `--win-highlight`, `--lens-bg`, `--taskbar-bg` |
| **Material 3** | Window Size Classes (`>=1040px` Expanded / `600–1039px` Medium / `<600px` Compact) | `@media (max-width: 1039px)`, `@media (max-width: 599px)` |
| **IBM Carbon** | Clean 2-column & NavigationView alignment, tabular mono metadata | `.with-sidebar`, `.catalog-grid`, `--font-mono` |
| **Atlassian** | Consistent `8px` / `16px` / `24px` vertical rhythm & `4px` micro tokens | `--space-2`, `--space-4`, `--space-6` |
| **Ant Design** | Structured data tables, status tags, keyboard-accessible overlays | `.app-table`, `.tag-*`, `.start-menu` |

## 3. WCAG 2.1 AA Contrast Matrix (`>= 4.5:1`)
- **Light Mica (`光彩`)**: `--ink` `#13192c` / `--ink-soft` `#3c4866` / `--ink-muted` `#546282` / `--accent` `#0067c0` / `--rose` `#be125c` / `--emerald` `#047857` / `--iris` `#4f46e5` / `--amber` `#92400e`
- **Dark Mica (`星夜`)**: `--ink` `#f4f7ff` / `--ink-soft` `#c7d4f2` / `--ink-muted` `#93a6cf` / `--accent` `#60cdff` (dark fg `#081224`) / `--rose` `#ff88c2` / `--emerald` `#5eead4` / `--iris` `#b4a5ff` / `--amber` `#fcd34d`
