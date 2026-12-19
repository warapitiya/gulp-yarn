/**
 * Created by Malindu Warapitiya on 2/7/17.
 */

export interface CommandOptions {
  /**
   * Install only `dependencies`, skipping `devDependencies`. Runs `yarn workspaces focus
   * --production` instead of `yarn install`, so it can't be combined with the install options.
   */
  production?: boolean;
  /** Fail if the lockfile would be created or modified (`--immutable`). */
  immutable?: boolean;
  /** Fail if the cache folder would be modified (`--immutable-cache`). */
  immutableCache?: boolean;
  /** Always refetch packages and check their checksums (`--check-cache`). */
  checkCache?: boolean;
  /** Refresh the package metadata stored in the lockfile (`--refresh-lockfile`). */
  refreshLockfile?: boolean;
  /** Check that package resolutions are coherent (`--check-resolutions`). */
  checkResolutions?: boolean;
  /** Print the output of dependency build steps (`--inline-builds`). */
  inlineBuilds?: boolean;
  /**
   * `'skip-build'` skips build scripts (including `postinstall`); `'update-lockfile'` only updates
   * the lockfile without installing (`--mode`).
   */
  mode?: 'skip-build' | 'update-lockfile';
  /**
   * Extra arguments for yarn, passed to the shell as given, e.g. `'--inline-builds'`.
   */
  args?: string[] | string;
}

export type Flag = Exclude<keyof CommandOptions, 'production' | 'mode' | 'args'>;

export const Commands = {
  immutable: '--immutable',
  immutableCache: '--immutable-cache',
  checkCache: '--check-cache',
  refreshLockfile: '--refresh-lockfile',
  checkResolutions: '--check-resolutions',
  inlineBuilds: '--inline-builds',
} as const satisfies Record<Flag, string>;

export const MODES: ReadonlyArray<NonNullable<CommandOptions['mode']>> = [
  'skip-build',
  'update-lockfile',
];

/** gulp-yarn 4 options for yarn 1 that yarn 4 doesn't have, with what to do instead. */
export const REMOVED_OPTIONS: Readonly<Record<string, string>> = {
  dev: 'yarn 4 has no equivalent',
  force: "use 'checkCache'",
  flat: "yarn 4 has no equivalent; use 'resolutions' in package.json",
  noBinLinks: 'yarn 4 has no equivalent',
  ignoreEngines: "yarn 4 doesn't check engines",
  noProgress: "set 'enableProgressBars: false' in .yarnrc.yml",
  noLockfile: 'yarn 4 has no equivalent',
  ignoreScripts: "use mode: 'skip-build'",
  nonInteractive: "yarn 4 installs don't prompt",
};
