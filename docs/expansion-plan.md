# Kovert Expansion Plan

## Target and scope

Keep existing tools browser-local and add new capabilities in two waves. Wave 1 ships local PDF and media tools on the static site. Wave 2 introduces opt-in server processing through Cloudflare Workers, private R2 storage, and a Google Cloud Run service. Keep the service in `backend/` in this repository. Cloudflare Pages serves the SvelteKit static build.

The operating target is $0 per month. Treat free-tier headroom as a release criterion. Limits in this plan are starting values for staging and must be validated against benchmarks, provider pricing, and actual usage before public enablement.

## Wave 1 · Browser-local tools

### Phase 1 · Baseline, catalog, and Cloudflare Pages

- Inventory current catalog entries, format compatibility, workspace presets, and worker limits. Record a baseline for existing routes, previews, downloads, EN/ID, and Light/Dark/System.
- Extend `catalog.ts` with operation-specific configuration and processing mode, defaulting existing tools to local. Keep homepage cards, All Tools, tool routes, metadata, and sitemap driven by the catalog.
- Reuse the existing file selection, workspace, and download stages. Add operation-specific options only when the job needs them. Use DM Sans, Nordic Sky, and Lucide per [DESIGN.md](../DESIGN.md).
- Configure a Pages preview with Bun, `bun run build`, and output directory `build/`. Verify direct links, static assets, WASM loading, redirects, and canonical URLs. Switch production canonical URLs and sitemap only with the actual domain cutover.

**Done when** the preview serves existing tools and a representative local conversion completes with no file upload. Keep the previous deployment available for rollback.

### Phase 2 · Local PDF suite

- **Merge PDF** copies pages from at least two files in the user-selected order. Support reordering with buttons accessible by keyboard and touch. Return one PDF.
- **Split PDF** accepts explicit 1-based page ranges. Show page count, validate range bounds, and create one PDF per range. Offer ZIP for multiple results.
- **Rotate PDF** applies 90°, 180°, or 270° relative to existing page rotation for all or selected pages. Return a new PDF and preserve source page order.
- Use `pdf-lib` with a dedicated browser worker. Bound combined input bytes, total pages, and output bytes. Define behavior for malformed or password-protected inputs and document which PDF features survive rewriting.
- Test page order/count, existing rotations, invalid ranges, cancellation, large inputs, and outputs opening in independent readers.

**Done when** all three tools pass fixture-based content checks and the upload-to-download flow on supported desktop and mobile browsers.

### Phase 3 · Local media expansion

- **MP4 → MP3** extracts the audio track with explicit audio stream selection and sensible bitrate defaults. Report missing audio clearly.
- **Video → GIF** exposes trim, width, and frame rate. Use a bounded preset and a palette-based export. Measure peak memory and cap duration, dimensions, frame rate, and output size before broadening supported inputs.
- Reuse the FFmpeg.wasm worker and its loading/progress UI. Test cancellation, unsupported inputs, silent video, repeated jobs, and output playback. Use owned or synthetic QA fixtures.

**Done when** both tools produce playable output, handle invalid inputs in place, and release worker resources on cancellation and completion.

### Phase 4 · Wave 1 release

- Register tools in the directory, navigation, format matrix, and sitemap. Verify copy and empty, processing, failure, and download states in both languages.
- Run `bun run check`, `bun run build`, targeted conversion tests, and browser smoke tests in Chromium, Safari, and mobile layouts. Inspect network traffic with test fixtures to verify that file data stays local.
- Release Pages after preview sign-off. Smoke-test the production domain and retain a rollback deployment.

**Done when** all five local tools are usable on the production domain and existing conversions pass regression checks.

## Wave 2 · Server tools

### Phase 5 · Private pipeline and cost controls

