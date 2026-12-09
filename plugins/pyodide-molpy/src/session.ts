import { RPCRouter } from "@molcrafts/molvis-stage";
import type { Molvis, PluginStorage } from "@molcrafts/molvis-plugin";
import { Kernel, RpcRouter } from "@molcrafts/playground-runtime";

import { ReplHistory } from "./history";
import { KernelWorkerSource } from "./kernel_worker_source";
import { MolvisDispatch, type MolvisRouter } from "./molvis_dispatch";
import { Repl } from "./repl";
import type { Requirements } from "./requirements";
import { MOLVIS_STARTUP } from "./startup";

/** What a session needs from the plugin. */
export interface SessionContext {
  readonly app: Molvis;
  readonly storage: PluginStorage;
  /** Absolute URL of the plugin's `plugin.js`. */
  readonly entryUrl: string;
  readonly requirements: Requirements;
}

/**
 * One Python console on a MolVis page: the kernel, its transcript and input
 * history, and the page's RPC router, which answers `molvis.*` with the
 * viewer's catalog.
 */
export class PythonSession {
  readonly kernel: Kernel;
  readonly repl: Repl;
  readonly history: ReplHistory;
  private readonly unmount: () => void;

  constructor(context: SessionContext) {
    const rpc = new RpcRouter();
    const dispatch = new MolvisDispatch(new RPCRouter(context.app) as unknown as MolvisRouter);
    this.unmount = rpc.mount("molvis", dispatch.call);
    const worker = new KernelWorkerSource(context.entryUrl);
    this.kernel = new Kernel({
      requirements: context.requirements.get(),
      startup: [MOLVIS_STARTUP],
      rpc,
      createWorker: () => worker.start(),
    });
    this.repl = new Repl(this.kernel);
    this.history = new ReplHistory(context.storage);
  }

  /** Install `requirements` from now on; a kernel that has started restarts. */
  useRequirements(requirements: readonly string[]): void {
    this.kernel.setRequirements(requirements);
    // A failed start shows in the kernel's snapshot, which the console renders.
    if (this.kernel.status !== "unstarted") this.kernel.restart().catch(() => undefined);
  }

  dispose(): void {
    this.kernel.dispose();
    this.unmount();
  }
}
