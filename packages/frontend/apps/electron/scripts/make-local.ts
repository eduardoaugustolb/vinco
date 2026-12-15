import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { packageLocalAppImage } from './package-local';

const desktopDir = fileURLToPath(new URL('..', import.meta.url));
const repoDir = path.resolve(desktopDir, '../../../..');

if (process.platform !== 'linux')
  throw new Error('Build the local AppImage on Linux.');

async function run(
  args: string[],
  cwd = repoDir,
  extraEnv: Record<string, string> = {}
) {
  const code = await new Promise<number | null>((resolve, reject) => {
    const child = spawn('bun', args, {
      cwd,
      env: { ...process.env, ...extraEnv },
      stdio: 'inherit',
    });
    child.once('error', reject);
    child.once('exit', resolve);
  });
  if (code !== 0)
    throw new Error(`Build step failed (${code}): bun ${args.join(' ')}`);
}

await run(['packages/frontend/templates/build-edgeless.mjs']);
await run([
  '--preload',
  './tools/cli/src/bun-compat.ts',
  'tools/cli/src/affine.ts',
  'bundle',
  '-p',
  '@affine/electron-renderer',
]);
await run(['run', '--cwd', 'packages/frontend/native', 'build']);
await run(
  ['packages/frontend/apps/electron/scripts/build-layers.ts'],
  repoDir,
  { NODE_ENV: 'production' }
);

await fs.rm(path.join(desktopDir, 'resources/web-static'), {
  recursive: true,
  force: true,
});
await fs.cp(
  path.join(repoDir, 'packages/frontend/apps/electron-renderer/dist'),
  path.join(desktopDir, 'resources/web-static'),
  { recursive: true }
);

process.env.AFFINE_UNSIGNED_PACKAGE = '1';
await packageLocalAppImage();
