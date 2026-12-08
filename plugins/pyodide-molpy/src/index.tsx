/**
 * Pyodide · molpy — the MolCrafts playground workbench as a MolVis panel.
 *
 * Python runs in a Pyodide worker. molvis-python in it drives this page's
 * viewer through the page RPC router (`molvis.<method>`, the WebSocket
 * catalog), so `mv.Stage()` in a cell is the viewer next to it.
 */

import { MessageBar, MessageBarBody, Spinner, makeStyles } from "@fluentui/react-components";
import { MolvisPlugin, type PluginAPI } from "@molcrafts/molvis-plugin";
import { PlaygroundProvider, Workbench } from "@molcrafts/playground-notebook";
import { useEffect, useState } from "react";

import { PythonSession, SETTINGS_KEY, type SessionContext } from "./session";
import { PLUGIN_ID, PLUGIN_NAME, PLUGIN_VERSION } from "./version";

/** `plugin.js`'s URL. The host sets the global only while it imports the plugin. */
const ENTRY_URL: string = (globalThis as { __MOLVIS_PLUGIN_ENTRY__?: string }).__MOLVIS_PLUGIN_ENTRY__ ?? "";

/** Opens the session on first use and keeps it until the plugin goes. */
class SessionHolder {
  private opening: Promise<PythonSession> | null = null;
  private readonly context: () => SessionContext;

  constructor(context: () => SessionContext) {
    this.context = context;
  }

  open(): Promise<PythonSession> {
    this.opening ??= PythonSession.open(this.context()).catch((err: unknown) => {
      this.opening = null; // the next panel mount tries again
      throw err;
    });
    return this.opening;
  }

  dispose(): void {
    const opening = this.opening;
    this.opening = null;
    void opening?.then((session) => session.dispose());
  }
}

const useStyles = makeStyles({
  fill: { height: "100%", minHeight: 0, display: "flex", flexDirection: "column" },
  center: { margin: "auto" },
});

type PanelState = { session: PythonSession } | { error: string } | null;

function PythonPanel({ holder }: { holder: SessionHolder }) {
  const styles = useStyles();
  const [state, setState] = useState<PanelState>(null);
  useEffect(() => {
    let live = true;
    holder.open().then(
      (session) => live && setState({ session }),
      (err: unknown) => live && setState({ error: err instanceof Error ? err.message : String(err) }),
    );
    return () => {
      live = false;
    };
  }, [holder]);

  if (state === null) return <Spinner className={styles.center} label="Opening the Python workbench" />;
  if ("error" in state) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>The Python workbench could not open: {state.error}</MessageBarBody>
      </MessageBar>
    );
  }
  const { session } = state;
  return (
    <div className={styles.fill}>
      <PlaygroundProvider services={session.services}>
        <Workbench
          themeControls={false}
          onSave={session.restoreError === null ? () => session.save() : undefined}
          onReset={() => session.reset()}
        />
      </PlaygroundProvider>
    </div>
  );
}

class PyodideMolpyPlugin extends MolvisPlugin {
  readonly id = PLUGIN_ID;
  readonly name = PLUGIN_NAME;
  readonly version = PLUGIN_VERSION;
  private holder: SessionHolder | null = null;

  activate(api: PluginAPI) {
    const holder = new SessionHolder(() => ({
      app: api.app,
      storage: api.storage,
      entryUrl: ENTRY_URL,
      onSaveError: (err) => api.log.error("Python files could not be saved:", err),
    }));
    this.holder = holder;
    // Full width under the viewer: a notebook needs the room, and the viewer
    // it drives stays in sight. The host lists it in the command palette.
    api.panels.register({
      id: "python",
      position: "bottom",
      title: "Python",
      defaultSize: 0.45,
      render: () => <PythonPanel holder={holder} />,
    });
    api.caches.register({
      id: "settings",
      label: "Python workbench settings",
      describe: () => (api.storage.getItem(SETTINGS_KEY) ? "customized" : "default"),
      clear: () => api.storage.removeItem(SETTINGS_KEY),
    });
  }

  deactivate() {
    this.holder?.dispose();
    this.holder = null;
  }
}

export default new PyodideMolpyPlugin();
