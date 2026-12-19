/**
 * Created by Malindu Warapitiya on 10/23/16.
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { Transform } from 'node:stream';

import PluginError from 'plugin-error';
import which from 'which';

import type { CommandOptions } from './commands';
import { PLUGIN_NAME, resolveYarnOptions } from './utils';

/**
 * Run `yarn install` (yarn 4) in the directory of each `package.json` in the stream, or
 * `yarn workspaces focus --production` with `production`. Other files pass through.
 * @throws {PluginError} right away for invalid options.
 */
function gulpYarn(options?: CommandOptions): Transform {
  const yarnArgs = resolveYarnOptions(options);

  return new Transform({
    objectMode: true,
    transform(file: { path: string } | undefined, _encoding, callback) {
      if (!file || path.basename(file.path) !== 'package.json') {
        callback(null, file);
        return;
      }

      let yarnPath: string;
      try {
        yarnPath = which.sync('yarn');
      } catch (error) {
        callback(new PluginError(PLUGIN_NAME, error as Error, { showStack: true }));
        return;
      }

      // A shell is required to run `yarn.cmd` on Windows. With a shell, Node would only join an
      // args array with spaces anyway, and passing one is deprecated (DEP0190), so build the
      // command line here. The path is quoted for spaces; args reach the shell as given.
      const child = spawn([`"${yarnPath}"`, ...yarnArgs].join(' '), {
        cwd: path.dirname(file.path),
        stdio: 'inherit',
        shell: true,
      });

      // A process that fails to start emits 'error' and then 'close'.
      let startError: Error | undefined;
      child.once('error', error => {
        startError = error;
      });
      child.once('close', (code, signal) => {
        if (startError) {
          callback(new PluginError(PLUGIN_NAME, startError, { showStack: true }));
        } else if (signal) {
          callback(new PluginError(PLUGIN_NAME, `yarn was terminated by ${signal}.`));
        } else if (code !== 0) {
          callback(new PluginError(PLUGIN_NAME, `yarn exited with non-zero code ${code}.`));
        } else {
          callback(null, file);
        }
      });
    },
  });
}

gulpYarn.default = gulpYarn;
// CommonJS export so `require('gulp-yarn')` returns the plugin itself.
export = gulpYarn;
