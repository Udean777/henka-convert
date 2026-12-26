import type { Language } from "$lib/i18n/messages";

export type MarketingCard = {
  eyebrow: string;
  title: string;
  description: string;
  icon?: FormatIconKind;
};

export type FormatIconKind =
  "image" | "document" | "table" | "media" | "pdf" | "audio" | "video";

export type MarketingQuestion = {
  title: string;
  answer: string;
};

export const siteChrome = {
  en: {
    navigation: "Main navigation",
    home: "Home",
    allTools: "All Tools",
    convert: "Convert",
    formats: "Formats",
    howItWorks: "How it works",
    help: "Help",
    privacy: "Privacy",
    about: "About",
  },
  id: {
    navigation: "Navigasi utama",
    home: "Beranda",
    allTools: "Semua Alat",
    convert: "Konversi",
    formats: "Format",
    howItWorks: "Cara kerja",
    help: "Bantuan",
    privacy: "Privasi",
    about: "Tentang",
  },
} satisfies Record<Language, Record<string, string>>;

export const marketingCopy = {
  en: {
    home: {
      metaTitle: "Kovert | Local Browser File Converter",
      metaDescription:
        "Convert images, documents, tables, audio, and video in your browser. Your files stay on your device.",
      eyebrow: "Browser file converter",
      title: "Convert files in your browser.",
      description:
        "Convert images, PDFs, documents, tables, audio, and video on your device.",
      primaryAction: "Open converter",
      secondaryAction: "See supported formats",
      workbenchLabel: "Workspace",
      workbenchTitle: "One workspace for everyday formats.",
      workbenchDescription:
        "Images, PDFs, documents, spreadsheets, audio, and video in one place. No account required.",
      categories: [
        {
          eyebrow: "01 / IMAGE",
          title: "Images",
          description:
            "Resize by format, keep transparency where supported, or make a PDF from an image.",
        },
        {
          eyebrow: "02 / DOCUMENT",
          title: "Documents & PDF",
          description:
            "Move between common text formats or extract selectable text from a PDF.",
        },
        {
          eyebrow: "03 / TABLE",
          title: "Tables",
          description:
            "Convert CSV, JSON, Excel, OpenDocument, and HTML tables.",
        },
        {
          eyebrow: "04 / MEDIA",
          title: "Audio & video",
          description:
            "Convert common media formats with a local browser worker.",
        },
      ] satisfies MarketingCard[],
      stepsLabel: "Three steps, then done",
      stepsTitle: "A short route from source to result.",
      steps: [
        {
          eyebrow: "01",
          title: "Choose a tool",
          description:
            "Pick the file type that matches what you want to convert.",
        },
        {
          eyebrow: "02",
          title: "Set the result",
          description:
            "Add files and choose the output format and available options.",
        },
        {
          eyebrow: "03",
          title: "Save it locally",
          description:
            "Convert in your browser, then download the finished file.",
        },
      ] satisfies MarketingCard[],
      privacyLabel: "File privacy",
      privacyTitle: "Local processing by default.",
      privacyDescription:
        "Most tools run in your browser. Office-to-PDF and server media tools clearly show when a file is uploaded and delete files automatically.",
      privacyAction: "Read how file privacy works",
      faqLabel: "FAQ",
      faqTitle: "Common questions",
      faqLink: "Browse help and answers",
      footerNote: "Local-first file conversion in your browser.",
    },
    formats: {
      metaTitle: "Supported formats | Kovert",
      metaDescription:
        "See which image, PDF, document, spreadsheet, audio, and video formats Kovert can process.",
      eyebrow: "Supported formats",
      title: "Supported input and output formats",
      description:
        "Supported formats and limits for each tool.",
      groups: [
        {
          eyebrow: "01 / IMAGE",
          icon: "image",
          title: "Images",
          description:
            "Common raster, vector, and camera image formats. GIF input and multi-page TIFF input use only the first frame or page.",
          input:
            "JPG, JPEG, PNG, WebP, AVIF, SVG, BMP, TIFF, GIF, ICO, JPEG XL, HEIC, HEIF",
          output:
            "JPEG, PNG, WebP, AVIF, BMP, TIFF, GIF, ICO, JPEG XL, HEIC, SVG, PDF",
        },
        {
          eyebrow: "02 / PAGE",
          icon: "pdf",
          title: "PDF",
          description:
            "Merge, split, or rotate PDFs, export pages as images, or extract selectable text. Scanned pages need OCR, which is not included.",
          input:
            "PDF (merge, split, rotate, page export, or text extraction); image-to-PDF is in Images",
          output:
            "PDF, ZIP (multiple split files), PNG, JPEG, WebP, AVIF, HEIC, BMP, TIFF, GIF, ICO, JPEG XL, selectable text",
        },
        {
          eyebrow: "03 / DOCUMENT",
          icon: "document",
          title: "Documents",
          description:
            "DOCX conversion keeps basic text and headings. Complex layout, styles, and embedded media can change.",
          input: "DOCX, HTML, TXT, Markdown; DOCX/PPTX/XLSX → PDF via server",
          output: "DOCX, HTML, TXT, Markdown, PDF",
        },
        {
          eyebrow: "04 / TABLE",
          icon: "table",
          title: "Tables & spreadsheets",
          description:
            "Spreadsheet conversion uses one selected sheet and keeps visible values, not formulas or styling. JSON input must be a flat list of objects.",
          input: "CSV, TSV, JSON, XLSX, XLS, ODS, HTML tables",
          output: "CSV, TSV, JSON, XLSX, XLS, ODS, HTML tables",
        },
        {
          eyebrow: "05 / AUDIO",
          icon: "audio",
          title: "Audio",
          description:
            "Files up to 20 MB and 10 minutes. Your browser downloads the media engine before the first audio or video conversion.",
          input: "MP3, WAV, M4A, AAC, OGG, Opus, FLAC, AIFF, WMA",
          output: "MP3, WAV, M4A, OGG, FLAC, AIFF, WMA",
        },
        {
          eyebrow: "06 / VIDEO",
          icon: "video",
          title: "Video",
          description:
            "Convert clips up to 20 MB and 60 seconds, including video to MP3 or GIF. Large videos are resized automatically to fit device limits.",
          input: "MP4, MOV, WebM, MKV, AVI, M4V, 3GP, MPEG, TS",
          output: "MP4, MOV, WebM, MKV, AVI, M4V, 3GP, MPEG, TS, MP3, GIF",
        },
      ],
      action: "Open converter",
    },
    help: {
      metaTitle: "Help & common questions | Kovert",
      metaDescription:
        "Answers about local file conversion, supported formats, file limits, and common issues.",
      eyebrow: "Help",
      title: "Common questions",
      description:
        "How Kovert handles files, limits, and conversion errors.",
      questions: [
        {
          title: "Are my files uploaded?",
          answer:
            "Most tools process files in your browser. Word, PowerPoint, and Excel to PDF use the server when enabled, and the tool says so before upload. Server inputs are deleted after processing and download access expires after 15 minutes.",
        },
        {
          title: "Which formats can I convert?",
          answer:
            "Kovert has tools for images, PDFs, documents, tables, audio, and video. The Formats page lists the input and output formats for each tool, including known limitations.",
        },
        {
          title: "Why did the conversion fail?",
          answer:
            "The file may be damaged, unsupported, or too large for the available device memory. Check the message beside the file, try a supported format, or use a smaller file.",
        },
        {
          title: "Why does the first audio or video conversion take longer?",
          answer:
            "Your browser downloads the FFmpeg-based media engine the first time. The download is about 31 MB and later conversions can reuse the cached asset, depending on browser storage.",
        },
        {
          title: "Does a PDF scan become editable text?",
          answer:
            "Only if the PDF already contains selectable text. Scanned pages need OCR, which Kovert does not currently provide.",
        },
        {
          title: "Will spreadsheets keep formulas and formatting?",
          answer:
            "No. Table conversion preserves visible cell values and leading zeros, but not formulas, macros, or styling. It processes one selected worksheet at a time.",
        },
        {
          title: "What should I try if the page is stuck?",
          answer:
            "Wait for any active conversion to finish, then refresh the page and add the file again. For audio or video, avoid closing the tab while a conversion is running.",
        },
      ] satisfies MarketingQuestion[],
      contactLabel: "Still failing?",
      contactTitle: "Test with a smaller file",
      contactDescription:
        "A smaller file helps isolate format or memory issues.",
    },
    privacy: {
      metaTitle: "Privacy | Kovert",
      metaDescription:
        "How Kovert processes browser-local and server-based files and what preferences it saves on your device.",
      eyebrow: "Privacy",
      title: "Where your files are processed",
      description:
        "Most Kovert tools process files on your device. Server-based tools disclose uploads before you start.",
      points: [
        {
          eyebrow: "01 / FILES",
          title: "Most conversion is local",
          description:
            "Image, local PDF, media, and table tools process selected files in browser code and workers on your device. They do not upload file contents to a conversion server.",
        },
        {
          eyebrow: "02 / PREFERENCES",
          title: "Only interface choices are saved",
          description:
            "Kovert stores your language and theme preferences in your browser's local storage. Those preferences are not file contents.",
        },
        {
          eyebrow: "03 / SERVER TOOLS",
          title: "Office-to-PDF uses server processing",
          description:
            "DOCX, PPTX, and XLSX files are uploaded to private temporary storage and processed on Cloud Run when these tools are enabled. Inputs are deleted after processing; output access expires after 15 minutes and cleanup runs automatically.",
        },
        {
          eyebrow: "04 / YOUR CONTROL",
          title: "You choose the file and the download",
          description:
            "The page keeps file data in memory while you work. Remove files or close the page when finished; downloaded results are saved by your browser.",
        },
      ] satisfies MarketingCard[],
      noteTitle: "About this summary",
      noteDescription:
        "Server tools appear only when enabled. This page summarizes how Kovert handles files and is not legal advice.",
    },
    howItWorks: {
      metaTitle: "How file conversion works | Kovert",
      metaDescription:
        "See the steps behind a Kovert conversion and what happens to your files in the browser.",
      eyebrow: "How it works",
      title: "How conversion works",
      description:
        "Pick a tool, add your files, choose an output format, and download.",
      steps: [
        {
          eyebrow: "01 / CHOOSE",
          title: "Pick a converter",
          description:
            "Select images, PDF, documents, tables, audio, or video to see the formats that fit that kind of file.",
        },
        {
          eyebrow: "02 / PREPARE",
          title: "Add files and options",
          description:
            "Choose files from your device, select an output format, and set any available options such as image quality or worksheet.",
        },
        {
          eyebrow: "03 / CONVERT",
          title: "Convert in the right place",
          description:
            "Most tools run on your device. Office-to-PDF tools use the server when enabled and show that before upload.",
        },
        {
          eyebrow: "04 / SAVE",
          title: "Download the result",
          description:
            "Save individual results or download multiple finished files together as a ZIP archive.",
        },
      ] satisfies MarketingCard[],
      localTitle: "What happens to the file?",
      localDescription:
        "Local tools process files in your browser. Office-to-PDF tools use server processing when enabled; those pages disclose the upload and automatic cleanup before you start.",
      privacyAction: "Read the privacy notes",
      convertAction: "Start a conversion",
    },
    about: {
      metaTitle: "About Kovert",
      metaDescription:
        "Meet Kovert, a browser-based file converter built around local processing.",
      eyebrow: "About",
      title: "Simple file tools in your browser",
      description:
        "Kovert converts everyday files in your browser, keeping most processing on your device.",
      principles: [
        {
          eyebrow: "01 / PRACTICAL",
          title: "Clear workflow",
          description:
            "Choose a tool, add files, set the output, and download.",
        },
        {
          eyebrow: "02 / LOCAL",
          title: "Local processing by default",
          description:
            "Most conversions run on your device without uploading files.",
        },
        {
          eyebrow: "03 / TRANSPARENT",
          title: "Clear limits",
          description:
            "Format notes and file limits are shown directly on each tool.",
        },
      ] satisfies MarketingCard[],
      action: "Open converter",
    },
  },
  id: {
    home: {
      metaTitle: "Kovert | Konverter File Lokal di Browser",
      metaDescription:
        "Ubah gambar, dokumen, tabel, audio, dan video di browser. File tetap di perangkat Anda.",
      eyebrow: "Konverter file di browser",
      title: "Konversi file langsung di browser.",
      description:
        "Konversi gambar, PDF, dokumen, tabel, audio, dan video di perangkat Anda.",
      primaryAction: "Buka konverter",
      secondaryAction: "Lihat format yang didukung",
      workbenchLabel: "Ruang kerja",
      workbenchTitle: "Satu tempat untuk kebutuhan format harian.",
      workbenchDescription:
        "Gambar, PDF, dokumen, spreadsheet, audio, dan video dalam satu tempat. Tanpa akun.",
      categories: [
        {
          eyebrow: "01 / GAMBAR",
          title: "Gambar",
          description:
            "Ubah format, pertahankan transparansi jika didukung, atau buat PDF dari gambar.",
        },
        {
          eyebrow: "02 / DOKUMEN",
          title: "Dokumen & PDF",
          description:
            "Pindah antarformat teks umum atau ambil teks yang dapat dipilih dari PDF.",
        },
        {
          eyebrow: "03 / TABEL",
          title: "Tabel",
          description:
            "Konversi CSV, JSON, Excel, OpenDocument, dan tabel HTML.",
        },
        {
          eyebrow: "04 / MEDIA",
          title: "Audio & video",
          description:
            "Konversi format media umum dengan worker lokal di browser.",
        },
      ] satisfies MarketingCard[],
      stepsLabel: "Tiga langkah, lalu selesai",
      stepsTitle: "Jalur singkat dari file asal ke hasil.",
      steps: [
        {
          eyebrow: "01",
          title: "Pilih alat",
          description: "Pilih jenis file yang ingin Anda konversi.",
        },
        {
          eyebrow: "02",
          title: "Atur hasil",
          description:
            "Tambahkan file, lalu pilih format tujuan dan opsi yang tersedia.",
        },
        {
          eyebrow: "03",
          title: "Simpan di perangkat",
          description: "Konversi berjalan di browser, lalu unduh hasilnya.",
        },
      ] satisfies MarketingCard[],
      privacyLabel: "Privasi file",
      privacyTitle: "Pemrosesan lokal secara bawaan.",
      privacyDescription:
        "Sebagian besar alat berjalan di browser. Alat Office ke PDF dan media server memberi tahu sebelum file diunggah dan menghapusnya otomatis.",
      privacyAction: "Baca cara kerja privasi file",
      faqLabel: "FAQ",
      faqTitle: "Pertanyaan umum",
      faqLink: "Lihat bantuan dan jawaban",
      footerNote: "Konversi file lokal di browser.",
    },
    formats: {
      metaTitle: "Format yang didukung | Kovert",
      metaDescription:
        "Lihat format gambar, PDF, dokumen, spreadsheet, audio, dan video yang dapat diproses Kovert.",
      eyebrow: "Format yang didukung",
      title: "Format masuk dan keluar yang didukung",
      description:
        "Format dan batasan untuk setiap alat.",
      groups: [
        {
          eyebrow: "01 / GAMBAR",
          icon: "image",
          title: "Gambar",
          description:
            "Format gambar raster, vektor, dan kamera yang umum. GIF dan TIFF multi-halaman hanya memakai frame atau halaman pertama.",
          input:
            "JPG, JPEG, PNG, WebP, AVIF, SVG, BMP, TIFF, GIF, ICO, JPEG XL, HEIC, HEIF",
          output:
            "JPEG, PNG, WebP, AVIF, BMP, TIFF, GIF, ICO, JPEG XL, HEIC, SVG, PDF",
        },
        {
          eyebrow: "02 / HALAMAN",
          icon: "pdf",
          title: "PDF",
          description:
            "Gabungkan, pisahkan, atau putar PDF, ekspor halaman sebagai gambar, atau ambil teks yang dapat dipilih. Halaman hasil pindai memerlukan OCR yang belum tersedia.",
          input:
            "PDF (gabung, pisah, putar, ekspor halaman, atau ambil teks); gambar ke PDF ada di menu Gambar",
          output:
            "PDF, ZIP (beberapa file hasil pisah), PNG, JPEG, WebP, AVIF, HEIC, BMP, TIFF, GIF, ICO, JPEG XL, teks yang dapat dipilih",
        },
        {
          eyebrow: "03 / DOKUMEN",
          icon: "document",
          title: "Dokumen",
          description:
            "Konversi DOCX mempertahankan teks dan judul dasar. Tata letak kompleks, gaya, dan media tersemat bisa berubah.",
          input: "DOCX, HTML, TXT, Markdown; DOCX/PPTX/XLSX → PDF melalui server",
          output: "DOCX, HTML, TXT, Markdown, PDF",
        },
        {
          eyebrow: "04 / TABEL",
          icon: "table",
          title: "Tabel & spreadsheet",
          description:
            "Konversi spreadsheet memakai satu sheet terpilih dan mempertahankan nilai yang terlihat, bukan rumus atau gaya. JSON harus berupa daftar objek datar.",
          input: "CSV, TSV, JSON, XLSX, XLS, ODS, tabel HTML",
          output: "CSV, TSV, JSON, XLSX, XLS, ODS, tabel HTML",
        },
        {
          eyebrow: "05 / AUDIO",
          icon: "audio",
          title: "Audio",
          description:
            "Ukuran file maksimal 20 MB dan durasi 10 menit. Browser mengunduh mesin media sebelum konversi audio atau video pertama.",
          input: "MP3, WAV, M4A, AAC, OGG, Opus, FLAC, AIFF, WMA",
          output: "MP3, WAV, M4A, OGG, FLAC, AIFF, WMA",
        },
        {
          eyebrow: "06 / VIDEO",
          icon: "video",
          title: "Video",
          description:
            "Konversi klip maksimal 20 MB dan 60 detik, termasuk video ke MP3 atau GIF. Video besar akan diperkecil otomatis agar sesuai batas perangkat.",
          input: "MP4, MOV, WebM, MKV, AVI, M4V, 3GP, MPEG, TS",
          output: "MP4, MOV, WebM, MKV, AVI, M4V, 3GP, MPEG, TS, MP3, GIF",
        },
      ],
      action: "Buka konverter",
    },
    help: {
      metaTitle: "Bantuan & pertanyaan umum | Kovert",
      metaDescription:
        "Jawaban tentang konversi file lokal, format yang didukung, batas file, dan kendala umum.",
      eyebrow: "Bantuan",
      title: "Pertanyaan umum",
      description:
        "Cara Kovert memproses file, batas ukuran, dan solusi saat gagal.",
      questions: [
        {
          title: "Apakah file saya diunggah?",
          answer:
            "Sebagian besar alat memproses file di browser. Word, PowerPoint, dan Excel ke PDF memakai server saat diaktifkan, dan halaman menjelaskannya sebelum unggah. Input server dihapus setelah diproses dan akses unduhan berakhir setelah 15 menit.",
        },
        {
          title: "Format apa yang bisa dikonversi?",
          answer:
            "Kovert memiliki alat untuk gambar, PDF, dokumen, tabel, audio, dan video. Halaman Format mencantumkan format masukan dan keluaran tiap alat, termasuk batasannya.",
        },
        {
          title: "Mengapa konversi gagal?",
          answer:
            "File mungkin rusak, tidak didukung, atau terlalu besar untuk memori perangkat. Periksa pesan di samping file, coba format yang didukung, atau gunakan file lebih kecil.",
        },
        {
          title: "Mengapa konversi audio/video pertama lebih lama?",
          answer:
            "Browser mengunduh mesin media berbasis FFmpeg saat pertama kali digunakan. Ukurannya sekitar 31 MB; konversi berikutnya bisa memakai aset yang tersimpan di cache browser.",
        },
        {
          title: "Apakah hasil pindai PDF menjadi teks yang bisa diedit?",
          answer:
            "Hanya jika PDF tersebut sudah memiliki teks yang bisa dipilih. Halaman hasil pindai membutuhkan OCR, yang saat ini belum tersedia di Kovert.",
        },
        {
          title: "Apakah rumus dan format spreadsheet tetap ada?",
          answer:
            "Tidak. Konversi tabel mempertahankan nilai sel yang terlihat dan nol di depan, tetapi tidak menyimpan rumus, makro, atau gaya. Satu sheet diproses setiap kali.",
        },
        {
          title: "Apa yang perlu dicoba saat halaman macet?",
          answer:
            "Tunggu konversi aktif selesai, lalu muat ulang halaman dan tambahkan file lagi. Untuk audio atau video, jangan tutup tab saat konversi berlangsung.",
        },
      ] satisfies MarketingQuestion[],
      contactLabel: "Masih gagal?",
      contactTitle: "Coba dengan file lebih kecil",
      contactDescription:
        "File kecil membantu memastikan apakah kendalanya ada pada format atau memori perangkat.",
    },
    privacy: {
      metaTitle: "Privasi | Kovert",
      metaDescription:
        "Cara Kovert memproses file secara lokal di browser atau di server, serta preferensi yang disimpan di perangkat Anda.",
      eyebrow: "Privasi",
      title: "Tempat file Anda diproses",
      description:
        "Sebagian besar alat Kovert memproses file di perangkat Anda. Alat server memberi tahu sebelum unggah dimulai.",
      points: [
        {
          eyebrow: "01 / FILE",
          title: "Sebagian besar konversi berjalan lokal",
          description:
            "Alat gambar, PDF lokal, media, dan tabel memproses file pilihan di browser dan worker pada perangkat Anda. Isi file tidak diunggah ke server konversi.",
        },
        {
          eyebrow: "02 / PREFERENSI",
          title: "Hanya pilihan antarmuka yang disimpan",
          description:
            "Kovert menyimpan bahasa dan tema di penyimpanan lokal browser. Preferensi tersebut bukan isi file.",
        },
        {
          eyebrow: "03 / ALAT SERVER",
          title: "Konversi Office ke PDF memakai server",
          description:
            "File DOCX, PPTX, dan XLSX diunggah ke penyimpanan sementara privat dan diproses di Cloud Run saat alat ini diaktifkan. Input dihapus setelah diproses; akses hasil berakhir setelah 15 menit dan pembersihan berjalan otomatis.",
        },
        {
          eyebrow: "04 / KENDALI ANDA",
          title: "Anda memilih file dan hasil unduhan",
          description:
            "Halaman menyimpan data file di memori selama Anda bekerja. Hapus file atau tutup halaman setelah selesai; hasil unduhan disimpan oleh browser.",
        },
      ] satisfies MarketingCard[],
      noteTitle: "Tentang ringkasan ini",
      noteDescription:
        "Alat server hanya tampil saat diaktifkan. Halaman ini merangkum cara Kovert memproses file dan bukan nasihat hukum.",
    },
    howItWorks: {
      metaTitle: "Cara kerja konversi file | Kovert",
      metaDescription:
        "Lihat langkah konversi Kovert dan cara file Anda diproses di browser.",
      eyebrow: "Cara kerja",
      title: "Cara kerja konversi",
      description:
        "Pilih alat, tambahkan file, tentukan format hasil, lalu unduh.",
      steps: [
        {
          eyebrow: "01 / PILIH",
          title: "Tentukan konverter",
          description:
            "Pilih gambar, PDF, dokumen, tabel, audio, atau video untuk melihat format yang sesuai.",
        },
        {
          eyebrow: "02 / SIAPKAN",
          title: "Tambahkan file dan opsi",
          description:
            "Pilih file dari perangkat, tentukan format keluaran, dan atur opsi yang tersedia seperti kualitas gambar atau sheet.",
        },
        {
          eyebrow: "03 / KONVERSI",
          title: "Konversi di tempat yang sesuai",
          description:
            "Sebagian besar alat bekerja di perangkat Anda. Alat Office ke PDF memakai server saat diaktifkan dan memberi tahu sebelum unggah.",
        },
        {
          eyebrow: "04 / SIMPAN",
          title: "Unduh hasilnya",
          description:
            "Simpan hasil satu per satu atau unduh beberapa file sekaligus dalam arsip ZIP.",
        },
      ] satisfies MarketingCard[],
      localTitle: "Apa yang terjadi pada file?",
      localDescription:
        "Alat lokal memproses file di browser. Alat Office ke PDF memakai server saat diaktifkan; halaman menjelaskan unggahan dan pembersihan otomatis sebelum Anda mulai.",
      privacyAction: "Baca catatan privasi",
      convertAction: "Mulai konversi",
    },
    about: {
      metaTitle: "Tentang Kovert",
      metaDescription:
        "Kenali Kovert, konverter file di browser dengan pemrosesan lokal.",
      eyebrow: "Tentang",
      title: "Alat konversi file langsung di browser",
      description:
        "Kovert mengonversi file sehari-hari di browser, dengan pemrosesan utama langsung di perangkat Anda.",
      principles: [
        {
          eyebrow: "01 / PRAKTIS",
          title: "Alur yang jelas",
          description:
            "Pilih alat, tambahkan file, tentukan hasil, lalu unduh.",
        },
        {
          eyebrow: "02 / LOKAL",
          title: "Pemrosesan lokal secara bawaan",
          description:
            "Sebagian besar konversi berjalan di perangkat Anda tanpa mengunggah file.",
        },
        {
          eyebrow: "03 / TRANSPARAN",
          title: "Batasan yang jelas",
          description:
            "Catatan format dan batas ukuran ditampilkan langsung di setiap alat.",
        },
      ] satisfies MarketingCard[],
      action: "Buka konverter",
    },
  },
} satisfies Record<Language, Record<string, unknown>>;
