# molvis-plugins-official

npm package: `@molcrafts/molvis-plugin-official`. The GitHub repo keeps the
plural name because MolVis installs `owner/repo`, and that string is
`MolCrafts/molvis-plugins-official`.

[![test](https://github.com/MolCrafts/molvis-plugins-official/actions/workflows/test.yml/badge.svg)](https://github.com/MolCrafts/molvis-plugins-official/actions/workflows/test.yml)

Official **collection** of [MolVis](https://github.com/MolCrafts/molvis) page
plugins. Scaffold: [molvis-plugin-template](https://github.com/MolCrafts/molvis-plugin-template)
(`npx molvis-plugin create` once that CLI is on npm).

Architecture: [ARCHITECTURE.md](./ARCHITECTURE.md).

## Install in MolVis

| What | Source |
|------|--------|
| Collection (all plugins) | `MolCrafts/molvis-plugins-official@v0.6.0` |
| Latest release | `MolCrafts/molvis-plugins-official` |
| Local | `http://127.0.0.1:4173/` after `npm run dev` |

```jsonc
"molvis.plugins": ["MolCrafts/molvis-plugins-official@v0.6.0"]
```

Do **not** install both the collection and the same child package.

`dist/` is gitignored. Tags `v*` → GitHub Release assets (flat `plugin.js` +
kernel workers/wheels when present).

## Plugins

| Package | Surfaces |
|---------|----------|
| `carbon-tube-builder` | Edit → Carbon tube |
| `alchemist` | Toolbar Alchemist |
| `pyodide-molpy` | Python mode (JupyterLite pyodide-kernel), Script, Console |
| `lammps-input-generator` | Toolbar LAMMPS Template |

## Develop

Host SDK is on npm (`@molcrafts/molvis-plugin@0.2.0` and the engines). A
plain `npm install` is enough.

A sibling `../molvis` checkout is **optional**. When present, `npm run dev`
editable-installs its Python tree via `/molvis-src/` so kernel Python edits
apply on reset. Without it the kernel installs `molcrafts-molvis==0.2.0`
from PyPI.

```bash
npm install
npm run dev     # only entry for local work → http://127.0.0.1:4173/
```

`npm run dev` is `rsbuild build --watch` plus a CORS static server; pass a
port with `PORT=4174 npm run dev`, or run it inside one plugin
(`npm run dev -w @molcrafts/molvis-plugin-alchemist`).

MolVis Settings → Plugins → `http://127.0.0.1:4173/` → edit → **Reload**.

```bash
npm run build   # production dist/ (all packages)
npm run check   # manifests + typecheck + lint:py + tests + build + bundle
```

Release assets are flattened by `.github/workflows/release.yml` on a `v*`
tag; there is no local packaging step.

## CI and release

Install the hooks once per clone, and `molci` once per machine:

```bash
uv tool install "molcrafts-ci @ git+https://github.com/MolCrafts/molcrafts-ci@v1"
uvx pre-commit install
```

A commit checks its own files. A push runs the checks of `.github/ci.toml` that
it affects: the manifest and roster guards, the type check and the tests.
`master` runs these and the bundle, on Linux; a pull request from a fork gets
the push checks. The scheme is described in
[molcrafts-ci](https://github.com/MolCrafts/molcrafts-ci/blob/dev/docs/ci.md).
`test / result` is the one check branch rules require; on a pull request from
this repository it is skipped, which counts as passed.

`release.yml` runs `npm run check` and stages the assets as a workflow
artifact; `workflow_dispatch` is a dry run. A `v*` tag on MolCrafts also uploads
them to the GitHub Release, the target declared in `.github/release.toml`.

```bash
git tag v0.6.0
git push origin v0.6.0
```
