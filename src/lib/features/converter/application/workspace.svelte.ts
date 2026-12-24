import type { DocumentFormat } from "../documents/types";
import {
  DOCX_FORMAT,
  DOCUMENT_FORMATS,
  DOCUMENT_FORMAT_OPTIONS,
  getDocumentFormatFromFilename,
} from "../documents/formats";
import type { ImageTargetFormat } from "../image/types";
import { IMAGE_OUTPUT_FORMATS } from "../image/formats";
import type { PdfFormat } from "../pdf/types";
import { PDF_IMAGE_FORMATS } from "../pdf/types";
import { PDF_OUTPUT_FORMATS } from "../pdf/formats";
import type { VideoFormat } from "../video/types";
import type { AudioFormat } from "../audio/types";
import {
  AUDIO_FORMATS,
  AUDIO_FORMAT_OPTIONS,
  getAudioFormatFromFilename,
} from "../audio/formats";
import {
  VIDEO_FORMATS,
  VIDEO_FORMAT_OPTIONS,
  getVideoFormatFromFilename,
} from "../video/formats";
import {
  DATA_FORMATS,
  DATA_FORMAT_OPTIONS,
  getDataFormatFromFilename,
  isWorkbookFormat,
} from "../data/formats";
import { XLSX_FORMAT, type DataFormat } from "../data/types";
import { inspectSpreadsheetInWorker } from "../data/worker-client";
import type { Language, messages } from "$lib/i18n/messages";
import {
  getConversionErrorMessage,
  runConversion,
  type ConversionTarget,
} from "./run-conversion";
import { detectFileKind, detectFileKinds } from "../shared/files";
import type {
  ConversionOutput,
  ConversionStage,
  ConverterKind,
  FileJob,
} from "../shared/types";

export type WorkspaceText = (typeof messages)[Language];

export interface FormatOption {
  value: string;
  label: string;
}

export type WorkspaceStage = "upload" | "workspace" | "complete";

interface WorkspaceState {
  quality: number;
  svgOutputWidth: number;
  jobs: FileJob[];
  invalidFiles: boolean;
  downloadError: string;
  isConverting: boolean;
  showingComplete: boolean;
}

const pdfFormats: PdfFormat[] = [...PDF_IMAGE_FORMATS, "text/plain"];

export function getFormatsForKind(kind: ConverterKind): FormatOption[] {
  switch (kind) {
    case "image":
      return IMAGE_OUTPUT_FORMATS;
    case "pdf":
      return PDF_OUTPUT_FORMATS;
    case "docx":
      return DOCUMENT_FORMAT_OPTIONS;
    case "video":
      return VIDEO_FORMAT_OPTIONS;
    case "audio":
      return AUDIO_FORMAT_OPTIONS;
    case "data":
      return DATA_FORMAT_OPTIONS;
  }
}

export interface WorkspacePreset {
  kind?: ConverterKind;
  defaultTarget?: string;
}

