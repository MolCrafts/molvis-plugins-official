/**
 * The Python console: an IPython-style REPL under the viewer.
 *
 * Enter runs a complete input and opens a new, indented line in an
 * incomplete one (`for …:`, an open bracket; a block ends with an empty
 * line), as IPython's terminal does; Shift+Enter runs it as it stands. Up and Down walk the history from the first and
 * last line, Tab completes, Shift+Tab shows help, Ctrl+C interrupts a run
 * and Ctrl+L clears the transcript.
 */

import { Button, Caption1, ProgressBar, makeStyles, mergeClasses, tokens } from "@fluentui/react-components";
import { CodeEditor, OutputArea, type CodeEditorHandle, type CodeEditorProps } from "@molcrafts/playground-notebook";
import { describeFailure, type KernelSnapshot, type StartStep } from "@molcrafts/playground-runtime";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { continuation } from "./continuation";
import type { ReplEntry } from "./repl";
import type { PythonSession } from "./session";

type KeyBinding = NonNullable<CodeEditorProps["keys"]>[number];
type View = Parameters<NonNullable<KeyBinding["run"]>>[0];

const STEP_LABELS: Record<StartStep, string> = {
  pyodide: "loading Pyodide",
  kernel: "starting IPython",
  packages: "installing packages",
  startup: "connecting to the viewer",
};

const useStyles = makeStyles({
  root: {
    position: "relative",
    height: "100%",
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    backgroundColor: tokens.colorNeutralBackground1,
  },
  // Floats over the transcript's top right: no row of its own.
  actions: {
    position: "absolute",
    insetBlockStart: tokens.spacingVerticalXXS,
    insetInlineEnd: tokens.spacingHorizontalS,
    zIndex: 1,
    display: "flex",
    backgroundColor: tokens.colorNeutralBackground1,
  },
  progress: { position: "absolute", insetInline: 0, insetBlockStart: 0 },
  failed: { color: tokens.colorPaletteRedForeground1 },
  scroll: {
    flexGrow: 1,
    minHeight: 0,
    overflowY: "auto",
    paddingBlockStart: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalM,
    fontFamily: tokens.fontFamilyMonospace,
    cursor: "text",
  },
  banner: {
    display: "block",
    color: tokens.colorNeutralForeground3,
    marginBlockEnd: tokens.spacingVerticalXS,
    // Clear of the floating actions.
    paddingInlineEnd: "220px",
  },
  input: { display: "flex", alignItems: "flex-start", columnGap: tokens.spacingHorizontalS },
  prompt: {
    flexShrink: 0,
    minWidth: "7ch",
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    lineHeight: "20px",
    color: tokens.colorBrandForeground1,
    userSelect: "none",
  },
  editor: { flexGrow: 1, minWidth: 0 },
  outputs: { paddingInlineStart: "calc(7ch + 8px)" },
});

/** `In [3]:`, `In [*]:` while running, `In [ ]:` for the prompt. */
function promptText(entry: ReplEntry | null): string {
  if (entry === null) return "In [ ]:";
  if (entry.status === "running") return "In [*]:";
  return `In [${entry.executionCount ?? " "}]:`;
}

/** What the console says above the transcript: the start, a failure, or how to use it. */
function bannerText(snapshot: KernelSnapshot): string {
  switch (snapshot.status) {
    case "unstarted":
    case "starting": {
      const step = snapshot.progress ? `: ${STEP_LABELS[snapshot.progress.step]}` : "";
      return `Starting Python${step}… Type ahead; the input runs once it is up.`;
    }
    case "dead":
      return snapshot.failure ? describeFailure(snapshot.failure) : "Python stopped. Restart starts it again.";
    default: {
      const versions = snapshot.versions ? `Python ${snapshot.versions.python}, Pyodide ${snapshot.versions.pyodide}. ` : "";
      return `${versions}mv (molvis) and mp (molpy) are imported; mv.Stage() is the viewer above. Enter runs, Shift+Enter runs as is, ↑ ↓ history, Tab completes, Ctrl+C interrupts, Ctrl+L clears.`;
    }
  }
}

function Entry({ entry, onAnswer }: { entry: ReplEntry; onAnswer: (id: number, value: string) => void }) {
  const styles = useStyles();
  const pending = entry.input ? { ...entry.input, path: "console", cellId: String(entry.id) } : null;
  return (
    <div>
      <div className={styles.input}>
        <span className={styles.prompt}>{promptText(entry)}</span>
        <CodeEditor className={styles.editor} value={entry.code} language="python" readOnly ariaLabel={`Input ${entry.executionCount ?? ""}`} />
      </div>
      <div className={styles.outputs}>
        <OutputArea outputs={entry.outputs} pendingInput={pending} onInput={(value) => onAnswer(entry.id, value)} />
      </div>
    </div>
  );
}

