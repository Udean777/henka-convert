"""Office package guards and command construction for Phase 7."""

from __future__ import annotations

import asyncio
from io import BytesIO
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

import openpyxl
import pytest
from docx import Document
from docx.shared import Inches as DocxInches
from openpyxl.chart import BarChart, Reference
from PIL import Image
from pptx import Presentation
from pptx.util import Inches, Pt
from pypdf import PdfReader

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from office_to_pdf import (  # noqa: E402
    OfficeToPdfError,
    build_libreoffice_command,
    convert_office_to_pdf,
    office_format,
    validate_office_archive,
)

DOCUMENTS = {
    "docx": ("word/document.xml", "document.docx"),
    "pptx": ("ppt/presentation.xml", "slides.pptx"),
    "xlsx": ("xl/workbook.xml", "workbook.xlsx"),
}


def make_package(path: Path, format_name: str, extra: dict[str, bytes] | None = None) -> None:
    required_part, _ = DOCUMENTS[format_name]
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", b"<Types></Types>")
        archive.writestr(required_part, b"<document></document>")
        for name, content in (extra or {}).items():
            archive.writestr(name, content)


@pytest.mark.parametrize("format_name", DOCUMENTS)
def test_supported_office_package_is_accepted(tmp_path: Path, format_name: str) -> None:
    _, filename = DOCUMENTS[format_name]
    package = tmp_path / filename
    make_package(package, format_name)

    assert office_format(filename) == format_name
    validate_office_archive(package, format_name)


@pytest.mark.parametrize("filename", ["docm.docm", "sheet.xls", "slides.ppt"])
def test_legacy_and_macro_extensions_are_not_supported(filename: str) -> None:
    with pytest.raises(OfficeToPdfError) as exc:
        office_format(filename)
    assert exc.value.code == "UNSUPPORTED_FILE_TYPE"


def test_external_relationships_are_rejected(tmp_path: Path) -> None:
    package = tmp_path / "external.docx"
    make_package(package, "docx", {"word/_rels/document.xml.rels": b'<Relationships><Relationship TargetMode = "External" Target="https://example.test" /></Relationships>'})

    with pytest.raises(OfficeToPdfError) as exc:
        validate_office_archive(package, "docx")
    assert exc.value.code == "EXTERNAL_RESOURCES_UNSUPPORTED"


@pytest.mark.parametrize("entry", ["word/vbaProject.bin", "xl/externalLinks/externalLink1.xml"])
def test_active_content_and_external_workbook_links_are_rejected(tmp_path: Path, entry: str) -> None:
    format_name = "xlsx" if entry.startswith("xl/") else "docx"
    package = tmp_path / DOCUMENTS[format_name][1]
    make_package(package, format_name, {entry: b"blocked"})

    with pytest.raises(OfficeToPdfError) as exc:
        validate_office_archive(package, format_name)
    assert exc.value.code == "UNSUPPORTED_ACTIVE_CONTENT"


def test_malformed_package_is_rejected(tmp_path: Path) -> None:
    package = tmp_path / "invalid.docx"
    package.write_bytes(b"not a zip package")

    with pytest.raises(OfficeToPdfError) as exc:
        validate_office_archive(package, "docx")
    assert exc.value.code == "FILE_CONTENT_MISMATCH"


def test_libreoffice_command_uses_fixed_arguments_and_private_profile(tmp_path: Path) -> None:
    command = build_libreoffice_command(
        "/usr/bin/soffice",
        tmp_path / "input.docx",
        tmp_path / "output",
        tmp_path / "profile",
    )

    assert command[:6] == ["/usr/bin/soffice", "--headless", "--nologo", "--nodefault", "--nolockcheck", "--nofirststartwizard"]
    assert command[6] == f"-env:UserInstallation={(tmp_path / 'profile').as_uri()}"
    assert command[-5:] == ["--convert-to", "pdf", "--outdir", str(tmp_path / "output"), str(tmp_path / "input.docx")]


