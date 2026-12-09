import type { PluginStorage } from "@molcrafts/molvis-plugin";

/** molvis-python on this viewer's interface line; it brings molpy and molrs. */
export const DEFAULT_REQUIREMENTS: readonly string[] = ["molcrafts-molvis>=0.4,<0.5"];

/** The plugin's storage key for the kernel requirements. */
export const REQUIREMENTS_KEY = "requirements";

/**
 * What the kernel installs at start, one PEP 508 requirement each. Saved in
 * the plugin's storage; the defaults stand until the user changes them.
 */
export class Requirements {
  private readonly storage: PluginStorage;

  constructor(storage: PluginStorage) {
    this.storage = storage;
  }

  get(): readonly string[] {
    return readList(this.storage.getItem(REQUIREMENTS_KEY)) ?? DEFAULT_REQUIREMENTS;
  }

  get customized(): boolean {
    return readList(this.storage.getItem(REQUIREMENTS_KEY)) !== null;
  }

  set(requirements: readonly string[]): void {
    this.storage.setItem(REQUIREMENTS_KEY, JSON.stringify(requirements));
  }

  reset(): void {
    this.storage.removeItem(REQUIREMENTS_KEY);
  }
}

/** A saved list of strings, or null for none or anything else. */
function readList(saved: string | null): readonly string[] | null {
  if (saved === null) return null;
  let value: unknown;
  // Plugin storage is outside the plugin: a corrupt entry means the defaults.
  try {
    value = JSON.parse(saved);
  } catch {
    return null;
  }
  return Array.isArray(value) && value.every((item) => typeof item === "string") ? value : null;
}
