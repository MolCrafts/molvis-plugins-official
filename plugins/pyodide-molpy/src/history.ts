import type { PluginStorage } from "@molcrafts/molvis-plugin";

/** How many inputs the console keeps across page loads. */
export const HISTORY_LIMIT = 500;

/** The plugin's storage key for the input history. */
export const HISTORY_KEY = "history";

/**
 * The console's input history, as Up and Down walk it.
 *
 * Walking starts below the newest input, at the draft being typed; the
 * draft comes back when the walk returns there. Kept in the plugin's
 * storage, so it survives a reload the way IPython's history file does.
 */
export class ReplHistory {
  private items: readonly string[];
  /** `items.length` is the draft's slot. */
  private index: number;
  private draft = "";
  private readonly storage: PluginStorage;

  constructor(storage: PluginStorage) {
    this.storage = storage;
    this.items = readItems(storage.getItem(HISTORY_KEY));
    this.index = this.items.length;
  }

  get size(): number {
    return this.items.length;
  }

  /** Record a submitted input and go back to an empty draft. */
  push(code: string): void {
    const text = code.trimEnd();
    if (text.length > 0 && this.items[this.items.length - 1] !== text) {
      this.items = [...this.items, text].slice(-HISTORY_LIMIT);
      this.storage.setItem(HISTORY_KEY, JSON.stringify(this.items));
    }
    this.index = this.items.length;
    this.draft = "";
  }

  /** The input before the current one, or null at the oldest. */
  previous(current: string): string | null {
    if (this.index === 0) return null;
    if (this.index === this.items.length) this.draft = current;
    this.index -= 1;
    return this.items[this.index];
  }

  /** The input after the current one, the draft past the newest, or null there. */
  next(): string | null {
    if (this.index === this.items.length) return null;
    this.index += 1;
    return this.index === this.items.length ? this.draft : this.items[this.index];
  }

  clear(): void {
    this.items = [];
    this.index = 0;
    this.draft = "";
    this.storage.removeItem(HISTORY_KEY);
  }
}

/** Saved history; anything that is not a list of strings counts as none. */
function readItems(saved: string | null): readonly string[] {
  if (saved === null) return [];
  let value: unknown;
  // Plugin storage is outside the plugin: a corrupt entry means no history.
  try {
    value = JSON.parse(saved);
  } catch {
    return [];
  }
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(-HISTORY_LIMIT) : [];
}
