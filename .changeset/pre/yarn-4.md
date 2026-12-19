---
'gulp-yarn': major
---

Target yarn 4. v4's options were yarn 1 flags, and yarn 4 rejects every one of them.

- `production` now runs `yarn workspaces focus --production`.
- New options for yarn 4's `install`: `immutable`, `immutableCache`, `checkCache`, `refreshLockfile`, `checkResolutions`, `inlineBuilds` and `mode` (`'skip-build'` or `'update-lockfile'`).
- Removed `dev`, `force`, `flat`, `noBinLinks`, `ignoreEngines`, `noProgress`, `noLockfile`, `ignoreScripts` and `nonInteractive`. Passing one throws a `PluginError` that names the replacement, e.g. `ignoreScripts` → `mode: 'skip-build'`. (`dev` never had an effect, even in yarn 1.)
