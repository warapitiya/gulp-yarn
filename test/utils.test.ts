import PluginError from 'plugin-error';
import { describe, expect, it } from 'vitest';

import type { CommandOptions, Flag } from '../src/commands';
import { resolveYarnOptions } from '../src/utils';

describe('resolveYarnOptions()', () => {
  it.each<[Flag, string]>([
    ['immutable', '--immutable'],
    ['immutableCache', '--immutable-cache'],
    ['checkCache', '--check-cache'],
    ['refreshLockfile', '--refresh-lockfile'],
    ['checkResolutions', '--check-resolutions'],
    ['inlineBuilds', '--inline-builds'],
  ])('maps %s to install %s', (flag, yarnFlag) => {
    expect(resolveYarnOptions({ [flag]: true })).toEqual(['install', yarnFlag]);
  });

  it.each<[CommandOptions | undefined, string[]]>([
    [undefined, ['install']],
    [{}, ['install']],
    [{ immutable: false }, ['install']],
    [{ production: false }, ['install']],
    [
      { checkResolutions: true, immutable: true },
      ['install', '--check-resolutions', '--immutable'],
    ],
    [{ mode: 'skip-build' }, ['install', '--mode=skip-build']],
    [
      { mode: 'update-lockfile', immutable: true },
      ['install', '--immutable', '--mode=update-lockfile'],
    ],
    [{ production: true }, ['workspaces', 'focus', '--production']],
    [{ production: true, args: '--json' }, ['workspaces', 'focus', '--production', '--json']],
    [{ args: '' }, ['install']],
    [{ args: ['--json', '  --inline-builds '] }, ['install', '--json', '--inline-builds']],
    [{ args: ' --mode    skip-build ' }, ['install', '--mode    skip-build']],
  ])('resolves %j to %j', (options, expected) => {
    expect(resolveYarnOptions(options)).toEqual(expected);
  });

  it.each([
    ['dev', 'yarn 4 has no equivalent'],
    ['force', "use 'checkCache'"],
    ['ignoreScripts', "use mode: 'skip-build'"],
    ['noProgress', "set 'enableProgressBars: false' in .yarnrc.yml"],
  ])('explains that the yarn 1 option %s is gone: %s', (key, hint) => {
    const options = { [key]: true } as CommandOptions;

    expect(() => resolveYarnOptions(options)).toThrow(PluginError);
    expect(() => resolveYarnOptions(options)).toThrow(
      `'${key}' was a yarn 1 option and isn't supported since gulp-yarn 5: ${hint}.`,
    );
  });

  it('rejects unsupported options', () => {
    // @ts-expect-error unsupported option on purpose
    const options: CommandOptions = { test: true };

    expect(() => resolveYarnOptions(options)).toThrow(
      "'test' option is not supported by the plugin. Please use 'args' option.",
    );
  });

  it('rejects an unknown mode', () => {
    // @ts-expect-error invalid mode on purpose
    const options: CommandOptions = { mode: 'bogus' };

    expect(() => resolveYarnOptions(options)).toThrow(
      "'mode' must be one of: skip-build, update-lockfile.",
    );
  });

  it('rejects install options together with production', () => {
    expect(() =>
      resolveYarnOptions({ production: true, immutable: true, mode: 'skip-build' }),
    ).toThrow(
      "'production' runs 'yarn workspaces focus', which doesn't accept --immutable --mode=skip-build.",
    );
  });

  it('rejects args of an invalid type', () => {
    // @ts-expect-error invalid args type on purpose
    const options: CommandOptions = { args: {} };

    expect(() => resolveYarnOptions(options)).toThrow('"Args" option is not in valid type.');
  });
});
