import { RPCRouter } from "@molcrafts/molvis-stage";
import type { Molvis, PluginStorage } from "@molcrafts/molvis-plugin";
import {
  Autosave,
  IndexedDbWorkspaceStorage,
  Kernel,
  NotebookRunner,
  restoreWorkspace,
  RpcRouter,
  WidgetManager,
  Workspace,
  type WorkspaceStorage,
} from "@molcrafts/playground-runtime";
import { CellClipboard, SettingsStore, type PlaygroundServices, type Settings } from "@molcrafts/playground-notebook";

import { EXAMPLE_NOTEBOOK, EXAMPLE_PATH } from "./example";
import { KernelWorkerSource } from "./kernel_worker_source";
import { MolvisDispatch, type MolvisRouter } from "./molvis_dispatch";
import { MOLVIS_STARTUP } from "./startup";

/** molvis-python on this viewer's interface line; it brings molpy and molrs. */
export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  codeFontSize: 13,
  lineNumbers: false,
  wrapLines: false,
  requirements: ["molcrafts-molvis>=0.4,<0.5"],
  restartOnPackageChange: true,
};

/** The plugin's settings key in its MolVis storage. */
export const SETTINGS_KEY = "settings";

/** IndexedDB database of the plugin's files, apart from the playground site's. */
const WORKSPACE_DATABASE = "molvis-pyodide-molpy";

/** What a session needs from the plugin. */
export interface SessionContext {
  readonly app: Molvis;
  readonly storage: PluginStorage;
  /** Absolute URL of the plugin's `plugin.js`. */
  readonly entryUrl: string;
  readonly onSaveError: (error: unknown) => void;
}

/**
 * One Python workbench on a MolVis page: the files (kept in IndexedDB), the
 * kernel, and the page's RPC router, which answers `molvis.*` with the
 * viewer's catalog.
 */
export class PythonSession {
  readonly services: PlaygroundServices;
  /** Why the saved files could not be restored; saving is then off. */
  readonly restoreError: string | null;
  private readonly autosave: Autosave | null;
  private readonly unmount: () => void;

  private constructor(services: PlaygroundServices, storage: WorkspaceStorage, restoreError: string | null, context: SessionContext, unmount: () => void) {
    this.services = services;
    this.restoreError = restoreError;
    this.unmount = unmount;
    // Saving over a record that could not be read would destroy it.
    this.autosave = restoreError === null ? new Autosave(services.workspace, storage, { onError: context.onSaveError }) : null;
  }

  static async open(context: SessionContext): Promise<PythonSession> {
    const storage = new IndexedDbWorkspaceStorage(WORKSPACE_DATABASE);
    const { workspace, error } = await loadWorkspace(storage);
    if (!error) seedExample(workspace);

    const settings = new SettingsStore(DEFAULT_SETTINGS, context.storage, SETTINGS_KEY);
    const rpc = new RpcRouter();
    const dispatch = new MolvisDispatch(new RPCRouter(context.app) as unknown as MolvisRouter);
    const unmount = rpc.mount("molvis", dispatch.call);
    const worker = new KernelWorkerSource(context.entryUrl);
    const kernel = new Kernel({
      requirements: settings.get().requirements,
      startup: [MOLVIS_STARTUP],
      store: workspace.store,
      rpc,
      createWorker: () => worker.start(),
    });
    const services: PlaygroundServices = {
      workspace,
      kernel,
      runner: new NotebookRunner(workspace.store, kernel),
      widgets: new WidgetManager(kernel),
      settings,
      clipboard: new CellClipboard(),
    };
    return new PythonSession(services, storage, error, context, unmount);
  }

  /** Write the files now. */
  save(): void {
    void this.autosave?.flush();
  }

  /** Delete every file and write the example again; the deletion is saved. */
  reset(): void {
    const { workspace } = this.services;
    for (const entry of workspace.store.list()) workspace.store.delete(entry.path);
    seedExample(workspace);
  }

  dispose(): void {
    void this.autosave?.dispose();
    this.services.widgets?.dispose();
    this.services.kernel.dispose();
    this.services.workspace.dispose();
    this.unmount();
  }
}

async function loadWorkspace(storage: WorkspaceStorage): Promise<{ workspace: Workspace; error: string | null }> {
  // IndexedDB is outside the page: a blocked or corrupt database must not stop the plugin.
  try {
    const record = await storage.load();
    return { workspace: record ? restoreWorkspace(record) : new Workspace(), error: null };
  } catch (err) {
    return { workspace: new Workspace(), error: err instanceof Error ? err.message : String(err) };
  }
}

/** Write the example into an empty workspace and open it. */
function seedExample(workspace: Workspace): void {
  if (workspace.store.walk().length > 0) return;
  workspace.store.writeText(EXAMPLE_PATH, EXAMPLE_NOTEBOOK);
  workspace.open(EXAMPLE_PATH);
}
