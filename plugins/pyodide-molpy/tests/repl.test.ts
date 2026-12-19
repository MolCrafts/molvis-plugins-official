import { describe, expect, it } from "@rstest/core";
import type { ExecuteOptions, ExecuteReply, IopubEvent, Kernel } from "@molcrafts/playground-runtime";

import { Repl } from "../src/repl";

/** A kernel whose runs finish when the test says so. */
class ScriptedKernel implements Pick<Kernel, "execute"> {
  readonly runs: { code: string; options: ExecuteOptions; reply: (reply: ExecuteReply) => void }[] = [];
  execute(code: string, options: ExecuteOptions = {}): Promise<ExecuteReply> {
    return new Promise((resolve) => this.runs.push({ code, options, reply: resolve }));
  }
  emit(run: number, event: IopubEvent): void {
    this.runs[run].options.onEvent?.(event);
  }
}

const stdout = (text: string): IopubEvent => ({ type: "stream", name: "stdout", text });

describe("Repl", () => {
  it("shows a run as running, then with its outputs and execution count", async () => {
    const kernel = new ScriptedKernel();
    const repl = new Repl(kernel);
    const done = repl.submit("print('a'); 1 + 1");
    expect(repl.getSnapshot()).toMatchObject([{ code: "print('a'); 1 + 1", status: "running", executionCount: null }]);
    kernel.emit(0, stdout("a\n"));
    kernel.emit(0, { type: "execute_result", execution_count: 4, data: { "text/plain": "2" }, metadata: {} });
    kernel.runs[0].reply({ status: "ok", executionCount: 4 });
    await done;
    const [entry] = repl.getSnapshot();
    expect(entry.status).toBe("ok");
    expect(entry.executionCount).toBe(4);
    expect(entry.outputs).toEqual([
      { output_type: "stream", name: "stdout", text: "a\n" },
      { output_type: "execute_result", execution_count: 4, data: { "text/plain": "2" }, metadata: {} },
    ]);
  });

  it("keeps each run's outputs with its own input", async () => {
    const kernel = new ScriptedKernel();
    const repl = new Repl(kernel);
    const first = repl.submit("a");
    const second = repl.submit("b");
    kernel.emit(1, stdout("from b\n"));
    kernel.emit(0, stdout("from a\n"));
    kernel.runs[0].reply({ status: "ok", executionCount: 1 });
    kernel.runs[1].reply({ status: "ok", executionCount: 2 });
    await Promise.all([first, second]);
    expect(repl.getSnapshot().map((entry) => entry.outputs[0])).toEqual([
      { output_type: "stream", name: "stdout", text: "from a\n" },
      { output_type: "stream", name: "stdout", text: "from b\n" },
    ]);
  });

  it("shows an error the kernel replied with but no output carried", async () => {
    const kernel = new ScriptedKernel();
    const repl = new Repl(kernel);
    const done = repl.submit("x");
    kernel.runs[0].reply({ status: "error", executionCount: null, ename: "KernelError", evalue: "The kernel is not running.", traceback: [] });
    await done;
    expect(repl.getSnapshot()[0].outputs).toEqual([{ output_type: "error", ename: "KernelError", evalue: "The kernel is not running.", traceback: [] }]);
  });

  it("does not repeat a Python error its output already shows", async () => {
    const kernel = new ScriptedKernel();
    const repl = new Repl(kernel);
    const done = repl.submit("1/0");
    kernel.emit(0, { type: "error", ename: "ZeroDivisionError", evalue: "division by zero", traceback: ["tb"] });
    kernel.runs[0].reply({ status: "error", executionCount: 3, ename: "ZeroDivisionError", evalue: "division by zero", traceback: ["tb"] });
    await done;
    const [entry] = repl.getSnapshot();
    expect(entry.outputs).toHaveLength(1);
    expect(entry.status).toBe("error");
    expect(entry.executionCount).toBe(3);
  });

  it("asks for input() on the entry and hands Python the answer", async () => {
    const kernel = new ScriptedKernel();
    const repl = new Repl(kernel);
    void repl.submit("name = input('Name? ')");
    const answer = kernel.runs[0].options.onInput?.({ prompt: "Name? ", password: false });
    const [entry] = repl.getSnapshot();
    expect(entry.input).toEqual({ prompt: "Name? ", password: false });
    repl.answer(entry.id, "caffeine");
    await expect(answer).resolves.toBe("caffeine");
    expect(repl.getSnapshot()[0].input).toBeNull();
    expect(repl.getSnapshot()[0].outputs).toEqual([{ output_type: "stream", name: "stdout", text: "Name? caffeine\n" }]);
  });

  it("keeps a password out of the output", async () => {
    const kernel = new ScriptedKernel();
    const repl = new Repl(kernel);
    void repl.submit("getpass.getpass()");
    const answer = kernel.runs[0].options.onInput?.({ prompt: "Password: ", password: true });
    repl.answer(repl.getSnapshot()[0].id, "hunter2");
    await expect(answer).resolves.toBe("hunter2");
    expect(repl.getSnapshot()[0].outputs).toEqual([{ output_type: "stream", name: "stdout", text: "Password: \n" }]);
  });

  it("clear drops finished runs and keeps the running one with its later output", async () => {
    const kernel = new ScriptedKernel();
    const repl = new Repl(kernel);
    const finished = repl.submit("a");
    kernel.runs[0].reply({ status: "ok", executionCount: 1 });
    await finished;
    const running = repl.submit("b");
    repl.clear();
    kernel.emit(1, stdout("late\n"));
    kernel.runs[1].reply({ status: "ok", executionCount: 2 });
    await running;
    expect(repl.getSnapshot()).toMatchObject([{ code: "b", status: "ok", outputs: [{ text: "late\n" }] }]);
  });

  it("tells subscribers about each change", async () => {
    const kernel = new ScriptedKernel();
    const repl = new Repl(kernel);
    let calls = 0;
    const unsubscribe = repl.subscribe(() => calls++);
    const done = repl.submit("a");
    kernel.runs[0].reply({ status: "ok", executionCount: 1 });
    await done;
    expect(calls).toBe(2);
    unsubscribe();
    repl.clear();
    expect(calls).toBe(2);
  });
});
