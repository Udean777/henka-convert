# Frontend architecture

This app is a statically deployed SvelteKit site. Existing conversion tools run
in the user's browser. A separate, opt-in server pipeline in `gateway/` and
`backend/` is being prepared for server-only tools; it does not change the local
processing path or upload local jobs automatically.

## Current structure

```text
src/
├── app.css                             # Nordic Sky design tokens, DM Sans typography, focus/reduced-motion rules
├── app.html                            # Early theme/language hydration script
├── lib/
│   ├── assets/                         # Imported, build-processed assets
│   ├── components/                     # Shared shell UI (AppHeader, BrandMark, SeoHead)
│   ├── features/
│   │   ├── converter/                  # Tool catalog, 4-stage converter UI, and browser engines
│   │   ├── marketing/                  # Localized content and shared info page UI
│   │   └── preferences/                # Theme and language state + controls
│   ├── i18n/                           # Shared EN/ID language types and messages
│   └── seo/                            # Canonical URLs and sitemap route registry
└── routes/
    ├── +layout.svelte                  # App shell, self-hosted DM Sans import, and preferences context
    ├── +layout.ts                      # Static prerender setting
    ├── +error.svelte                   # Branded bilingual error / 404 screen
    ├── +page.svelte                    # Stage 1: Homepage tool directory with category filter pills
    ├── tool/[slug]/                    # Stages 2-4: Prerendered per-tool converter routes
    ├── convert/                        # Permanent (308) redirect to /
    ├── formats/                        # Supported input/output format matrix with direct tool links
    ├── how-it-works/                   # Local browser & Web Worker workflow explanation
    ├── help/                           # Localized FAQ
    ├── privacy/                        # File processing and saved preferences
    ├── about/                          # Product principles and identity
    └── sitemap.xml/                    # Prerendered XML sitemap including all /tool/[slug] routes

static/                                 # Files that need stable public URLs (favicon, manifest, robots.txt)
docs/                                   # Project decisions and contributor docs
gateway/                                # Cloudflare Worker API, D1 migration, Queues, admission gate
backend/                                # Private Cloud Run processor image
```

## Server processing boundary

The planned Phase 5 pipeline uses a Cloudflare Worker as the public API and
admission boundary, D1 for durable job metadata, a private R2 bucket for job
objects, Queues for bounded asynchronous work, and a private Cloud Run service
for processing. Cloud Run invocation is restricted to the gateway identity.
The Worker accepts versioned job requests, streams uploads through its size
limit, and exposes token-protected status, download, and deletion endpoints.
Server tools must opt into this flow explicitly; local tools remain in the
browser and never fall back to server processing on failure.

`backend/` contains the Phase 6 PDF engines and the Phase 7 Office-to-PDF
processor. Compress PDF, Protect PDF, and DOCX/PPTX/XLSX-to-PDF use explicit
server job routes; browser-local tools never fall back to server processing.
Office conversion is guarded by `OFFICE_TO_PDF_ENABLED`, which remains off in
staging until the Office fixture matrix and deployment checks pass. Keep staging
and production resource names, credentials, and secrets separate. Never log
input names, file bytes, passwords, access tokens, or download URLs.

## Where conversion code belongs

```text
src/lib/features/converter/
├── catalog.ts                          # Single source of truth for core & shortcut tools (/tool/[slug])
├── application/
│   ├── run-conversion.ts               # Dispatch a typed job to its converter
│   └── workspace.svelte.ts             # Per-instance queue, object-URL previews, and 4-stage state
├── ui/
│   ├── ConverterWorkspace.svelte       # Stage coordinator (upload → 2-column workspace → complete)
│   ├── FileDropzone.svelte             # Stage 2: Centered Select Files + full-page drop target
│   ├── ConversionJobList.svelte        # Stage 3 left canvas: visual file cards + floating '+' button
│   ├── ConversionOptions.svelte        # Stage 3 right sidebar: output format, options, Convert CTA
│   ├── ConversionComplete.svelte       # Stage 4: Download / Download ZIP + per-file results
│   └── ToolIcon.svelte                 # Lucide category icon mapping
├── shared/
│   ├── download.ts                     # Local single-file and ZIP downloads
│   ├── files.ts                        # File type checks, accept filters, and display helpers
│   ├── limits.ts                       # Shared pixel and output-size limits
│   └── types.ts                        # Shared jobs and conversion output types
├── image/, pdf/, documents/
├── audio/, video/, data/
└── media/                              # Shared audio/video profiles and worker
```

