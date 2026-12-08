import { describe, expect, it } from "@rstest/core";

import { KernelWorkerSource } from "../src/kernel_worker_source";

describe("KernelWorkerSource", () => {
  it("finds the worker next to the plugin entry", () => {
    const source = new KernelWorkerSource("https://cdn.example/gh/org/plugins@v1/dist/plugin.js");
    expect(source.url).toBe("https://cdn.example/gh/org/plugins@v1/dist/kernel-worker.js");
  });

  it("bootstraps by importing that absolute URL", () => {
    const source = new KernelWorkerSource("http://127.0.0.1:4173/dist/plugin.js");
    expect(source.bootstrap()).toBe('import "http://127.0.0.1:4173/dist/kernel-worker.js";\n');
  });

  it("refuses an entry that is not an absolute URL", () => {
    expect(() => new KernelWorkerSource("")).toThrow("absolute URL");
    expect(() => new KernelWorkerSource("dist/plugin.js")).toThrow("absolute URL");
  });
});
