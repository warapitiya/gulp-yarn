/**
 * Created by Malindu Warapitiya on 1/10/22.
 */

import PluginError from 'plugin-error';

import type { CommandOptions, Flag } from './commands';
import { Commands } from './commands';

export const PLUGIN_NAME = 'gulpYarn';

/**
 * Turn plugin options into yarn arguments: flags first, then `args`, trimmed.
 * @throws {PluginError} for unsupported options or an `args` value that isn't a string or array.
 */
export function resolveYarnOptions(options: CommandOptions = {}): string[] {
  const { args, ...flags } = options;
  const yarnArgs: string[] = [];

  for (const [key, value] of Object.entries(flags)) {
    if (!Object.hasOwn(Commands, key)) {
      throw new PluginError(
        PLUGIN_NAME,
        `'${key}' option is not supported by the plugin. Please use 'args' option.`,
      );
    }
    if (value === true) {
      yarnArgs.push(Commands[key as Flag]);
    }
  }

  if (!args) {
    return yarnArgs;
  }
  if (typeof args === 'string') {
    yarnArgs.push(args.trim());
  } else if (Array.isArray(args)) {
    yarnArgs.push(...args.map(arg => arg.trim()));
  } else {
    throw new PluginError(PLUGIN_NAME, '"Args" option is not in valid type.');
  }

  return yarnArgs;
}
