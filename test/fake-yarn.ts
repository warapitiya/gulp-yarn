import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

/**
 * Put an executable named `yarn` (`yarn.cmd` on Windows) in `binDir`. It runs the recorder with
 * the current Node.js binary, so it needs no real yarn and nothing else on PATH.
 */
export function installFakeYarn(binDir: string): void {
  mkdirSync(binDir, { recursive: true });
  const recorder = path.join(binDir, 'recorder.cjs');
  writeFileSync(recorder, RECORDER);

  if (process.platform === 'win32') {
    writeFileSync(path.join(binDir, 'yarn.cmd'), `@"${process.execPath}" "${recorder}" %*\r\n`);
  } else {
    const yarn = path.join(binDir, 'yarn');
    writeFileSync(yarn, `#!/bin/sh\nexec "${process.execPath}" "${recorder}" "$@"\n`);
    chmodSync(yarn, 0o755);
  }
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
