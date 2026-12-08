/**
 * Official collection package — embeds every child, so it also ships the
 * pyodide-molpy kernel worker next to `dist/plugin.js`.
 */
import { defineConfig } from "@rsbuild/core";
import { createPluginRsbuildConfig } from "./rsbuild.plugin-shared";

export default defineConfig(
  createPluginRsbuildConfig({
    injectStyles: true,
    kernelWorker: "./plugins/pyodide-molpy/src/kernel_worker.ts",
  }),
);
