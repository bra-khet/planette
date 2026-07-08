// CHANGED: Add a focused compile-and-run harness for globe day/night shader tests.
// WHY: The Phase 1 renderer slice needs test coverage without introducing a test runner.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const outDir = join('.tmp', 'day-night-shader-tests');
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
  'src/globe/DayNightShader.test.ts',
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
  [join(outDir, 'globe', 'DayNightShader.test.js')],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
  }
);

process.exit(test.status ?? 1);
