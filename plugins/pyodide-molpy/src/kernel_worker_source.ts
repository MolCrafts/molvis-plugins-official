import type { WorkerLike } from "@molcrafts/playground-runtime";

/** The worker bundle's file name, next to `plugin.js`. */
export const KERNEL_WORKER_FILE = "kernel-worker.js";

/**
 * Starts the kernel worker that sits next to the plugin entry.
 *
 * MolVis imports a plugin from a blob URL, and the plugin is usually served
 * from another origin (jsDelivr, a local server), where `new Worker(url)`
 * is refused. A same-origin blob module that imports the worker bundle by
 * absolute URL is allowed; the import needs CORS, which jsDelivr sends.
 */
export class KernelWorkerSource {
  readonly url: string;

  /** `entryUrl` is the absolute URL of the plugin's `plugin.js`. */
  constructor(entryUrl: string) {
    if (!/^(?:https?|file):/.test(entryUrl)) {
      throw new Error(`plugin entry must be an absolute URL, got ${JSON.stringify(entryUrl)}`);
    }
    this.url = new URL(KERNEL_WORKER_FILE, entryUrl).href;
  }

  /** The module source the blob worker runs. */
  bootstrap(): string {
    return `import ${JSON.stringify(this.url)};\n`;
  }

  start(): WorkerLike {
    const blob = URL.createObjectURL(new Blob([this.bootstrap()], { type: "text/javascript" }));
    // The constructor resolves the blob URL synchronously, so it can go now.
    const worker = new Worker(blob, { type: "module", name: "pyodide-molpy kernel" });
    URL.revokeObjectURL(blob);
    return worker as unknown as WorkerLike;
  }
}
