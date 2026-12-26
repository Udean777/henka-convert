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

On 2026-12-26 WIB, the `linux/amd64` `office-test` Docker target passed all 14
tests, including the conversion matrix. The deterministic local fixtures model
common document layouts without using user files:

- DOCX: three pages with headings/body text, a table, an embedded image, and
  explicit page breaks. The PDF retained all page markers and table text.
- PPTX: three slides with slide text, a table, and an embedded image. The PDF
  retained the slide markers and table text.
- XLSX: Summary and Details sheets, values, a `SUM` formula, a chart, print
  areas, and landscape/fit-to-page settings. The PDF retained both sheet
  markers and the calculated value `84`.

Each PDF matched its expected page count, retained the expected text, and
passed `qpdf --check`; DOCX/PPTX PDFs also retained embedded images. The PPTX
fixture's table column was widened after Cloud Build exposed marker wrapping in
LibreOffice text extraction. The corrected fixture passed all 14 tests both
locally and in Cloud Build. This gives repeatable coverage of common structures,
but is not evidence of broad fidelity across documents created by different
Office applications.

The final runtime target built successfully as `kovert-processor:phase7` at
977,614,785 bytes (about 978 MB). The test target is about 1.07 GB because it
adds test-only Python packages; those packages are not in the runtime target.
The runtime already installs only the Writer/Calc/Impress no-GUI LibreOffice
packages without recommended packages. LibreOffice accounts for about 234 MB,
fonts about 63 MB, and documentation about 13 MB in the image. Removing more
would trade away Office support, font coverage, or license notices; no
substantial low-risk reduction was identified. On 2026-12-26 WIB, the tested
image was deployed to staging as revision `kovert-processor-staging-00013-vtr`
and receives 100% traffic. Cloud Run reports the revision Ready and
ContainerHealthy, with the existing 150-second timeout and concurrency 1.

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
    10.80s, `qpdf --check` OK), **but CJK text (`日本語テキスト`) fell back to
    missing-glyph substitution** because the image bundles `fonts-liberation`
    and `fonts-noto-core` without `fonts-noto-cjk`.
  - 16:9 widescreen PPTX preserved slide aspect ratio (`960x540pt`), bullets,
    tables, and embedded images (2 pages, 11.18s, `qpdf --check` OK).
  - Wide 10-column XLSX without print area preserved cross-sheet formulas
    (`=Details!B2+Details!B3` -> `400`) and number/date formatting, **and
    auto-split horizontally across 3 portrait A4 pages** plus 1 `Details` page
    (4 pages total, 10.74s, `qpdf --check` OK). Document this print-area
    expectation and CJK font limitation before public enablement.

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
