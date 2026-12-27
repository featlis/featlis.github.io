# Featlis Portfolio — Unified Design System Specification (v5.0)

> **Primary Axis**: Apple Human Interface Guidelines (Liquid Glass, Materials, Concentricity, Visual Hierarchy, Accessibility)  
> **Synthesized Principles**: Microsoft Fluent 2 (4px spacing ramp, Acrylic/Mica layering), Google Material Design 3 (Surface Container elevation roles, Window Size Classes, Tonal CTA hierarchy), IBM Carbon (structured grid discipline), Atlassian Design System (8px vertical rhythm & breathing whitespace), Ant Design (structured dense data rows/tables).  
> **Aesthetic Direction**: Luminous Glass Atelier — 可愛さ × 透明感 × 美しさ × ダイナミックな光リボン × 高視認性（Open-Air Hero + Floating Apple Liquid Glass Dock + Independent Crystal Pillars）

---

## 1. Design Token Architecture

### 1.1 Spacing Scale (Strict 4px Base — No Mixing)
Every `padding`, `margin`, and `gap` across all components MUST use ONLY these tokens (8px primary layout rhythm; 4px half-steps reserved for dense control alignment).

| Token | Value | Usage |
|---|---:|---|
| `--space-1` | `4px` | Micro gap (icon-to-label, hairline pill offset, segmented control padding) |
| `--space-2` | `8px` | Tight component gap (chip row, inline badge, compact button gap) |
| `--space-3` | `12px` | Default control gap (nav items, icon-to-text, form/row gap) |
| `--space-4` | `16px` | Standard internal padding / compact page margin / card grid gap |
| `--space-5` | `20px` | Medium container padding (feature items, toolbar, list rows) |
| `--space-6` | `24px` | Standard card padding / desktop grid gutter / page horizontal padding |
| `--space-8` | `32px` | Hero internal padding / major split gap |
| `--space-10` | `40px` | Subsection vertical separation |
| `--space-12` | `48px` | Primary section rhythm (`margin-top`) |
| `--space-16` | `64px` | Page bottom breathing space |

### 1.2 Typography Scale (Strict 8-Step Modular Scale — 2 Families + Mono)
Minimized typeface count (Apple HIG Typography):
- **Display / Headings / UI**: `"Outfit", "Zen Maru Gothic", -apple-system, BlinkMacSystemFont, "Hiragino Maru Gothic ProN", sans-serif`
- **Japanese Body**: `"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif`
- **Technical / Indices / Code**: `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
- Avoid Ultralight / Thin / Light weights (`>= 500` everywhere for crisp legibility over translucent surfaces).

| Token | Size | Line Height | Tracking | Role |
|---|---:|---:|---:|---|
| `--text-display` | `clamp(2.5rem, 5.5vw, 4rem)` | `1.04` | `-0.03em` | Index Hero H1 |
| `--text-h1` | `clamp(1.75rem, 3.5vw, 2.5rem)` | `1.14` | `-0.02em` | Subpage H1, Pane Display |
| `--text-h2` | `clamp(1.375rem, 2.4vw, 1.75rem)` | `1.25` | `-0.015em` | Section Headings (`h2`) |
| `--text-h3` | `1.125rem` (`18px`) | `1.35` | `-0.01em` | Card / Panel / Group Headings (`h3`) |
| `--text-body` | `0.9375rem` (`15px`) | `1.75` | `0.01em` | Primary Japanese Body Prose |
| `--text-sm` | `0.875rem` (`14px`) | `1.60` | `0.01em` | Secondary Prose, Buttons, Nav, Tables |
| `--text-label` | `0.75rem` (`12px`) | `1.40` | `0.04em` | Chips, Badges, Captions, Compact Controls |
| `--text-micro` | `0.6875rem` (`11px`) | `1.30` | `0.12em` | Overlines, Telemetry Metadata, Vertical Ticker |

### 1.3 Concentric Corner Radius Hierarchy (5 Tokens Only)
Follows Apple HIG concentricity (`R_outer = R_inner + padding`):
- `--radius-xs`: `8px` — Inline code, `<kbd>`, micro stat inner cells
- `--radius-sm`: `12px` — Nested cards, stat tiles, sidebar links, app icons
- `--radius-md`: `16px` — Content plates, feature cards, catalog panels, tables, dialogs
- `--radius-lg`: `24px` — Top-level Hero Stage, Windowpane Stage, outer shell containers
- `--radius-pill`: `9999px` — Floating Liquid Glass navigation bar, buttons, segmented switches, tags

### 1.4 Materiality & Surface Elevation Layers (Apple HIG + Material 3 + Fluent 2)
Strict separation between **Functional Controls (Liquid Glass)** and **Content Layer (Standard Translucent Materials)**:

| Layer | Token | Light Mode (`朝/昼/夕`) | Night Mode (`夜`) | Usage |
|---|---|---|---|---|
| **0. Canvas** | `--sky-grad` + `#opticalCanvas` | Pastel crystal sky + WebGL caustics | Deep velvet indigo + aurora caustics | Fixed viewport atmosphere |
| **1. Clear Glass** | `--surface-clear` | `rgba(255, 255, 255, 0.36)` | `rgba(20, 28, 60, 0.40)` | Windowpane sky aperture, collapsed spines |
| **2. Content Regular** | `--surface-regular` | `rgba(255, 255, 255, 0.78)` | `rgba(18, 24, 52, 0.78)` | Primary cards, plates, split grids, bot strip |
| **3. Content Elevated** | `--surface-elevated` | `rgba(255, 255, 255, 0.90)` | `rgba(22, 30, 62, 0.90)` | Reading shelves, tables, dialogs, toasts |
| **4. Surface Tinted** | `--surface-tint` | `rgba(244, 248, 255, 0.72)` | `rgba(30, 40, 80, 0.72)` | Hover states, table headers, recessed stat cells |
| **5. Liquid Glass Control** | `--surface-liquid` | `rgba(255, 255, 255, 0.68)` + specular rim | `rgba(18, 25, 54, 0.68)` + specular rim | Floating Topbar, Edge Ticker, Segmented Controls |

