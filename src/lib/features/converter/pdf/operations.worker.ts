import { PDFDocument, degrees } from "pdf-lib";
import {
  MAX_PDF_OPERATION_OUTPUT_BYTES,
  MAX_PDF_OPERATION_PAGES,
} from "../shared/limits";

type Operation = "merge-pdf" | "split-pdf" | "rotate-pdf";
type Request = {
  id: number;
  operation: Operation;
  files: File[];
  ranges?: string;
  angle?: number;
  pageSelection?: string;
};
type Output = { name: string; buffer: ArrayBuffer };

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
};

workerScope.onmessage = (event: MessageEvent<Request>) => {
  void process(event.data);
};

async function process(request: Request) {
  try {
    const outputs = await convert(request);
    workerScope.postMessage(
      { id: request.id, outputs },
      outputs.map((output) => output.buffer),
    );
  } catch {
    workerScope.postMessage({ id: request.id, error: true });
  }
}

async function convert(request: Request): Promise<Output[]> {
  if (request.operation === "merge-pdf") {
    const merged = await PDFDocument.create();
    for (const file of request.files) {
      const source = await PDFDocument.load(await file.arrayBuffer());
      const pages = await merged.copyPages(source, source.getPageIndices());
      if (merged.getPageCount() + pages.length > MAX_PDF_OPERATION_PAGES)
        throw new Error("too many pages");
      pages.forEach((page) => merged.addPage(page));
    }
    return [await output("merged.pdf", merged)];
  }

  const source = await PDFDocument.load(await request.files[0].arrayBuffer());
  if (source.getPageCount() > MAX_PDF_OPERATION_PAGES)
    throw new Error("too many pages");
  if (request.operation === "rotate-pdf") {
    const selected = request.pageSelection?.trim()
      ? new Set(parseRanges(request.pageSelection, source.getPageCount()))
      : undefined;
    source.getPages().forEach((page, index) => {
      if (!selected || selected.has(index)) {
        page.setRotation(
          degrees((page.getRotation().angle + (request.angle ?? 90)) % 360),
        );
      }
    });
    return [await output("rotated.pdf", source)];
  }

  const groups = (request.ranges ?? "")
    .split(";")
    .map((group) => parseRanges(group, source.getPageCount()));
  const results: Output[] = [];
  for (const [index, pages] of groups.entries()) {
    const part = await PDFDocument.create();
    (await part.copyPages(source, pages)).forEach((page) => part.addPage(page));
    results.push(await output(`split-${index + 1}.pdf`, part));
  }
  const totalBytes = results.reduce(
    (total, result) => total + result.buffer.byteLength,
    0,
  );
  if (totalBytes > MAX_PDF_OPERATION_OUTPUT_BYTES)
    throw new Error("combined output too large");
  return results;
}

function parseRanges(input: string, total: number): number[] {
  const selected = new Set<number>();
  for (const part of input
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!match) throw new Error("invalid range");
    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    if (start < 1 || end < start || end > total)
      throw new Error("invalid range");
    for (let page = start; page <= end; page += 1) selected.add(page - 1);
  }
  if (!selected.size) throw new Error("empty range");
  return [...selected].sort((a, b) => a - b);
}

async function output(name: string, document: PDFDocument): Promise<Output> {
  const bytes = await document.save();
  if (bytes.byteLength > MAX_PDF_OPERATION_OUTPUT_BYTES)
    throw new Error("output too large");
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return { name, buffer };
}
