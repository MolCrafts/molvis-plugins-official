# molvis-plugins-official

[![test](https://github.com/MolCrafts/molvis-plugins-official/actions/workflows/test.yml/badge.svg)](https://github.com/MolCrafts/molvis-plugins-official/actions/workflows/test.yml)
[![License](https://img.shields.io/badge/license-BSD--3--Clause-blue)](LICENSE)

molvis-plugins-official is the collection of page plugins that MolCrafts
maintains for [MolVis](https://github.com/MolCrafts/molvis): a carbon nanotube
builder, a LAMMPS input generator, a Python console that runs in the browser
and a merge game. Each plugin
is a TypeScript package written against the plugin SDK
`@molcrafts/molvis-plugin` and built to a single ES module, which MolVis loads
at run time from a GitHub Release. The root of the repository is a further
plugin, `com.molcrafts.plugins-official` (npm workspace package
`@molcrafts/molvis-plugin-official`), that activates all of the others under
one identifier.

A plugin that is loaded into a running viewer can go wrong in two ways that are
hard to see. If it bundles its own copy of React, of the MolVis engines or of
the WebAssembly kernels, its objects no longer have the identity of the host's;
and if it draws its own dialogs and panels, each plugin ends up with a slightly
different modal. The collection is built on the opposite rule. Every plugin is
an independent package with its own version, uses only the public plugin
interface, takes its build externals from the SDK so that nothing the host
provides is bundled twice, and leaves dialogs, panels and settings pages to the
host.

The collection follows the plugin interface of MolVis, which is not yet stable.
Plugin identifiers and RPC method names are kept unchanged between releases.

## Installing molvis-plugins-official

The collection is installed by naming this repository to MolVis.
`MolCrafts/molvis-plugins-official` selects the latest release, and a tag
pins one, as in `MolCrafts/molvis-plugins-official@v0.7.0`. The manifest
declares MolVis `^0.4.0`. On 0.x the minor version is the interface line, and
MolVis refuses a plugin whose range starts on another line.

| Host | Where the source is given |
| --- | --- |
| Web application | **Settings → Plugins** |
| VS Code extension | the setting `molvis.plugins` |
| Python and Jupyter | the argument `plugins` of `molvis.Molvis` |

Each plugin in [`plugins`](plugins) also carries its own manifest and
identifier. The collection and one of its members must not be loaded together,
because the member's commands and panels would then be registered twice.

## Building from source

Node.js 22 with npm is required; the repository contains no Python. The host
SDK `@molcrafts/molvis-plugin`, `@molcrafts/molvis-core` and
`@molcrafts/molvis-stage` 0.4.0, and the MolCrafts playground packages
`@molcrafts/playground-runtime` and `@molcrafts/playground-notebook` 0.1.0
([molcrafts-playground](https://github.com/MolCrafts/molcrafts-playground)),
are required. For development, build the MolVis packages in a sibling
`molvis` checkout and install the Playground workspace dependencies in
`molcrafts-playground`. Use both checkouts directly until the packages
are available on npm.

```bash
git clone https://github.com/MolCrafts/molvis-plugins-official.git
cd molvis-plugins-official
npm install --no-save ../molvis/core ../molvis/stage ../molvis/plugin \
  ../molcrafts-playground/packages/runtime ../molcrafts-playground/packages/notebook
npm run check
```

`npm test` runs the rstest suite of every plugin and of the collection.
`npm run build` builds every plugin and then the collection, each into its own
`dist` directory. `npm run check` runs the manifest and roster guards, the type
check, the tests, the build and `verify:bundle`, which fails if a built
`plugin.js` or `kernel-worker.js` imports anything (MolVis loads a plugin from a
blob URL, where no import resolves); the pre-commit hook runs the same command.
`npm run dev` rebuilds the collection on change and serves the repository root
at `http://127.0.0.1:4173/`, which is entered in MolVis as a plugin source;
`PORT` selects another port.

Pushes and pull requests run `.github/workflows/test.yml`. Pushing a tag `v*`
runs `.github/workflows/release.yml`, which builds the packages and uploads
the collection to a GitHub Release as flat files: `plugin.js`, its manifest
and `kernel-worker.js`, the Web Worker of the Python kernel.

## Example

The collection is given to a host as a plugin source. In VS Code:

```jsonc
"molvis.plugins": ["MolCrafts/molvis-plugins-official@v0.7.0"]
```

In Python:

```python
import molvis as mv

stage = mv.Molvis(plugins=["MolCrafts/molvis-plugins-official"])
```

Inside a plugin, a contribution is one call on one domain of the host
interface. The carbon nanotube builder adds its form to the tools column of the
Edit mode:

```typescript
export function registerCarbonTubeBuilder(api: PluginAPI): void {
  api.modes.registerToolsPanel("edit", {
    id: "carbon-tube-builder",
    title: "Carbon tube",
    order: 100,
    render: CarbonTubePanel,
  });
}
```

## Capabilities

- `carbon-tube-builder`: single-wall carbon nanotubes
  - Tools panel **Carbon tube** in the Edit mode
  - Parameters: chiral indices (n, m), number of cells, C–C bond length,
    vacuum, periodicity along the tube axis
  - Construction by the `CarbonTubeBuilder` of the molrs WebAssembly kernels
  - Placement of the built tube by clicking in the 3D canvas, through the
    stamp tool of the Edit mode (`stageEditMolecule`)
- `lammps-input-generator`: LAMMPS input scripts for minimisation and
  equilibration
  - Dialog **LAMMPS Template**, opened from the toolbar, with its sections in
    a vertical tab list
  - Unit styles: `real`, `metal`, `lj`, `si`, `cgs`, `electron`, `micro`,
    `nano`, each with the default timestep and neighbor skin of LAMMPS
  - Force-field commands from presets or as free lines; neighbor-list settings
  - Optional minimisation block
  - Temperature schedule: a piecewise-linear set of control points, each
    segment run as NVE, NVT or NPT with a Nosé–Hoover, Berendsen or Langevin
    thermostat, plotted with molplot
  - Output: dump, restart and `write_data`
  - RPC method `generate`: a configuration in, the script text out
- `pyodide-molpy`: Python in the browser
  - An IPython-style console in the bottom panel **Python**, listed in the
    command palette as **Panel: Python**: Enter runs a complete input and
    indents an incomplete one, Shift+Enter runs as is, Up and Down walk the
    history (kept across reloads), Tab completes, Shift+Tab shows help,
    Ctrl+C interrupts, Ctrl+L clears; `input()` is answered in place
  - Pyodide kernel in a Web Worker (`kernel-worker.js`, shipped next to
    `plugin.js`); nothing starts before the panel first opens; Pyodide from
    jsDelivr; the page must be cross-origin isolated, as MolVis is
  - Packages installed from PyPI by the kernel requirements, by default
    `molcrafts-molvis>=0.4,<0.5`, which brings molpy and molrs; edited in
    the MolVis **Settings** section **Python**
  - Control of the viewer from Python: `mv` (molvis) and `mp` (molpy) are
    imported, `mv.Stage()` is the viewer on the page, each call answered in
    process by the MolVis RPC catalog; the cell magic `%%mv.demo`
  - Input history listed as a clearable cache
- `alchemist`: a merge game
  - Canvas game in a host dialog: atoms dropped into a chamber merge into the
    next of eleven elements, from hydrogen to gold
  - Build as a standalone static site, in addition to the plugin

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): the layout of the collection, the shared
  build recipe, the kernel worker, testing and versioning
- [Page plugins](https://docs.molcrafts.org/molvis/development/plugins/) in
  the MolVis manual: the plugin interface, the manifest and installation
- [molvis-plugin-template](https://github.com/MolCrafts/molvis-plugin-template):
  the scaffolder for a new plugin
- [Issue tracker](https://github.com/MolCrafts/molvis-plugins-official/issues)

## Directory organization

- [`plugins`](plugins): The plugins, one npm workspace package each:
  [`alchemist`](plugins/alchemist),
  [`carbon-tube-builder`](plugins/carbon-tube-builder),
  [`lammps-input-generator`](plugins/lammps-input-generator) and
  [`pyodide-molpy`](plugins/pyodide-molpy)
- [`src`](src): The collection plugin, which imports the others from source and
  activates them in a fixed order
- [`.github`](.github): The test and release workflows

`rsbuild.plugin-shared.ts` in the root is the build recipe shared by the
packages, and `molvis.plugin.json` the manifest of the collection. The
collection and each plugin are versioned independently; a release tag carries
the version of the collection.

## Contributing

Changes are submitted as pull requests to
<https://github.com/MolCrafts/molvis-plugins-official>. A new plugin is a
package under `plugins` that is also listed in `CHILDREN` in `src/index.tsx`
and in `OFFICIAL_PLUGINS` in `src/version.ts`.
[ARCHITECTURE.md](ARCHITECTURE.md) states the rules a plugin follows.

## License

molvis-plugins-official is distributed under the
[BSD 3-Clause License](LICENSE).
