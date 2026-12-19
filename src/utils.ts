/**
 * Created by Malindu Warapitiya on 1/10/22.
 */

import PluginError from 'plugin-error';

import type { CommandOptions, Flag } from './commands';
import { Commands, MODES, REMOVED_OPTIONS } from './commands';

export const PLUGIN_NAME = 'gulpYarn';

/**
 * Turn plugin options into yarn arguments: the command (`install`, or `workspaces focus
 * --production`), then flags, then `args`, trimmed.
 * @throws {PluginError} for unsupported or conflicting options, or invalid values.
 */
export function resolveYarnOptions(options: CommandOptions = {}): string[] {
  const { args, production, mode, ...flags } = options;
  const installArgs: string[] = [];

  for (const [key, value] of Object.entries(flags)) {
    if (Object.hasOwn(REMOVED_OPTIONS, key)) {
      throw new PluginError(
        PLUGIN_NAME,
        `'${key}' was a yarn 1 option and isn't supported since gulp-yarn 5: ${REMOVED_OPTIONS[key]}.`,
      );
    }
    if (!Object.hasOwn(Commands, key)) {
      throw new PluginError(
        PLUGIN_NAME,
        `'${key}' option is not supported by the plugin. Please use 'args' option.`,
      );
    }
    if (value === true) {
      installArgs.push(Commands[key as Flag]);
    }
  }

  if (mode !== undefined) {
    if (!MODES.includes(mode)) {
      throw new PluginError(PLUGIN_NAME, `'mode' must be one of: ${MODES.join(', ')}.`);
    }
    installArgs.push(`--mode=${mode}`);
  }

  if (production === true && installArgs.length > 0) {
    throw new PluginError(
      PLUGIN_NAME,
      `'production' runs 'yarn workspaces focus', which doesn't accept ${installArgs.join(' ')}.`,
    );
  }

  const yarnArgs =
    production === true ? ['workspaces', 'focus', '--production'] : ['install', ...installArgs];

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
