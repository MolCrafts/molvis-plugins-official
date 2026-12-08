# molvis-plugins-official

[![test](https://github.com/MolCrafts/molvis-plugins-official/actions/workflows/test.yml/badge.svg)](https://github.com/MolCrafts/molvis-plugins-official/actions/workflows/test.yml)
[![License](https://img.shields.io/badge/license-BSD--3--Clause-blue)](LICENSE)

molvis-plugins-official is the collection of page plugins that MolCrafts
maintains for [MolVis](https://github.com/MolCrafts/molvis): a carbon nanotube
builder, a LAMMPS input generator, a Python notebook that runs in the browser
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
pins one, as in `MolCrafts/molvis-plugins-official@v0.6.0`. The manifest
declares MolVis 0.2.0 or later.

| Host | Where the source is given |
| --- | --- |
| Web application | **Settings → Plugins** |
| VS Code extension | the setting `molvis.plugins` |
| Python and Jupyter | the argument `plugins` of `molvis.Molvis` |

Each plugin in [`plugins`](plugins) also carries its own manifest and
identifier. The collection and one of its members must not be loaded together,
because the member's commands and panels would then be registered twice.

## Building from source

Node.js 22 with npm is required, and Python 3 with `pip`, `pytest` and `ruff`
for the Python side of the notebook plugin. The build of `pyodide-molpy` packs
a `molcrafts-molvis` wheel for the kernel: from a
[MolVis](https://github.com/MolCrafts/molvis) checkout placed next to this
repository when there is one, otherwise from PyPI.

```bash
git clone https://github.com/MolCrafts/molvis-plugins-official.git
cd molvis-plugins-official
npm install
npm run typecheck
npm test
npm run build
```

`npm test` runs the rstest suite of every plugin and of the collection, and the
pytest suite of the notebook plugin. `npm run build` builds every plugin and
then the collection, each into its own `dist` directory. `npm run check` runs
the manifest and roster guards, the type check, `ruff`, the tests, the build
and a check of the built bundles; the pre-commit hook runs the same command.
`npm run dev` rebuilds the collection on change and serves the repository root
at `http://127.0.0.1:4173/`, which is entered in MolVis as a plugin source;
`PORT` selects another port.

Pushes and pull requests run `.github/workflows/test.yml`. Pushing a tag `v*`
runs `.github/workflows/release.yml`, which builds the packages and uploads
the collection to a GitHub Release as flat files: `plugin.js`, its manifest
and the files of the Python kernel.

## Example

The collection is given to a host as a plugin source. In VS Code:

```jsonc
"molvis.plugins": ["MolCrafts/molvis-plugins-official@v0.6.0"]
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
  - Placement of the built tube by clicking in the 3D canvas
- `lammps-input-generator`: LAMMPS input scripts for minimisation and
  equilibration
  - Dialog **LAMMPS Template**, opened from the toolbar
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
  - JupyterLite `pyodide-kernel` hosted in the page, started on first use;
    molrs, molpy and the MolVis Python package installed with micropip
  - Interaction mode **Python** with a notebook: code cells edited in Monaco,
    run, run all, stop, insert and delete; text, PNG and JPEG output; kernel
    status; import and export of `.ipynb`
  - Notebooks `quickstart.ipynb` and `caffeine.ipynb`, and the command
    **IPython: Demo** that resets the notebook to the demo
  - Bottom panel **Console** with the kernel log
  - Script library in the dialog **Python script**, run from Python by name
  - Control of the viewer from Python through the JSON-RPC interface of
    MolVis, in process
  - Editor settings page; notebook, scripts and settings listed as clearable
    caches
  - RPC methods `kernelStatus` and `runScript`
  - In local development, the Python sources of a sibling MolVis checkout in
    place of the installed package
- `alchemist`: a merge game
  - Canvas game in a host dialog: atoms dropped into a chamber merge into the
    next of eleven elements, from hydrogen to gold
  - Build as a standalone static site, in addition to the plugin

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): the layout of the collection, the shared
  build recipe, the Python kernel assets, testing and versioning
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