export function PythonConsole({ session }: { session: PythonSession }) {
  const styles = useStyles();
  const { kernel, repl, history } = session;
  const [subscribeKernel, kernelSnapshot] = useMemo(() => [kernel.subscribe.bind(kernel), kernel.getSnapshot.bind(kernel)], [kernel]);
  const snapshot = useSyncExternalStore(subscribeKernel, kernelSnapshot);
  const entries = useSyncExternalStore(repl.subscribe, repl.getSnapshot);
  const [draft, setDraft] = useState("");
  const editor = useRef<CodeEditorHandle>(null);
  const scroll = useRef<HTMLDivElement>(null);

  // The console is open: boot Python now rather than on the first input.
  // A failed start shows in the snapshot.
  useEffect(() => {
    if (kernel.status === "unstarted") kernel.start().catch(() => undefined);
  }, [kernel]);

  // Follow the output, as a terminal does.
  useLayoutEffect(() => {
    const element = scroll.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [entries]);

  const submit = useCallback(
    (code: string) => {
      const input = code.trimEnd();
      history.push(input);
      setDraft("");
      void repl.submit(input);
    },
    [history, repl],
  );

  const keys = useMemo<KeyBinding[]>(() => {
    const replace = (view: View, text: string, cursor: "first" | "end") => {
      // End of the first line, so Up keeps walking; end of the input after Down.
      const firstLineEnd = text.includes("\n") ? text.indexOf("\n") : text.length;
      const anchor = cursor === "end" ? text.length : firstLineEnd;
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, selection: { anchor } });
    };
    return [
      {
        key: "Enter",
        run: (view) => {
          const code = view.state.doc.toString();
          if (code.trim().length === 0) return true;
          const indent = continuation(code);
          if (indent === null) submit(code);
          else view.dispatch({ ...view.state.replaceSelection(`\n${indent}`), scrollIntoView: true });
          return true;
        },
      },
      {
        key: "Shift-Enter",
        run: (view) => {
          const code = view.state.doc.toString();
          if (code.trim().length > 0) submit(code);
          return true;
        },
      },
      {
        key: "ArrowUp",
        run: (view) => {
          const { main } = view.state.selection;
          if (!main.empty || view.state.doc.lineAt(main.head).number !== 1) return false;
          const text = history.previous(view.state.doc.toString());
          if (text === null) return false;
          replace(view, text, "first");
          return true;
        },
      },
      {
        key: "ArrowDown",
        run: (view) => {
          const { main } = view.state.selection;
          if (!main.empty || view.state.doc.lineAt(main.head).number !== view.state.doc.lines) return false;
          const text = history.next();
          if (text === null) return false;
          replace(view, text, "end");
          return true;
        },
      },
      {
        key: "Ctrl-c",
        run: (view) => {
          // Copy keeps working on a selection; otherwise this is SIGINT.
          if (!view.state.selection.main.empty || kernel.status !== "busy") return false;
          kernel.interrupt();
          return true;
        },
      },
      {
        key: "Ctrl-l",
        run: () => {
          repl.clear();
          return true;
        },
      },
    ];
  }, [history, kernel, repl, submit]);

  const starting = snapshot.status === "starting";
  return (
    <div className={styles.root}>
      {starting ? <ProgressBar className={styles.progress} thickness="medium" value={snapshot.progress?.fraction} /> : null}
      <div className={styles.actions}>
        <Button size="small" appearance="subtle" disabled={snapshot.status !== "busy"} onClick={() => kernel.interrupt()}>
          Interrupt
        </Button>
        <Button size="small" appearance="subtle" disabled={starting} onClick={() => kernel.restart().catch(() => undefined)}>
          Restart
        </Button>
        <Button size="small" appearance="subtle" onClick={() => repl.clear()}>
          Clear
        </Button>
      </div>
      <div
        ref={scroll}
        className={styles.scroll}
        onMouseUp={() => {
          // A click on empty space types into the prompt; a text selection stays.
          if (window.getSelection()?.isCollapsed !== false) editor.current?.focus();
        }}
      >
        <Caption1 className={mergeClasses(styles.banner, snapshot.status === "dead" && styles.failed)}>{bannerText(snapshot)}</Caption1>
        {entries.map((entry) => (
          <Entry key={entry.id} entry={entry} onAnswer={(id, value) => repl.answer(id, value)} />
        ))}
        <div className={styles.input}>
          <span className={styles.prompt}>{promptText(null)}</span>
          <CodeEditor
            ref={editor}
            className={styles.editor}
            value={draft}
            onChange={setDraft}
            language="python"
            keys={keys}
            kernel={kernel}
            ariaLabel="Python input"
          />
        </div>
      </div>
    </div>
  );
}
