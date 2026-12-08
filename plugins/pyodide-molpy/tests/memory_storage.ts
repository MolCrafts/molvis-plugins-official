import type { PluginStorage } from "@molcrafts/molvis-plugin";

/** Plugin storage in a Map, as the host's localStorage would hold it. */
export class MemoryStorage implements PluginStorage {
  readonly items = new Map<string, string>();
  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
  removeItem(key: string): void {
    this.items.delete(key);
  }
}
