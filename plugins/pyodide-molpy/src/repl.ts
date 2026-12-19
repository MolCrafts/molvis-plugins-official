import {
  emptyOutputArea,
  reduceOutputs,
  type ExecuteReply,
  type InputRequest,
  type Kernel,
  type Output,
  type OutputArea,
} from "@molcrafts/playground-runtime";

/** `running` until the kernel replies. */
export type EntryStatus = "running" | "ok" | "error" | "aborted";

/** One submitted input and what it printed. */
export interface ReplEntry {
  readonly id: number;
  readonly code: string;
  /** IPython's `In [n]`; null while running and for an aborted run. */
  readonly executionCount: number | null;
  readonly outputs: readonly Output[];
  readonly status: EntryStatus;
  /** Set while Python waits in `input()`. */
  readonly input: InputRequest | null;
}

export type ReplListener = () => void;

/**
 * The console's transcript: every submitted input with its outputs, in
 * order. Each change replaces the entry list, so a view can compare
 * snapshots by identity.
 */
export class Repl {
  private entries: readonly ReplEntry[] = [];
  private readonly areas = new Map<number, OutputArea>();
  private readonly answers = new Map<number, (value: string) => void>();
  private readonly listeners = new Set<ReplListener>();
  private readonly kernel: Pick<Kernel, "execute">;
  private nextId = 1;

  constructor(kernel: Pick<Kernel, "execute">) {
    this.kernel = kernel;
  }

  getSnapshot = (): readonly ReplEntry[] => this.entries;

  subscribe = (listener: ReplListener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Run `code` after whatever is queued; resolves when the kernel replies. */
  async submit(code: string): Promise<ExecuteReply> {
    const id = this.nextId++;
    this.areas.set(id, emptyOutputArea());
    this.entries = [...this.entries, { id, code, executionCount: null, outputs: [], status: "running", input: null }];
    this.emit();
    const reply = await this.kernel.execute(code, {
      onEvent: (event) => this.setArea(id, reduceOutputs(this.areas.get(id) ?? emptyOutputArea(), event)),
      onInput: (request) =>
        new Promise<string>((resolve) => {
          this.answers.set(id, resolve);
          this.patch(id, { input: request });
        }),
    });
    this.finish(id, reply);
    return reply;
  }

  /**
   * Answer the `input()` the entry waits in. The prompt and the answer stay
   * in the output, as a terminal shows them; a password does not.
   */
  answer(id: number, value: string): void {
    const resolve = this.answers.get(id);
    const request = this.entries.find((entry) => entry.id === id)?.input;
    if (!resolve || !request) return;
    this.answers.delete(id);
    this.patch(id, { input: null });
    const echo = `${request.prompt}${request.password ? "" : value}\n`;
    this.setArea(id, reduceOutputs(this.areas.get(id) ?? emptyOutputArea(), { type: "stream", name: "stdout", text: echo }));
    resolve(value);
  }

  /** Drop the finished entries; running ones stay, since their output still arrives. */
  clear(): void {
    const kept = this.entries.filter((entry) => entry.status === "running");
    for (const id of this.areas.keys()) {
      if (!kept.some((entry) => entry.id === id)) this.areas.delete(id);
    }
    this.entries = kept;
    this.emit();
  }

  private finish(id: number, reply: ExecuteReply): void {
    this.answers.delete(id);
    const area = this.areas.get(id) ?? emptyOutputArea();
    // A kernel that is not running answers with an error no output carried.
    const outputs =
      reply.status === "error" && !area.outputs.some((output) => output.output_type === "error")
        ? [...area.outputs, { output_type: "error" as const, ename: reply.ename, evalue: reply.evalue, traceback: [...reply.traceback] }]
        : area.outputs;
    this.areas.delete(id);
    this.patch(id, { status: reply.status, executionCount: reply.executionCount, outputs, input: null });
  }

  private setArea(id: number, area: OutputArea): void {
    if (!this.areas.has(id)) return; // cleared or finished
    this.areas.set(id, area);
    this.patch(id, { outputs: area.outputs });
  }

  private patch(id: number, change: Partial<Omit<ReplEntry, "id" | "code">>): void {
    const index = this.entries.findIndex((entry) => entry.id === id);
    if (index < 0) return;
    this.entries = this.entries.map((entry, at) => (at === index ? { ...entry, ...change } : entry));
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