export function createConverterWorkspace(
  getText: () => WorkspaceText,
  getLanguage: () => Language,
  getPreset?: () => WorkspacePreset | undefined,
) {
  const state = $state<WorkspaceState>({
    quality: 0.9,
    svgOutputWidth: 1024,
    jobs: [],
    invalidFiles: false,
    downloadError: "",
    isConverting: false,
    showingComplete: false,
  });

  const finishedOutputs = () =>
    state.jobs.flatMap((job) => (job.status === "done" ? job.outputs : []));
  const busy = () =>
    state.isConverting || state.jobs.some((job) => job.status === "converting");
  const stage = (): WorkspaceStage => {
    if (state.jobs.length === 0) return "upload";
    if (state.showingComplete && !busy() && finishedOutputs().length > 0) {
      return "complete";
    }
    return "workspace";
  };

  function setQuality(value: number) {
    state.quality = value;
  }

  function setSvgOutputWidth(value: number) {
    state.svgOutputWidth = value;
  }

  function addFiles(files: File[]) {
    let rejected = false;
    const additions: FileJob[] = [];
    const preset = getPreset?.();

    for (const file of files) {
      const detectedKinds = detectFileKinds(file);
      const kind =
        preset?.kind && detectedKinds.includes(preset.kind)
          ? preset.kind
          : (detectedKinds[0] ?? detectFileKind(file));
      if (!kind) {
        rejected = true;
        continue;
      }
      const dataFormat =
        kind === "data" ? getDataFormatFromFilename(file.name) : null;
      const inspectWorkbook =
        dataFormat !== null && isWorkbookFormat(dataFormat);

      const presetTarget =
        preset?.defaultTarget &&
        (!preset.kind || preset.kind === kind) &&
        isValidTargetForKind(kind, preset.defaultTarget)
          ? preset.defaultTarget
          : null;

      additions.push({
        id: crypto.randomUUID(),
        kind,
        target: presetTarget ?? defaultTargetForFile(file, kind),
        file,
        previewUrl: createPreviewUrlForFile(file, kind),
        status: "ready",
        progress: 0,
        outputs: [],
        ...(inspectWorkbook ? { worksheetNamesLoading: true } : {}),
      });
    }

    state.invalidFiles = rejected;
    if (additions.length === 0) return;

    state.jobs = [...state.jobs, ...additions];
    state.downloadError = "";
    state.showingComplete = false;
    for (const job of additions) {
      if (job.worksheetNamesLoading) void loadWorksheetNames(job);
    }
  }

  function setJobTarget(id: string, value: string) {
    const job = state.jobs.find((item) => item.id === id);
    if (!job || !isValidTargetForKind(job.kind, value)) return;
    if (job.target === value) return;
    state.showingComplete = false;
    updateJob(id, {
      target: value,
      status: "ready",
      stage: undefined,
      progress: 0,
      outputs: [],
      error: undefined,
    });
  }

  function setJobKind(id: string, kind: ConverterKind) {
    const job = state.jobs.find((item) => item.id === id);
    if (!job || job.kind === kind) return;
    if (!detectFileKinds(job.file).includes(kind)) return;
    state.showingComplete = false;
    updateJob(id, {
      kind,
      target: defaultTargetForFile(job.file, kind),
      status: "ready",
      stage: undefined,
      progress: 0,
      outputs: [],
      error: undefined,
      worksheetNames: undefined,
      selectedWorksheet: undefined,
      worksheetNamesLoading: false,
    });
  }

  function setTargetForKind(kind: ConverterKind, value: string) {
    if (!isValidTargetForKind(kind, value)) return;
    state.showingComplete = false;
    state.jobs = state.jobs.map((job) => {
      if (job.kind !== kind || job.target === value) return job;
      return {
        ...job,
        target: value,
        status: "ready",
        stage: undefined,
        progress: 0,
        outputs: [],
        error: undefined,
      };
    });
  }

  async function loadWorksheetNames(job: FileJob) {
    try {
      const worksheetNames = await inspectSpreadsheetInWorker(job.file);
      if (worksheetNames.length === 0) {
        throw new Error(getText().dataInvalidInput);
      }
      updateJob(job.id, {
        worksheetNames,
        worksheetNamesLoading: false,
        selectedWorksheet:
          worksheetNames.length === 1 ? worksheetNames[0] : undefined,
      });
    } catch (error) {
      updateJob(job.id, {
        status: "error",
        worksheetNamesLoading: false,
        error: getConversionErrorMessage(error, getText()),
      });
    }
  }

  function selectWorksheet(id: string, worksheetName: string) {
    const job = state.jobs.find((item) => item.id === id);
    if (!job?.worksheetNames?.includes(worksheetName)) return;
    updateJob(id, {
      selectedWorksheet: worksheetName,
      status: "ready",
      stage: undefined,
      progress: 0,
      outputs: [],
      error: undefined,
    });
  }

  function updateJob(id: string, update: Partial<FileJob>) {
    state.jobs = state.jobs.map((job) =>
      job.id === id ? { ...job, ...update } : job,
    );
  }

  function removeJob(id: string) {
    const removed = state.jobs.find((job) => job.id === id);
    if (removed) revokePreviewUrl(removed.previewUrl);
    state.jobs = state.jobs.filter((job) => job.id !== id);
    if (state.jobs.length === 0) {
      state.invalidFiles = false;
      state.downloadError = "";
      state.showingComplete = false;
    }
  }

  function clearJobs() {
    for (const job of state.jobs) {
      revokePreviewUrl(job.previewUrl);
    }
    state.jobs = [];
    state.invalidFiles = false;
    state.downloadError = "";
    state.showingComplete = false;
  }

  function backToWorkspace() {
    state.showingComplete = false;
    state.downloadError = "";
  }

  function viewComplete() {
    if (finishedOutputs().length > 0 && !busy()) {
      state.showingComplete = true;
    }
  }

  function destroy() {
    for (const job of state.jobs) {
      revokePreviewUrl(job.previewUrl);
    }
  }

  async function convertAll() {
    if (busy()) return;
    state.isConverting = true;
    state.downloadError = "";
    try {
      const pending = state.jobs.filter(
        (job) => job.status === "ready" || job.status === "error",
      );
      for (const job of pending) {
        const isMedia = job.kind === "audio" || job.kind === "video";
        updateJob(job.id, {
          status: "converting",
          stage: isMedia ? "preparing" : "converting",
          progress: 0,
          error: undefined,
          outputs: [],
        });
        try {
          const outputs = await convertFile(job, (progress, stage) =>
            updateJob(job.id, {
              progress,
              stage: stage ?? "converting",
            }),
          );
          updateJob(job.id, {
            status: "done",
            stage: undefined,
            progress: 100,
            outputs,
          });
        } catch (error) {
          updateJob(job.id, {
            status: "error",
            stage: undefined,
            progress: 0,
            error: getConversionErrorMessage(error, getText()),
          });
        }
      }
    } finally {
      state.isConverting = false;
      if (finishedOutputs().length > 0) {
        state.showingComplete = true;
      }
    }
  }

  async function convertFile(
    job: FileJob,
    onProgress: (progress: number, stage?: ConversionStage) => void,
  ): Promise<ConversionOutput[]> {
    return runConversion(
      job,
      {
        target: job.target as ConversionTarget,
        quality: state.quality,
        svgOutputWidth: state.svgOutputWidth,
        language: getLanguage(),
        text: getText(),
      },
      onProgress,
    );
  }

  return {
    state,
    stage,
    finishedOutputs,
    busy,
    setQuality,
    setSvgOutputWidth,
    addFiles,
    setJobTarget,
    setJobKind,
    setTargetForKind,
    selectWorksheet,
    removeJob,
    clearJobs,
    resetToUpload: clearJobs,
    backToWorkspace,
    viewComplete,
    destroy,
    convertAll,
    setDownloadError(value: string) {
      state.downloadError = value;
    },
  };
}

