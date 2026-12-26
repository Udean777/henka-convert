"""Tests for Phase 6 Compress PDF backend and Ghostscript presets."""

from __future__ import annotations

import base64
import io
import json
import sys
import tempfile
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pypdf import PdfReader

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from compress_pdf import build_gs_command, compress_pdf  # noqa: E402
from main import app  # noqa: E402
from tests.fixtures import (  # noqa: E402
    build_compact_pdf,
    build_image_pdf,
    build_mixed_pdf,
    build_text_pdf,
)


def _encode_job(tool: str, options: dict) -> str:
    payload = {
        "version": 1,
        "jobId": str(uuid.uuid4()),
        "tool": tool,
        "options": options,
    }
    raw = json.dumps(payload).encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _post_process(
    client: TestClient,
    *,
    tool: str,
    options: dict,
    content: bytes,
):
    return client.post(
        "/v1/process",
        headers={
            "x-kovert-contract-version": "1",
            "x-kovert-job": _encode_job(tool, options),
            "content-length": str(len(content)),
            "content-type": "application/pdf",
        },
        content=content,
    )


def test_build_gs_command_is_fixed_and_safer(tmp_path: Path) -> None:
    cmd = build_gs_command("/usr/bin/gs", tmp_path / "in.pdf", tmp_path / "out.pdf", "ebook")
    assert cmd[0] == "/usr/bin/gs"
    assert "-dSAFER" in cmd
    assert "-dPDFSTOPONERROR" in cmd
    assert "-dPDFSETTINGS=/ebook" in cmd
    assert "-sDEVICE=pdfwrite" in cmd


def test_compress_pdf_disabled_by_default(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("COMPRESS_PDF_ENABLED", raising=False)
    client = TestClient(app)
    resp = _post_process(
        client,
        tool="compress-pdf",
        options={"preset": "ebook"},
        content=build_text_pdf(),
    )
    assert resp.status_code == 501
    assert resp.json()["error"]["code"] == "ENGINE_NOT_READY"


def test_compress_pdf_rejects_invalid_options(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("COMPRESS_PDF_ENABLED", "true")
    client = TestClient(app)
    pdf = build_text_pdf()

    for bad_options in ({}, {"preset": "ultra"}, {"preset": "ebook", "extra": 1}):
        resp = _post_process(client, tool="compress-pdf", options=bad_options, content=pdf)
        assert resp.status_code == 422
        assert resp.json()["error"]["code"] == "INVALID_OPTIONS"


def test_compress_pdf_rejects_non_pdf_and_corrupt_pdf(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("COMPRESS_PDF_ENABLED", "true")
    client = TestClient(app)

    non_pdf = _post_process(
        client,
        tool="compress-pdf",
        options={"preset": "ebook"},
        content=b"not a pdf at all",
    )
    assert non_pdf.status_code == 415
    assert non_pdf.json()["error"]["code"] == "FILE_CONTENT_MISMATCH"

    corrupt_pdf = _post_process(
        client,
        tool="compress-pdf",
        options={"preset": "ebook"},
        content=b"%PDF-1.4\ncorrupt body without xref or catalog",
    )
    assert corrupt_pdf.status_code == 422
    assert corrupt_pdf.json()["error"]["code"] == "PROCESSING_FAILED"


@pytest.mark.asyncio
async def test_compress_pdf_timeout_kills_subprocess() -> None:
    pdf = build_image_pdf()
    with tempfile.TemporaryDirectory() as tmpdir:
        job_dir = Path(tmpdir)
        input_path = job_dir / "input.bin"
        input_path.write_bytes(pdf)
        with pytest.raises(Exception) as exc_info:
            await compress_pdf(input_path, job_dir, "printer", timeout_seconds=0.001)
        assert getattr(exc_info.value, "code", None) == "PROCESSING_TIMEOUT"
        assert getattr(exc_info.value, "status", None) == 504


def test_compress_pdf_presets_shrink_image_pdf_and_preserve_pages(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("COMPRESS_PDF_ENABLED", "true")
    client = TestClient(app)
    source = build_image_pdf()
    sizes: dict[str, int] = {}

    for preset in ("screen", "ebook", "printer"):
        resp = _post_process(
            client,
            tool="compress-pdf",
            options={"preset": preset},
            content=source,
        )
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "application/pdf"
        assert resp.headers["x-kovert-output-name"] == "compressed.pdf"
        assert resp.headers["x-kovert-compression-outcome"] == "compressed"
        assert len(resp.content) < len(source)
        reader = PdfReader(io.BytesIO(resp.content))
        assert len(reader.pages) == 2
        sizes[preset] = len(resp.content)

    assert sizes["screen"] <= sizes["ebook"] <= sizes["printer"]


def test_compress_pdf_mixed_preserves_text_and_pages(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("COMPRESS_PDF_ENABLED", "true")
    client = TestClient(app)
    source = build_mixed_pdf()

    resp = _post_process(
        client,
        tool="compress-pdf",
        options={"preset": "ebook"},
        content=source,
    )
    assert resp.status_code == 200
    assert resp.headers["x-kovert-compression-outcome"] == "compressed"
    reader = PdfReader(io.BytesIO(resp.content))
    assert len(reader.pages) == 2
    extracted = "\n".join(page.extract_text() or "" for page in reader.pages)
    assert "MIXED_TEXT_PAGE_1" in extracted
    assert "MIXED_TEXT_PAGE_2" in extracted


def test_compress_pdf_already_compact_keeps_original(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("COMPRESS_PDF_ENABLED", "true")
    client = TestClient(app)
    source = build_compact_pdf()

    resp = _post_process(
        client,
        tool="compress-pdf",
        options={"preset": "printer"},
        content=source,
    )
    assert resp.status_code == 200
    assert resp.headers["x-kovert-compression-outcome"] == "already_compact"
    assert resp.content == source