### 1.5 CTA & Action Hierarchy (Material 3 + Apple HIG)
Never place two competing high-chroma solid Primary CTAs side by side in the same action group:
1. **Primary (`.btn-primary`)**: High-emphasis jewel-pastel gradient pill — **1 per group** (main destination/action).
2. **Secondary Tonal (`.btn-tonal` / `.btn-accent` / `.btn-mint`)**: Soft translucent pastel-tinted pill with crisp high-contrast jewel ink & subtle border — complements Primary without visual shout.
3. **Tertiary Ghost (`.btn` / `.btn-github`)**: Frosted crystal neutral surface with subtle border — external links, secondary actions.

### 1.6 Unified Motion System (3 Durations × 3 Curves)
- `--dur-fast`: `160ms` — Hover, focus, press feedback
- `--dur-base`: `280ms` — Theme/scene transitions, tab states, card elevation
- `--dur-slow`: `520ms` — Windowpane accordion, crystal veil transition, scroll reveal
- `--ease-standard`: `cubic-bezier(0.2, 0, 0, 1)`
- `--ease-emphasized`: `cubic-bezier(0.16, 1, 0.3, 1)`
- `--ease-spring`: `cubic-bezier(0.34, 1.36, 0.64, 1)`
- Full `@media (prefers-reduced-motion: reduce)` respect.

### 1.7 Grid System & Responsive Breakpoints (Material 3 Window Size Classes + Carbon)
- `--container-max`: `1200px`
- `--gutter`: `24px` (Expanded/Medium), `16px` (Compact)
- **Expanded (`>= 960px`)**: Full Liquid Glass floating topbar with inline nav, 2-col Hero (`minmax(0, 1.25fr) minmax(0, 0.85fr)`), 5-pane horizontal windowpanes, 2-col catalog/splits, right edge ticker (`36px`).
- **Medium (`600px – 959px`)**: Compact floating topbar, 1-col Hero stack, adaptive catalog/splits, horizontal→accordion windowpanes below `840px`.
- **Compact (`< 600px`)**: Edge ticker hidden (`0px`), mobile topbar (`移動` command palette button), 1-col stack, all interactive targets `>= 44px`.

### 1.8 Accessibility Standards (WCAG 2.1 AA + Apple HIG)
- Text contrast `>= 4.5:1` across all 4 scenes (`asa`, `hiru`, `yuu`, `yoru`) including alpha-composited translucent surfaces and every gradient stop.
- Interactive touch targets: Primary buttons `min-height: 44px`; desktop compact controls `min-height: 36px` (`>= 44px` on touch/compact viewports); icon buttons `44px × 44px`.
- Visible `2px` focus ring (`outline-offset: 2px`), skip-link, semantic landmarks, keyboard navigation (`Ctrl+K`, arrow keys on windowpanes, `Esc` on dialogs).

---

## 2. Automated Compliance Audit Rules
The repository's CSS is deterministically verified against this spec:
1. **Zero off-4px spacing** in `padding` / `margin` / `gap` (excluding `0`, `1px` hairline borders/offsets, `auto`, `%`).
2. **Strict Type Scale**: All `font-size` declarations reference `--text-*` tokens (0 ad-hoc `rem`/`px` literals).
3. **Strict Radius Scale**: All `border-radius` declarations reference `--radius-*` tokens or `inherit` / `50%`.
4. **Strict Motion Scale**: All `transition` / `animation` durations reference `--dur-*` tokens (excluding ambient background keyframes like ticker/twinkle/pulse/caret).
5. **WCAG 2.1 AA**: 100% of foreground/background pairs across all 4 scenes `>= 4.5:1`.