def build_docx_fixture(path: Path) -> None:
    document = Document()
    document.add_heading("KOERT DOCX FIXTURE", level=1)
    document.add_paragraph("DOCX paragraph retained by conversion.")
    document.add_paragraph("DOCX_CJK_MARKER 日本語テキスト with Latin text 123.")
    table = document.add_table(rows=2, cols=2)
    table.cell(0, 0).text = "Item"
    table.cell(0, 1).text = "Value"
    table.cell(1, 0).text = "DOCX_TABLE_MARKER"
    table.cell(1, 1).text = "42"
    image = BytesIO()
    Image.new("RGB", (120, 80), color=(30, 120, 180)).save(image, format="PNG")
    image.seek(0)
    document.add_picture(image, width=DocxInches(1.0))
    document.add_page_break()
    document.add_heading("Page two", level=1)
    document.add_paragraph("DOCX_PAGE_TWO_MARKER with a short paragraph for pagination.")
    document.add_page_break()
    document.add_heading("Page three", level=1)
    document.add_paragraph("DOCX_PAGE_THREE_MARKER and final page content.")
    document.save(path)


def build_pptx_fixture(path: Path) -> None:
    presentation = Presentation()
    for index in (1, 2, 3):
        slide = presentation.slides.add_slide(presentation.slide_layouts[6])
        title = slide.shapes.add_textbox(Inches(0.7), Inches(0.5), Inches(8.5), Inches(0.8))
        paragraph = title.text_frame.paragraphs[0]
        paragraph.text = f"KOERT PPTX SLIDE {index}"
        paragraph.font.size = Pt(28)
        body = slide.shapes.add_textbox(Inches(0.7), Inches(1.7), Inches(8.5), Inches(1))
        body.text_frame.text = (
            f"PPTX_BODY_MARKER_{index} PPTX_CJK_MARKER 日本語テキスト with Latin text 123."
            if index == 1
            else f"PPTX_BODY_MARKER_{index}"
        )
        if index == 1:
            table = slide.shapes.add_table(2, 2, Inches(0.8), Inches(2.5), Inches(5), Inches(0.8)).table
            table.columns[0].width = Inches(1.0)
            table.columns[1].width = Inches(4.0)
            table.cell(0, 0).text = "Region"
            table.cell(0, 1).text = "PPTX_TABLE_MARKER"
            table.cell(1, 0).text = "West"
            table.cell(1, 1).text = "42"
            image = BytesIO()
            Image.new("RGB", (120, 80), color=(190, 90, 45)).save(image, format="PNG")
            image.seek(0)
            slide.shapes.add_picture(image, Inches(0.8), Inches(3.0), width=Inches(1.0))
    presentation.save(path)


def build_xlsx_fixture(path: Path) -> None:
    workbook = openpyxl.Workbook()
    sheet = workbook.active
    sheet.title = "Summary"
    sheet.append(["KOERT XLSX SUMMARY", "Value"])
    sheet.append(["XLSX_SUMMARY_MARKER", 42])
    sheet.append(["Second value", 42])
    sheet.append(["Total", "=SUM(B2:B3)"])
    sheet.column_dimensions["A"].width = 35
    sheet.column_dimensions["B"].width = 15
    chart = BarChart()
    chart.title = "Values by row"
    chart.add_data(Reference(sheet, min_col=2, min_row=1, max_row=3), titles_from_data=True)
    chart.set_categories(Reference(sheet, min_col=1, min_row=2, max_row=3))
    chart.width = 10
    chart.height = 5
    sheet.add_chart(chart, "D2")
    sheet.print_area = "A1:H15"
    sheet.page_setup.orientation = "landscape"
    sheet.page_setup.fitToWidth = 1
    sheet.page_setup.fitToHeight = 1
    sheet.sheet_properties.pageSetUpPr.fitToPage = True

    detail = workbook.create_sheet("Details")
    detail.append(["KOERT XLSX DETAILS", "Count", "Status"])
    detail.append(["XLSX_DETAIL_MARKER", 42, "Ready"])
    detail.append(["Print area check", 7, "Visible"])
    detail.column_dimensions["A"].width = 30
    detail.column_dimensions["B"].width = 12
    detail.column_dimensions["C"].width = 15
    detail.print_area = "A1:C3"
    detail.page_setup.orientation = "landscape"
    detail.page_setup.fitToWidth = 1
    detail.page_setup.fitToHeight = 1
    detail.sheet_properties.pageSetUpPr.fitToPage = True
    workbook.save(path)


