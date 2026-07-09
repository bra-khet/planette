// CHANGED: Compile-and-run harness for settings controller, empty states, and window prefs.
// WHY: Phase 4 settings + empty-state slices should share one npm script without a full suite.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const outDir = join('.tmp', 'settings-tests');
const tscBin = process.platform === 'win32'
  ? join('node_modules', '.bin', 'tsc.cmd')
  : join('node_modules', '.bin', 'tsc');

rmSync(outDir, { recursive: true, force: true });

const compileArgs = [
  '--outDir',
  outDir,
  '--noEmit',
  'false',
  '--module',
  'NodeNext',
  '--moduleResolution',
  'NodeNext',
  '--target',
  'ES2022',
  '--strict',
  '--skipLibCheck',
  '--rootDir',
  'src',
  'src/settings/settings-store.test.ts',
  'src/settings/tauri-settings-storage.test.ts',
  'src/settings/window-prefs.test.ts',
  'src/state/settings-controller.test.ts',
  'src/ui/empty-states.test.ts',
];

const compile = spawnSync(tscBin, compileArgs, {
  cwd: process.cwd(),
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (compile.status !== 0) {
  process.exit(compile.status ?? 1);
}

const tests = [
  join(outDir, 'settings', 'settings-store.test.js'),
  join(outDir, 'settings', 'tauri-settings-storage.test.js'),
  join(outDir, 'settings', 'window-prefs.test.js'),
  join(outDir, 'state', 'settings-controller.test.js'),
  join(outDir, 'ui', 'empty-states.test.js'),
];

for (const testPath of tests) {
  const result = spawnSync(process.execPath, [testPath], {
    cwd: process.cwd(),
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

process.exit(0);
