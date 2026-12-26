"""Bounded FFmpeg media processing tests with tiny generated video fixtures."""

from __future__ import annotations

import base64
import json
import shutil
import subprocess
import sys
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402

pytestmark = pytest.mark.skipif(not shutil.which("ffmpeg") or not shutil.which("ffprobe"), reason="FFmpeg tools are not installed")


def _make_video(path: Path, with_audio: bool = True) -> None:
    command = [
        "ffmpeg", "-nostdin", "-v", "error", "-y",
        "-f", "lavfi", "-i", "testsrc=size=160x120:rate=12:duration=2",
    ]
    if with_audio:
        command += ["-f", "lavfi", "-i", "sine=frequency=440:duration=2", "-shortest"]
    command += ["-c:v", "mpeg4", "-q:v", "5"]
    if with_audio:
        command += ["-c:a", "aac"]
    command.append(str(path))
    subprocess.run(command, check=True, capture_output=True)


def _post(client: TestClient, tool: str, source: bytes, filename: str, options: dict | None = None):
    payload = {"version": 1, "jobId": str(uuid.uuid4()), "tool": tool, "filename": filename, "options": options or {}}
    encoded = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    return client.post(
        "/v1/process",
        headers={"x-kovert-contract-version": "1", "x-kovert-job": encoded, "content-length": str(len(source))},
        content=source,
    )


def test_media_tools_are_disabled_by_default(tmp_path: Path, monkeypatch) -> None:
    source_path = tmp_path / "short.mp4"
    _make_video(source_path)
    monkeypatch.delenv("MEDIA_FFMPEG_ENABLED", raising=False)
    response = _post(TestClient(app), "extract-audio", source_path.read_bytes(), source_path.name)
    assert response.status_code == 501
    assert response.json()["error"]["code"] == "ENGINE_NOT_READY"


@pytest.mark.parametrize(
    ("tool", "options", "content_type", "signature"),
    [
        ("extract-audio", {}, "audio/mpeg", b"ID3"),
        ("video-to-gif", {"start": 0, "duration": 1, "width": 320, "fps": 8}, "image/gif", b"GIF8"),
        ("compress-video", {"preset": "balanced"}, "video/mp4", b"\x00\x00\x00"),
    ],
)
def test_media_tools_return_expected_outputs(
    tmp_path: Path,
    monkeypatch,
    tool: str,
    options: dict,
    content_type: str,
    signature: bytes,
) -> None:
    monkeypatch.setenv("MEDIA_FFMPEG_ENABLED", "true")
    source_path = tmp_path / "short.mp4"
    _make_video(source_path)
    response = _post(TestClient(app), tool, source_path.read_bytes(), source_path.name, options)
    assert response.status_code == 200, response.text
    assert response.headers["content-type"] == content_type
    assert signature in response.content[:32]
    assert int(response.headers["x-kovert-output-bytes"]) == len(response.content)


def test_extract_audio_rejects_video_without_audio(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("MEDIA_FFMPEG_ENABLED", "true")
    source_path = tmp_path / "silent.mp4"
    _make_video(source_path, with_audio=False)
    response = _post(TestClient(app), "extract-audio", source_path.read_bytes(), source_path.name)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "AUDIO_TRACK_REQUIRED"


def test_video_to_gif_rejects_out_of_bounds_options(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("MEDIA_FFMPEG_ENABLED", "true")
    source_path = tmp_path / "short.mp4"
    _make_video(source_path)
    response = _post(
        TestClient(app), "video-to-gif", source_path.read_bytes(), source_path.name,
        {"start": 4, "duration": 1, "width": 320, "fps": 8},
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "OPTION_OUT_OF_RANGE"


def test_media_tools_reject_unallowlisted_extension(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("MEDIA_FFMPEG_ENABLED", "true")
    source_path = tmp_path / "short.mp4"
    _make_video(source_path)
    response = _post(TestClient(app), "extract-audio", source_path.read_bytes(), "short.m3u8")
    assert response.status_code == 415
    assert response.json()["error"]["code"] == "UNSUPPORTED_FILE_TYPE"