def build_wide_xlsx_fixture(path: Path) -> None:
    workbook = openpyxl.Workbook()
    sheet = workbook.active
    sheet.title = "Wide Report"
    sheet.append([f"Column {index}" for index in range(1, 11)])
    for row in range(1, 13):
        values = [f"ROW_{row:02d}_COL_{column:02d}" for column in range(1, 11)]
        if row == 1:
            values[0] = "WIDE_FIRST_COL"
            values[-1] = "WIDE_LAST_COL"
        sheet.append(values)
    for column in sheet.columns:
        sheet.column_dimensions[column[0].column_letter].width = 16
    workbook.save(path)


def _pdf_font_names(reader: PdfReader) -> set[str]:
    names: set[str] = set()
    for page in reader.pages:
        fonts = page.get("/Resources").get_object().get("/Font")
        if not fonts:
            continue
        for reference in fonts.get_object().values():
            font = reference.get_object()
            if font.get("/BaseFont"):
                names.add(str(font["/BaseFont"]).split("+")[-1].replace(" ", "").lower())
    return names


@pytest.mark.parametrize(
    ("format_name", "filename", "build_fixture", "expected_pages", "expected_text", "expected_images"),
    [
        ("docx", "layout.docx", build_docx_fixture, 3, ("DOCX_TABLE_MARKER", "DOCX_PAGE_TWO_MARKER", "DOCX_PAGE_THREE_MARKER", "DOCX_CJK_MARKER", "日本語テキスト"), 1),
        ("pptx", "slides.pptx", build_pptx_fixture, 3, ("PPTX_TABLE_MARKER", "PPTX_BODY_MARKER_3", "PPTX_CJK_MARKER", "日本語テキスト"), 1),
        ("xlsx", "print-area.xlsx", build_xlsx_fixture, 2, ("XLSX_SUMMARY_MARKER", "XLSX_DETAIL_MARKER", "84"), 0),
    ],
)
def test_libreoffice_fixture_matrix_preserves_pages_and_text(
    tmp_path: Path,
    format_name: str,
    filename: str,
    build_fixture,
    expected_pages: int,
    expected_text: tuple[str, ...],
    expected_images: int,
) -> None:
    if not shutil.which("soffice") or not shutil.which("qpdf"):
        pytest.skip("LibreOffice and qpdf are installed by the backend Docker image")
    job_dir = tmp_path / format_name
    job_dir.mkdir()
    input_path = job_dir / "input.bin"
    build_fixture(input_path)
    validate_office_archive(input_path, format_name)

    result = asyncio.run(convert_office_to_pdf(input_path, job_dir, filename, timeout_seconds=45))
    reader = PdfReader(result.output_path)
    extracted_text = "\n".join(page.extract_text() or "" for page in reader.pages)
    image_count = 0
    for page in reader.pages:
        resources = page.get("/Resources").get_object()
        fonts = resources.get("/Font")
        assert fonts and fonts.get_object()
        xobjects = resources.get("/XObject")
        if xobjects:
            image_count += sum(
                1
                for ref in xobjects.get_object().values()
                if ref.get_object().get("/Subtype") == "/Image"
            )

    assert result.output_bytes == result.output_path.stat().st_size
    assert len(reader.pages) == expected_pages
    assert all(marker in extracted_text for marker in expected_text)
    assert image_count >= expected_images
    if format_name in {"docx", "pptx"}:
        assert any("notosanscjk" in name for name in _pdf_font_names(reader))
    subprocess.run(["qpdf", "--check", str(result.output_path)], check=True, capture_output=True, text=True)


def test_wide_xlsx_defaults_to_landscape_fit_to_width(tmp_path: Path) -> None:
    if not shutil.which("soffice") or not shutil.which("qpdf"):
        pytest.skip("LibreOffice and qpdf are installed by the backend Docker image")
    job_dir = tmp_path / "wide-xlsx"
    job_dir.mkdir()
    input_path = job_dir / "input.bin"
    build_wide_xlsx_fixture(input_path)

    result = asyncio.run(
        convert_office_to_pdf(input_path, job_dir, "wide-report.xlsx", timeout_seconds=45)
    )
    reader = PdfReader(result.output_path)
    assert len(reader.pages) == 1
    page = reader.pages[0]
    assert float(page.mediabox.width) > float(page.mediabox.height)
    extracted_text = page.extract_text() or ""
    assert "WIDE_FIRST_COL" in extracted_text
    assert "WIDE_LAST_COL" in extracted_text
    subprocess.run(["qpdf", "--check", str(result.output_path)], check=True, capture_output=True, text=True)
