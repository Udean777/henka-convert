type Operation = "merge-pdf" | "split-pdf" | "rotate-pdf";
type Options = { ranges?: string; angle?: number; pageSelection?: string };
type Result = { name: string; blob: Blob };

export function runPdfOperation(
  operation: Operation,
  files: File[],
  options: Options = {},
): Promise<Result[]> {
  const worker = new Worker(
    new URL("./operations.worker.ts", import.meta.url),
    {
      type: "module",
      name: "kovert-pdf-operation",
    },
  );

  return new Promise((resolve, reject) => {
    worker.onmessage = (
      event: MessageEvent<{
        outputs?: { name: string; buffer: ArrayBuffer }[];
        error?: boolean;
      }>,
    ) => {
      worker.terminate();
      if (event.data.error || !event.data.outputs) {
        reject(new Error("PDF operation failed"));
        return;
      }
      resolve(
        event.data.outputs.map(({ name, buffer }) => ({
          name,
          blob: new Blob([buffer], { type: "application/pdf" }),
        })),
      );
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error("PDF worker failed"));
    };
    worker.postMessage({
      id: 1,
      operation,
      files: Array.from(files),
      ...options,
    });
  });
}
