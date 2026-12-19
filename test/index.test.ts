import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { src } from 'gulp';
import PluginError from 'plugin-error';
import File from 'vinyl';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import gulpYarn from '../src';
import type { CommandOptions } from '../src/commands';
import { installFakeYarn, readYarnRuns } from './yarn-bin';

// Real gulp files, real `which` lookup, real spawn and shell. Only yarn itself is a stand-in:
// an executable on PATH, in a folder with a space to check the path is quoted for the shell.
let root: string;
let binDir: string;
let log: string;

beforeAll(() => {
  root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'gulp-yarn-')));
  binDir = path.join(root, 'fake bin');
  installFakeYarn(binDir);
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

beforeEach(({ task }) => {
  log = path.join(root, `${task.id}.jsonl`);
  vi.stubEnv('FAKE_YARN_LOG', log);
  vi.stubEnv('FAKE_YARN_EXIT', '0');
  vi.stubEnv('FAKE_YARN_PLUGIN_PID', String(process.pid));
  vi.stubEnv('PATH', `${binDir}${path.delimiter}${process.env.PATH}`);
});

/** Create `root/dir` containing `files`; returns its absolute path. */
function project(dir: string, files = ['package.json']): string {
  const projectDir = path.join(root, dir);
  mkdirSync(projectDir, { recursive: true });
  for (const name of files) {
    writeFileSync(path.join(projectDir, name), name === 'package.json' ? '{}' : '');
  }
  return projectDir;
}

/** `src(globs).pipe(yarn(options))`; resolves with the files that come out. */
function run(globs: string, cwd: string, options?: CommandOptions): Promise<File[]> {
  return src(globs, { cwd }).pipe(gulpYarn(options)).toArray();
}

/** Write `chunks` straight into the plugin, for inputs gulp.src can't produce. */
function write(...chunks: unknown[]): Promise<unknown[]> {
  const plugin = gulpYarn();
  const output = plugin.toArray();
  for (const chunk of chunks) {
    plugin.write(chunk);
  }
  plugin.end();
  return output;
}

async function expectPluginError(output: Promise<unknown>, message: string | RegExp) {
  await expect(output).rejects.toBeInstanceOf(PluginError);
  await expect(output).rejects.toThrow(message);
}

describe('files', () => {
  it('runs yarn in the folder of package.json and passes every file through', async () => {
    const dir = project('basic', ['package.json', 'yarn.lock', 'index.js']);

    const output = await run('*', dir);

    expect(output.map(file => file.basename).toSorted()).toEqual([
      'index.js',
      'package.json',
      'yarn.lock',
    ]);
    expect(readYarnRuns(log)).toEqual([{ args: ['install'], cwd: dir }]);
  });

  it('runs yarn once per package.json, each in its own folder', async () => {
    const app = project('monorepo');
    const lib = project('monorepo/packages/lib');

    await run('**/package.json', app);

    expect(readYarnRuns(log).map(yarnRun => yarnRun.cwd)).toEqual([app, lib]);
  });

  it('does not run yarn without a package.json', async () => {
    const output = await run('*', project('no-package', ['index.js']));

    expect(output).toHaveLength(1);
    expect(readYarnRuns(log)).toEqual([]);
  });

  it('skips undefined chunks', async () => {
    expect(await write(undefined)).toEqual([]);
    expect(readYarnRuns(log)).toEqual([]);
  });
});

describe('options', () => {
  it('passes the command, flags, then args, which the shell splits into words', async () => {
    await run('package.json', project('options'), {
      immutable: true,
      checkCache: false,
      mode: 'skip-build',
      args: ['--inline-builds --json', '  --check-resolutions '],
    });

    expect(readYarnRuns(log).map(yarnRun => yarnRun.args)).toEqual([
      [
        'install',
        '--immutable',
        '--mode=skip-build',
        '--inline-builds',
        '--json',
        '--check-resolutions',
      ],
    ]);
  });

  it('runs workspaces focus for production', async () => {
    await run('package.json', project('production'), { production: true });

    expect(readYarnRuns(log).map(yarnRun => yarnRun.args)).toEqual([
      ['workspaces', 'focus', '--production'],
    ]);
  });

  it('passes an args string to the shell as given', async () => {
    await run('package.json', project('args-string'), { args: '--mode skip-build' });

    expect(readYarnRuns(log).map(yarnRun => yarnRun.args)).toEqual([
      ['install', '--mode', 'skip-build'],
    ]);
  });
});

describe('errors', () => {
  it.each(['npm', 'toString', 'constructor'])(
    'rejects the unsupported option %s right away',
    key => {
      const options = { [key]: true } as CommandOptions;

      expect(() => gulpYarn(options)).toThrow(PluginError);
      expect(() => gulpYarn(options)).toThrow(
        `'${key}' option is not supported by the plugin. Please use 'args' option.`,
      );
    },
  );

  it('rejects args of an invalid type right away', () => {
    // @ts-expect-error invalid args type on purpose
    const options: CommandOptions = { args: {} };

    expect(() => gulpYarn(options)).toThrow(PluginError);
    expect(() => gulpYarn(options)).toThrow('"Args" option is not in valid type.');
  });

  it('fails when yarn exits with a non-zero code', async () => {
    vi.stubEnv('FAKE_YARN_EXIT', '3');

    await expectPluginError(
      run('package.json', project('exit-code')),
      'yarn exited with non-zero code 3.',
    );
  });

  // Windows only reports a signal to the process that sent it.
  it.skipIf(process.platform === 'win32')('fails when yarn is terminated by a signal', async () => {
    vi.stubEnv('FAKE_YARN_EXIT', 'SIGTERM');

    await expectPluginError(
      run('package.json', project('signal')),
      'yarn was terminated by SIGTERM.',
    );
  });

  it('fails when the process cannot start', async () => {
    // A folder that doesn't exist can't be the working directory, so the spawn itself fails.
    const missing = new File({ path: path.join(root, 'missing', 'package.json') });

    await expectPluginError(write(missing), /ENOENT/);
    expect(readYarnRuns(log)).toEqual([]);
  });

  it('fails when yarn cannot be found', async () => {
    const emptyBin = path.join(root, 'empty bin');
    mkdirSync(emptyBin, { recursive: true });
    vi.stubEnv('PATH', emptyBin);

    await expectPluginError(run('package.json', project('no-yarn')), 'not found: yarn');
  });
});
