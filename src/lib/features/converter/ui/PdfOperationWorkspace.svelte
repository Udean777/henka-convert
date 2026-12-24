<script lang="ts">
  import { PDFDocument } from "pdf-lib";
  import { runPdfOperation } from "../pdf/operations-worker-client";
  import {
    Download,
    FilePlus2,
    RotateCw,
    Scissors,
    Combine,
    GripVertical,
    X,
  } from "@lucide/svelte";
  import { getContext } from "svelte";
  import {
    PREFERENCES_CONTEXT,
    type Preferences,
  } from "$lib/features/preferences/preferences-context";
  import { downloadOutputs } from "../shared/download";
  import {
    MAX_PDF_OPERATION_INPUT_BYTES,
    MAX_PDF_OPERATION_OUTPUT_BYTES,
    MAX_PDF_OPERATION_PAGES,
  } from "../shared/limits";

  let {
    operation,
    title,
  }: { operation: "merge-pdf" | "split-pdf" | "rotate-pdf"; title: string } =
    $props();
  const preferences = getContext<Preferences>(PREFERENCES_CONTEXT);
  const isId = $derived(preferences.language === "id");
  let files = $state<File[]>([]);
  let ranges = $state("");
  let angle = $state(90);
  let pageSelection = $state("");
  let busy = $state(false);
  let error = $state("");
  let outputs = $state<{ name: string; blob: Blob }[]>([]);
  let pageCount = $state(0);
  let draggedIndex = $state<number | null>(null);
  let dropIndex = $state<number | null>(null);

  const labels = $derived(
    isId
      ? {
          add: "Pilih file PDF",
          run: "Proses PDF",
          pages: "Halaman",
          rotation: "Rotasi",
          ranges: "Rentang halaman (contoh: 1-3, 5)",
          all: "Semua halaman",
          selected: "Halaman tertentu (contoh: 1-3, 5)",
          ready: "File siap diunduh",
          again: "Pilih file lain",
          zip: "Unduh ZIP",
          remove: "Hapus",
          dragHint: "Seret file untuk mengubah urutan gabung.",
          invalid: "Periksa file dan rentang halaman, lalu coba lagi.",
        }
      : {
          add: "Select PDF files",
          run: "Process PDF",
          pages: "Pages",
          rotation: "Rotation",
          ranges: "Page ranges (example: 1-3, 5)",
          all: "All pages",
          selected: "Specific pages (example: 1-3, 5)",
          ready: "Files are ready",
          again: "Choose other files",
          zip: "Download ZIP",
          remove: "Remove",
          dragHint: "Drag files to change the merge order.",
          invalid: "Check the files and page ranges, then try again.",
        },
  );

  async function inspect(file: File) {
    if (file.size > MAX_PDF_OPERATION_INPUT_BYTES) {
      pageCount = 0;
      error = labels.invalid;
      return;
    }
    try {
      pageCount = (
        await PDFDocument.load(await file.arrayBuffer())
      ).getPageCount();
      if (pageCount > MAX_PDF_OPERATION_PAGES) {
        pageCount = 0;
        error = labels.invalid;
      }
    } catch {
      pageCount = 0;
    }
  }

  async function process() {
    if (!files.length || busy) return;
    busy = true;
    error = "";
    outputs = [];
    try {
      const inputBytes = files.reduce((total, file) => total + file.size, 0);
      if (inputBytes > MAX_PDF_OPERATION_INPUT_BYTES)
        throw new Error("input too large");
      if (operation === "merge-pdf" && files.length < 2)
        throw new Error("need two PDFs");
      outputs = await runPdfOperation(operation, files, {
        ranges,
        angle,
        pageSelection,
      });
    } catch {
      error = labels.invalid;
    } finally {
      busy = false;
    }
  }

  function moveFile(from: number, to: number) {
    if (
      from < 0 ||
      to < 0 ||
      from >= files.length ||
      to >= files.length ||
      from === to
    )
      return;
    const reordered = [...files];
    const [file] = reordered.splice(from, 1);
    reordered.splice(to, 0, file);
    files = reordered;
  }

  function handleDragStart(event: DragEvent, index: number) {
    if (operation !== "merge-pdf") return;
    draggedIndex = index;
    event.dataTransfer?.setData("text/plain", String(index));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(event: DragEvent, index: number) {
    if (operation !== "merge-pdf" || draggedIndex === null) return;
    event.preventDefault();
    dropIndex = index;
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  }

  function handleDrop(event: DragEvent, index: number) {
    if (operation !== "merge-pdf" || draggedIndex === null) return;
    event.preventDefault();
    const transferredIndex = event.dataTransfer?.getData("text/plain");
    const source = transferredIndex ? Number(transferredIndex) : draggedIndex;
    moveFile(Number.isInteger(source) ? source : draggedIndex, index);
    draggedIndex = null;
    dropIndex = null;
  }

  function handleDragEnd() {
    draggedIndex = null;
    dropIndex = null;
  }

  function handleReorderKeyDown(event: KeyboardEvent, index: number) {
    if (operation !== "merge-pdf") return;
    if (event.key === "ArrowUp" && index > 0) {
      event.preventDefault();
      moveFile(index, index - 1);
    } else if (event.key === "ArrowDown" && index < files.length - 1) {
      event.preventDefault();
      moveFile(index, index + 1);
    }
  }

  function download(output: { name: string; blob: Blob }) {
    const url = URL.createObjectURL(output.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = output.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
</script>

<section class="mx-auto w-full max-w-5xl px-4 py-8 text-text-primary">
  <h1 class="mb-6 text-2xl font-bold">{title}</h1>
  {#if outputs.length}
    <h2 class="mb-4 text-xl font-semibold">{labels.ready}</h2>
    {#if operation === "split-pdf" && outputs.length > 1}
      <button
        class="mb-4 inline-flex items-center gap-2 rounded-lg bg-primary-control px-5 py-3 font-semibold text-primary-foreground"
        onclick={() => void downloadOutputs(outputs, "split-pdf.zip")}
        ><Download size={20} />{labels.zip}</button
      >
    {/if}
    <div class="space-y-2">
      {#each outputs as output}<button
          class="flex w-full items-center gap-3 rounded-lg border border-border bg-surface p-4 text-left"
          onclick={() => download(output)}
          ><Download size={20} />{output.name}</button
        >{/each}
    </div>
    <button
      class="mt-5 rounded-lg border border-border px-4 py-2"
      onclick={() => {
        files = [];
        outputs = [];
        pageCount = 0;
      }}>{labels.again}</button
    >
  {:else}
    <label
      class="mb-5 flex min-h-32 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-border bg-surface p-6"
    >
      <span class="flex items-center gap-2"
        ><FilePlus2 size={20} />{labels.add}</span
      >
      <input
        class="sr-only"
        type="file"
        accept="application/pdf,.pdf"
        multiple={operation === "merge-pdf"}
        onchange={(event) => {
          files = Array.from(event.currentTarget.files ?? []);
          error = "";
          if (files[0]) void inspect(files[0]);
        }}
      />
    </label>
    {#if files.length}
      {#if operation === "merge-pdf"}
        <p class="mb-2 text-sm text-text-muted">{labels.dragHint}</p>
      {/if}
      <ol class="mb-5 space-y-2">
        {#each files as file, index (file)}<li
            ondragover={(event) => handleDragOver(event, index)}
            ondrop={(event) => handleDrop(event, index)}
            class="flex items-center gap-2 rounded-lg border border-border bg-surface p-3 transition-colors {draggedIndex ===
            index
              ? 'opacity-50'
              : ''} {dropIndex === index ? 'border-primary' : ''}"
          >
            {#if operation === "merge-pdf"}
              <span
                role="button"
                tabindex="0"
                aria-label={`${labels.dragHint} ${file.name}`}
                aria-keyshortcuts="ArrowUp ArrowDown"
                draggable="true"
                ondragstart={(event) => handleDragStart(event, index)}
                ondragend={handleDragEnd}
                onkeydown={(event) => handleReorderKeyDown(event, index)}
                class="cursor-grab rounded text-text-muted active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-primary"
                ><GripVertical size={18} aria-hidden="true" /></span
              >
            {/if}
            <span class="min-w-0 flex-1 truncate">{file.name}</span><button
              aria-label={labels.remove}
              onclick={() =>
                (files = files.filter((_, current) => current !== index))}
              ><X size={18} /></button
            >
          </li>{/each}
      </ol>
    {/if}
    {#if operation === "split-pdf"}
      <label class="mb-4 block text-sm font-medium"
        >{labels.ranges}<input
          class="mt-2 w-full rounded-lg border border-border bg-surface p-3"
          bind:value={ranges}
          placeholder="1-3; 4-6"
        /></label
      >
      {#if pageCount}<p class="mb-4 text-sm text-text-muted">
          {labels.pages}: {pageCount}. Separate output ranges with semicolons.
        </p>{/if}
    {:else if operation === "rotate-pdf"}
      <div class="mb-4 flex gap-3">
        <label class="text-sm font-medium"
          >{labels.rotation}<select
            class="ml-2 rounded-lg border border-border bg-surface p-2"
            bind:value={angle}
            ><option value={90}>90°</option><option value={180}>180°</option
            ><option value={270}>270°</option></select
          ></label
        >
      </div>
      <input
        class="mb-4 w-full rounded-lg border border-border bg-surface p-3"
        bind:value={pageSelection}
        placeholder={labels.all}
      />
      {#if pageCount}<p class="mb-4 text-sm text-text-muted">
          {labels.pages}: {pageCount}
        </p>{/if}
    {/if}
    {#if error}<p class="mb-4 text-sm text-danger" role="alert">{error}</p>{/if}
    <button
      class="inline-flex items-center gap-2 rounded-lg bg-primary-control px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50"
      disabled={!files.length ||
        busy ||
        (operation === "merge-pdf" && files.length < 2)}
      onclick={process}
      >{#if operation === "merge-pdf"}<Combine
          size={18}
        />{:else if operation === "split-pdf"}<Scissors
          size={18}
        />{:else}<RotateCw size={18} />{/if}{busy ? "…" : labels.run}</button
    >
  {/if}
</section>
