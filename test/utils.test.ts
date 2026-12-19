import PluginError from 'plugin-error';
import { describe, expect, it } from 'vitest';

import type { CommandOptions, Flag } from '../src/commands';
import { resolveYarnOptions } from '../src/utils';

describe('resolveYarnOptions()', () => {
  it.each<[Flag, string]>([
    ['production', '--production'],
    ['dev', '--dev'],
    ['force', '--force'],
    ['flat', '--flat'],
    ['noBinLinks', '--no-bin-links'],
    ['ignoreEngines', '--ignore-engines'],
    ['noProgress', '--no-progress'],
    ['noLockfile', '--no-lockfile'],
    ['ignoreScripts', '--ignore-scripts'],
    ['nonInteractive', '--non-interactive'],
  ])('maps %s to %s', (flag, yarnFlag) => {
    expect(resolveYarnOptions({ [flag]: true })).toEqual([yarnFlag]);
  });

  it('keeps the order options were given in', () => {
    expect(resolveYarnOptions({ production: true, ignoreEngines: true })).toEqual([
      '--production',
      '--ignore-engines',
    ]);
  });

  it.each<[CommandOptions | undefined, string[]]>([
    [undefined, []],
    [{}, []],
    [{ dev: true }, ['--dev']],
    [{ dev: false }, []],
    [{ args: '' }, []],
    [{ args: ['done'] }, ['done']],
    [{ args: ['production', '  -nice-work '] }, ['production', '-nice-work']],
    [{ args: ' --production    -nice-work ' }, ['--production    -nice-work']],
    [
      { force: true, args: '--registry https://example.com' },
      ['--force', '--registry https://example.com'],
    ],
  ])('resolves %j to %j', (options, expected) => {
    expect(resolveYarnOptions(options)).toEqual(expected);
  });

  it('rejects unsupported options', () => {
    // @ts-expect-error unsupported option on purpose
    const options: CommandOptions = { test: true };

    expect(() => resolveYarnOptions(options)).toThrow(PluginError);
    expect(() => resolveYarnOptions(options)).toThrow(
      "'test' option is not supported by the plugin. Please use 'args' option.",
    );
  });

  it('rejects args of an invalid type', () => {
    // @ts-expect-error invalid args type on purpose
    const options: CommandOptions = { args: {} };

    expect(() => resolveYarnOptions(options)).toThrow('"Args" option is not in valid type.');
  });
});