const PREVIEWABLE_IMAGE_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".avif",
  ".gif",
  ".bmp",
  ".ico",
  ".svg",
];

function createPreviewUrlForFile(
  file: File,
  kind: ConverterKind,
): string | undefined {
  if (kind !== "image" || typeof URL === "undefined") return undefined;
  const lower = file.name.toLowerCase();
  if (!PREVIEWABLE_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return undefined;
  }
  try {
    return URL.createObjectURL(file);
  } catch {
    return undefined;
  }
}

function revokePreviewUrl(url?: string) {
  if (!url || typeof URL === "undefined") return;
  try {
    URL.revokeObjectURL(url);
  } catch {
    // Ignore revoke errors during teardown.
  }
}

function defaultTargetForFile(file: File, kind: ConverterKind): string {
  const lower = file.name.toLowerCase();
  if (kind === "image") {
    return lower.endsWith(".webp") ? "image/png" : "image/webp";
  }
  if (kind === "pdf") {
    return "image/png";
  }
  if (kind === "docx") {
    const source = getDocumentFormatFromFilename(file.name);
    if (source === DOCX_FORMAT) return "text/html";
    if (source === "text/html") return "text/markdown";
    return DOCX_FORMAT;
  }
  if (kind === "data") {
    const source = getDataFormatFromFilename(file.name);
    if (source === "text/csv") return XLSX_FORMAT;
    if (source === "application/json") return "text/csv";
    return "text/csv";
  }
  if (kind === "audio") {
    const source = getAudioFormatFromFilename(file.name);
    return source === "audio/mpeg" ? "audio/wav" : "audio/mpeg";
  }
  const source = getVideoFormatFromFilename(file.name);
  return source === "video/mp4" ? "video/webm" : "video/mp4";
}

function isValidTargetForKind(kind: ConverterKind, value: string): boolean {
  if (kind === "image") return isImageFormat(value);
  if (kind === "pdf") return isPdfFormat(value);
  if (kind === "docx") return isDocumentFormat(value);
  if (kind === "video") return isVideoFormat(value);
  if (kind === "audio") return isAudioFormat(value);
  return isDataFormat(value);
}

function isImageFormat(value: string): value is ImageTargetFormat {
  return IMAGE_OUTPUT_FORMATS.some((format) => format.value === value);
}

function isPdfFormat(value: string): value is PdfFormat {
  return pdfFormats.some((format) => format === value);
}

function isDocumentFormat(value: string): value is DocumentFormat {
  return DOCUMENT_FORMATS.includes(value as DocumentFormat);
}

function isVideoFormat(value: string): value is VideoFormat {
  return VIDEO_FORMATS.includes(value as VideoFormat);
}

function isAudioFormat(value: string): value is AudioFormat {
  return AUDIO_FORMATS.includes(value as AudioFormat);
}

function isDataFormat(value: string): value is DataFormat {
  return DATA_FORMATS.includes(value as DataFormat);
}
