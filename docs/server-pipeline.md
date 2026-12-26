# Server pipeline staging

Wave 2 Phase 5 prepares the server boundary without advertising server tools.
The browser-local tools continue to run only in the browser. Staging uses a
Cloudflare Worker, D1, private R2, Queues, and a private Cloud Run processor.

## Staging resource map

| Resource | Staging name | Purpose |
| --- | --- | --- |
| Worker | `kovert-gateway-staging` | Public versioned job API and admission gate |
| D1 | `kovert-jobs-staging` | Durable metadata and job states |
| R2 Standard | `kovert-jobs-staging` | Private input and output objects |
| Queue | `kovert-processing-staging` | Bounded processing work |
| Queue DLQ | `kovert-processing-staging-dlq` | Retry exhaustion cleanup |
| Cloud Run | `kovert-processor-staging` | Private processor; `us-central1`, max 1 instance, concurrency 1 |

The staging D1 database and both queues are provisioned. D1 is in APAC with
replication disabled, and the Phase 5 schema is applied. The R2 Standard bucket
is in APAC, has public `r2.dev` access disabled, and has a one-day lifecycle
expiry backstop. The Worker is deployed with D1, R2, Queue, and Durable Object
bindings; secrets are installed. The probe is disabled after a successful
end-to-end staging smoke test.

Production resources and credentials are not provisioned by this staging
configuration. The Worker uses native D1, R2, Queue, and Durable Object
bindings; no R2 access key is stored in the app. Deploy the Worker only after
the staging database ID and Cloud Run URL replace their placeholders.

## Phase 5 smoke status

On 2026-12-25 WIB, staging checks passed health, CORS preflight, oversized
request rejection, create idempotency, cross-job status/upload/delete denial,
duplicate submit (one processor attempt), exact end-to-end output, expired
download denial, cleanup of a forced `cleanup_pending` job by the scheduled
sweep, admission kill switch and recovery, and IP rate-limit rejection.
Admission error propagation was fixed so Durable Object error codes reach the
API and admission denials return HTTP 429.

The processor timeout gate passed on 2026-12-25 WIB. With Cloud Run set to a
5-second request timeout, a delayed probe produced three HTTP 504 responses,
then D1 recorded `attempt_count=3`, `state=failed`, and `error_code=RETRY_EXHAUSTED`.
Cloud Run was restored to 150 seconds and the Worker and processor probes were
disabled. The temporary `PROBE_TOKEN` was deleted. The failed probe job is
subject to the scheduled cleanup sweep.

## Worker secrets

Set these as Cloudflare Worker secrets after the Worker has been created:

- `JOB_TOKEN_SECRET`: randomly generated 32-byte-or-longer value for opaque,
  per-job token derivation and IP hashing.
- `ADMIN_TOKEN`: separate random 32-byte-or-longer value for the admissions
  kill switch.
- `PROBE_TOKEN`: separate random value used only for staging probe jobs.
- `PASSWORD_ENCRYPTION_SECRET`: separate random 32-byte-or-longer value used
  to encrypt Protect PDF passwords with AES-GCM before they are stored in a
  private R2 object. The Worker decrypts it only when invoking Cloud Run and
  deletes the object after processing, explicit deletion, or expiration.
- `GOOGLE_SERVICE_ACCOUNT_JSON`: staging-only invoker service account key used
  to obtain a Cloud Run ID token. The gateway identity has
  `roles/run.invoker` on the staging service and `roles/iam.serviceAccountTokenCreator`
  on itself for ID-token minting. Rotate and revoke the key if the Worker secret
  is replaced. Never store the key in this repository or `.env`.

The local admin token is stored in ignored `.env` as
`KO_GCP_GATEWAY_ADMIN_TOKEN`; its Worker secret name remains `ADMIN_TOKEN`.

The Worker refuses job creation or admin changes when required secrets are
missing. `STAGE_PROBE_ENABLED` stays `false` after the timeout gate. Compress
PDF and Protect PDF are Phase 6 tools. Office-to-PDF tools are guarded by the
`OFFICE_TO_PDF_ENABLED` Worker variable and backend environment variable. The
frontend also requires `VITE_OFFICE_TO_PDF_ENABLED=true` at build time. The
backend flag is explicitly `false`; keep the Worker and frontend flags off
until the end-to-end Office staging smoke tests pass.

The backend Dockerfile has an `office-test` target that installs pinned test
dependencies, generates DOCX/PPTX/XLSX fixtures with text, tables, images, and a
spreadsheet print area, converts them with the image's LibreOffice, and checks
page count, extracted text, embedded images, and `qpdf --check`:

