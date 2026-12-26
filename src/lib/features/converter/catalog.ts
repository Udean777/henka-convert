import type { Language } from "$lib/i18n/messages";
import { DOCX_FORMAT } from "./documents/formats";
import { XLSX_FORMAT } from "./data/types";
import { FILE_ACCEPT } from "./shared/files";
import type { ConverterKind } from "./shared/types";

export type ToolCategoryId =
  | "image"
  | "pdf"
  | "document"
  | "data"
  | "audio"
  | "video";

export type ToolIconId =
  | "image"
  | "file-text"
  | "file-type"
  | "file-spreadsheet"
  | "music"
  | "film";

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  kind: ConverterKind;
  icon: ToolIconId;
  badgeClass: string;
  label: Record<Language, string>;
}

export interface ToolCopy {
  title: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
}

export type ProcessingMode = "local" | "server";

export type ToolOperation =
  | "convert"
  | "merge-pdf"
  | "split-pdf"
  | "rotate-pdf"
  | "extract-audio"
  | "video-to-gif"
  | "compress-pdf"
  | "protect-pdf"
  | "docx-to-pdf"
  | "pptx-to-pdf"
  | "xlsx-to-pdf"
  | "compress-video";

export interface ToolOperationConfig {
  minFiles?: number;
  multiFile?: boolean;
  requiresOptions?: boolean;
}

export interface ConverterTool {
  slug: string;
  category: ToolCategoryId;
  kind: ConverterKind;
  featured: "core" | "shortcut";
  icon: ToolIconId;
  processingMode: ProcessingMode;
  operation: ToolOperation;
  operationConfig?: ToolOperationConfig;
  defaultTarget?: string;
  accept: string;
  acceptedSummary: Record<Language, string>;
  copy: Record<Language, ToolCopy>;
}

type ConverterToolDefinition = Omit<
  ConverterTool,
  "processingMode" | "operation"
> & {
  processingMode?: ProcessingMode;
  operation?: ToolOperation;
};

function defineTool(tool: ConverterToolDefinition): ConverterTool {
  return {
    ...tool,
    processingMode: tool.processingMode ?? "local",
    operation: tool.operation ?? "convert",
  };
}

export const TOOL_CATEGORIES: readonly ToolCategoryMeta[] = [
  {
    id: "image",
    kind: "image",
    icon: "image",
    badgeClass: "bg-cat-image-bg text-cat-image-fg",
    label: { en: "Image", id: "Gambar" },
  },
  {
    id: "pdf",
    kind: "pdf",
    icon: "file-text",
    badgeClass: "bg-cat-pdf-bg text-cat-pdf-fg",
    label: { en: "PDF", id: "PDF" },
  },
  {
    id: "document",
    kind: "docx",
    icon: "file-type",
    badgeClass: "bg-cat-document-bg text-cat-document-fg",
    label: { en: "Document", id: "Dokumen" },
  },
  {
    id: "data",
    kind: "data",
    icon: "file-spreadsheet",
    badgeClass: "bg-cat-data-bg text-cat-data-fg",
    label: { en: "Data", id: "Tabel" },
  },
  {
    id: "audio",
    kind: "audio",
    icon: "music",
    badgeClass: "bg-cat-audio-bg text-cat-audio-fg",
    label: { en: "Audio", id: "Audio" },
  },
  {
    id: "video",
    kind: "video",
    icon: "film",
    badgeClass: "bg-cat-video-bg text-cat-video-fg",
    label: { en: "Video", id: "Video" },
  },
] as const;

export const TOOL_CATEGORY_MAP: Record<ToolCategoryId, ToolCategoryMeta> =
  Object.fromEntries(
    TOOL_CATEGORIES.map((category) => [category.id, category]),
  ) as Record<ToolCategoryId, ToolCategoryMeta>;

