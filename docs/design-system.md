# Featlis Portfolio — Unified Design System Specification (v6.0 Full Restoration)

> **Primary Axis**: Apple Human Interface Guidelines (Liquid Glass Floating Dock, Spatial Layering, Concentricity, Clarity, Deference, Accessibility)  
> **Synthesized Principles**: Microsoft Fluent 2 (4px spacing ramp, Acrylic/Mica materiality), Google Material Design 3 (Surface Containers, Window Size Classes, Tonal CTA Hierarchy), IBM Carbon (12-column asymmetric editorial grid), Atlassian Design System (8px breathing rhythm), Ant Design (structured spec/command readability).  
> **Concept**: **Madoiro Atelier** — Japanese Editorial Vertical Masthead × Floating visionOS Liquid Glass Bottom Dock × Interactive Spatial Bento Showcase × Scroll-Choreographed Silky Iridescent Light Ribbons.

---

## 1. Layout Architecture (Full Restoration vs v4/v5)
- **Top Corner Chrome (Frameless)**: Minimal floating brand pill (left) + 4-scene orb bar & `⌘K` (right). No heavy full-width top bar, no right-edge ticker.
- **Floating Bottom Liquid Glass Dock (visionOS / Apple HIG Functional Layer)**: Centered translucent capsule anchored `16px` above bottom edge with 5 core page tabs + live spectrum orb cycle. Serves as both desktop spatial dock and mobile thumb navigation.
- **12-Column Asymmetric Editorial Hero**: Vertical Japanese masthead spine (col 1) + open-air sculptural `Featlis` display & spectrum drops (cols 2–7) + interactive live floating glass exhibition stack (`ClipFlyout` live mini-flyout + `Madoiro` OKLab swatch + `Tsubomi` status, cols 8–12).
- **Spatial Showcase Theatre**: Left 4-col interactive index rail + Right 8-col panoramic glass stage with custom living UI/diagram vignettes for all 5 flagship projects (`ClipFlyout v2.2`, `Madoiro`, `Project Tsubomi`, `Phylona OS`, `BotDeck`).
- **Asymmetric Moodboard Bento** for Discord Bots, **5:7 Craft Matrix + Live GitHub Pulse**, and **Editorial Atelier Footer** with generous bottom safe-area clearance (`112px`) for the floating bottom dock.

## 2. Strict Token Architecture (Deterministically Audited)
- **Typefaces**: `Outfit` (Display/Headings), `Zen Maru Gothic` (Japanese UI/Body), `JetBrains Mono` (Technical/Code). Minimum weight `500`.
- **8-Step Type Scale**: `--text-display`, `--text-h1`, `--text-h2`, `--text-h3`, `--text-body` (`15px`), `--text-sm` (`14px`), `--text-label` (`12px`), `--text-micro` (`11px`) + decorative `--text-watermark`.
- **Strict 4px Spacing Scale**: `--space-1` (`4px`) through `--space-16` (`64px`) + `--space-20` (`80px`), `--space-24` (`96px`). Zero off-4px spacing literals.
- **5 Concentric Corner Radii**: `--radius-xs` (`8px`), `--radius-sm` (`12px`), `--radius-md` (`16px`), `--radius-lg` (`24px`), `--radius-pill` (`9999px`).
- **3 Motion Durations × 3 Curves**: `--dur-fast` (`160ms`), `--dur-base` (`280ms`), `--dur-slow` (`520ms`); `--ease-standard`, `--ease-emphasized`, `--ease-spring`.
- **Accessibility**: WCAG 2.1 AA `>= 4.5:1` across all 4 scenes (`asa`, `hiru`, `yuu`, `yoru`); `>= 44px` primary & mobile touch targets; full `prefers-reduced-motion` support; full keyboard navigation.
