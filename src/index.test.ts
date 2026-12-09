import { fakePluginAPI, mapStorage } from "@molcrafts/molvis-plugin/testing";
import { describe, expect, it } from "@rstest/core";
import { CHILDREN } from "./index";
import { OFFICIAL_PLUGINS } from "./version";

/** Records which PluginAPI domains a plugin actually touched. */
function recordingApi() {
  const touched = new Set<string>();
  const mark = (domain: string) => () => {
    touched.add(domain);
  };
  const api = fakePluginAPI({
    storage: mapStorage(),
    modifiers: { register: mark("modifiers") },
    modes: { register: mark("modes"), registerToolsPanel: mark("modes") },
    analysis: { register: mark("analysis") },
    commands: { register: mark("commands") },
    dialogs: { register: mark("dialogs") },
    panels: { register: mark("panels") },
    overlays: { add: mark("overlays"), registerType: mark("overlays") },
    settings: { registerSection: mark("settings") },
    caches: { register: mark("caches") },
    rpc: { registerMethod: mark("rpc") },
  });
  return { api, touched };
}

describe("official children", () => {
  it("activates every plugin on the roster", () => {
    expect(CHILDREN.map((child) => child.id).length).toBe(OFFICIAL_PLUGINS.length);
  });

  it("each child registers at least one contribution", () => {
    // Per child, not in aggregate: a total can stay non-zero while one child
    // silently registers nothing.
    for (const child of CHILDREN) {
      const { api, touched } = recordingApi();
      child.activate(api);
      expect(touched.size, `${child.id} registered nothing`).toBeGreaterThan(0);
    }
  });

  it("each child can be deactivated without throwing", () => {
    // The collection tore down only alchemist for a while, so the others
    // kept references to a dead app across reactivation.
    for (const child of CHILDREN) {
      const { api } = recordingApi();
      child.activate(api);
      expect(() => child.deactivate?.(api), `${child.id}`).not.toThrow();
    }
  });

  it("children register distinct ids under the collection's one plugin id", () => {
    // The collection activates every child on one API, so two children that
    // pick the same command or dialog id collide and the whole collection
    // fails to load ("Command '…open' is already registered").
    const seen: string[] = [];
    const record = (domain: string) => (id: unknown) => {
      const name = typeof id === "string" ? id : (id as { id?: string } | null)?.id;
      if (name) seen.push(`${domain}:${name}`);
    };
    const api = fakePluginAPI({
      storage: mapStorage(),
      modifiers: { register: record("modifiers") },
      modes: { register: record("modes"), registerToolsPanel: () => {} },
      analysis: { register: record("analysis") },
      overlays: { add: () => {}, registerType: record("overlays") },
      commands: { register: record("commands") },
      dialogs: { register: record("dialogs") },
      panels: { register: record("panels") },
      settings: { registerSection: record("settings") },
      caches: { register: record("caches") },
      rpc: { registerMethod: record("rpc") },
    });
    for (const child of CHILDREN) child.activate(api);
    const repeated = seen.filter((name, i) => seen.indexOf(name) !== i);
    expect(repeated).toEqual([]);
  });

  it("each child declares a distinct plugin id", () => {
    const ids = CHILDREN.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