- Create staging first. Keep the Cloud Run service authenticated and grant invocation only to the gateway identity. Provision a private R2 Standard bucket with separate staging and production credentials. Keep secrets in platform secret stores.
- Define a versioned job contract for creation, upload, submission, status, download, and deletion. Use opaque job IDs and separate access tokens. Enforce job ownership, typed tool and option allowlists, idempotent submission, bounded retries, and stable error codes. Keep job state durable across instance restarts.
- Stream uploads through a size-enforcing boundary into R2, with an initial 25 MiB cap. If direct presigned uploads are adopted, enforce a storage-side bound before enabling them for public traffic. Recheck size and validate file content before processing.
- Set per-IP and global admission limits, daily and monthly compute allowances, and a gateway kill switch. Reserve estimated usage on admission and reconcile actual usage after completion. Reject new jobs when a limit is reached or usage tracking is unavailable.
- Start Cloud Run with request-based billing, zero minimum instances, one maximum instance, and concurrency one. Enforce subprocess timeouts and resource bounds. Track Cloud Run compute and outbound transfer, image registry and build charges, R2 storage/operations, and Worker usage. Configure the agreed $1 budget alert as an alert and test the separate admission cutoff.
- Make a 15-minute download window a staging target. Delete inputs after execution, expire download access at the deadline, and delete outputs through explicit cleanup. Provide **Delete now** and retry failed cleanup with a scheduled sweep. Use R2 lifecycle rules only as a backstop. Keep filenames, secrets, file contents, and signed URLs out of logs.
- Show **Diproses di server** and the verified retention policy before upload. Local tools retain **Diproses lokal di perangkat Anda**. Never escalate a local job to server processing automatically.

