import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { api, utils } from '@electron-forge/core';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerAppImage } from '@reforged/maker-appimage';

export async function packageLocalAppImage() {
  const desktopDir = fileURLToPath(new URL('..', import.meta.url));
  const repoDir = path.resolve(desktopDir, '../../../..');
  const source = JSON.parse(
    await fs.readFile(path.join(desktopDir, 'package.json'), 'utf8')
  );
  const stage = await fs.mkdtemp(
    path.join(os.tmpdir(), 'affine-local-appimage-')
  );
  const dependencies: Record<string, string> = {};
  for (const name of Object.keys(source.dependencies)) {
    const installed = JSON.parse(
      await fs.readFile(
        path.join(repoDir, 'node_modules', name, 'package.json'),
        'utf8'
      )
    );
    dependencies[name] = installed.version;
  }
  const electron = JSON.parse(
    await fs.readFile(
      path.join(repoDir, 'node_modules/electron/package.json'),
      'utf8'
    )
  );
  await fs.writeFile(
    path.join(stage, 'package.json'),
    JSON.stringify({
      name: 'affine-local-desktop',
      version: source.version,
      description: source.description,
      author: source.author,
      license: 'MIT',
      main: 'dist/main.js',
      dependencies,
      devDependencies: { electron: electron.version },
    })
  );
  try {
    const code = await new Promise<number | null>((resolve, reject) => {
      const child = spawn('bun', ['install', '--ignore-scripts', '--no-save'], {
        cwd: stage,
        stdio: 'inherit',
      });
      child.once('error', reject);
      child.once('exit', resolve);
    });
    if (code !== 0)
      throw new Error('Could not prepare AppImage runtime dependencies.');
    await fs.cp(path.join(desktopDir, 'dist'), path.join(stage, 'dist'), {
      recursive: true,
    });
    await fs.cp(
      path.join(desktopDir, 'resources'),
      path.join(stage, 'resources'),
      { recursive: true }
    );
    const base = (
      await import(
        pathToFileURL(path.join(desktopDir, 'forge.config.mjs')).href
      )
    ).default as ForgeConfig;
    const appImage = base.makers?.find(
      maker => 'name' in maker && maker.name === '@reforged/maker-appimage'
    );
    if (!appImage || !('config' in appImage))
      throw new Error('AppImage configuration is missing.');
    const config: ForgeConfig = {
      ...base,
      packagerConfig: {
        ...base.packagerConfig,
        name: 'Vinco',
        executableName: 'Vinco',
        appBundleId: 'pro.affine.local',
        protocols: [{ name: 'Vinco', schemes: ['affine-local'] }],
        asar: { unpack: '**/*.node' },
        extraResource: [
          './resources/app-update.yml',
          './resources/affine.metainfo.xml',
        ]
          .map(file => path.join(desktopDir, file))
          .concat(
            path.join(repoDir, 'LICENSE'),
            path.join(repoDir, 'LICENSE-MIT')
          ),
      },
      makers: [
        new MakerAppImage(
          {
            ...appImage.config,
            options: {
              ...appImage.config.options,
              bin: 'Vinco',
              productName: 'Vinco',
              genericName: 'Vinco',
              mimeType: ['x-scheme-handler/affine-local'],
            },
          },
          ['linux']
        ),
      ],
      plugins: base.plugins?.filter(plugin => plugin instanceof FusesPlugin),
      hooks: {
        readPackageJson: async (_config, packageJson) => {
          // Keep existing local workspaces and sessions in the same profile.
          packageJson.productName = 'AFFiNE-Local';
        },
      },
    };
    utils.registerForgeConfigForDirectory(stage, config);
    const results = await api.make({
      dir: stage,
      interactive: false,
      outDir: path.join(desktopDir, 'out/local-ai'),
    });
    for (const result of results)
      for (const artifact of result.artifacts) console.log(artifact);
    return results;
  } finally {
    utils.unregisterForgeConfigForDirectory(stage);
    await fs.rm(stage, { recursive: true, force: true });
  }
}
