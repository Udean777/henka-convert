export type Language = "en" | "id";

export const messages = {
  en: {
    languageLabel: "Language",
    themeLabel: "Theme",
    themeLight: "Light theme",
    themeDark: "Dark theme",
    themeSystem: "System theme",
    homeLabel: "Kovert home",
    lightTheme: "Switch to light theme",
    darkTheme: "Switch to dark theme",
    fileConverter: "File converter",
    conversionType: "Conversion type",
    workbenchLabel: "Local file workbench",
    sourceLabel: "Source",
    resultLabel: "New format",
    transformLabel: "Transform",
    privacy: "Files are processed on your device.",
    seoTitle: "Free Online File Converter | Kovert",
    seoDescription:
      "Convert images, PDFs, documents, spreadsheets, audio, and video in your browser. Your files stay on your device.",
    title: "Convert files",
    description: "Files are processed on your device.",
    status: "Choose files, pick an output format, then convert.",
    footer: "No account needed. Files stay on your device.",
    featureImage: "Images",
    featurePdf: "PDF",
    featureDocx: "Documents",
    featureVideo: "Video",
    featureAudio: "Audio",
    featureData: "Tables",
    dropFiles: "Choose files to convert",
    orDropFiles: "or drop files here",
    chooseFiles: "Choose files",
    supportedSummary: "Images, PDF, Documents, Tables, Audio, Video",
    imageTypes:
      "JPG, PNG, WebP, AVIF, SVG, BMP, TIFF, GIF, ICO, JPEG XL, HEIC, HEIF",
    tiffFirstPageNote: "Only the first page of a multi-page TIFF is converted.",
    pdfTypes: "PDF documents",
    docxTypes: "DOCX, HTML, TXT, or Markdown documents",
    videoTypes:
      "MP4, MOV, WebM, MKV, AVI, M4V, 3GP, MPEG, or TS video (up to 20 MB)",
    audioTypes: "MP3, WAV, M4A/AAC, OGG/Opus, FLAC, AIFF, or WMA audio",
    dataTypes: "CSV, TSV, JSON, XLSX, XLS, ODS, and HTML tables",
    convertTo: "Convert to",
    quality: "Image quality",
    transparencyNote:
      "JPEG, BMP, and GIF outputs use a white background for transparent areas.",
    docxNote:
      "Keeps basic text and headings; complex layouts may change. Scripts in HTML files are stripped.",
    documentWorkerUnsupported:
      "Document conversion couldn't start in this browser.",
    documentTooLarge: "Document files must be 20 MB or smaller.",
    documentOutputTooLarge:
      "This document is too large to convert on this device.",
    documentInputUnsupported:
      "Unsupported document. Use DOCX, HTML, TXT, or Markdown.",
    documentConversionFailed:
      "Couldn't convert this document. Check that it opens and try again.",
    pdfTextNote:
      "Works only on PDFs with selectable text. Scanned pages (OCR) aren't supported.",
    pdfNoSelectableText:
      "No selectable text found. Scanned PDFs aren't supported.",
    pdfPageImageUnavailable:
      "Couldn't render this PDF page. Try another format.",
    addFiles: "Add files",
    clear: "Clear all",
    convert: "Convert",
    download: "Download",
    downloadZip: "Download ZIP",
    downloadAll: "Download all (ZIP)",
    showFiles: "Show files",
    allTo: "Set all to",
    advancedSettings: "Advanced settings",
    treatAsDocument: "Document",
    treatAsTable: "Table",
    convertedFrom: "Converted from",
    convertedFiles: "Converted files",
    remove: "Remove",
    ready: "Ready",
    preparingEngine: "Preparing…",
    converting: "Converting…",
    complete: "Done",
    failed: "Failed",
    noFiles: "No files added yet.",
    invalidFiles:
      "Some files weren't added because their format isn't supported.",
    imageOutput:
      "JPEG, PNG, WebP, AVIF, HEIC, BMP, TIFF, GIF, ICO, JPEG XL, SVG, or PDF",
    imageInputUnsupported:
      "Couldn't open this image. It may be damaged or unsupported.",
    imageOutputUnsupported:
      "Couldn't save in this format. Try another.",
    imageWorkerUnsupported:
      "Image conversion couldn't start in this browser.",
    imageTooLarge:
      "Image is too large to convert on this device.",
    invalidSvg: "Invalid or unreadable SVG file.",
    svgUnsupported: "Couldn't open this SVG. Try another format.",
    svgDimensionsMissing:
      "SVG is missing its dimensions and can't be converted.",
    imageConversionFailed:
      "Couldn't convert this image. Try another format.",
    svgWidth: "Image width",
    svgWidthHint: "pixels. We'll adjust the height to match.",
    svgOutputNote:
      "The SVG will contain your image. It won't turn it into editable vector artwork.",
    imagePdfNote:
      "Creates a one-page PDF from this image. Transparent areas use a white background.",
    pdfOutput: "Each PDF page becomes a separate image file.",
    docxOutput: "DOCX, HTML, plain text, or Markdown",
    videoLimitsNote:
      "Max 20 MB and 60 seconds. Large videos are resized automatically. The first media conversion downloads the local engine (~31 MB).",
    videoInputUnsupported:
      "Couldn't open this video. It may be damaged or unsupported.",
    videoOutputUnsupported:
      "Couldn't save in this video format. Try another.",
    videoWorkerUnsupported:
      "Video conversion couldn't start in this browser.",
    videoTooLarge: "Video exceeds the 20 MB limit.",
    videoTooLong:
      "Video exceeds the 60-second limit.",
    videoOutputTooLarge:
      "Converted video is too large to save. Try a shorter clip.",
    videoDurationUnavailable:
      "Couldn't read video duration. Check that it plays and try again.",
    videoResolutionTooLarge:
      "Video resolution is too large for this device. Try a shorter or smaller clip.",
    videoConversionFailed:
      "Couldn't convert this video. Try another format.",
    audioLimitsNote:
      "Max 20 MB and 10 minutes. The first media conversion downloads the local engine (~31 MB).",
    audioWavNote:
      "WAV files are larger than the original. Choose MP3 for a smaller file.",
    audioInputUnsupported:
      "Couldn't open this audio file. It may be damaged or unsupported.",
    audioOutputUnsupported:
      "Couldn't save in this audio format. Try another.",
    audioWorkerUnsupported:
      "Audio conversion couldn't start in this browser.",
    audioTooLarge:
      "Audio file exceeds the 20 MB limit.",
    audioTooLong:
      "Audio exceeds the 10-minute limit.",
    audioDurationUnavailable:
      "Couldn't read audio duration. Check that it plays and try again.",
    audioOutputTooLarge:
      "Converted audio is too large to save. Try a shorter file or MP3.",
    audioConversionFailed:
      "Couldn't convert this audio. Try another format.",
    dataLimitsNote:
      "Max 20 MB and up to 1 million cells per sheet.",
    dataStructureNote:
      "Uses the first row as headers (CSV/TSV), a flat object array (JSON), or one selected sheet. Keeps visible values, not formulas or styling.",
    dataWorksheetNamesLoading: "Loading sheets…",
    dataSelectWorksheet: "Choose a sheet",
    dataWorkerUnsupported:
      "Table conversion couldn't start in this browser.",
    dataTooLarge: "File exceeds the 20 MB limit.",
    dataOutputTooLarge:
      "Converted file is too large to save. Try a smaller file.",
    dataInvalidInput:
      "Couldn't read this file as a table.",
    dataInvalidHeaders:
      "First-row column names must be unique and non-empty.",
    dataJsonStructureUnsupported:
      "JSON must be a flat list of objects. Nested data isn't supported.",
    dataSheetSelectionRequired: "Choose a sheet before converting.",
    dataSheetUnavailable:
      "Selected sheet wasn't found. Choose another and try again.",
    dataSheetTooLarge:
      "This sheet has too much data to convert.",
    dataConversionFailed:
      "Couldn't convert this table. Check the file and try again.",
    file: "file",
    files: "files",
    errorPrefix: "Conversion failed",
    directoryTitle: "Convert files in your browser",
    directorySubtitle:
      "Convert images, PDFs, documents, tables, audio, and video locally on your device.",
    filterAll: "All",
    coreConvertersHeading: "Converters by category",
    popularShortcutsHeading: "Popular shortcuts",
    backToAllTools: "All tools",
    selectFiles: "Select files",
    orDropAnywhere: "or drop files here",
    localBadge: "Processed on your device",
    optionsHeading: "Conversion options",
    addMoreFiles: "Add more files",
    conversionDoneTitle: "Your files are ready",
    conversionDoneSummary: "Ready to download.",
    convertMore: "Convert more files",
    someFilesFailed: "Some files couldn't be converted.",
    backToWorkspace: "Back to files",
    viewDownloads: "View downloads",
  },
  id: {
    languageLabel: "Pilih bahasa",
    themeLabel: "Tema",
    themeLight: "Tema terang",
    themeDark: "Tema gelap",
    themeSystem: "Ikuti sistem",
    homeLabel: "Beranda Kovert",
    lightTheme: "Ganti ke tema terang",
    darkTheme: "Ganti ke tema gelap",
    fileConverter: "Konverter file",
    conversionType: "Jenis konversi",
    workbenchLabel: "Meja kerja file lokal",
    sourceLabel: "Sumber",
    resultLabel: "Format baru",
    transformLabel: "Ubah",
    privacy: "File diproses di perangkat Anda.",
    seoTitle: "Konverter File Online Gratis | Kovert",
    seoDescription:
      "Ubah gambar, PDF, dokumen, spreadsheet, audio, dan video langsung di browser. File tetap di perangkat Anda.",
    title: "Konversi file",
    description: "File diproses di perangkat Anda.",
    status: "Pilih file, tentukan format hasil, lalu konversi.",
    footer: "Tanpa akun. File tetap di perangkat Anda.",
    featureImage: "Gambar",
    featurePdf: "PDF",
    featureDocx: "Dokumen",
    featureVideo: "Video",
    featureAudio: "Audio",
    featureData: "Tabel",
    dropFiles: "Pilih file untuk dikonversi",
    orDropFiles: "atau seret file ke sini",
    chooseFiles: "Pilih file",
    supportedSummary: "Gambar, PDF, Dokumen, Tabel, Audio, Video",
    imageTypes:
      "JPG, PNG, WebP, AVIF, SVG, BMP, TIFF, GIF, ICO, JPEG XL, HEIC, HEIF",
    tiffFirstPageNote:
      "Hanya halaman pertama dari TIFF multi-halaman yang dikonversi.",
    pdfTypes: "Dokumen PDF",
    docxTypes: "Dokumen DOCX, HTML, TXT, atau Markdown",
    videoTypes:
      "Video MP4, MOV, WebM, MKV, AVI, M4V, 3GP, MPEG, atau TS (maksimal 20 MB)",
    audioTypes: "Audio MP3, WAV, M4A/AAC, OGG/Opus, FLAC, AIFF, atau WMA",
    dataTypes: "Tabel CSV, TSV, JSON, XLSX, XLS, ODS, dan HTML",
    convertTo: "Ubah ke",
    quality: "Kualitas gambar",
    transparencyNote:
      "Hasil JPEG, BMP, dan GIF memakai latar putih untuk area transparan.",
    docxNote:
      "Mempertahankan teks dan judul dasar; tata letak kompleks bisa berubah. Skrip pada file HTML dihapus.",
    documentWorkerUnsupported:
      "Konversi dokumen tidak bisa dimulai di browser ini.",
    documentTooLarge: "Ukuran file dokumen maksimal 20 MB.",
    documentOutputTooLarge:
      "Dokumen ini terlalu besar untuk dikonversi di perangkat ini.",
    documentInputUnsupported:
      "Format tidak didukung. Gunakan DOCX, HTML, TXT, atau Markdown.",
    documentConversionFailed:
      "Dokumen ini tidak bisa dikonversi. Pastikan file bisa dibuka lalu coba lagi.",
    pdfTextNote:
      "Hanya untuk PDF dengan teks yang bisa dipilih. Halaman hasil pindai (OCR) belum didukung.",
    pdfNoSelectableText:
      "Tidak ada teks yang bisa dipilih. PDF hasil pindai belum didukung.",
    pdfPageImageUnavailable:
      "Halaman PDF ini tidak bisa dirender. Coba format lain.",
    addFiles: "Tambah file",
    clear: "Hapus semua",
    convert: "Konversi",
    download: "Unduh",
    downloadZip: "Unduh ZIP",
    downloadAll: "Unduh semua (ZIP)",
    showFiles: "Lihat file",
    allTo: "Ubah semua ke",
    advancedSettings: "Pengaturan lanjutan",
    treatAsDocument: "Dokumen",
    treatAsTable: "Tabel",
    convertedFrom: "Dikonversi dari",
    convertedFiles: "File hasil konversi",
    remove: "Hapus",
    ready: "Siap",
    preparingEngine: "Menyiapkan…",
    converting: "Mengonversi…",
    complete: "Selesai",
    failed: "Gagal",
    noFiles: "Belum ada file.",
    invalidFiles:
      "Beberapa file tidak ditambahkan karena formatnya belum didukung.",
    imageOutput:
      "JPEG, PNG, WebP, AVIF, HEIC, BMP, TIFF, GIF, ICO, JPEG XL, SVG, atau PDF",
    imageInputUnsupported:
      "Gambar ini tidak bisa dibuka. File mungkin rusak atau belum didukung.",
    imageOutputUnsupported:
      "Tidak bisa menyimpan dalam format ini. Coba format lain.",
    imageWorkerUnsupported:
      "Konversi gambar tidak bisa dimulai di browser ini.",
    imageTooLarge:
      "Gambar ini terlalu besar untuk dikonversi di perangkat ini.",
    invalidSvg: "File SVG tidak valid atau tidak dapat dibaca.",
    svgUnsupported: "SVG ini tidak bisa dibuka. Coba format lain.",
    svgDimensionsMissing:
      "Ukuran gambar SVG tidak terbaca sehingga tidak bisa dikonversi.",
    imageConversionFailed:
      "Gambar ini tidak bisa dikonversi. Coba format lain.",
    svgWidth: "Lebar gambar",
    svgWidthHint: "piksel. Tinggi akan disesuaikan dengan gambar.",
    svgOutputNote:
      "File SVG akan berisi gambar Anda. Gambar tidak akan berubah menjadi karya vektor yang bisa diedit.",
    imagePdfNote:
      "Membuat PDF satu halaman dari gambar ini. Area transparan akan memakai latar putih.",
    pdfOutput: "Setiap halaman PDF menjadi file gambar tersendiri.",
    docxOutput: "DOCX, HTML, teks biasa, atau Markdown",
    videoLimitsNote:
      "Maks. 20 MB dan 60 detik. Video besar diperkecil otomatis. Konversi media pertama mengunduh mesin lokal (~31 MB).",
    videoInputUnsupported:
      "Video ini tidak bisa dibuka. File mungkin rusak atau belum didukung.",
    videoOutputUnsupported:
      "Tidak bisa menyimpan dalam format video ini. Coba format lain.",
    videoWorkerUnsupported:
      "Konversi video tidak bisa dimulai di browser ini.",
    videoTooLarge:
      "Ukuran video melebihi batas 20 MB.",
    videoTooLong:
      "Durasi video melebihi batas 60 detik.",
    videoOutputTooLarge:
      "Ukuran video hasil terlalu besar. Coba klip yang lebih pendek.",
    videoDurationUnavailable:
      "Durasi video tidak bisa dibaca. Pastikan file bisa diputar lalu coba lagi.",
    videoResolutionTooLarge:
      "Resolusi video terlalu besar untuk perangkat ini. Coba klip yang lebih pendek atau kecil.",
    videoConversionFailed:
      "Video ini tidak bisa dikonversi. Coba format lain.",
    audioLimitsNote:
      "Maks. 20 MB dan 10 menit. Konversi media pertama mengunduh mesin lokal (~31 MB).",
    audioWavNote:
      "File WAV lebih besar dari file asal. Pilih MP3 untuk ukuran lebih kecil.",
    audioInputUnsupported:
      "Audio ini tidak bisa dibuka. File mungkin rusak atau belum didukung.",
    audioOutputUnsupported:
      "Tidak bisa menyimpan dalam format audio ini. Coba format lain.",
    audioWorkerUnsupported:
      "Konversi audio tidak bisa dimulai di browser ini.",
    audioTooLarge:
      "Ukuran audio melebihi batas 20 MB.",
    audioTooLong:
      "Durasi audio melebihi batas 10 menit.",
    audioDurationUnavailable:
      "Durasi audio tidak bisa dibaca. Pastikan file bisa diputar lalu coba lagi.",
    audioOutputTooLarge:
      "Ukuran audio hasil terlalu besar. Coba file lebih pendek atau pilih MP3.",
    audioConversionFailed:
      "Audio ini tidak bisa dikonversi. Coba format lain.",
    dataLimitsNote:
      "Maks. 20 MB dan hingga 1 juta sel per sheet.",
    dataStructureNote:
      "Memakai baris pertama sebagai header (CSV/TSV), array objek datar (JSON), atau satu sheet pilihan. Menyimpan nilai tampil tanpa rumus atau gaya.",
    dataWorksheetNamesLoading: "Memuat sheet…",
    dataSelectWorksheet: "Pilih sheet",
    dataWorkerUnsupported:
      "Konversi tabel tidak bisa dimulai di browser ini.",
    dataTooLarge: "Ukuran file melebihi batas 20 MB.",
    dataOutputTooLarge:
      "Ukuran hasil terlalu besar untuk disimpan. Coba file lebih kecil.",
    dataInvalidInput:
      "File ini tidak bisa dibaca sebagai tabel.",
    dataInvalidHeaders:
      "Nama kolom pada baris pertama harus unik dan tidak boleh kosong.",
    dataJsonStructureUnsupported:
      "JSON harus berupa daftar objek datar. Data bertingkat belum didukung.",
    dataSheetSelectionRequired: "Pilih sheet sebelum mengonversi.",
    dataSheetUnavailable:
      "Sheet yang dipilih tidak ditemukan. Pilih sheet lain.",
    dataSheetTooLarge:
      "Sheet ini berisi terlalu banyak data untuk dikonversi.",
    dataConversionFailed:
      "Tabel ini tidak bisa dikonversi. Periksa file lalu coba lagi.",
    file: "file",
    files: "file",
    errorPrefix: "Konversi gagal",
    directoryTitle: "Konversi file langsung di browser",
    directorySubtitle:
      "Konversi gambar, PDF, dokumen, tabel, audio, dan video secara lokal di perangkat Anda.",
    filterAll: "Semua",
    coreConvertersHeading: "Konverter per kategori",
    popularShortcutsHeading: "Pintasan populer",
    backToAllTools: "Semua alat",
    selectFiles: "Pilih file",
    orDropAnywhere: "atau seret file ke halaman ini",
    localBadge: "Diproses di perangkat Anda",
    optionsHeading: "Pengaturan konversi",
    addMoreFiles: "Tambah file",
    conversionDoneTitle: "File Anda sudah siap",
    conversionDoneSummary: "Siap diunduh.",
    convertMore: "Konversi file lain",
    someFilesFailed: "Beberapa file tidak berhasil dikonversi.",
    backToWorkspace: "Kembali ke daftar file",
    viewDownloads: "Lihat unduhan",
  },
} satisfies Record<Language, Record<string, string>>;
