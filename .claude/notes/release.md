# Release checklist

## Meta version scheme

`MAJOR.MINOR.PATCH` on root `package.json` / `molvis.plugin.json`:

| Segment | Bump | Meaning |
|---------|------|---------|
| major | Plugin system / host contract change | System generation |
| minor | Collection-level feature | Plain semver |
| patch | Fixes with the same plugin set | Bugfix / docs / rebuild |

Kinds live in `src/version.ts` → `OFFICIAL_PLUGINS` (must match `plugins/*`).
CI: `npm run check:official-plugins`.

Child package versions stay **independent**.

## Policy

- **No `package-lock.json`** (gitignored).
- **`dist/` is required** for jsDelivr; CI fails if stale; artifacts uploaded.
- Prefer **git tag = meta version** (`v0.7.0`).

## Steps

1. Bump changed `plugins/<name>/package.json` **and** its `molvis.plugin.json`
   (`check:manifests` asserts they match).
2. Bump meta for collection-level changes; plain semver, no count rule.
   Adding a plugin also means updating `OFFICIAL_PLUGINS` + `src/index.tsx`
   (`check:official-plugins` asserts the roster matches `plugins/*`).
3. `npm run check`
4. `git tag vX.Y.Z && git push origin <branch> --tags` — the workflow builds,
   flattens and uploads the assets (`plugin.js`, `molvis.plugin.json` and,
   for the collection and pyodide-molpy, `kernel-worker.js`). `dist/` is
   **not** committed.
5. Refresh README install pin examples if the tag changed.

**Ordering:** the collection can be released only after these are published:

- MolVis 0.4 on npm — `@molcrafts/molvis-plugin`, `@molcrafts/molvis-core`,
  `@molcrafts/molvis-stage` (`npm install` and CI resolve them from the
  registry);
- `molcrafts-molvis` 0.4 on PyPI — the workbench's default kernel requirement
  is `molcrafts-molvis>=0.4,<0.5`;
- `@molcrafts/playground-runtime` and `@molcrafts/playground-notebook` on npm
  (from MolCrafts/molcrafts-playground).
