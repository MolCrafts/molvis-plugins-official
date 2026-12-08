import { defineConfig } from "@rsbuild/core";
import { createPluginRsbuildConfig } from "../../rsbuild.plugin-shared";

/** pyodide-molpy: `plugin.js` plus the kernel's `kernel-worker.js` beside it. */
export default defineConfig(
  createPluginRsbuildConfig({
    kernelWorker: "./src/kernel_worker.ts",
  }),
);