```sh
docker build -f backend/Dockerfile --target office-test -t kovert-processor-office-test backend
```

This target must pass before enabling the Office flags. A host without Docker,
LibreOffice, and qpdf can run the package-validation tests, but the three
conversion cases are skipped.

## Phase 7 local fixture status

On 2026-12-26 WIB, the `linux/amd64` `office-test` Docker target passed all 15
tests, including the conversion matrix. The deterministic local fixtures model
common document layouts without using user files:

- DOCX: three pages with headings/body text, a table, an embedded image, and
  explicit page breaks, Japanese text, and Latin text. The PDF retained all
  page markers and table text, and embedded a Noto Sans CJK font for Japanese.
- PPTX: three slides with slide text, a table, and an embedded image. The PDF
  retained the slide markers and table text, and embedded a Noto Sans CJK font
  for Japanese and Latin text on the first slide.
- XLSX: Summary and Details sheets, values, a `SUM` formula, a chart, print
  areas, and landscape/fit-to-page settings. The PDF retained both sheet
  markers and the calculated value `84`.
- Wide XLSX: ten columns without explicit print scaling. The processor applied
  landscape and fit-to-width settings; all columns rendered on one landscape
  page and the first/last column markers remained selectable.

Each PDF matched its expected page count, retained the expected text, and
passed `qpdf --check`; DOCX/PPTX PDFs also retained embedded images. The PPTX
fixture's table column was widened after Cloud Build exposed marker wrapping in
LibreOffice text extraction. The corrected fixture and CJK/wide-sheet additions
passed all 15 tests locally. This gives repeatable coverage of common structures,
but is not evidence of broad fidelity across documents created by different
Office applications. Wide sheets with explicit fixed-scale printing retain those
user settings; the new defaults apply only when fit-to-width is not configured.

The runtime target built successfully as `kovert-processor:phase7-cjk`. Noto
CJK adds about 93 MB to the Docker apt-install layer; its installed font
directory is 89 MB. The test target adds only test dependencies beyond runtime.
The tested image remains local; staging resources and feature flags were not
changed during this work.

Additional local verification against the `kovert-processor:phase7` runtime
container (`linux/amd64`, 512 MiB memory limit) on 2026-12-26 WIB confirmed:

- **`xlsx-to-pdf` HTTP boundary (`/v1/process`)**: `workbook.xlsx` (7,382 B)
  converted to `workbook.pdf` (16,412 B, HTTP 200, 11.04s wall, 10,993 ms
  compute) with 2 pages (`Summary` & `Details`), calculated value `84`, chart
  labels, clean container logs, and `qpdf --check` OK.
- **Error & guard matrix** (all rejected in <70 ms before invoking LibreOffice):
  `OFFICE_TO_PDF_ENABLED=false` (`501 ENGINE_NOT_READY`), macro-bearing package
  (`415 UNSUPPORTED_ACTIVE_CONTENT`), external `.rels` (`415 EXTERNAL_RESOURCES_UNSUPPORTED`),
  external spreadsheet `WEBSERVICE()` formula (`415 EXTERNAL_RESOURCES_UNSUPPORTED`),
  corrupt non-ZIP (`415 FILE_CONTENT_MISMATCH`), wrong OOXML type
  (`422 FILE_CONTENT_MISMATCH`), and >50 MiB uncompressed ZIP expansion
  (`413 DOCUMENT_TOO_COMPLEX`).
- **Varied layout & fidelity limits**:
  - Multi-feature DOCX (headers/footers, narrow margins, numbered lists, nested
    tables, accented Latin) preserved structure and text cleanly (1 page,
    10.80s, `qpdf --check` OK). The refreshed DOCX/PPTX fixtures with
    `日本語テキスト` and Latin text now retain selectable Japanese text and
    embed Noto Sans CJK fonts; all 15 local Office tests pass.
  - 16:9 widescreen PPTX preserved slide aspect ratio (`960x540pt`), bullets,
    tables, and embedded images (2 pages, 11.18s, `qpdf --check` OK).
  - Wide 10-column XLSX without print scaling now defaults to landscape and
    fit-to-width. The local fixture renders all columns on one landscape page,
    keeps first/last column markers selectable, and passes `qpdf --check`.
    Existing explicit fixed-scale page setup remains untouched.

## Local UI-to-Worker-to-backend smoke status

On 2026-12-26 WIB, the full browser flow passed against a local-only stack:
Vite UI on port 5174, Wrangler with local D1/R2/Queues on port 8787, and the
`linux/amd64` processor container on port 8080 with a 512 MiB memory limit.
The local Worker used `LOCAL_PROCESSOR_MODE=true` and a loopback-only processor
URL; the staging config does not set these variables. No staging service or
resource was used for this local run.

