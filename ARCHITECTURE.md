# Official plugins — architecture

## Layout

```
plugins/                     # independent packages (npm workspaces)
  pyodide-molpy/             # Python console + kernel worker
  lammps-input-generator/
  alchemist/
  carbon-tube-builder/
src/index.tsx                # collection: activate every child once
molvis.plugin.json
rsbuild.plugin-shared.ts     # one build recipe for all packages
```

**Collection** (`src/`) source-imports children and builds one `dist/plugin.js`
(plus the pyodide kernel's `dist/kernel-worker.js`).
Hosts install either the collection or a single child from GitHub Releases.

## Build (only two user commands)

| Command | Meaning |
|---------|---------|
| `npm run dev` | watch + CORS HTTP → `http://127.0.0.1:4173/` |
| `npm run build` | production `dist/` for children + collection |

No `build:meta`, no post-build shell copies. Each package builds to one ES
module (`dist/plugin.js`, entry `plugin`, filename `[name].js`). The playground
packages ship TypeScript source with `.ts` import suffixes, so
`tsconfig.base.json` sets `allowImportingTsExtensions`.

### Kernel worker (pyodide)

Owned by **rsbuild**, option `kernelWorker` (path of the worker source) in:

- `plugins/pyodide-molpy/rsbuild.config.ts` (`./src/kernel_worker.ts`)
- root `rsbuild.config.ts` (the collection embeds pyodide-molpy)

That adds a second entry, so each of those packages builds two flat files:

```
dist/
  plugin.js
  kernel-worker.js     # imports @molcrafts/playground-runtime/worker
```

MolVis imports `plugin.js` from a blob URL, so neither file may import
anything (`verify:bundle` parses both and fails on any import specifier), and
`new URL(file, import.meta.url)` cannot find a sibling file: JS `worker` and
`url` parsing are off. `KernelWorkerSource` (`src/kernel_worker_source.ts`)
starts the worker as a same-origin blob module that imports
`kernel-worker.js` by absolute URL, resolved against the host-provided
`__MOLVIS_PLUGIN_ENTRY__`; the import needs CORS on the plugin host, which
jsDelivr sends. Pyodide itself comes from jsDelivr (the playground default),
and the page must be cross-origin isolated, which MolVis is.

pyodide-molpy is an IPython-style console in one bottom panel, built from
the MolCrafts playground packages (`@molcrafts/playground-runtime` for the
kernel, `@molcrafts/playground-notebook` for the code editor and output
rendering, 0.1.0). `PythonSession` (`src/session.ts`) owns the playground
`Kernel`, the transcript (`Repl`, `src/repl.ts`), the input history
(`ReplHistory`, plugin storage) and a playground `RpcRouter` with the MolVis
`RPCRouter` mounted under `molvis.` (`src/molvis_dispatch.ts`). Whether Enter
runs or continues an input is decided on the text alone, as IPython's
terminal does (`continuation`, `src/continuation.ts`). The requirements live
in plugin storage and are edited in a MolVis Settings section. The startup
script (`src/startup.ts`) connects molvis-python with
`mv.Stage.from_inprocess(...)`. No Python lives in this repo: packages come
from PyPI through the kernel requirements, default
`molcrafts-molvis>=0.4,<0.5` (which brings molpy and molrs). Ordering
consequence: the plugin release must follow the `molcrafts-molvis` PyPI
release on the same interface line.

## Public SDK

```ts
import { MolvisPlugin } from "@molcrafts/molvis-plugin";
import { pluginExternals } from "@molcrafts/molvis-plugin/externals";
import { Button } from "@fluentui/react-components";

export default class Plugin extends MolvisPlugin {
  readonly id = "com.example.mine";
  readonly name = "Mine";
  readonly version = "0.1.0";
  activate(api) { /* domain registers */ }
}
```

A pipeline modifier follows the scaffold's `modifiers/scale-x` example:
register a local kind, pass a menu `label`, and implement
`toProjectParams` / `fromProjectParams` for settings that must survive
save and reload. `BaseModifier`, `nextModifierId`, and `readNumber` are
imported from `@molcrafts/molvis-plugin`. Placing a built molecule on
the Edit stamp tool is `stageEditMolecule(app, frame)` from that same
package (carbon-tube-builder uses it).

Root `package.json` pins `@molcrafts/molvis-plugin` / `core` / `stage` at
`0.4.0` and `@fluentui/react-components` at `9.75.3` (the SDK packages are
not yet on npm). Every manifest states `"molvis": "^0.4.0"`: on 0.x the minor
is the interface line, and MolVis refuses a plugin whose range's minimum is
on another line.

Controls are Fluent UI (`@fluentui/react-components`), a host module
externalized like React. The SDK no longer has a `/ui` subpath or tokens.
lammps-input-generator is checked against the molcrafts-ui conformance rules
(`ui-conformance.json`, run from a molcrafts-ui checkout with
`node ../molcrafts-ui/packages/conformance/src/cli.mjs ui-conformance.json`;
a private dev tool, not an npm package). alchemist keeps its own game CSS.

Scaffold: [molvis-plugin-template](https://github.com/MolCrafts/molvis-plugin-template).

`pluginExternals` is the whole externals list — never retype it, and never
add a package to a local externals map instead. It includes React, Fluent UI,
`@molcrafts/molvis-core/molrs`, `@molcrafts/molvis-stage`, `@molcrafts/molplot`
and `@molcrafts/molvis-plugin` itself. A plugin that bundles any of them ships
a private copy, and two such plugins give the host two React or Fluent trees,
which `resolve.dedupe` cannot prevent because it only dedupes *within* a
bundle.

## Testing

Unit only, `rstest` in a node environment, one lane:

```bash
npm test        # every plugin's tests + the collection's
```

There is no e2e. The Alchemist Playwright suite was removed: it gated both
the old `ci.yml` and `release.yml` while being **red** — its fake `PluginAPI` omitted
`dialogs`, which `src/index.tsx` calls during `activate`, so a tag push could
not publish. Several of its assertions also targeted selectors present in zero
source files, so they could not fail. What it meant to prove is covered by
`src/index.test.ts` through `fakePluginAPI`, which is built from the real
`PluginAPI` type and therefore turns a new domain into a compile error rather
than a silent pass. That test activates all four children and asserts they
register distinct ids on the one shared API (two children registering a
command `open` once broke the whole collection).

Host-shell behaviour that a unit test cannot reach is a signal that the seam is
wrong, not a reason to add a browser driver.

## OOP

- **Classes**: `MolvisPlugin` subclasses (default export), modifiers, modes, `PythonSession`, `Repl`, `ReplHistory`, `Requirements`, `KernelWorkerSource`, `MolvisDispatch`, game engines
- **Functions**: `register*(api)`, pure generators

## Versioning

- Collection: plain semver (git tag `v<version>`). `minor` is not plugin count.
- Children keep independent versions in their manifests
