"""Private Cloud Run processor boundary for Kovert server jobs."""

from __future__ import annotations

import asyncio
import base64
import json
import os
import re
import tempfile
import time
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response

from compress_pdf import ALLOWED_PRESETS, CompressPdfError, compress_pdf
from office_to_pdf import OfficeToPdfError, convert_office_to_pdf
from protect_pdf import ProtectPdfError, protect_pdf
from media_ffmpeg import MediaFfmpegError, process_media

MAX_INPUT_BYTES = 25 * 1024 * 1024
MAX_OUTPUT_BYTES = 25 * 1024 * 1024
MAX_MEDIA_INPUT_BYTES = 100 * 1024 * 1024
JOB_ID_RE = re.compile(r"^[0-9a-f-]{36}$")
PHASE6_TOOLS = {"compress-pdf", "protect-pdf"}
PHASE7_TOOLS = {"docx-to-pdf", "pptx-to-pdf", "xlsx-to-pdf"}
PHASE8_TOOLS = {"extract-audio", "video-to-gif", "compress-video"}

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


def error(status: int, code: str) -> JSONResponse:
    return JSONResponse({"version": 1, "error": {"code": code}}, status_code=status)


def decode_job_header(value: str | None) -> dict[str, Any] | None:
    if not value or len(value) > 8192:
        return None
    try:
        padding = "=" * (-len(value) % 4)
        decoded = base64.urlsafe_b64decode(value + padding)
        payload = json.loads(decoded)
    except (ValueError, json.JSONDecodeError):
        return None
    if not isinstance(payload, dict):
        return None
    return payload


@app.get("/healthz")
async def healthz() -> dict[str, Any]:
    return {"ok": True, "contractVersion": 1}


