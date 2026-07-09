// CHANGED: Add a focused compile-and-run harness for globe renderer tests.
// WHY: Globe rendering and controls need coverage without introducing a test runner.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const outDir = join('.tmp', 'globe-tests');
const tscBin = join('node_modules', 'typescript', 'bin', 'tsc');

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
  'src/globe/globe-drag-controls.test.ts',
  'src/globe/globe-visibility.test.ts',
];

const compile = spawnSync(process.execPath, [tscBin, ...compileArgs], {
  cwd: process.cwd(),
  stdio: 'inherit',
});

if (compile.status !== 0) {
  process.exit(compile.status ?? 1);
}

const testFiles = [
  join(outDir, 'globe', 'DayNightShader.test.js'),
  join(outDir, 'globe', 'globe-drag-controls.test.js'),
  join(outDir, 'globe', 'globe-visibility.test.js'),
];

for (const testFile of testFiles) {
  const test = spawnSync(process.execPath, [testFile], {
    cwd: process.cwd(),
    stdio: 'inherit',
  });

  if (test.status !== 0) {
    process.exit(test.status ?? 1);
  }
}
