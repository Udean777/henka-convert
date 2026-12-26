"""Compare Ghostscript compress-pdf presets across representative PDF fixtures."""

from __future__ import annotations

import asyncio
import io
import sys
import tempfile
import time
from pathlib import Path

from pypdf import PdfReader

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from compress_pdf import ALLOWED_PRESETS, compress_pdf  # noqa: E402
from tests.fixtures import (  # noqa: E402
    build_compact_pdf,
    build_image_pdf,
    build_mixed_pdf,
    build_text_pdf,
)


def _pdf_stats(data: bytes) -> tuple[int, str]:
    reader = PdfReader(io.BytesIO(data))
    text = "\n".join((page.extract_text() or "").strip() for page in reader.pages).strip()
    return len(reader.pages), text


async def run_benchmark() -> None:
    fixtures = [
        ("text-3p", build_text_pdf()),
        ("image-2p", build_image_pdf()),
        ("mixed-2p", build_mixed_pdf()),
        ("compact-1p", build_compact_pdf()),
    ]

    print(
        f"{'Fixture':<12} {'Preset':<8} {'Input B':>10} {'Output B':>10} "
        f"{'Delta %':>8} {'Outcome':<16} {'Pages':<7} {'Text':<8} {'Time ms':>8}"
    )
    print("-" * 98)

    for name, raw in fixtures:
        src_pages, src_text = _pdf_stats(raw)
        for preset in ALLOWED_PRESETS:
            with tempfile.TemporaryDirectory(prefix="kovert-bench-") as tmpdir:
                job_dir = Path(tmpdir)
                input_path = job_dir / "input.bin"
                input_path.write_bytes(raw)
                started = time.monotonic()
                result = await compress_pdf(input_path, job_dir, preset)  # type: ignore[arg-type]
                elapsed_ms = int((time.monotonic() - started) * 1000)
                out_bytes = result.output_path.read_bytes()
                out_pages, out_text = _pdf_stats(out_bytes)
                delta_pct = ((len(out_bytes) - len(raw)) / len(raw)) * 100.0
                pages_ok = f"{out_pages}/{src_pages}"
                if not src_text:
                    text_status = "n/a"
                elif src_text == out_text or all(
                    line in out_text for line in src_text.splitlines()[:3] if line
                ):
                    text_status = "kept"
                else:
                    text_status = "changed"
                print(
                    f"{name:<12} {preset:<8} {len(raw):>10} {len(out_bytes):>10} "
                    f"{delta_pct:>7.1f}% {result.outcome:<16} {pages_ok:<7} {text_status:<8} {elapsed_ms:>8}"
                )


if __name__ == "__main__":
    asyncio.run(run_benchmark())
