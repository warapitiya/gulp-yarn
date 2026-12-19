/**
 * Created by Malindu Warapitiya on 2/7/17.
 */

export interface CommandOptions {
  /**
   * Using the `--production` flag, or when the NODE_ENV environment variable is set to production,
   * Yarn will not install any package listed in devDependencies.
   */
  production?: boolean;
  /** Yarn will only install listed devDependencies. */
  dev?: boolean;
  /** This refetches all packages, even ones that were previously installed. */
  force?: boolean;
  /**
   * Only allow one version of a package. On the first run this will prompt you to choose a single
   * version for each package that is depended on at multiple version ranges.
   */
  flat?: boolean;
  /** None of `node_module` bin links getting created. */
  noBinLinks?: boolean;
  /** Ignore all the required engines force by some packages. */
  ignoreEngines?: boolean;
  /** Disable progress bar. */
  noProgress?: boolean;
  /** Don't read or generate a lockfile. */
  noLockfile?: boolean;
  /** Don't run npm scripts during installation. */
  ignoreScripts?: boolean;
  /**
   * Using the `--non-interactive` flag of yarn to avoid that during the resolution (yarn install)
   * a user input is needed.
   */
  nonInteractive?: boolean;
  /**
   * Extra arguments for yarn, passed to the shell as given, e.g. `'--registry https://example.com'`.
   */
  args?: string[] | string;
}

export type Flag = Exclude<keyof CommandOptions, 'args'>;

export const Commands = {
  production: '--production',
  dev: '--dev',
  force: '--force',
  flat: '--flat',
  noBinLinks: '--no-bin-links',
  ignoreEngines: '--ignore-engines',
  noProgress: '--no-progress',
  noLockfile: '--no-lockfile',
  ignoreScripts: '--ignore-scripts',
  nonInteractive: '--non-interactive',
} as const satisfies Record<Flag, string>;
