---
'gulp-yarn': major
---

- Files other than `package.json` now pass through the stream instead of being dropped.
- Invalid options now throw a `PluginError` when `yarn()` is called, instead of erroring when the first `package.json` arrives. Names like `toString` or `constructor` are now rejected too.
- No more `DEP0190` deprecation warning on Node.js 24+.
- A yarn process that fails to start now emits a `PluginError` instead of crashing the gulp process, and a process killed by a signal reports that signal.
- TypeScript types are now generated from the source: the plugin returns a `Transform` stream (was typed as a TTY `ReadStream`).
