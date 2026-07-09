// CHANGED: Add a focused compile-and-run harness for SettingsStore tests.
// WHY: Phase 4 settings persistence should be verified without requiring Tauri fs wiring.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const outDir = join('.tmp', 'settings-store-tests');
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
];

const compile = spawnSync(tscBin, compileArgs, {
  cwd: process.cwd(),
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (compile.status !== 0) {
  process.exit(compile.status ?? 1);
}

const test = spawnSync(
  process.execPath,
  [join(outDir, 'settings', 'settings-store.test.js')],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
  }
);

process.exit(test.status ?? 1);
