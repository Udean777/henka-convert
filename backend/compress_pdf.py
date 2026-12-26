"""Ghostscript-backed PDF compression helper for Kovert Phase 6.

Runs Ghostscript in an isolated per-job directory with fixed arguments,
no shell interpolation, and strict preset allowlisting.
"""

from __future__ import annotations

import asyncio
import os
import shutil
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

CompressionPreset = Literal["screen", "ebook", "printer"]
CompressionOutcome = Literal["compressed", "already_compact"]

ALLOWED_PRESETS: dict[str, str] = {
    "screen": "/screen",
    "ebook": "/ebook",
    "printer": "/printer",
}
DEFAULT_TIMEOUT_SECONDS = 110


class CompressPdfError(Exception):
    """Structured error mapped to a stable HTTP/job error code."""

    def __init__(self, status: int, code: str) -> None:
        super().__init__(code)
        self.status = status
        self.code = code


@dataclass(frozen=True, slots=True)
class CompressionResult:
    output_path: Path
    input_bytes: int
    output_bytes: int
    outcome: CompressionOutcome


def find_ghostscript() -> str:
    """Resolve the Ghostscript binary path or raise a structured error."""
    gs_bin = shutil.which("gs")
    if not gs_bin:
        raise CompressPdfError(501, "ENGINE_NOT_READY")
    return gs_bin


def build_gs_command(
    gs_bin: str,
    input_path: Path,
    output_path: Path,
    preset: CompressionPreset,
) -> list[str]:
    """Build a fixed-template Ghostscript argv list with no shell interpolation."""
    pdf_settings = ALLOWED_PRESETS.get(preset)
    if not pdf_settings:
        raise CompressPdfError(422, "INVALID_OPTIONS")

    return [
        gs_bin,
        "-sDEVICE=pdfwrite",
        "-dCompatibilityLevel=1.4",
        f"-dPDFSETTINGS={pdf_settings}",
        "-dNOPAUSE",
        "-dQUIET",
        "-dBATCH",
        "-dSAFER",
        "-dPDFSTOPONERROR",
        f"-sOutputFile={output_path}",
        str(input_path),
    ]


async def compress_pdf(
    input_path: Path,
    job_dir: Path,
    preset: CompressionPreset,
    *,
    timeout_seconds: float = DEFAULT_TIMEOUT_SECONDS,
) -> CompressionResult:
    """Compress a PDF file inside job_dir using an allowlisted Ghostscript preset."""
    gs_bin = find_ghostscript()
    input_bytes = input_path.stat().st_size
    output_path = job_dir / "compressed.pdf"

    cmd = build_gs_command(gs_bin, input_path, output_path, preset)
    clean_env = {
        "PATH": os.environ.get("PATH", "/usr/local/bin:/usr/bin:/bin"),
        "HOME": str(job_dir),
        "TMPDIR": str(job_dir),
    }

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        cwd=str(job_dir),
        env=clean_env,
        stdin=asyncio.subprocess.DEVNULL,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )

    try:
        await asyncio.wait_for(proc.communicate(), timeout=timeout_seconds)
    except TimeoutError as exc:
        proc.kill()
        await proc.wait()
        raise CompressPdfError(504, "PROCESSING_TIMEOUT") from exc

    if proc.returncode != 0 or not output_path.is_file():
        raise CompressPdfError(422, "PROCESSING_FAILED")

    compressed_size = output_path.stat().st_size
    if compressed_size <= 0:
        raise CompressPdfError(422, "PROCESSING_FAILED")

    with output_path.open("rb") as handle:
        if not handle.read(5).startswith(b"%PDF-"):
            raise CompressPdfError(422, "PROCESSING_FAILED")

    if compressed_size < input_bytes:
        return CompressionResult(
            output_path=output_path,
            input_bytes=input_bytes,
            output_bytes=compressed_size,
            outcome="compressed",
        )

    return CompressionResult(
        output_path=input_path,
        input_bytes=input_bytes,
        output_bytes=input_bytes,
        outcome="already_compact",
    )
