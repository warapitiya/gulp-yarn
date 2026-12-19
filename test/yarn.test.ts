import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { src } from 'gulp';
import PluginError from 'plugin-error';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import gulpYarn from '../src';
import type { CommandOptions } from '../src/commands';
import { installRealYarn } from './yarn-bin';

// Contract tests: the plugin against the real yarn pinned in devDependencies (@yarnpkg/cli-dist).
// Each option is checked by what yarn did (installed packages, lockfile, scripts), so a yarn
// upgrade that changes or drops an option fails here. Packages are local folders: no network.
let root: string;

beforeAll(() => {
  root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'gulp-yarn-real-')));
  installRealYarn(path.join(root, 'yarn bin'));
  writePackage('packages/prod-pkg', { name: 'prod-pkg', version: '1.0.0' });
  writePackage('packages/dev-pkg', { name: 'dev-pkg', version: '1.0.0' });
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

beforeEach(() => {
  vi.stubEnv('PATH', `${path.join(root, 'yarn bin')}${path.delimiter}${process.env.PATH}`);
  // CI sets CI=true, which makes yarn refuse to create lockfiles unless told otherwise.
  vi.stubEnv('YARN_ENABLE_IMMUTABLE_INSTALLS', 'false');
  vi.stubEnv('YARN_ENABLE_GLOBAL_CACHE', 'false');
  vi.stubEnv('YARN_CACHE_FOLDER', path.join(root, 'cache'));
  vi.stubEnv('YARN_NODE_LINKER', 'node-modules');
  vi.stubEnv('YARN_ENABLE_TELEMETRY', '0');
});

function writePackage(dir: string, json: object): string {
  const packageDir = path.join(root, dir);
  mkdirSync(packageDir, { recursive: true });
  writeFileSync(path.join(packageDir, 'package.json'), JSON.stringify(json));
  return packageDir;
}

/** A project with one dependency, one devDependency and a postinstall script. */
function project(name: string): string {
  return writePackage(`projects/${name}`, {
    name,
    version: '1.0.0',
    dependencies: { 'prod-pkg': 'file:../../packages/prod-pkg' },
    devDependencies: { 'dev-pkg': 'file:../../packages/dev-pkg' },
    scripts: { postinstall: "node -e \"require('fs').writeFileSync('postinstall-ran', '')\"" },
  });
}

function run(dir: string, options?: CommandOptions): Promise<unknown[]> {
  return src('package.json', { cwd: dir }).pipe(gulpYarn(options)).toArray();
}

/** What a finished install left behind. */
function result(dir: string) {
  const modules = path.join(dir, 'node_modules');
  return {
    installed: existsSync(modules)
      ? readdirSync(modules)
          .filter(name => !name.startsWith('.'))
          .toSorted()
      : [],
    lockfile: existsSync(path.join(dir, 'yarn.lock')),
    postinstall: existsSync(path.join(dir, 'postinstall-ran')),
  };
}

const NON_ZERO = 'yarn exited with non-zero code 1.';

describe('real yarn', { timeout: 60_000 }, () => {
  it('installs dependencies and devDependencies, writes the lockfile, runs scripts', async () => {
    const dir = project('default');

    await run(dir);

    expect(result(dir)).toEqual({
      installed: ['dev-pkg', 'prod-pkg'],
      lockfile: true,
      postinstall: true,
    });
  });

  it('production installs only dependencies', async () => {
    const dir = project('production');

    await run(dir, { production: true });

    expect(result(dir).installed).toEqual(['prod-pkg']);
  });

  it('immutable fails when the lockfile would be created', async () => {
    const dir = project('immutable-no-lock');

    await expect(run(dir, { immutable: true })).rejects.toThrow(NON_ZERO);
    expect(result(dir).lockfile).toBe(false);
  });

  it('immutable passes with an up-to-date lockfile', async () => {
    const dir = project('immutable-lock');
    await run(dir);
    rmSync(path.join(dir, 'node_modules'), { recursive: true });

    await run(dir, { immutable: true });

    expect(result(dir).installed).toEqual(['dev-pkg', 'prod-pkg']);
  });

  it('immutableCache fails when the cache would change', async () => {
    const emptyCache = path.join(root, 'empty-cache');
    mkdirSync(emptyCache, { recursive: true });
    vi.stubEnv('YARN_CACHE_FOLDER', emptyCache);

    await expect(run(project('immutable-cache'), { immutableCache: true })).rejects.toThrow(
      NON_ZERO,
    );
  });

  it("mode 'skip-build' installs without running scripts", async () => {
    const dir = project('skip-build');

    await run(dir, { mode: 'skip-build' });

    expect(result(dir)).toEqual({
      installed: ['dev-pkg', 'prod-pkg'],
      lockfile: true,
      postinstall: false,
    });
  });

  it("mode 'update-lockfile' writes the lockfile without installing", async () => {
    const dir = project('update-lockfile');

    await run(dir, { mode: 'update-lockfile' });

    expect(result(dir)).toEqual({ installed: [], lockfile: true, postinstall: false });
  });

  // yarn rejects options it doesn't know (pinned below), so a passing install shows the option exists.
  it.each<keyof CommandOptions>([
    'checkCache',
    'refreshLockfile',
    'checkResolutions',
    'inlineBuilds',
  ])('%s is accepted', async option => {
    const dir = project(option);

    await run(dir, { [option]: true });

    expect(result(dir).installed).toEqual(['dev-pkg', 'prod-pkg']);
  });

  it('rejects options it does not know', async () => {
    const output = run(project('unknown-option'), { args: '--made-up-flag' });

    await expect(output).rejects.toBeInstanceOf(PluginError);
    await expect(output).rejects.toThrow(NON_ZERO);
  });

  it('receives args split into words by the shell', async () => {
    const dir = project('args');

    await run(dir, { args: '--mode skip-build' });

    expect(result(dir).postinstall).toBe(false);
  });
});
