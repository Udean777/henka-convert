"""Tests for Phase 6 Protect PDF backend."""

from __future__ import annotations

import base64
import asyncio
import io
import json
import sys
import uuid
from pathlib import Path

from fastapi.testclient import TestClient
from pypdf import PdfReader

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402
import protect_pdf as protect_pdf_module  # noqa: E402
from protect_pdf import build_qpdf_command  # noqa: E402
from tests.fixtures import build_text_pdf  # noqa: E402


def _post_protect(client: TestClient, content: bytes, password: str = "correct horse"):
    payload = {
        "version": 1,
        "jobId": str(uuid.uuid4()),
        "tool": "protect-pdf",
        "options": {},
    }
    encoded = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    return client.post(
        "/v1/process",
        headers={
            "x-kovert-contract-version": "1",
            "x-kovert-job": encoded,
            "x-kovert-pdf-password": password,
            "content-length": str(len(content)),
            "content-type": "application/pdf",
        },
        content=content,
    )


def test_build_qpdf_command_uses_aes_256_and_fixed_paths(tmp_path: Path) -> None:
    cmd = build_qpdf_command("/usr/bin/qpdf", tmp_path / "in.pdf", tmp_path / "out.pdf", "user-secret", "owner-secret")
    assert cmd == [
        "/usr/bin/qpdf", "--encrypt", "user-secret", "owner-secret", "256", "--",
        str(tmp_path / "in.pdf"), str(tmp_path / "out.pdf"),
    ]


def test_protect_pdf_handles_generated_owner_password_starting_with_dash(
    tmp_path: Path, monkeypatch
) -> None:
    source_path = tmp_path / "input.pdf"
    source_path.write_bytes(build_text_pdf())
    monkeypatch.setattr(protect_pdf_module.secrets, "token_urlsafe", lambda _: "-starts-with-dash")

    result = asyncio.run(
        protect_pdf_module.protect_pdf(source_path, tmp_path, "reader-password")
    )

    reader = PdfReader(str(result.output_path))
    assert reader.is_encrypted
    assert reader.decrypt("reader-password") > 0
    assert len(reader.pages) == 3


def test_protect_pdf_disabled_by_default(monkeypatch) -> None:
    monkeypatch.delenv("PROTECT_PDF_ENABLED", raising=False)
    response = _post_protect(TestClient(app), build_text_pdf())
    assert response.status_code == 501
    assert response.json()["error"]["code"] == "ENGINE_NOT_READY"


def test_protect_pdf_requires_bounded_password(monkeypatch) -> None:
    monkeypatch.setenv("PROTECT_PDF_ENABLED", "true")
    client = TestClient(app)
    for password in ("", "x" * 128):
        response = _post_protect(client, build_text_pdf(), password)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "INVALID_OPTIONS"


def test_protect_pdf_encrypts_with_user_password(monkeypatch) -> None:
    monkeypatch.setenv("PROTECT_PDF_ENABLED", "true")
    source = build_text_pdf()
    response = _post_protect(TestClient(app), source, "reader-password")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["x-kovert-output-name"] == "protected.pdf"
    assert "password" not in " ".join(response.headers.keys()).lower()
    reader = PdfReader(io.BytesIO(response.content))
    assert reader.is_encrypted
    assert reader.decrypt("wrong-password") == 0
    assert reader.decrypt("reader-password") > 0
    assert len(reader.pages) == 3
    extracted = "\n".join(page.extract_text() or "" for page in reader.pages)
    assert "Local Ghostscript text retention verification." in extracted
