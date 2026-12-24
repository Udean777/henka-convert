# Henka Convert Design System

## Identity

Henka Convert is a local-first browser file conversion utility. Its visual language follows a **Classic Utility Clean** aesthetic inspired by iLovePDF and Smallpdf: bright neutral surfaces, crisp `1px` borders, generous spacing, zero decorative clutter, and a single Nordic Sky blue primary action color so users always know where to click next.

- **Brand mark**: Simple geometric blue rounded-square SVG mark (`H`) paired with `Henka Convert` in clean sans-serif. Replaces the legacy risograph artwork and folded-ribbon bitmap logo.
- **Tone**: Practical, immediate, trustworthy. Every screen communicates clearly that files are processed locally on the user's device and never uploaded.
- **No fancy styling**: No paper textures, no offset hard shadows, no serif display headlines, no decorative illustrations or view-transition gimmicks.

## Color Tokens

### Light Mode (Default)

| Token | Value | Usage |
| --- | --- | --- |
| `--bg-canvas` | `#F4F7FA` | Main page & workspace canvas background |
| `--bg-surface` | `#FFFFFF` | Cards, navbar, sidebar, dropdowns, modals |
| `--bg-surface-subtle` | `#F9FAFB` | Secondary control surfaces, input backgrounds, info notes |
| `--text-primary` | `#0F172A` | Primary headings, labels, filenames |
| `--text-muted` | `#475569` | Descriptions, metadata, secondary links |
| `--border` | `#E2E8F0` | Card outlines, dividers, input borders |
| `--primary` | `#0284C7` | Primary CTA buttons (`Select files`, `Convert`, `Download`), active states |
| `--primary-hover` | `#0369A1` | Primary CTA hover state |
| `--primary-soft` | `#F0F9FF` | Selected option pill fill, subtle primary badges |
| `--primary-foreground` | `#FFFFFF` | Text on `--primary` |
| `--success` | `#16A34A` | Conversion complete icon & status |
| `--success-soft` | `#F0FDF4` | Success badge / icon background |
| `--danger` | `#DC2626` | Error states & destructive hover |
| `--danger-soft` | `#FEF2F2` | Error banners |

### Dark Mode


| Token | Value | Usage |
| --- | --- | --- |
| `--bg-canvas` | `#0B131B` | Main page & workspace canvas |
| `--bg-surface` | `#152230` | Cards, navbar, sidebar, dropdowns |
| `--bg-surface-subtle` | `#162032` | Secondary control surfaces, notes |
| `--text-primary` | `#F8FAFC` | Primary headings & text |
| `--text-muted` | `#94A3B8` | Supporting text & metadata |
| `--border` | `#26384B` | Borders & dividers |
| `--primary` | `#38BDF8` | Primary CTA buttons |
| `--primary-hover` | `#0EA5E9` | Primary CTA hover |
| `--primary-soft` | `rgba(56, 189, 248, 0.16)` | Selected option fill |
| `--primary-foreground` | `#082F49` | Text on `--primary` |
| `--success` | `#22C55E` | Completed job status |
| `--success-soft` | `rgba(34, 197, 94, 0.14)` | Success icon background |
| `--danger` | `#F87171` | Error text |
| `--danger-soft` | `rgba(248, 113, 113, 0.14)` | Error banner fill |

White on `#0284C7` is reserved for large CTA labels. Use `#0369A1` for light-mode controls with smaller white labels.

## Iconography

- Use named imports from `@lucide/svelte` for UI icons in navigation, tool cards, file cards, actions, and status indicators.
- Prefer an icon that represents the action or file type. When a format lacks a dedicated icon, use its category icon with a visible extension label such as `HEIC`, `CSV`, or `XLSX`.
- Handcraft an SVG only when neither a specific Lucide icon nor a suitable generic Lucide icon communicates the intended meaning. The Henka logo is a separate brand asset.

### Category Icon Accents

The brand mark and primary CTAs use the Nordic Sky accent (`--primary`). Tool cards and file-type badges use soft category-coded icon badges for fast visual scanning:

| Category | Light Badge BG / FG | Dark Badge BG / FG |
| --- | --- | --- |
| **PDF** | `#FEE2E2` / `#DC2626` | `rgba(220, 38, 38, 0.22)` / `#FCA5A5` |
| **Image** | `#F3E8FF` / `#7C3AED` | `rgba(124, 58, 237, 0.22)` / `#D8B4FE` |
| **Document** | `#DBEAFE` / `#2563EB` | `rgba(37, 99, 235, 0.22)` / `#93C5FD` |
| **Data / Spreadsheet** | `#DCFCE7` / `#16A34A` | `rgba(22, 163, 74, 0.22)` / `#86EFAC` |
| **Audio** | `#FFEDD5` / `#EA580C` | `rgba(234, 88, 12, 0.22)` / `#FDBA74` |
| **Video** | `#FEF3C7` / `#D97706` | `rgba(217, 119, 6, 0.22)` / `#FCD34D` |

## Typography