const TOOL_DEFINITIONS: readonly ConverterToolDefinition[] = [
  // 6 Core Category Tools
  {
    slug: "image-converter",
    category: "image",
    kind: "image",
    featured: "core",
    icon: "image",
    accept: FILE_ACCEPT.image,
    acceptedSummary: {
      en: "JPG, PNG, WebP, AVIF, HEIC, SVG, BMP, TIFF, GIF, ICO, JPEG XL",
      id: "JPG, PNG, WebP, AVIF, HEIC, SVG, BMP, TIFF, GIF, ICO, JPEG XL",
    },
    copy: {
      en: {
        title: "Image Converter",
        description:
          "Convert JPG, PNG, WebP, AVIF, HEIC, SVG, and more directly in your browser.",
        seoTitle: "Image Converter — Local Browser Tool | Kovert",
        seoDescription:
          "Convert JPG, PNG, WebP, AVIF, HEIC, SVG, TIFF, BMP, GIF, ICO, and JPEG XL images locally on your device.",
      },
      id: {
        title: "Konverter Gambar",
        description:
          "Konversi JPG, PNG, WebP, AVIF, HEIC, SVG, dan lainnya langsung di browser.",
        seoTitle: "Konverter Gambar — Alat Lokal Browser | Kovert",
        seoDescription:
          "Konversi gambar JPG, PNG, WebP, AVIF, HEIC, SVG, TIFF, BMP, GIF, ICO, dan JPEG XL secara lokal di perangkat Anda.",
      },
    },
  },
  {
    slug: "pdf-converter",
    category: "pdf",
    kind: "pdf",
    featured: "core",
    icon: "file-text",
    accept: FILE_ACCEPT.pdf,
    acceptedSummary: {
      en: "PDF documents → JPG, PNG, WebP, or TXT",
      id: "Dokumen PDF → JPG, PNG, WebP, atau TXT",
    },
    copy: {
      en: {
        title: "PDF Converter",
        description:
          "Export PDF pages to JPG, PNG, or WebP images, or extract selectable text.",
        seoTitle: "PDF Converter — Local Browser Tool | Kovert",
        seoDescription:
          "Export PDF pages to JPG, PNG, or WebP images or extract text locally in your browser without uploading files.",
      },
      id: {
        title: "Konverter PDF",
        description:
          "Ekspor halaman PDF ke gambar JPG, PNG, atau WebP, atau ambil teks dari PDF.",
        seoTitle: "Konverter PDF — Alat Lokal Browser | Kovert",
        seoDescription:
          "Ekspor halaman PDF ke gambar JPG, PNG, atau WebP atau ekstrak teks secara lokal di browser tanpa unggah file.",
      },
    },
  },
  {
    slug: "document-converter",
    category: "document",
    kind: "docx",
    featured: "core",
    icon: "file-type",
    accept: FILE_ACCEPT.docx,
    acceptedSummary: {
      en: "DOCX, Markdown, HTML, and TXT documents",
      id: "Dokumen DOCX, Markdown, HTML, dan TXT",
    },
    copy: {
      en: {
        title: "Document Converter",
        description:
          "Convert between DOCX, Markdown, HTML, and plain text documents locally.",
        seoTitle: "Document Converter — Local Browser Tool | Kovert",
        seoDescription:
          "Convert DOCX, Markdown, HTML, and TXT documents locally in your browser with no file uploads.",
      },
      id: {
        title: "Konverter Dokumen",
        description:
          "Ubah dokumen antara DOCX, Markdown, HTML, dan teks biasa secara lokal.",
        seoTitle: "Konverter Dokumen — Alat Lokal Browser | Kovert",
        seoDescription:
          "Konversi dokumen DOCX, Markdown, HTML, dan TXT secara lokal di browser tanpa mengunggah file.",
      },
    },
  },
  {
    slug: "data-converter",
    category: "data",
    kind: "data",
    featured: "core",
    icon: "file-spreadsheet",
    accept: FILE_ACCEPT.data,
    acceptedSummary: {
      en: "CSV, TSV, JSON, XLSX, XLS, ODS, and HTML tables",
      id: "CSV, TSV, JSON, XLSX, XLS, ODS, dan tabel HTML",
    },
    copy: {
      en: {
        title: "Spreadsheet & Data Converter",
        description:
          "Convert CSV, Excel (XLSX/XLS), ODS, JSON, TSV, and HTML tables.",
        seoTitle:
          "Spreadsheet & Data Converter — Local Browser Tool | Kovert",
        seoDescription:
          "Convert CSV, TSV, JSON, XLSX, XLS, ODS, and HTML tables locally in your browser.",
      },
      id: {
        title: "Konverter Tabel & Data",
        description:
          "Konversi CSV, Excel (XLSX/XLS), ODS, JSON, TSV, dan tabel HTML.",
        seoTitle:
          "Konverter Tabel & Data — Alat Lokal Browser | Kovert",
        seoDescription:
          "Konversi CSV, TSV, JSON, XLSX, XLS, ODS, dan tabel HTML secara lokal di browser.",
      },
    },
  },
  {
    slug: "audio-converter",
    category: "audio",
    kind: "audio",
    featured: "core",
    icon: "music",
    accept: FILE_ACCEPT.audio,
    acceptedSummary: {
      en: "MP3, WAV, M4A/AAC, OGG/Opus, FLAC, AIFF, WMA",
      id: "MP3, WAV, M4A/AAC, OGG/Opus, FLAC, AIFF, WMA",
    },
    copy: {
      en: {
        title: "Audio Converter",
        description:
          "Convert MP3, WAV, M4A, OGG, FLAC, AIFF, and WMA files on your device.",
        seoTitle: "Audio Converter — Local Browser Tool | Kovert",
        seoDescription:
          "Convert MP3, WAV, M4A, OGG, FLAC, AIFF, and WMA audio files locally in your browser.",
      },
      id: {
        title: "Konverter Audio",
        description:
          "Konversi file MP3, WAV, M4A, OGG, FLAC, AIFF, dan WMA di perangkat Anda.",
        seoTitle: "Konverter Audio — Alat Lokal Browser | Kovert",
        seoDescription:
          "Konversi file audio MP3, WAV, M4A, OGG, FLAC, AIFF, dan WMA secara lokal di browser.",
      },
    },
  },
  {
    slug: "video-converter",
    category: "video",
    kind: "video",
    featured: "core",
    icon: "film",
    accept: FILE_ACCEPT.video,
    acceptedSummary: {
      en: "MP4, MOV, WebM, MKV, AVI, M4V, 3GP, MPEG, TS",
      id: "MP4, MOV, WebM, MKV, AVI, M4V, 3GP, MPEG, TS",
    },
    copy: {
      en: {
        title: "Video Converter",
        description:
          "Convert short MP4, MOV, WebM, MKV, and AVI clips in a local worker.",
        seoTitle: "Video Converter — Local Browser Tool | Kovert",
        seoDescription:
          "Convert MP4, MOV, WebM, MKV, AVI, and other short video clips locally in your browser.",
      },
      id: {
        title: "Konverter Video",
        description:
          "Konversi klip singkat MP4, MOV, WebM, MKV, dan AVI secara lokal.",
        seoTitle: "Konverter Video — Alat Lokal Browser | Kovert",
        seoDescription:
          "Konversi klip video MP4, MOV, WebM, MKV, AVI, dan format lainnya secara lokal di browser.",
      },
    },
  },

  {
    slug: "merge-pdf", category: "pdf", kind: "pdf", featured: "shortcut", icon: "file-text",
    operation: "merge-pdf", operationConfig: { minFiles: 2, multiFile: true }, accept: FILE_ACCEPT.pdf,
    acceptedSummary: { en: "Merge multiple PDF files", id: "Gabungkan beberapa file PDF" },
    copy: {
      en: { title: "Merge PDF", description: "Combine PDF files in your chosen order.", seoTitle: "Merge PDF — Local Browser Tool | Kovert", seoDescription: "Combine PDF files locally in your browser." },
      id: { title: "Gabungkan PDF", description: "Gabungkan file PDF sesuai urutan pilihan Anda.", seoTitle: "Gabungkan PDF — Alat Lokal Browser | Kovert", seoDescription: "Gabungkan file PDF secara lokal di browser." },
    },
  },
  {
    slug: "split-pdf", category: "pdf", kind: "pdf", featured: "shortcut", icon: "file-text",
    operation: "split-pdf", operationConfig: { minFiles: 1 }, accept: FILE_ACCEPT.pdf,
    acceptedSummary: { en: "PDF files → page ranges", id: "File PDF → rentang halaman" },
    copy: {
      en: { title: "Split PDF", description: "Extract page ranges into separate PDF files.", seoTitle: "Split PDF — Local Browser Tool | Kovert", seoDescription: "Split PDF pages into separate files locally in your browser." },
      id: { title: "Pisahkan PDF", description: "Ekstrak rentang halaman menjadi file PDF terpisah.", seoTitle: "Pisahkan PDF — Alat Lokal Browser | Kovert", seoDescription: "Pisahkan halaman PDF secara lokal di browser." },
    },
  },
  {
    slug: "rotate-pdf", category: "pdf", kind: "pdf", featured: "shortcut", icon: "file-text",
    operation: "rotate-pdf", operationConfig: { minFiles: 1 }, accept: FILE_ACCEPT.pdf,
    acceptedSummary: { en: "PDF files → rotate pages", id: "File PDF → putar halaman" },
    copy: {
      en: { title: "Rotate PDF", description: "Rotate all pages or selected pages in a PDF.", seoTitle: "Rotate PDF — Local Browser Tool | Kovert", seoDescription: "Rotate PDF pages locally in your browser." },
      id: { title: "Putar PDF", description: "Putar semua atau halaman tertentu dalam PDF.", seoTitle: "Putar PDF — Alat Lokal Browser | Kovert", seoDescription: "Putar halaman PDF secara lokal di browser." },
    },
  },
  {
    slug: "compress-pdf", category: "pdf", kind: "pdf", featured: "shortcut", icon: "file-text",
    operation: "compress-pdf", accept: FILE_ACCEPT.pdf, processingMode: "server",
    acceptedSummary: { en: "PDF files up to 25 MB", id: "File PDF hingga 25 MB" },
    copy: {
      en: { title: "Compress PDF", description: "Reduce PDF file size with a quality preset.", seoTitle: "Compress PDF | Kovert", seoDescription: "Compress a PDF with screen, ebook, or printer quality." },
      id: { title: "Kompres PDF", description: "Kurangi ukuran file PDF dengan preset kualitas.", seoTitle: "Kompres PDF | Kovert", seoDescription: "Kompres PDF dengan kualitas layar, ebook, atau cetak." },
    },
  },
  {
    slug: "protect-pdf", category: "pdf", kind: "pdf", featured: "shortcut", icon: "file-text",
    operation: "protect-pdf", accept: FILE_ACCEPT.pdf, processingMode: "server",
    acceptedSummary: { en: "PDF files up to 25 MB", id: "File PDF hingga 25 MB" },
    copy: {
      en: { title: "Protect PDF", description: "Add an open password to a PDF document.", seoTitle: "Protect PDF | Kovert", seoDescription: "Protect a PDF with a password." },
      id: { title: "Lindungi PDF", description: "Tambahkan password untuk membuka dokumen PDF.", seoTitle: "Lindungi PDF | Kovert", seoDescription: "Lindungi PDF dengan password." },
    },
  },
  {
    slug: "docx-to-pdf", category: "document", kind: "docx", featured: "shortcut", icon: "file-type",
    operation: "docx-to-pdf", accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document", processingMode: "server",
    acceptedSummary: { en: "Word documents (.docx) up to 25 MB", id: "Dokumen Word (.docx) hingga 25 MB" },
    copy: {
      en: { title: "Word to PDF", description: "Convert a Word document to PDF on the server.", seoTitle: "Word to PDF | Kovert", seoDescription: "Convert DOCX documents to PDF with Kovert." },
      id: { title: "Word ke PDF", description: "Ubah dokumen Word menjadi PDF di server.", seoTitle: "Word ke PDF | Kovert", seoDescription: "Ubah dokumen DOCX menjadi PDF dengan Kovert." },
    },
  },
  {
    slug: "pptx-to-pdf", category: "document", kind: "docx", featured: "shortcut", icon: "file-type",
    operation: "pptx-to-pdf", accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation", processingMode: "server",
    acceptedSummary: { en: "PowerPoint presentations (.pptx) up to 25 MB", id: "Presentasi PowerPoint (.pptx) hingga 25 MB" },
    copy: {
      en: { title: "PowerPoint to PDF", description: "Convert PowerPoint slides to PDF on the server.", seoTitle: "PowerPoint to PDF | Kovert", seoDescription: "Convert PPTX presentations to PDF with Kovert." },
      id: { title: "PowerPoint ke PDF", description: "Ubah slide PowerPoint menjadi PDF di server.", seoTitle: "PowerPoint ke PDF | Kovert", seoDescription: "Ubah presentasi PPTX menjadi PDF dengan Kovert." },
    },
  },
  {
    slug: "xlsx-to-pdf", category: "document", kind: "docx", featured: "shortcut", icon: "file-spreadsheet",
    operation: "xlsx-to-pdf", accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", processingMode: "server",
    acceptedSummary: { en: "Excel workbooks (.xlsx) up to 25 MB", id: "Workbook Excel (.xlsx) hingga 25 MB" },
    copy: {
      en: { title: "Excel to PDF", description: "Convert an Excel workbook to PDF on the server.", seoTitle: "Excel to PDF | Kovert", seoDescription: "Convert XLSX workbooks to PDF with Kovert." },
      id: { title: "Excel ke PDF", description: "Ubah workbook Excel menjadi PDF di server.", seoTitle: "Excel ke PDF | Kovert", seoDescription: "Ubah workbook XLSX menjadi PDF dengan Kovert." },
    },
  },
  {
    slug: "mp4-to-mp3", category: "video", kind: "video", featured: "shortcut", icon: "film",
    operation: "extract-audio", processingMode: import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true" ? "server" : "local", accept: FILE_ACCEPT.video,
    acceptedSummary: import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true"
      ? { en: "Video files up to 100 MB → MP3 audio", id: "File video hingga 100 MB → audio MP3" }
      : { en: "Video files → MP3 audio", id: "File video → audio MP3" },
    copy: {
      en: { title: "MP4 to MP3", description: import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true" ? "Extract MP3 audio from a video on the server." : "Extract audio from a video as an MP3 file.", seoTitle: "MP4 to MP3 | Kovert", seoDescription: "Extract MP3 audio from a video with Kovert." },
      id: { title: "MP4 ke MP3", description: import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true" ? "Ekstrak audio MP3 dari video di server." : "Ekstrak audio dari video menjadi file MP3.", seoTitle: "MP4 ke MP3 | Kovert", seoDescription: "Ekstrak audio MP3 dari video dengan Kovert." },
    },
  },
  {
    slug: "video-to-gif", category: "video", kind: "video", featured: "shortcut", icon: "film",
    operation: "video-to-gif", processingMode: import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true" ? "server" : "local", accept: FILE_ACCEPT.video,
    acceptedSummary: import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true"
      ? { en: "Video clips up to 100 MB → GIF", id: "Klip video hingga 100 MB → GIF" }
      : { en: "Short video clips → GIF", id: "Klip video singkat → GIF" },
    copy: {
      en: { title: "Video to GIF", description: import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true" ? "Create a GIF from a video clip on the server." : "Create a compact GIF from a short video clip.", seoTitle: "Video to GIF | Kovert", seoDescription: "Convert a video clip to GIF with Kovert." },
      id: { title: "Video ke GIF", description: import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true" ? "Buat GIF dari klip video di server." : "Buat GIF ringkas dari klip video singkat.", seoTitle: "Video ke GIF | Kovert", seoDescription: "Konversi klip video menjadi GIF dengan Kovert." },
    },
  },
  ...(import.meta.env.VITE_MEDIA_FFMPEG_ENABLED === "true" ? [{
    slug: "compress-video", category: "video", kind: "video", featured: "shortcut", icon: "film",
    operation: "compress-video", processingMode: "server", accept: FILE_ACCEPT.video,
    acceptedSummary: { en: "Video files up to 100 MB", id: "File video hingga 100 MB" },
    copy: {
      en: { title: "Compress Video", description: "Reduce MP4 video size with bounded server processing.", seoTitle: "Compress Video | Kovert", seoDescription: "Compress video files with Kovert." },
      id: { title: "Kompres Video", description: "Kurangi ukuran video MP4 dengan pemrosesan server terbatas.", seoTitle: "Kompres Video | Kovert", seoDescription: "Kompres file video dengan Kovert." },
    },
  } satisfies ConverterToolDefinition] : []),
  // Popular Task Shortcuts
  {
    slug: "pdf-to-jpg",
    category: "pdf",
    kind: "pdf",
    featured: "shortcut",
    icon: "file-text",
    defaultTarget: "image/jpeg",
    accept: FILE_ACCEPT.pdf,
    acceptedSummary: {
      en: "PDF files → JPG images",
      id: "File PDF → Gambar JPG",
    },
    copy: {
      en: {
        title: "PDF to JPG",
        description: "Turn each page of a PDF document into a JPG image.",
        seoTitle: "PDF to JPG Converter — Free & Local | Kovert",
        seoDescription:
          "Convert PDF pages to JPG images locally in your browser. Fast, private, and no file uploads.",
      },
      id: {
        title: "PDF ke JPG",
        description: "Ubah setiap halaman dokumen PDF menjadi gambar JPG.",
        seoTitle: "Konverter PDF ke JPG — Gratis & Lokal | Kovert",
        seoDescription:
          "Ubah halaman PDF menjadi gambar JPG secara lokal di browser. Cepat, privat, tanpa unggah file.",
      },
    },
  },
  {
    slug: "pdf-to-png",
    category: "pdf",
    kind: "pdf",
    featured: "shortcut",
    icon: "file-text",
    defaultTarget: "image/png",
    accept: FILE_ACCEPT.pdf,
    acceptedSummary: {
      en: "PDF files → PNG images",
      id: "File PDF → Gambar PNG",
    },
    copy: {
      en: {
        title: "PDF to PNG",
        description: "Export crisp lossless PNG images from every PDF page.",
        seoTitle: "PDF to PNG Converter — Free & Local | Kovert",
        seoDescription:
          "Export PDF pages to lossless PNG images locally on your device with zero uploads.",
      },
      id: {
        title: "PDF ke PNG",
        description: "Ekspor gambar PNG tajam dari setiap halaman PDF.",
        seoTitle: "Konverter PDF ke PNG — Gratis & Lokal | Kovert",
        seoDescription:
          "Ekspor halaman PDF menjadi gambar PNG tajam secara lokal di perangkat Anda tanpa unggah.",
      },
    },
  },
  {
    slug: "heic-to-jpg",
    category: "image",
    kind: "image",
    featured: "shortcut",
    icon: "image",
    defaultTarget: "image/jpeg",
    accept: ".heic,.heif,image/heic,image/heif",
    acceptedSummary: {
      en: "HEIC / HEIF photos → JPG",
      id: "Foto HEIC / HEIF → JPG",
    },
    copy: {
      en: {
        title: "HEIC to JPG",
        description: "Convert iPhone HEIC and HEIF photos to standard JPG.",
        seoTitle: "HEIC to JPG Converter — Free & Local | Kovert",
        seoDescription:
          "Convert HEIC and HEIF photos to JPG locally in your browser without sending photos to a server.",
      },
      id: {
        title: "HEIC ke JPG",
        description: "Ubah foto HEIC dan HEIF dari iPhone menjadi JPG standar.",
        seoTitle: "Konverter HEIC ke JPG — Gratis & Lokal | Kovert",
        seoDescription:
          "Ubah foto HEIC dan HEIF menjadi JPG secara lokal di browser tanpa mengirim foto ke server.",
      },
    },
  },
  {
    slug: "png-to-webp",
    category: "image",
    kind: "image",
    featured: "shortcut",
    icon: "image",
    defaultTarget: "image/webp",
    accept: ".png,image/png",
    acceptedSummary: {
      en: "PNG images → WebP",
      id: "Gambar PNG → WebP",
    },
    copy: {
      en: {
        title: "PNG to WebP",
        description:
          "Shrink PNG images into modern WebP files while keeping transparency.",
        seoTitle: "PNG to WebP Converter — Free & Local | Kovert",
        seoDescription:
          "Convert PNG images to lightweight WebP files locally in your browser with transparency preserved.",
      },
      id: {
        title: "PNG ke WebP",
        description:
          "Perkecil gambar PNG menjadi WebP modern dengan transparansi tetap terjaga.",
        seoTitle: "Konverter PNG ke WebP — Gratis & Lokal | Kovert",
        seoDescription:
          "Konversi gambar PNG ke WebP yang lebih ringan secara lokal di browser.",
      },
    },
  },
  {
    slug: "jpg-to-png",
    category: "image",
    kind: "image",
    featured: "shortcut",
    icon: "image",
    defaultTarget: "image/png",
    accept: ".jpg,.jpeg,image/jpeg",
    acceptedSummary: {
      en: "JPG / JPEG images → PNG",
      id: "Gambar JPG / JPEG → PNG",
    },
    copy: {
      en: {
        title: "JPG to PNG",
        description: "Convert JPEG photos to lossless PNG files in seconds.",
        seoTitle: "JPG to PNG Converter — Free & Local | Kovert",
        seoDescription:
          "Convert JPG and JPEG images to PNG format locally in your browser.",
      },
      id: {
        title: "JPG ke PNG",
        description: "Konversi foto JPEG ke format PNG secara instan.",
        seoTitle: "Konverter JPG ke PNG — Gratis & Lokal | Kovert",
        seoDescription:
          "Konversi gambar JPG dan JPEG ke format PNG secara lokal di browser.",
      },
    },
  },
  {
    slug: "image-to-pdf",
    category: "image",
    kind: "image",
    featured: "shortcut",
    icon: "image",
    defaultTarget: "application/pdf",
    accept: FILE_ACCEPT.image,
    acceptedSummary: {
      en: "JPG, PNG, WebP, HEIC → PDF",
      id: "JPG, PNG, WebP, HEIC → PDF",
    },
    copy: {
      en: {
        title: "Image to PDF",
        description: "Wrap JPG, PNG, WebP, or HEIC images into PDF files.",
        seoTitle: "Image to PDF Converter — Free & Local | Kovert",
        seoDescription:
          "Convert JPG, PNG, WebP, and HEIC images into PDF documents locally on your device.",
      },
      id: {
        title: "Gambar ke PDF",
        description: "Ubah gambar JPG, PNG, WebP, atau HEIC menjadi file PDF.",
        seoTitle: "Konverter Gambar ke PDF — Gratis & Lokal | Kovert",
        seoDescription:
          "Konversi gambar JPG, PNG, WebP, dan HEIC menjadi dokumen PDF secara lokal di perangkat Anda.",
      },
    },
  },
  {
    slug: "docx-to-markdown",
    category: "document",
    kind: "docx",
    featured: "shortcut",
    icon: "file-type",
    defaultTarget: "text/markdown",
    accept:
      ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    acceptedSummary: {
      en: "Word (.docx) → Markdown (.md)",
      id: "Word (.docx) → Markdown (.md)",
    },
    copy: {
      en: {
        title: "DOCX to Markdown",
        description:
          "Convert Word documents into clean Markdown text for docs and repos.",
        seoTitle: "DOCX to Markdown Converter — Free & Local | Kovert",
        seoDescription:
          "Convert Microsoft Word DOCX documents into clean Markdown (.md) locally in your browser.",
      },
      id: {
        title: "DOCX ke Markdown",
        description:
          "Ubah dokumen Word menjadi teks Markdown bersih untuk dokumentasi.",
        seoTitle: "Konverter DOCX ke Markdown — Gratis & Lokal | Kovert",
        seoDescription:
          "Ubah dokumen Word DOCX menjadi Markdown (.md) secara lokal di browser.",
      },
    },
  },
  {
    slug: "markdown-to-docx",
    category: "document",
    kind: "docx",
    featured: "shortcut",
    icon: "file-type",
    defaultTarget: DOCX_FORMAT,
    accept: ".md,.markdown,text/markdown",
    acceptedSummary: {
      en: "Markdown (.md) → Word (.docx)",
      id: "Markdown (.md) → Word (.docx)",
    },
    copy: {
      en: {
        title: "Markdown to DOCX",
        description: "Turn Markdown notes into editable Word (.docx) files.",
        seoTitle: "Markdown to DOCX Converter — Free & Local | Kovert",
        seoDescription:
          "Convert Markdown (.md) files into Microsoft Word DOCX documents locally in your browser.",
      },
      id: {
        title: "Markdown ke DOCX",
        description: "Ubah catatan Markdown menjadi file Word (.docx).",
        seoTitle: "Konverter Markdown ke DOCX — Gratis & Lokal | Kovert",
        seoDescription:
          "Konversi file Markdown (.md) menjadi dokumen Word DOCX secara lokal di browser.",
      },
    },
  },
  {
    slug: "csv-to-xlsx",
    category: "data",
    kind: "data",
    featured: "shortcut",
    icon: "file-spreadsheet",
    defaultTarget: XLSX_FORMAT,
    accept: ".csv,text/csv",
    acceptedSummary: {
      en: "CSV tables → Excel (.xlsx)",
      id: "Tabel CSV → Excel (.xlsx)",
    },
    copy: {
      en: {
        title: "CSV to XLSX",
        description: "Convert CSV files into formatted Excel (.xlsx) workbooks.",
        seoTitle: "CSV to XLSX Converter — Free & Local | Kovert",
        seoDescription:
          "Convert CSV files to Excel XLSX spreadsheets locally in your browser without uploading data.",
      },
      id: {
        title: "CSV ke XLSX",
        description: "Ubah file CSV menjadi workbook Excel (.xlsx).",
        seoTitle: "Konverter CSV ke XLSX — Gratis & Lokal | Kovert",
        seoDescription:
          "Konversi file CSV menjadi spreadsheet Excel XLSX secara lokal di browser tanpa unggah data.",
      },
    },
  },
  {
    slug: "xlsx-to-csv",
    category: "data",
    kind: "data",
    featured: "shortcut",
    icon: "file-spreadsheet",
    defaultTarget: "text/csv",
    accept:
      ".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel",
    acceptedSummary: {
      en: "Excel (.xlsx / .xls) → CSV",
      id: "Excel (.xlsx / .xls) → CSV",
    },
    copy: {
      en: {
        title: "XLSX to CSV",
        description: "Export any worksheet from an Excel file to plain CSV.",
        seoTitle: "XLSX to CSV Converter — Free & Local | Kovert",
        seoDescription:
          "Export Excel XLSX and XLS spreadsheets to CSV locally in your browser.",
      },
      id: {
        title: "XLSX ke CSV",
        description: "Ekspor sheet dari file Excel menjadi file CSV.",
        seoTitle: "Konverter XLSX ke CSV — Gratis & Lokal | Kovert",
        seoDescription:
          "Ekspor spreadsheet Excel XLSX dan XLS ke CSV secara lokal di browser.",
      },
    },
  },
  {
    slug: "wav-to-mp3",
    category: "audio",
    kind: "audio",
    featured: "shortcut",
    icon: "music",
    defaultTarget: "audio/mpeg",
    accept: ".wav,audio/wav,audio/x-wav",
    acceptedSummary: {
      en: "WAV audio → MP3",
      id: "Audio WAV → MP3",
    },
    copy: {
      en: {
        title: "WAV to MP3",
        description:
          "Compress large WAV recordings into portable MP3 audio files.",
        seoTitle: "WAV to MP3 Converter — Free & Local | Kovert",
        seoDescription:
          "Convert WAV audio files to smaller MP3 files locally in your browser.",
      },
      id: {
        title: "WAV ke MP3",
        description:
          "Kompres rekaman WAV berukuran besar menjadi file audio MP3.",
        seoTitle: "Konverter WAV ke MP3 — Gratis & Lokal | Kovert",
        seoDescription:
          "Konversi file audio WAV menjadi MP3 yang lebih ringkas secara lokal di browser.",
      },
    },
  },
  {
    slug: "mov-to-mp4",
    category: "video",
    kind: "video",
    featured: "shortcut",
    icon: "film",
    defaultTarget: "video/mp4",
    accept: ".mov,video/quicktime",
    acceptedSummary: {
      en: "MOV / QuickTime clips → MP4",
      id: "Klip MOV / QuickTime → MP4",
    },
    copy: {
      en: {
        title: "MOV to MP4",
        description:
          "Convert QuickTime MOV clips into widely compatible MP4 videos.",
        seoTitle: "MOV to MP4 Converter — Free & Local | Kovert",
        seoDescription:
          "Convert QuickTime MOV video clips to MP4 locally in your browser.",
      },
      id: {
        title: "MOV ke MP4",
        description:
          "Konversi klip QuickTime MOV menjadi video MP4 yang kompatibel di semua perangkat.",
        seoTitle: "Konverter MOV ke MP4 — Gratis & Lokal | Kovert",
        seoDescription:
          "Konversi klip video QuickTime MOV ke MP4 secara lokal di browser.",
      },
    },
  },
] as const;

export const CONVERTER_TOOLS: readonly ConverterTool[] =
  TOOL_DEFINITIONS.map(defineTool);

export const CORE_TOOLS = CONVERTER_TOOLS.filter(
  (tool) => tool.featured === "core",
);

export const SHORTCUT_TOOLS = CONVERTER_TOOLS.filter(
  (tool) => tool.featured === "shortcut",
);

export const TOOL_SLUGS = CONVERTER_TOOLS.map((tool) => tool.slug);

export function getToolBySlug(slug: string): ConverterTool | undefined {
  return CONVERTER_TOOLS.find((tool) => tool.slug === slug);
}

export function getToolsByCategory(
  category: ToolCategoryId | "all",
): readonly ConverterTool[] {
  if (category === "all") return CONVERTER_TOOLS;
  return CONVERTER_TOOLS.filter((tool) => tool.category === category);
}