The DOCX, PPTX, and XLSX UI flows each completed create (201), upload (200),
submit (202), status polling, and download (200). D1 recorded `completed`, one
attempt, and no error for all three jobs. Downloaded PDFs passed `qpdf --check`
and matched expected page counts/text: DOCX 3 pages (19,470 bytes), PPTX 3
pages (10,351 bytes), and XLSX 2 pages (16,412 bytes). The local test stack and
temporary fixture/config files were removed after verification.

The same local-only UI stack also passed the Phase 6 PDF flows. Compress PDF
completed with the Ebook preset and returned `already_compact` for the 710-byte
fixture; the downloaded PDF passed `qpdf --check`. Protect PDF completed with a
1,560-byte output; `qpdf` accepted the test password and rejected a wrong one.
Both jobs completed in one attempt with no stored error. The Protect PDF
password was handled by the local Worker and was not included in the job row.

## Phase 8 local FFmpeg tools

The local processor supports `extract-audio`, `video-to-gif`, and `compress-video`
when `MEDIA_FFMPEG_ENABLED=true`. The gateway needs the same flag, and the
frontend must be built with `VITE_MEDIA_FFMPEG_ENABLED=true` to route the MP4 to
MP3 and Video to GIF shortcuts through the server workspace. With the frontend
flag off, those shortcuts continue to use the existing browser worker. The
Compress Video card is included only when the frontend flag is on.

The current local caps are 100 MB input, 10 minutes source duration, 25 MB
output, 8 media streams, 3840×2160 maximum dimensions, and a 90-second FFmpeg
process timeout. Inputs are limited to MP4, MOV, M4V, WebM, MKV, or AVI with
allowlisted video/audio codecs. GIF clips are limited to 30 seconds, widths of
320/480/640 pixels, and 5/8/10/12/15 fps. Compression presets are `balanced`
and `smaller`. The admission gate reserves 100 compute seconds per media job.

Apply `gateway/migrations/0003_media_tools.sql` only to the local D1 database
for local testing. `MEDIA_FFMPEG_ENABLED` remains false in the staging Worker
configuration; individual tools can be disabled with a comma-separated
`MEDIA_FFMPEG_DISABLED_TOOLS` list. The global admission kill switch remains
available through the existing admin API. This implementation does not deploy
or test staging.

On 2026-12-26 WIB, local Worker → Queue → processor → download smoke tests
completed for all three tools. Each job returned create `201`, upload `200`,
submit `202`, download `200`, and ended `completed` in one attempt without an
error. Outputs were MP3 (33,480 B), GIF (157,966 B), and compressed MP4
(29,216 B). The backend Docker suite passed 35 tests. The built local arm64
runtime image is 1.62 GB; reduce it before staging deployment.

The local failure-path follow-up verified `extract-audio` with a silent video:
create `201`, upload `200`, submit `202`, then `failed` with
`AUDIO_TRACK_REQUIRED` after one attempt. The immediate post-failure check found
the uploaded R2 input absent; no output object was created. Terminal
failures now delete their input immediately, and the scheduled sweep retries
cleanup for failed jobs if that deletion encounters an R2 error. A local SQLite
trigger fault-injected one R2 delete failure: the input remained, then the next
scheduled sweep removed it while preserving the job's `failed` state, original
error code, and attempt count. Separate local processor checks passed for
corrupt media, unsupported codec, duration over 10 minutes, and an invalid GIF
range. Gateway pre-admission checks rejected invalid GIF options, a declared
input over 100 MB, and an unsupported container without reserving admission.
The post-change queue end-to-end and cleanup retry checks used a temporary
isolated local state; no staging resource was used.

The local Queue/DLQ check used a processor stub returning `503`. Wrangler moved
the message to `kovert-processing-staging-dlq` after 3 failed attempts; D1
recorded `state=failed`, `error_code=RETRY_EXHAUSTED`, and
`attempt_count=3`. The R2 input was absent and no output was stored. A
per-request trace matched 3 processor calls to the 3 D1 attempts. One earlier
untraced all-`503` run counted 7 stub requests despite the same D1 attempt count;
that discrepancy did not recur in the traced run and remains an observation to
watch during a future local retry check.

## Phase 7 staging smoke status

