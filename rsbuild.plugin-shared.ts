/**
 * Shared rsbuild for MolVis page plugins.
 *
 * - ESM `dist/plugin.js`, one module: MolVis imports it from a blob URL, so
 *   it can import nothing by bare or relative specifier.
 * - Host modules (React, Fluent, the MolVis packages) are read from the host
 *   global through the SDK's `pluginExternals`, never bundled.
 * - With `kernelWorker`, a second bundle `dist/kernel-worker.js`: the Python
 *   kernel's Web Worker, started next to `plugin.js`.
 */
import { resolve } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import type { RsbuildConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";
import { pluginExternals } from "@molcrafts/molvis-plugin/externals";

export { pluginExternals };

const collectionRoot = dirname(fileURLToPath(import.meta.url));

export type PluginRsbuildOptions = {
  injectStyles?: boolean;
  extraExternals?: Record<string, string>;
  /**
   * Source of the kernel worker, relative to the package. Required for any
   * package that runs the Python kernel (pyodide-molpy, or the collection
   * that embeds it).
   */
  kernelWorker?: string;
};

export function createPluginRsbuildConfig(
  options: PluginRsbuildOptions = {},
): RsbuildConfig {
  const { injectStyles = false, extraExternals = {}, kernelWorker } = options;
  const isDev = process.env.MOLVIS_PLUGIN_DEV === "1";

  return {
    plugins: [
      pluginReact({
        swcReactOptions: {
          runtime: "automatic",
          importSource: "react",
        },
      }),
    ],
    source: {
      entry: {
        plugin: "./src/index.tsx",
        ...(kernelWorker ? { "kernel-worker": kernelWorker } : {}),
      },
      alias: {
        "@": resolve(collectionRoot, "src"),
      },
    },
    resolve: {
      // Prefer every package's ESM build; CJS cannot be tree-shaken.
      mainFields: ["module", "browser", "main"],
      conditionNames: ["import", "module", "browser", "default", "require"],
    },
    output: {
      target: "web",
      distPath: {
        root: "dist",
        js: "./",
      },
      filename: {
        js: "[name].js",
      },
      minify: !isDev,
      sourceMap: isDev ? "cheap-module-source-map" : false,
      cleanDistPath: !isDev,
      injectStyles,
    },
    html: {
      template: false as unknown as string,
    },
    tools: {
      htmlPlugin: false,
      rspack: (config) => {
        config.output = {
          ...config.output,
          library: { type: "module" },
          chunkFormat: "module",
          module: true,
        };
        config.experiments = {
          ...config.experiments,
          outputModule: true,
        };
        // `new URL(file, import.meta.url)` cannot find a file next to a
        // plugin MolVis imports from a blob URL, so no worker or asset is
        // emitted for one. (The playground kernel's default worker is such a
        // URL; the plugin starts `kernel-worker.js` itself.)
        config.module = {
          ...config.module,
          parser: {
            ...config.module?.parser,
            javascript: {
              ...config.module?.parser?.javascript,
              worker: false,
              url: false,
            },
          },
        };
        config.externalsType = "module";
        config.externals = {
          ...(typeof config.externals === "object" &&
          !Array.isArray(config.externals)
            ? config.externals
            : {}),
          ...pluginExternals,
          ...extraExternals,
        };
      },
    },
    performance: {
      chunkSplit: {
        strategy: "all-in-one",
      },
    },
  };
}
