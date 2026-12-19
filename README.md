<p align="center">
  <a href="https://github.com/warapitiya/gulp-yarn">
    <img alt="Gulp-Yarn" src="https://github.com/warapitiya/assets/blob/master/gulp-yarn.png?raw=true" width="546">
  </a>
</p>

<p align="center">
  Automatically install node modules using Yarn.
</p>
<p  align="center">
Because we <img alt="emoji=heart" src="https://github.com/warapitiya/assets/blob/master/heart-emoji.png?raw=true" width="15"> Yarn!</p>

---

### SUPPORT

| gulp-yarn | Node.js                                | Yarn |
| --------- | -------------------------------------- | ---- |
| v5        | `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` | 4    |
| v4        | \>= 14                                 | 1    |
| v3        | \>= 10                                 | 1    |
| v1        | older                                  | 1    |

The `yarn` found on `PATH` runs the install, usually through [Corepack](https://yarnpkg.com/corepack) with the version in your `packageManager` field.

## Install

```bash
# npm
$ npm install gulp-yarn --save-dev

# yarn
$ yarn add gulp-yarn -D

# pnpm
$ pnpm add gulp-yarn -D
```

## Usage

`yarn install` runs in the folder of every `package.json` in the stream. Other files pass through unchanged. Invalid options throw a `PluginError` as soon as `yarn()` is called.

**BASIC:** Better performance when in same directory.

```javascript
const { src } = require('gulp');
const yarn = require('gulp-yarn');

function yarnTask() {
  return src(['./package.json']).pipe(yarn());
}
```

**PRO:** Include `yarn.lock` so the copied project installs the same versions.

```javascript
const { src, dest } = require('gulp');
const yarn = require('gulp-yarn');

function yarnTask() {
  return src(['./package.json', './yarn.lock'])
    .pipe(dest('./dist'))
    .pipe(
      yarn({
        production: true,
      }),
    );
}
```

## Options

| Option           | Description                                                                                                                                         | Type                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| production       | Install only `dependencies`, skipping `devDependencies`. Runs `yarn workspaces focus --production`, so it can't be combined with the options below. | Boolean                               |
| immutable        | Fail if the lockfile would be created or modified (`--immutable`).                                                                                  | Boolean                               |
| immutableCache   | Fail if the cache folder would be modified (`--immutable-cache`).                                                                                   | Boolean                               |
| checkCache       | Always refetch packages and check their checksums (`--check-cache`).                                                                                | Boolean                               |
| refreshLockfile  | Refresh the package metadata stored in the lockfile (`--refresh-lockfile`).                                                                         | Boolean                               |
| checkResolutions | Check that package resolutions are coherent (`--check-resolutions`).                                                                                | Boolean                               |
| inlineBuilds     | Print the output of dependency build steps (`--inline-builds`).                                                                                     | Boolean                               |
| mode             | `'skip-build'` skips build scripts (including `postinstall`); `'update-lockfile'` only updates the lockfile (`--mode`).                             | `'skip-build'` \| `'update-lockfile'` |
| args             | Extra arguments for yarn, passed to the shell as given, e.g. `'--inline-builds'`.                                                                   | String/Array                          |

### Upgrading from v4

v4's options were yarn 1 flags, and yarn 4 rejects them. In v5 they throw a `PluginError` that names the replacement:

| v4 option                  | In v5                                                         |
| -------------------------- | ------------------------------------------------------------- |
| `production`               | still `production` (now `yarn workspaces focus --production`) |
| `ignoreScripts`            | `mode: 'skip-build'`                                          |
| `force`                    | `checkCache`                                                  |
| `noProgress`               | `enableProgressBars: false` in `.yarnrc.yml`                  |
| `flat`                     | `resolutions` in `package.json`                               |
| `ignoreEngines`            | not needed: yarn 4 doesn't check engines                      |
| `nonInteractive`           | not needed: yarn 4 installs don't prompt                      |
| `dev`                      | removed: it never had an effect, even in yarn 1               |
| `noBinLinks`, `noLockfile` | removed: yarn 4 has no equivalent                             |

## Test

Development uses [pnpm](https://pnpm.io) and [Vitest](https://vitest.dev) (Node.js >= 22.12).

```sh
pnpm install
pnpm test
```

The tests run the plugin twice over: against a stand-in `yarn` that records how it was called, and against the real yarn pinned in `devDependencies` (`@yarnpkg/cli-dist`), offline. After upgrading yarn, the real-yarn tests show which options changed behaviour.

## Contribute

Contributions are always welcome, no matter how large or small.

Releases are managed with [Changesets](https://github.com/changesets/changesets). If your change affects users, run `pnpm changeset` and commit the generated file with it.
