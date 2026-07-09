// CHANGED: Add a focused compile-and-run harness for importer tests.
// WHY: Phase 3 import schema validation should be verified without QR, UI, or Tauri wiring.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const outDir = join('.tmp', 'importer-tests');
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
  'src/import-export/importer.test.ts',
  'src/import-export/import-actions.test.ts',
  'src/import-export/file-import.test.ts',
  'src/import-export/clipboard.test.ts',
  'src/import-export/camera-scan.test.ts',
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
  [join(outDir, 'import-export', 'importer.test.js')],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
  }
);

if (test.status !== 0) {
  process.exit(test.status ?? 1);
}

const actionsTest = spawnSync(
  process.execPath,
  [join(outDir, 'import-export', 'import-actions.test.js')],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
  }
);

if (actionsTest.status !== 0) {
  process.exit(actionsTest.status ?? 1);
}

const fileImportTest = spawnSync(
  process.execPath,
  [join(outDir, 'import-export', 'file-import.test.js')],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
  }
);

if (fileImportTest.status !== 0) {
  process.exit(fileImportTest.status ?? 1);
}

const clipboardImportTest = spawnSync(
  process.execPath,
  [join(outDir, 'import-export', 'clipboard.test.js')],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
  }
);

if (clipboardImportTest.status !== 0) {
  process.exit(clipboardImportTest.status ?? 1);
}

const cameraScanImportTest = spawnSync(
  process.execPath,
  [join(outDir, 'import-export', 'camera-scan.test.js')],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
  }
);

process.exit(cameraScanImportTest.status ?? 1);