The image converter accepts JPG/JPEG, PNG, WebP, AVIF, SVG, BMP, TIFF, GIF, ICO,
JPEG XL, and HEIC/HEIF, and outputs JPG, PNG, WebP, AVIF, BMP, TIFF, GIF, ICO,
JPEG XL, HEIC, SVG (wrapped image), or PDF when the browser supports workers,
OffscreenCanvas, and WebAssembly. JPEG, PNG, WebP, AVIF, and JPEG XL encoders
use bundled WebAssembly codecs loaded lazily on demand. Native image decoding is
used when available with WebAssembly fallbacks. TIFF decoding is lazy-loaded in
the worker (multi-page TIFF converts its first page), and HEIC/HEIF uses a
separate lazy-loaded path.
SVG inputs are rasterized at a user-selected width with aspect ratio preserved;
raster inputs and rendered SVG outputs are capped at 40 megapixels and 16,384
pixels per side. PDF pages can be exported to JPG, PNG, WebP, or selectable
text (rendered one page at a time, capped at 16 megapixels per output page).
Documents convert between DOCX, HTML, TXT, and Markdown; spreadsheets/tables
convert between CSV, TSV, JSON, XLSX, XLS, ODS, and HTML tables. Audio and video
conversion run in a lazily loaded, single-threaded FFmpeg.wasm worker. Multi-file
outputs can be downloaded individually or packaged together as a ZIP.

## Boundaries

- Keep `src/routes` focused on URL structure, page composition, route metadata,
  and SvelteKit route options. Route-only components may stay beside their
  route; reusable cross-feature UI belongs in `src/lib/components`.
- Keep `src/lib/features/converter/catalog.ts` as the single source of truth for
  tool slugs, category metadata, presets, Homepage cards, the `All Tools` navbar
  popover, `/tool/[slug]` prerender entries, and `sitemap.xml`.
- Keep marketing copy and shared informational page components in
  `src/lib/features/marketing`; route files should compose that content with
  page-specific structure and metadata. Keep product claims aligned with the
  actual browser conversion behavior and documented format limits.
- Keep each converter's implementation and UI inside its feature. Keep UI in
  `converter/ui` and workflow state plus conversion orchestration in
  `converter/application`. Put only genuinely shared job/result types and limits
  in `converter/shared`. Keep format types beside their converter so unsupported
  format combinations are excluded by the type system.
- Create browser APIs (`File`, `Blob`, canvas, media elements, object URLs,
  `localStorage`, and `Worker`) in client lifecycle code or in response to a
  user action, and revoke object URLs on item removal, clear, or component
  teardown. Do not touch browser APIs at module initialization, so prerendering
  stays safe.
- Load heavy codec libraries only when the corresponding conversion is chosen.
  Move CPU-intensive work to a worker when it would otherwise block controls.
- Keep local conversion logic in browser feature modules. Server-only engines
  belong in `backend/` and must be invoked through the versioned gateway job
  contract; never add a hidden fallback from a local tool to server processing.
- Keep the current static adapter and prerendering (`@sveltejs/adapter-static`).
- Keep the visual direction in `DESIGN.md` (Classic Utility Clean, Nordic Sky
  palette, self-hosted DM Sans, Lucide icons). Use Tailwind utilities in Svelte
  markup for layout, spacing, typography, color, and responsive behavior.
- Reserve `src/app.css` for theme tokens, global resets, and focus/reduced-motion
  rules. Use inline styles only for runtime values such as conversion progress
  bar widths.
