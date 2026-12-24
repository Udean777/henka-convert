export type ConverterKind =
  "image" | "pdf" | "docx" | "video" | "audio" | "data";

export type ConversionStage = "preparing" | "converting";

export interface ConversionOutput {
  name: string;
  blob: Blob;
  note?: string;
}

export interface FileJob {
  id: string;
  kind: ConverterKind;
  target: string;
  file: File;
  previewUrl?: string;
  status: "ready" | "converting" | "done" | "error";
  stage?: ConversionStage;
  progress: number;
  outputs: ConversionOutput[];
  error?: string;
  worksheetNames?: string[];
  selectedWorksheet?: string;
  worksheetNamesLoading?: boolean;
}