@app.post("/v1/process")
async def process(request: Request) -> Response:
    """Accept one size-bounded stream from the authenticated gateway."""
    started = time.monotonic()
    if request.headers.get("x-kovert-contract-version") != "1":
        return error(400, "CONTRACT_VERSION_UNSUPPORTED")

    job = decode_job_header(request.headers.get("x-kovert-job"))
    if (
        job is None
        or job.get("version") != 1
        or not isinstance(job.get("jobId"), str)
        or not JOB_ID_RE.fullmatch(job["jobId"])
    or not isinstance(job.get("tool"), str)
    ):
        return error(400, "INVALID_JOB_ENVELOPE")

    content_length = request.headers.get("content-length")
    if not content_length or not content_length.isdecimal():
        return error(411, "CONTENT_LENGTH_REQUIRED")
    declared_size = int(content_length)
    tool = job["tool"]
    input_limit = MAX_MEDIA_INPUT_BYTES if tool in PHASE8_TOOLS else MAX_INPUT_BYTES
    if declared_size <= 0 or declared_size > input_limit:
        return error(413, "INPUT_TOO_LARGE")

    probe_enabled = os.environ.get("PIPELINE_PROBE_ENABLED", "false").lower() == "true"
    if tool == "pipeline-probe" and not probe_enabled:
        return error(404, "TOOL_NOT_FOUND")
    if tool not in PHASE6_TOOLS and tool not in PHASE7_TOOLS and tool not in PHASE8_TOOLS and tool != "pipeline-probe":
        return error(422, "TOOL_UNSUPPORTED")

    total = 0
    prefix = bytearray()
    with tempfile.TemporaryDirectory(prefix="kovert-") as job_directory:
        input_path = Path(job_directory) / "input.bin"
        try:
            with input_path.open("wb") as output:
                async for chunk in request.stream():
                    total += len(chunk)
                    if total > input_limit or total > declared_size:
                        return error(413, "INPUT_TOO_LARGE")
                    if len(prefix) < 8:
                        prefix.extend(chunk[: 8 - len(prefix)])
                    output.write(chunk)
        except Exception:
            return error(400, "UPLOAD_INCOMPLETE")

        if total != declared_size:
            return error(400, "CONTENT_LENGTH_MISMATCH")

        if tool in PHASE6_TOOLS and not bytes(prefix).startswith(b"%PDF-"):
            return error(415, "FILE_CONTENT_MISMATCH")
        if tool in PHASE7_TOOLS and not bytes(prefix).startswith(b"PK\x03\x04"):
            return error(415, "FILE_CONTENT_MISMATCH")

        options = job.get("options", {})
        if not isinstance(options, dict):
            return error(400, "INVALID_OPTIONS")

        if tool == "compress-pdf":
            compress_enabled = os.environ.get("COMPRESS_PDF_ENABLED", "false").lower() == "true"
            if not compress_enabled:
                return error(501, "ENGINE_NOT_READY")
            if set(options.keys()) != {"preset"} or options.get("preset") not in ALLOWED_PRESETS:
                return error(422, "INVALID_OPTIONS")

            try:
                result = await compress_pdf(
                    input_path,
                    Path(job_directory),
                    options["preset"],
                )
            except CompressPdfError as exc:
                return error(exc.status, exc.code)

            if result.output_bytes > MAX_OUTPUT_BYTES:
                return error(413, "OUTPUT_TOO_LARGE")

            output_bytes = result.output_path.read_bytes()
            elapsed_ms = max(1, int((time.monotonic() - started) * 1000))
            return Response(
                content=output_bytes,
                media_type="application/pdf",
                headers={
                    "cache-control": "no-store",
                    "x-kovert-output-name": "compressed.pdf",
                    "x-kovert-output-bytes": str(len(output_bytes)),
                    "x-kovert-input-bytes": str(result.input_bytes),
                    "x-kovert-compression-outcome": result.outcome,
                    "x-kovert-compute-ms": str(elapsed_ms),
                },
            )

        if tool == "protect-pdf":
            protect_enabled = os.environ.get("PROTECT_PDF_ENABLED", "false").lower() == "true"
            if not protect_enabled:
                return error(501, "ENGINE_NOT_READY")
            if options:
                return error(422, "INVALID_OPTIONS")
            password = request.headers.get("x-kovert-pdf-password", "")
            if not password or len(password.encode("utf-8")) > 127:
                return error(422, "INVALID_OPTIONS")
            try:
                result = await protect_pdf(input_path, Path(job_directory), password)
            except ProtectPdfError as exc:
                return error(exc.status, exc.code)
            if result.output_bytes > MAX_OUTPUT_BYTES:
                return error(413, "OUTPUT_TOO_LARGE")
            output_bytes = result.output_path.read_bytes()
            elapsed_ms = max(1, int((time.monotonic() - started) * 1000))
            return Response(
                content=output_bytes,
                media_type="application/pdf",
                headers={
                    "cache-control": "no-store",
                    "x-kovert-output-name": "protected.pdf",
                    "x-kovert-output-bytes": str(len(output_bytes)),
                    "x-kovert-compute-ms": str(elapsed_ms),
                },
            )

        if tool in PHASE7_TOOLS:
            office_enabled = os.environ.get("OFFICE_TO_PDF_ENABLED", "false").lower() == "true"
            if not office_enabled:
                return error(501, "ENGINE_NOT_READY")
            filename = job.get("filename")
            if not isinstance(filename, str) or len(filename) > 120:
                return error(422, "INVALID_OPTIONS")
            expected_extension = {"docx-to-pdf": ".docx", "pptx-to-pdf": ".pptx", "xlsx-to-pdf": ".xlsx"}[tool]
            if not filename.lower().endswith(expected_extension):
                return error(415, "UNSUPPORTED_FILE_TYPE")
            try:
                result = await convert_office_to_pdf(input_path, Path(job_directory), filename)
            except OfficeToPdfError as exc:
                return error(exc.status, exc.code)
            if result.output_bytes > MAX_OUTPUT_BYTES:
                return error(413, "OUTPUT_TOO_LARGE")
            output_bytes = result.output_path.read_bytes()
            output_name = Path(filename).stem + ".pdf"
            elapsed_ms = max(1, int((time.monotonic() - started) * 1000))
            return Response(
                content=output_bytes,
                media_type="application/pdf",
                headers={
                    "cache-control": "no-store",
                    "x-kovert-output-name": output_name,
                    "x-kovert-output-bytes": str(len(output_bytes)),
                    "x-kovert-compute-ms": str(elapsed_ms),
                },
            )

        if tool in PHASE8_TOOLS:
            media_enabled = os.environ.get("MEDIA_FFMPEG_ENABLED", "false").lower() == "true"
            if not media_enabled:
                return error(501, "ENGINE_NOT_READY")
            filename = job.get("filename")
            if not isinstance(filename, str) or len(filename) > 120:
                return error(422, "INVALID_OPTIONS")
            try:
                result = await process_media(tool, input_path, Path(job_directory), filename, options)
            except MediaFfmpegError as exc:
                return error(exc.status, exc.code)
            output_bytes = result.output_path.read_bytes()
            elapsed_ms = max(1, int((time.monotonic() - started) * 1000))
            return Response(
                content=output_bytes,
                media_type=result.media_type,
                headers={
                    "cache-control": "no-store",
                    "x-kovert-output-name": result.output_name,
                    "x-kovert-output-bytes": str(len(output_bytes)),
                    "x-kovert-compute-ms": str(elapsed_ms),
                },
            )

        if tool != "pipeline-probe":
            return error(501, "ENGINE_NOT_READY")

        delay_ms = options.get("delayMs", 0)
        if not isinstance(delay_ms, int) or isinstance(delay_ms, bool) or not 0 <= delay_ms <= 120_000:
            return error(422, "OPTION_OUT_OF_RANGE")
        if delay_ms:
            await asyncio.sleep(delay_ms / 1000)

        if total > MAX_OUTPUT_BYTES:
            return error(413, "OUTPUT_TOO_LARGE")
        output_bytes = input_path.read_bytes()
        elapsed_ms = max(1, int((time.monotonic() - started) * 1000))
        return Response(
            content=output_bytes,
            media_type="application/octet-stream",
            headers={
                "cache-control": "no-store",
                "x-kovert-output-name": "probe.bin",
                "x-kovert-output-bytes": str(len(output_bytes)),
                "x-kovert-compute-ms": str(elapsed_ms),
            },
        )
