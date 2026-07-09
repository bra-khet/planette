// CHANGED: Add a focused compile-and-run harness for friend-dot renderer tests.
// WHY: The Phase 2 globe marker slice needs Node-testable coverage before Three scene wiring.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const outDir = join('.tmp', 'friend-dot-tests');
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
  'ES2020',
  '--strict',
  '--skipLibCheck',
  '--rootDir',
  'src',
  'src/globe/friend-dots.test.ts',
  'src/globe/friend-dot-tooltip.test.ts',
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
  [join(outDir, 'globe', 'friend-dots.test.js')],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
  }
);

if (test.status !== 0) {
  process.exit(test.status ?? 1);
}

const tooltipTest = spawnSync(
  process.execPath,
  [join(outDir, 'globe', 'friend-dot-tooltip.test.js')],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
  }
);

process.exit(tooltipTest.status ?? 1);