- **Font family**: **DM Sans** everywhere (`"DM Sans Variable", "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`). Single-font system with no serif display font and no separate monospace font.
- **Loading strategy**: Self-hosted via `@fontsource-variable/dm-sans` bundled into the static build — zero third-party font requests, consistent with Henka Convert's local-first privacy guarantee.
- **Numeric alignment**: Apply `font-variant-numeric: tabular-nums` (`tabular-nums`) on file sizes, page counts, progress percentages, and counters so numbers stay aligned during conversion.
- **Weight & size scale**:
  - Page hero title: `clamp(1.75rem, 3.5vw, 2.5rem)`, `font-weight: 800`, `letter-spacing: -0.025em`, `line-height: 1.15`
  - Section / Tool title: `1.5rem–1.75rem`, `font-weight: 700`–`800`
  - Card title / Sidebar heading / CTA button: `0.95rem–1rem`, `font-weight: 700`
  - Nav links / Labels / Badges: `0.75rem–0.875rem`, `font-weight: 600`
  - Metadata: `0.75rem`, `font-weight: 500`, `--text-muted`
  - Body / Descriptions: `0.875rem–1rem`, `font-weight: 400`, `line-height: 1.5`, `--text-muted`

## Elevation, Radius & Spacing

- **Border radius**:
  - Cards & large CTA buttons: `12px` (`rounded-xl`)
  - Standard buttons, inputs, file cards: `8px–10px` (`rounded-lg`)
  - Category filter pills & status chips: `9999px` (`rounded-full`)
- **Shadows**: Subtle elevation only (`0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03)` on cards; soft blue glow on primary CTA). Zero hard offset shadows.
- **Container widths**:
  - Navbar & Homepage grid: `max-w-6xl` (`1152px`)
  - Select Files / Done stage: `max-w-xl` (`576px`), centered
  - Info pages (`/formats`, `/how-it-works`, `/help`, `/privacy`, `/about`): `max-w-4xl` (`896px`)
  - Workspace 2-column stage: full-width split canvas + fixed `320px–360px` right sidebar on desktop, stacked on mobile.

## Core User Flow (4-Stage iLovePDF Pattern)

1. **Stage 1 — Homepage Tool Directory (`/`)**
   - Concise centered hero headline & 1-line local-processing subtitle.
   - Interactive category filter pills (`All`, `Image`, `PDF`, `Document`, `Data`, `Audio`, `Video`).
   - Responsive card grid containing the **6 core category converters** plus **popular task shortcuts** (e.g., `PDF to JPG`, `HEIC to JPG`, `PNG to WebP`, `DOCX to Markdown`, `CSV to XLSX`, `MP4 to MP3`) that pre-configure the destination format.
2. **Stage 2 — Select Files (`/tool/[slug]`)**
   - Centered tool heading, 1-line description, and local-processing badge.
   - Single prominent blue **Select files** button (`min-h-14`, generous padding) + full-page drag-and-drop overlay.
3. **Stage 3 — 2-Column Workspace (after files are added)**
   - **Left Canvas (`--bg-canvas`)**: Visual file card grid. Image files display live object-URL thumbnails (revoked on removal/unmount); non-image files display category-colored format badges. Each card shows filename, size, status/progress, and a corner remove (`×`) button. Includes a floating blue `+` button to add more files and a `Clear all` action.
   - **Right Sidebar (`--bg-surface`, left border)**: Sticky conversion options panel — output format selector (batch & per-file override when mixed), contextual advanced options (quality slider, SVG width, spreadsheet worksheet selector), local-processing reassurance note, and a pinned full-width blue **Convert** CTA button at the bottom.
4. **Stage 4 — Download Completion Screen (when all jobs finish)**
   - Centered green check icon, completion heading, and summary.
   - Prominent blue **Download** (single output) or **Download ZIP** (multiple outputs) button (manual click, no surprise auto-download) paired with a secondary **← Convert more** button.
   - Clean list of individual converted files below with per-file **Download** links and error callouts if any job failed.

## Navigation & Shell

- **Header (`AppHeader`)**: Sticky white (`--bg-surface`) topbar with bottom border:
  - Left: Blue SVG brand mark + `Henka Convert` (links to `/`).
  - Center/Left: **All Tools ▾** dropdown menu (grouped by category), **Formats**, **Help**.
  - Right: `EN / ID` language segmented control + Light/Dark theme icon button.
- **Footer**: Clean muted bar on `--bg-surface` with brand summary and links to `/formats`, `/how-it-works`, `/help`, `/privacy`, `/about`.

## Motion & Accessibility

- **Minimal motion**: Crisp `150ms` color/border/opacity transitions only; no looping animations, no page-transition animations. Respect `prefers-reduced-motion`.
- **Keyboard & Focus**: Visible `2px` focus ring (`--primary`) with `2px` offset on all interactive elements; full keyboard navigation for the `All Tools` dropdown, filter tabs, and format selectors.
- **Touch targets**: Minimum `40px` height on controls; primary CTAs at least `48px–56px` tall.
- **Bilingual (EN / ID)**: All new labels, tool titles, descriptions, and stage headings must exist in both English and Indonesian in `src/lib/i18n/messages.ts`.
