import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

/** One run of the stand-in yarn: the arguments it received and the folder it ran in. */
export interface YarnRun {
  args: string[];
  cwd: string;
}

// Records each run to the file in FAKE_YARN_LOG, then exits with FAKE_YARN_EXIT: a code, or
// "SIGTERM" to kill the process the plugin spawned. That is the shell, unless the shell handed its
// process over to yarn (bash does, dash doesn't), in which case it's this process.
const RECORDER = `
const fs = require('node:fs');
const run = { args: process.argv.slice(2), cwd: process.cwd() };
fs.appendFileSync(process.env.FAKE_YARN_LOG, JSON.stringify(run) + '\\n');
const exit = process.env.FAKE_YARN_EXIT ?? '0';
if (exit === 'SIGTERM') {
  const spawnedByPlugin = process.ppid === Number(process.env.FAKE_YARN_PLUGIN_PID);
  process.kill(spawnedByPlugin ? process.pid : process.ppid, 'SIGTERM');
} else {
  process.exitCode = Number(exit);
}
`;

/** Put an executable named `yarn` (`yarn.cmd` on Windows) in `binDir` that runs `script` with Node.js. */
function installYarnCommand(binDir: string, script: string): void {
  mkdirSync(binDir, { recursive: true });
  if (process.platform === 'win32') {
    writeFileSync(path.join(binDir, 'yarn.cmd'), `@"${process.execPath}" "${script}" %*\r\n`);
  } else {
    const yarn = path.join(binDir, 'yarn');
    writeFileSync(yarn, `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`);
    chmodSync(yarn, 0o755);
  }
}

/** A stand-in `yarn` in `binDir` that records how it was run (see `readYarnRuns`). */
export function installFakeYarn(binDir: string): void {
  mkdirSync(binDir, { recursive: true });
  const recorder = path.join(binDir, 'recorder.cjs');
  writeFileSync(recorder, RECORDER);
  installYarnCommand(binDir, recorder);
}

/** The real yarn pinned in devDependencies (`@yarnpkg/cli-dist`), as `yarn` in `binDir`. */
export function installRealYarn(binDir: string): void {
  const yarnScript = createRequire(__filename).resolve('@yarnpkg/cli-dist/bin/yarn.js');
  installYarnCommand(binDir, yarnScript);
}

/** Runs recorded in `log`, oldest first. */
export function readYarnRuns(log: string): YarnRun[] {
  if (!existsSync(log)) {
    return [];
  }
  return readFileSync(log, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line) as YarnRun);
}
