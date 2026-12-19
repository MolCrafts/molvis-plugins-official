/**
 * Pyodide · molpy — a Python console under the MolVis viewer.
 *
 * Python runs in a Pyodide worker. molvis-python in it drives this page's
 * viewer through the page RPC router (`molvis.<method>`, the WebSocket
 * catalog), so `mv.Stage()` at the prompt is the viewer above it.
 */

import { Button, Field, Textarea, makeStyles, tokens } from "@fluentui/react-components";
import { MolvisPlugin, type PluginAPI } from "@molcrafts/molvis-plugin";
import { parseRequirements } from "@molcrafts/playground-notebook";
import { useState } from "react";

import { PythonConsole } from "./console";
import { HISTORY_KEY } from "./history";
import { DEFAULT_REQUIREMENTS, Requirements } from "./requirements";
import { PythonSession } from "./session";
import { PLUGIN_ID, PLUGIN_NAME, PLUGIN_VERSION } from "./version";

/** `plugin.js`'s URL. The host sets the global only while it imports the plugin. */
const ENTRY_URL: string = (globalThis as { __MOLVIS_PLUGIN_ENTRY__?: string }).__MOLVIS_PLUGIN_ENTRY__ ?? "";

const useStyles = makeStyles({
  section: { display: "flex", flexDirection: "column", rowGap: tokens.spacingVerticalM, maxWidth: "560px" },
  actions: { display: "flex", columnGap: tokens.spacingHorizontalS },
  code: { fontFamily: tokens.fontFamilyMonospace },
});

function RequirementsSection({ requirements, onApply }: { requirements: Requirements; onApply: (list: readonly string[]) => void }) {
  const styles = useStyles();
  const [text, setText] = useState(() => requirements.get().join("\n"));
  const apply = (list: readonly string[] | null) => {
    if (list === null) requirements.reset();
    else requirements.set(list);
    setText(requirements.get().join("\n"));
    onApply(requirements.get());
  };
  return (
    <div className={styles.section}>
      <Field
        label="Packages installed when Python starts"
        hint="One PEP 508 requirement per line; # starts a comment. Applying restarts a running console."
      >
        <Textarea className={styles.code} resize="vertical" rows={4} value={text} onChange={(_, data) => setText(data.value)} />
      </Field>
      <div className={styles.actions}>
        <Button appearance="primary" onClick={() => apply(parseRequirements(text))}>
          Apply
        </Button>
        <Button onClick={() => apply(null)}>Restore {DEFAULT_REQUIREMENTS.join(", ")}</Button>
      </div>
    </div>
  );
}

class PyodideMolpyPlugin extends MolvisPlugin {
  readonly id = PLUGIN_ID;
  readonly name = PLUGIN_NAME;
  readonly version = PLUGIN_VERSION;
  private session: PythonSession | null = null;

  activate(api: PluginAPI) {
    const requirements = new Requirements(api.storage);
    // Built when the console first opens; Python boots then.
    const session = () => (this.session ??= new PythonSession({ app: api.app, storage: api.storage, entryUrl: ENTRY_URL, requirements }));

    api.panels.register({
      id: "python",
      position: "bottom",
      title: "Python",
      defaultSize: 0.35,
      render: () => <PythonConsole session={session()} />,
    });
    api.settings.registerSection({
      id: "python",
      title: "Python",
      render: () => <RequirementsSection requirements={requirements} onApply={(list) => this.session?.useRequirements(list)} />,
    });
    api.caches.register({
      id: "history",
      label: "Python console history",
      describe: () => {
        const size = this.session?.history.size ?? null;
        return size === null ? (api.storage.getItem(HISTORY_KEY) ? "saved" : "empty") : `${size} input${size === 1 ? "" : "s"}`;
      },
      clear: () => {
        if (this.session) this.session.history.clear();
        else api.storage.removeItem(HISTORY_KEY);
      },
    });
  }

  deactivate() {
    this.session?.dispose();
    this.session = null;
  }
}

export default new PyodideMolpyPlugin();
