import { createAudioOutput, convertAudioInWorker } from "./worker-client";
import type { ConversionStage } from "../shared/types";
import type { AudioFormat } from "./types";

export async function convertAudio(
  file: File,
  target: AudioFormat,
  onProgress: (progress: number, stage?: ConversionStage) => void,
) {
  const blob = await convertAudioInWorker(file, target, onProgress);
  return createAudioOutput(file, blob, target);
}
