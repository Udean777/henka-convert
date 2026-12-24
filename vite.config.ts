import fs from "node:fs";
import path from "node:path";
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

const FFMPEG_WASM_PATH = path.resolve(
  "node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm",
);

/**
 * Splits ffmpeg-core.wasm (~31 MiB) into <25 MiB chunks so Cloudflare Pages
 * accepts every static asset while keeping FFmpeg 100% self-hosted.
 */
function splitFfmpegWasm(): Plugin {
  const getParts = () => {
    const buffer = fs.readFileSync(FFMPEG_WASM_PATH);
    const midpoint = Math.ceil(buffer.byteLength / 2);
    return [buffer.subarray(0, midpoint), buffer.subarray(midpoint)];
  };

  return {
    name: "split-ffmpeg-wasm",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (
          req.url === "/ffmpeg/ffmpeg-core.wasm.part0" ||
          req.url === "/ffmpeg/ffmpeg-core.wasm.part1"
        ) {
          const index = req.url.endsWith(".part0") ? 0 : 1;
          const part = getParts()[index];
          res.setHeader("Content-Type", "application/octet-stream");
          res.setHeader("Content-Length", String(part.byteLength));
          res.end(part);
          return;
        }
        next();
      });
    },
    writeBundle(options) {
      if (!options.dir || !fs.existsSync(FFMPEG_WASM_PATH)) return;
      const normalizedDir = options.dir.replaceAll("\\", "/");
      if (!normalizedDir.endsWith("/client") && !normalizedDir.endsWith("build")) {
        return;
      }
      const outDir = path.join(options.dir, "ffmpeg");
      fs.mkdirSync(outDir, { recursive: true });
      const parts = getParts();
      parts.forEach((part, index) => {
        fs.writeFileSync(
          path.join(outDir, `ffmpeg-core.wasm.part${index}`),
          part,
        );
      });
    },
  };
}

export default defineConfig({
  worker: {
    format: "es",
  },
  optimizeDeps: {
    exclude: [
      "@jsquash/avif",
      "@jsquash/jpeg",
      "@jsquash/png",
      "@jsquash/webp",
    ],
  },
  plugins: [
    tailwindcss(),
    splitFfmpegWasm(),
    sveltekit({
      compilerOptions: {
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
      },

      adapter: adapter(),
    }),
  ],
});