On 2026-12-26 WIB, a bounded staging smoke test temporarily enabled
`OFFICE_TO_PDF_ENABLED=true` on `kovert-processor-staging` and
`kovert-gateway-staging`. The first `POST /v1/jobs` attempt surfaced a missing
D1 `jobs.tool` `CHECK` constraint migration (`HTTP 503 JOB_CREATE_FAILED`).
Migration `gateway/migrations/0002_office_tools.sql` was added and applied to
`kovert-jobs-staging`, preserving all 12 prior rows.

After applying the migration, two end-to-end staging conversions completed
within the existing 512 MiB memory limit and 150-second timeout:

- **DOCX (`docx-to-pdf`)**: `create 201`, `upload 200`, `submit 202`,
  `completed` (1 attempt, 11.33s Cloud Run latency, 12s reconciled compute,
  37,421 B input -> 19,470 B `layout.pdf`). Downloaded PDF had 3 pages, all
  expected text markers, embedded images, and passed `qpdf --check`. Explicit
  `DELETE` returned `200`, post-delete download returned `409`, and both R2
  input/output objects were absent.
- **PPTX (`pptx-to-pdf`)**: `create 201`, `upload 200`, `submit 202`,
  `completed` (1 attempt, 5.03s Cloud Run latency, 6s reconciled compute,
  30,916 B input -> 10,351 B `slides.pdf`). Downloaded PDF had 3 pages, all
  expected text markers, embedded images, and passed `qpdf --check`. Explicit
  `DELETE` returned `200`, post-delete download returned `409`, and both R2
  input/output objects were absent.
- **XLSX (`xlsx-to-pdf`)**: deferred by the 3-jobs/hour per-IP admission limit
  (`HTTP 429 IP_RATE_LIMITED`) because the pre-migration failed create consumed
  one rolling-hour slot. Re-run one `xlsx-to-pdf` staging smoke test after the
  1-hour window clears (~12:51 WIB / 05:51 UTC).

Cloud Run logs showed HTTP 200 responses with no filenames, input bytes, or
secrets logged. Both backend and Worker `OFFICE_TO_PDF_ENABLED` flags were
restored to `false` after the smoke run; frontend flags remain off. The
remaining `xlsx-to-pdf` staging smoke test and broader, permission-cleared
document review remain outstanding.

## Contract and limits

Contract version 1 provides create, streamed upload, submit, status, download,
and delete endpoints under `/v1/jobs`. Job IDs are random UUIDs. Upload and
access tokens are derived separately and only hashes are stored in D1. Uploads
are capped at 25 MiB, checked against the declared size, and PDF content is
signature checked for PDF tools. Uploads are private R2 objects.

Admission defaults are 3 requests per IP per hour, 4 admitted jobs/day and 16
jobs/month, 300 compute seconds/day and 1,200/month, and 100 MiB/day and
400 MiB/month of estimated Cloud Run outbound data. Each admission reserves
60 compute seconds and 25 MiB; completed work reconciles measured output and
processor time. Office inputs must be DOCX, PPTX, or XLSX ZIP packages with the
matching document part. Macro-bearing files, external relationships, external
spreadsheet links, oversized archive expansions, and malformed packages are
rejected before LibreOffice runs. LibreOffice uses a per-job profile and
temporary directory. The image pins the Writer/Calc/Impress package version and
includes Liberation and Noto font packages. New work fails closed if the
admission gate is unavailable.
The durable object kill switch can stop new reservations without affecting
existing browser-local jobs.

Job access expires after 15 minutes. Successful processing deletes the input
immediately; a scheduled sweep retries input deletion failures. Explicit
deletion removes input and output. A 5-minute scheduled sweep retries failed
cleanup and removes expired objects. Configure an R2 lifecycle rule as a
backstop after confirming the account's bucket lifecycle settings.

Cloud Run uses request-based billing, zero minimum instances, one maximum
instance, concurrency one, 512 MiB memory, and a 150-second request timeout.
The backend runs unprivileged and has a 25 MiB request/output limit. The GCP
budget is a notification at approximately USD 1 (configured in IDR); it is not
a hard spending cap. The Worker admission quotas are the runtime stop.

## Cloudflare access and R2 activation

The current Cloudflare MCP connection can read and write D1, Queues, Worker
scripts, and R2. A dedicated account token is stored in the ignored local
`.env` for Wrangler deployment. Worker secrets are held in Cloudflare; the
gateway service account key has no checked-in or retained local copy. The
staging probe is disabled in both Worker configuration and Cloud Run.

## Privacy and logging

Do not log input bytes, filenames, passwords, secrets, authorization headers,
signed URLs, or full request bodies. The gateway stores a sanitized display
filename in D1 for a later download response. The Protect PDF workspace states
that server processing is used and that the file and encrypted password expire
within 15 minutes.
