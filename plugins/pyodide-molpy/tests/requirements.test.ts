import { describe, expect, it } from "@rstest/core";

import { DEFAULT_REQUIREMENTS, REQUIREMENTS_KEY, Requirements } from "../src/requirements";
import { MemoryStorage } from "./memory_storage";

describe("Requirements", () => {
  it("is the defaults until set, and the saved list after", () => {
    const storage = new MemoryStorage();
    const requirements = new Requirements(storage);
    expect(requirements.get()).toEqual(DEFAULT_REQUIREMENTS);
    expect(requirements.customized).toBe(false);
    requirements.set(["molcrafts-molvis @ https://example.org/w.whl", "rdkit"]);
    expect(new Requirements(storage).get()).toEqual(["molcrafts-molvis @ https://example.org/w.whl", "rdkit"]);
    expect(requirements.customized).toBe(true);
  });

  it("keeps an empty list as a choice, not as the defaults", () => {
    const requirements = new Requirements(new MemoryStorage());
    requirements.set([]);
    expect(requirements.get()).toEqual([]);
  });

  it("falls back to the defaults on a reset or a corrupt entry", () => {
    const storage = new MemoryStorage();
    const requirements = new Requirements(storage);
    requirements.set(["rdkit"]);
    requirements.reset();
    expect(requirements.get()).toEqual(DEFAULT_REQUIREMENTS);
    storage.setItem(REQUIREMENTS_KEY, '["rdkit", 1]');
    expect(requirements.get()).toEqual(DEFAULT_REQUIREMENTS);
  });
});