**Done when** staging tests cover oversize uploads, cross-job access, duplicate submissions, timeout, download expiry, cleanup retries, and quota shutdown. The measured cost model must include transfer from Cloud Run to R2. See [Cloud Run pricing](https://cloud.google.com/run/pricing), [Google Cloud budgets](https://cloud.google.com/billing/docs/how-to/budgets), [R2 pricing](https://developers.cloudflare.com/r2/pricing/), and [R2 lifecycle behavior](https://developers.cloudflare.com/r2/buckets/object-lifecycles/).

### Phase 6 · First server release with PDF

- **Compress PDF** uses Ghostscript with named presets. Compare output size, render quality, page count, and text retention. Explain when a file is already compact or output is larger.
- **Protect PDF** applies password protection through qpdf. Keep passwords out of logs and job metadata. Test opening with correct and incorrect passwords.
- Run each native conversion as an unprivileged process, in a per-job temporary directory, with fixed command templates, no shell interpolation, and restricted access to network and local files. Pin engine versions and review distribution obligations.
- Test representative files and failure paths behind a feature flag. Start with a restricted beta and review cleanup, latency, and cost before widening access.

**Done when** staging and restricted beta satisfy the Phase 5 gates and both published tools produce usable PDFs. Password recovery and bypass of existing protections are outside this plan.

### Phase 7 · Office and PDF interoperability

- Implement **DOCX/PPTX/XLSX → PDF** with headless LibreOffice. Use an isolated profile per job, reject macro-bearing packages and external resource references, and bundle licensed Liberation/Noto fonts for supported scripts.
- Verify representative layouts, fonts, slide counts, worksheet print areas, page breaks, embedded images, and failure messages. Document fidelity limits.
- Run **PDF → DOCX** as a separate feasibility track. Start with selectable-text PDFs and evaluate reading order, tables, columns, links, and editability before choosing an engine. Keep scanned PDFs and OCR out of the first release unless separately validated.

**Implementation status:** The local backend processor, gateway contract, tool catalog, and upload/download UI paths are wired for the three Office formats. Macro-bearing packages, external relationships, external spreadsheet links, and oversized ZIP expansions are rejected. On 2026-12-26 WIB, the `linux/amd64` runtime build and `office-test` target passed; all 15 tests passed locally. DOCX/PPTX fixtures now include Japanese and Latin text; converted PDFs retain the Japanese text and embed Noto Sans CJK fonts. Wide XLSX sheets without print scaling now default to landscape and fit-to-width; the generated 10-column fixture renders on one landscape page with its first and last column markers retained. All fixture PDFs passed `qpdf --check`. The fixtures remain generated examples, not a broad compatibility sample. The CJK font adds about 93 MB to the Docker apt-install layer (the installed Noto CJK directory is 89 MB). The tested Office image is deployed to staging with `OFFICE_TO_PDF_ENABLED=false` at 100% traffic (512 MiB memory, 150-second timeout, concurrency 1). On 2026-12-26 WIB, D1 migration `gateway/migrations/0002_office_tools.sql` was applied to staging after the initial smoke attempt exposed the Phase 5 `jobs.tool` `CHECK` constraint, and bounded staging smoke tests passed end-to-end for `docx-to-pdf` (3 pages, 19,470 B, `qpdf --check` OK) and `pptx-to-pdf` (3 pages, 10,351 B, `qpdf --check` OK) with verified R2/D1 cleanup and clean logs. The `xlsx-to-pdf` staging smoke test hit the 3-jobs/hour IP rate limit (`429 IP_RATE_LIMITED`) due to the pre-migration attempt and remains to be run once the 1-hour window clears. Backend, Worker, and frontend flags remain off. Do not enable these tools until the `xlsx-to-pdf` staging smoke test and review against a broader permission-cleared document sample pass.

**PDF → DOCX feasibility (2026-12-26 WIB — Decision: No-Go / Defer):** Benchmarked two local engines in `linux/amd64` with a 512 MiB memory cap against three synthetic selectable-text PDFs (single-column with bullets/URL, two-column article, and 4x3 table + embedded image):

- **LibreOffice headless (`writer_pdf_import`)**: failed on the minimal runtime image (`Error: source file could not be loaded`) because Draw/Poppler PDF import is not bundled; adding it increases image size while producing fixed-frame text boxes with poor Word editability.
- **`pdf2docx` (`PyMuPDF` + `python-docx`)**: preserved reading order across single-column (1.02s) and two-column (`01..14`, 2.89s) layouts plus the 4x3 table and embedded image (0.81s; bullets became literal `\uf0b7` characters). However, it adds **+513 MB** on disk (pushing the runtime image from ~978 MB to ~1.5 GB), peaks at **191–205.5 MiB RSS** on 1-page synthetic PDFs (tight under Cloud Run's 512 MiB cap for real multi-page documents), and depends on **AGPL-3.0** `PyMuPDF`, which conflicts with a $0/month hosted web service without AGPL server disclosure or a commercial license.

Defer **PDF → DOCX** until a permissive-licensed engine (e.g., `pdfminer.six`/`pdfplumber` + `python-docx` for simple text/tables) or a separate budget/licensing track is evaluated.

**Done when** the three Office-to-PDF paths pass the fixture matrix. Publish PDF-to-DOCX only if it meets documented quality criteria and fits the cost envelope.

### Phase 8 · Larger server media and rollout

- Add server-native FFmpeg for larger conversion and compression jobs after measuring Phase 5 controls on PDF and Office workloads. Start with allowlisted codecs, containers, and presets. Raise limits independently by tool, starting from the validated staging cap.
- Probe inputs for codec, duration, dimensions, and track count. Cap output bytes and runtime, reject unexpected formats, and surface estimated wait and recovery actions when available.
- Run mixed-workload tests for queue saturation, mobile reconnects, timeout, cancellation, cleanup, and budget exhaustion. Document how to disable individual tools or all server admissions without interrupting browser-local work.
- Update README, architecture, privacy, format matrix, and sitemap with shipped tools only. Ramp public access in steps gated by observed reliability, retention, and spend.

**Done when** public server tools meet the measured limits, the operator can disable admissions immediately, and browser-local tools remain available during a backend outage.

**Local implementation status (2026-12-26 WIB):** Added opt-in FFmpeg processor paths for MP4-to-MP3, Video-to-GIF, and video compression. Inputs are restricted to MP4/MOV/M4V/WebM/MKV/AVI containers, 100 MB, 10 minutes, 8 streams, and 3840×2160; codecs and output presets are allowlisted. GIF clips are limited to 30 seconds; outputs are capped at 25 MB; probing is capped at 10 seconds and FFmpeg at 90 seconds. Gateway/UI flags default off, and the staging Worker variable remains false. Local D1 migration, Worker dry-run, frontend checks/build, and local Worker→Queue→processor→download smoke tests passed. All three media jobs completed in one attempt; the backend Docker suite passed 35 tests. The local arm64 runtime image is 1.62 GB, so image slimming remains a gate before any staging rollout. No staging deployment or staging test was performed.
