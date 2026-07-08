// CHANGED: Add a focused compile-and-run harness for QR export tests.
// WHY: The payload contract and QR preview wrapper should stay verifiable without Tauri wiring.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const outDir = join('.tmp', 'qr-generator-tests');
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
  'ES2022',
  '--strict',
  '--skipLibCheck',
  '--rootDir',
  'src',
  'src/import-export/qr-generator.test.ts',
  'src/import-export/qr-preview.test.ts',
];

const compile = spawnSync(process.execPath, [tscBin, ...compileArgs], {
  cwd: process.cwd(),
  stdio: 'inherit',
});

if (compile.status !== 0) {
  process.exit(compile.status ?? 1);
}

for (const testFile of ['qr-generator.test.js', 'qr-preview.test.js']) {
  const test = spawnSync(
    process.execPath,
    [join(outDir, 'import-export', testFile)],
    {
      cwd: process.cwd(),
      stdio: 'inherit',
    }
  );

  if (test.status !== 0) {
    process.exit(test.status ?? 1);
  }
}

console.log('qr export tests passed');
