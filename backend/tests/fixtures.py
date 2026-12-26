"""Deterministic PDF fixture generators for local Phase 6 tests."""

from __future__ import annotations

import io
import random
from PIL import Image
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas


def _make_photo_like_image(width: int, height: int, seed: int) -> io.BytesIO:
    rng = random.Random(seed)
    img = Image.new("RGB", (width, height))
    pixels = img.load()
    for y in range(height):
        for x in range(width):
            r = (x * 255 // width + rng.randint(0, 24)) % 256
            g = (y * 255 // height + rng.randint(0, 24)) % 256
            b = ((x + y) * 127 // (width + height) + rng.randint(0, 24)) % 256
            pixels[x, y] = (r, g, b)
    buf = io.BytesIO()
    # Save as uncompressed-ish BMP/PNG at high resolution so GS downsampling is measurable.
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf


def build_text_pdf() -> bytes:
    """Create a 3-page selectable-text PDF."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=letter)
    for page in range(1, 4):
        c.setFont("Helvetica-Bold", 16)
        c.drawString(72, 740, f"Kovert Phase 6 Text Fixture - Page {page}")
        c.setFont("Helvetica", 11)
        y = 700
        for line in range(1, 35):
            c.drawString(
                72,
                y,
                f"Page {page} Line {line:02d}: Local Ghostscript text retention verification.",
            )
            y -= 18
        c.showPage()
    c.save()
    return buf.getvalue()


def build_image_pdf() -> bytes:
    """Create a 2-page PDF with high-resolution embedded raster images."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=letter)
    for page in range(1, 3):
        img_buf = _make_photo_like_image(1200, 900, seed=100 + page)
        c.drawImage(ImageReader(img_buf), 54, 180, width=504, height=378)
        c.showPage()
    c.save()
    return buf.getvalue()


def build_mixed_pdf() -> bytes:
    """Create a 2-page PDF combining selectable text, vector shapes, and raster images."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=letter)
    for page in range(1, 3):
        c.setFont("Helvetica-Bold", 15)
        c.drawString(60, 740, f"Kovert Mixed Report - Section {page}")
        c.setFont("Helvetica", 11)
        c.drawString(
            60,
            715,
            f"Verification token MIXED_TEXT_PAGE_{page}: preserves selectable text.",
        )
        c.rect(60, 670, 480, 24, stroke=1, fill=0)
        img_buf = _make_photo_like_image(1000, 700, seed=200 + page)
        c.drawImage(ImageReader(img_buf), 60, 220, width=480, height=336)
        c.showPage()
    c.save()
    return buf.getvalue()


def build_compact_pdf() -> bytes:
    """Create a valid minimal 1-page PDF that is smaller than Ghostscript output."""
    from pypdf import PdfWriter

    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()
