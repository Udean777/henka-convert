"""Isolated LibreOffice conversion for supported Office documents."""

from __future__ import annotations

import asyncio
import os
import re
import shutil
import zipfile
from dataclasses import dataclass
from pathlib import Path

DEFAULT_TIMEOUT_SECONDS = 100
MAX_ARCHIVE_ENTRIES = 10_000
MAX_UNCOMPRESSED_BYTES = 100 * 1024 * 1024
MAX_ENTRY_BYTES = 50 * 1024 * 1024

OFFICE_FORMATS = {
    "docx": "word/document.xml",
    "pptx": "ppt/presentation.xml",
    "xlsx": "xl/workbook.xml",
}


class OfficeToPdfError(Exception):
    """Structured error mapped to a stable HTTP/job error code."""

    def __init__(self, status: int, code: str) -> None:
        super().__init__(code)
        self.status = status
        self.code = code


@dataclass(frozen=True, slots=True)
class OfficePdfResult:
    output_path: Path
    output_bytes: int


def office_format(filename: str) -> str:
    extension = Path(filename).suffix.lower().lstrip(".")
    if extension not in OFFICE_FORMATS:
        raise OfficeToPdfError(415, "UNSUPPORTED_FILE_TYPE")
    return extension


def find_libreoffice() -> str:
    binary = shutil.which("soffice")
    if not binary:
        raise OfficeToPdfError(501, "ENGINE_NOT_READY")
    return binary


def validate_office_archive(input_path: Path, format_name: str) -> None:
    required_document = OFFICE_FORMATS[format_name]
    try:
        with zipfile.ZipFile(input_path) as archive:
            entries = archive.infolist()
            names = {entry.filename for entry in entries}
            if len(entries) > MAX_ARCHIVE_ENTRIES:
                raise OfficeToPdfError(413, "DOCUMENT_TOO_COMPLEX")
            if "[Content_Types].xml" not in names or required_document not in names:
                raise OfficeToPdfError(422, "FILE_CONTENT_MISMATCH")
            if sum(entry.file_size for entry in entries) > MAX_UNCOMPRESSED_BYTES or any(
                entry.file_size > MAX_ENTRY_BYTES for entry in entries
            ):
                raise OfficeToPdfError(413, "DOCUMENT_TOO_COMPLEX")

            for entry in entries:
                lowered = entry.filename.lower()
                if (
                    lowered.endswith("vbaproject.bin")
                    or lowered.startswith("xl/externallinks/")
                    or lowered.startswith("xl/macrosheets/")
                    or lowered == "xl/connections.xml"
                    or lowered.startswith("xl/querytables/")
                    or lowered.startswith("xl/webqueries/")
                ):
                    raise OfficeToPdfError(415, "UNSUPPORTED_ACTIVE_CONTENT")
                if lowered.endswith(".rels"):
                    if entry.file_size > 1024 * 1024:
                        raise OfficeToPdfError(413, "DOCUMENT_TOO_COMPLEX")
                    relationship_xml = archive.read(entry)
                    if re.search(rb"targetmode\s*=\s*['\"]\s*external\s*['\"]", relationship_xml, re.IGNORECASE):
                        raise OfficeToPdfError(415, "EXTERNAL_RESOURCES_UNSUPPORTED")
                if format_name == "xlsx" and lowered.startswith("xl/worksheets/") and lowered.endswith(".xml"):
                    worksheet_xml = archive.read(entry).upper()
                    if any(token in worksheet_xml for token in (b"WEBSERVICE(", b"DDE(", b"RTD(")):
                        raise OfficeToPdfError(415, "EXTERNAL_RESOURCES_UNSUPPORTED")
            content_types = archive.read("[Content_Types].xml").lower()
            if b"macroenabled" in content_types or b"vbaproject" in content_types:
                raise OfficeToPdfError(415, "UNSUPPORTED_ACTIVE_CONTENT")
    except OfficeToPdfError:
        raise
    except (OSError, EOFError, zipfile.BadZipFile, RuntimeError, KeyError) as exc:
        raise OfficeToPdfError(422, "FILE_CONTENT_MISMATCH") from exc


def build_libreoffice_command(
    binary: str,
    input_path: Path,
    output_dir: Path,
    profile_dir: Path,
) -> list[str]:
    return [
        binary,
        "--headless",
        "--nologo",
        "--nodefault",
        "--nolockcheck",
        "--nofirststartwizard",
        f"-env:UserInstallation={profile_dir.as_uri()}",
        "--convert-to",
        "pdf",
        "--outdir",
        str(output_dir),
        str(input_path),
    ]


async def convert_office_to_pdf(
    input_path: Path,
    job_dir: Path,
    filename: str,
    *,
    timeout_seconds: float = DEFAULT_TIMEOUT_SECONDS,
) -> OfficePdfResult:
    format_name = office_format(filename)
    validate_office_archive(input_path, format_name)
    binary = find_libreoffice()
    output_dir = job_dir / "office-output"
    profile_dir = job_dir / "office-profile"
    output_dir.mkdir(mode=0o700)
    profile_dir.mkdir(mode=0o700)
    converted_input = job_dir / f"input.{format_name}"
    input_path.rename(converted_input)
    output_path = output_dir / f"{converted_input.stem}.pdf"
    command = build_libreoffice_command(binary, converted_input, output_dir, profile_dir)
    clean_env = {
        "PATH": os.environ.get("PATH", "/usr/local/bin:/usr/bin:/bin"),
        "HOME": str(job_dir),
        "TMPDIR": str(job_dir),
        "SAL_USE_VCLPLUGIN": "svp",
    }
    proc = await asyncio.create_subprocess_exec(
        *command,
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
        raise OfficeToPdfError(504, "PROCESSING_TIMEOUT") from exc

    if proc.returncode != 0 or not output_path.is_file():
        raise OfficeToPdfError(422, "PROCESSING_FAILED")
    output_bytes = output_path.stat().st_size
    if output_bytes <= 0:
        raise OfficeToPdfError(422, "PROCESSING_FAILED")
    with output_path.open("rb") as handle:
        if not handle.read(5).startswith(b"%PDF-"):
            raise OfficeToPdfError(422, "PROCESSING_FAILED")
    return OfficePdfResult(output_path=output_path, output_bytes=output_bytes)
