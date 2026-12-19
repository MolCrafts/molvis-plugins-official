import { describe, expect, it } from "@rstest/core";

import { HISTORY_KEY, HISTORY_LIMIT, ReplHistory } from "../src/history";
import { MemoryStorage } from "./memory_storage";

function historyOf(...inputs: string[]) {
  const storage = new MemoryStorage();
  const history = new ReplHistory(storage);
  for (const input of inputs) history.push(input);
  return { history, storage };
}

describe("ReplHistory", () => {
  it("walks from the newest input to the oldest and stops there", () => {
    const { history } = historyOf("a = 1", "b = 2", "c = 3");
    expect(history.previous("")).toBe("c = 3");
    expect(history.previous("c = 3")).toBe("b = 2");
    expect(history.previous("b = 2")).toBe("a = 1");
    expect(history.previous("a = 1")).toBeNull();
  });

  it("walks back down to the draft that was being typed", () => {
    const { history } = historyOf("a = 1", "b = 2");
    expect(history.previous("draft")).toBe("b = 2");
    expect(history.previous("b = 2")).toBe("a = 1");
    expect(history.next()).toBe("b = 2");
    expect(history.next()).toBe("draft");
    expect(history.next()).toBeNull();
  });

  it("starts the next walk below the newest input after a push", () => {
    const { history } = historyOf("a = 1", "b = 2");
    history.previous("");
    history.previous("");
    history.push("c = 3");
    expect(history.previous("")).toBe("c = 3");
  });

  it("drops blank inputs and an input equal to the one before", () => {
    const { history } = historyOf("x", "x", "   ", "y", "x");
    expect([history.previous(""), history.previous(""), history.previous(""), history.previous("")]).toEqual(["x", "y", "x", null]);
  });

  it("comes back from storage after a reload", () => {
    const { storage } = historyOf("import molpy as mp", "for i in range(3):\n    print(i)");
    const reloaded = new ReplHistory(storage);
    expect(reloaded.previous("")).toBe("for i in range(3):\n    print(i)");
    expect(reloaded.previous("")).toBe("import molpy as mp");
  });

  it("keeps only the newest inputs up to the limit", () => {
    const inputs = Array.from({ length: HISTORY_LIMIT + 3 }, (_, i) => `x = ${i}`);
    const { history, storage } = historyOf(...inputs);
    expect(history.size).toBe(HISTORY_LIMIT);
    expect(JSON.parse(storage.getItem(HISTORY_KEY) ?? "[]")[0]).toBe("x = 3");
  });

  it("treats a corrupt saved history as none", () => {
    const storage = new MemoryStorage();
    storage.setItem(HISTORY_KEY, "{not json");
    expect(new ReplHistory(storage).size).toBe(0);
    storage.setItem(HISTORY_KEY, JSON.stringify(["a", 3, "b"]));
    expect(new ReplHistory(storage).previous("")).toBe("b");
  });

  it("clear forgets the inputs and the saved copy", () => {
    const { history, storage } = historyOf("a");
    history.clear();
    expect(history.previous("")).toBeNull();
    expect(storage.getItem(HISTORY_KEY)).toBeNull();
  });
});
