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

| node-version | gulp-yarn |
| ------------ | --------- |
| \>= v22      | v5        |
| \>= v14      | v4        |
| \>= v10      | v3        |
| Older        | v1        |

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

Yarn runs in the folder of every `package.json` in the stream. Other files pass through unchanged. Invalid options throw a `PluginError` as soon as `yarn()` is called.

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

| Option         | Description                                                                                                                                                             | Type         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| production     | Using the `--production` flag, or when the NODE_ENV environment variable is set to production, Yarn will not install any package listed in devDependencies.             | Boolean      |
| dev            | Yarn will only install listed devDependencies.                                                                                                                          | Boolean      |
| flat           | Only allow one version of a package. On the first run this will prompt you to choose a single version for each package that is depended on at multiple version ranges.  | Boolean      |
| force          | This refetches all packages, even ones that were previously installed.                                                                                                  | Boolean      |
| ignoreEngines  | Ignore all the required engines force by some packages.                                                                                                                 | Boolean      |
| noBinLinks     | None of `node_module` bin links getting created.                                                                                                                        | Boolean      |
| noProgress     | Disable progress bar                                                                                                                                                    | Boolean      |
| noLockfile     | Don't read or generate a lockfile                                                                                                                                       | Boolean      |
| ignoreScripts  | Don't run npm scripts during installation                                                                                                                               | Boolean      |
| nonInteractive | Using the '--non-interactive' flag of yarn to avoid that during the resolution (yarn install) a user input is needed. [2770](https://github.com/yarnpkg/yarn/pull/2770) | Boolean      |
| args           | Pass any argument with `--` to execute with yarn                                                                                                                        | String/Array |

## Test

Development uses [pnpm](https://pnpm.io) and [Vitest](https://vitest.dev) (Node.js >= 22.12).

```sh
pnpm install
pnpm test
```

## Contribute

Contributions are always welcome, no matter how large or small.

Releases are managed with [Changesets](https://github.com/changesets/changesets). If your change affects users, run `pnpm changeset` and commit the generated file with it.
