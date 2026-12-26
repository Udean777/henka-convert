"""qpdf-backed PDF encryption for Kovert Phase 6."""

from __future__ import annotations

import asyncio
import os
import secrets
import shutil
from dataclasses import dataclass
from pathlib import Path

DEFAULT_TIMEOUT_SECONDS = 110


class ProtectPdfError(Exception):
    """Structured error mapped to a stable HTTP/job error code."""

    def __init__(self, status: int, code: str) -> None:
        super().__init__(code)
        self.status = status
        self.code = code


@dataclass(frozen=True, slots=True)
class ProtectionResult:
    output_path: Path
    output_bytes: int


def find_qpdf() -> str:
    qpdf_bin = shutil.which("qpdf")
    if not qpdf_bin:
        raise ProtectPdfError(501, "ENGINE_NOT_READY")
    return qpdf_bin


def build_qpdf_command(
    qpdf_bin: str,
    input_path: Path,
    output_path: Path,
    user_password: str,
    owner_password: str,
) -> list[str]:
    if not user_password or len(user_password.encode("utf-8")) > 127:
        raise ProtectPdfError(422, "INVALID_OPTIONS")
    if not owner_password:
        raise ProtectPdfError(422, "INVALID_OPTIONS")
    return [
        qpdf_bin,
        "--encrypt",
        user_password,
        owner_password,
        "256",
        "--",
        str(input_path),
        str(output_path),
    ]


async def protect_pdf(
    input_path: Path,
    job_dir: Path,
    user_password: str,
    *,
    timeout_seconds: float = DEFAULT_TIMEOUT_SECONDS,
) -> ProtectionResult:
    qpdf_bin = find_qpdf()
    # qpdf parses a leading '-' as an option while it reads encryption args.
    # Prefix the random secret so every generated owner password is positional.
    owner_password = f"kovert-{secrets.token_urlsafe(32)}"
    output_path = job_dir / "protected.pdf"
    cmd = build_qpdf_command(qpdf_bin, input_path, output_path, user_password, owner_password)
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
        stdout=asyncio.subprocess.DEVNULL,
        stderr=asyncio.subprocess.DEVNULL,
    )
    try:
        await asyncio.wait_for(proc.wait(), timeout=timeout_seconds)
    except TimeoutError as exc:
        proc.kill()
        await proc.wait()
        raise ProtectPdfError(504, "PROCESSING_TIMEOUT") from exc

    if proc.returncode != 0 or not output_path.is_file():
        raise ProtectPdfError(422, "PROCESSING_FAILED")
    output_bytes = output_path.stat().st_size
    if output_bytes <= 0:
        raise ProtectPdfError(422, "PROCESSING_FAILED")
    with output_path.open("rb") as handle:
        if not handle.read(5).startswith(b"%PDF-"):
            raise ProtectPdfError(422, "PROCESSING_FAILED")
    return ProtectionResult(output_path=output_path, output_bytes=output_bytes)
