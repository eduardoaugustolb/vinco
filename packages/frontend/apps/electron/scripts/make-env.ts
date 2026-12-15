import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import debug from 'debug';
import { z } from 'zod';

const log = debug('affine:make-env');

const ReleaseTypeSchema = z.enum(['stable', 'beta', 'canary', 'internal']);

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..');
const ROOT = path.resolve(__dirname, '..');

const envBuildType = (process.env.BUILD_TYPE || 'canary').trim().toLowerCase();
const buildType = ReleaseTypeSchema.parse(envBuildType);
const stableBuild = buildType === 'stable';
const suffix = stableBuild ? '' : `-${buildType}`;
const productName = `Vinco${suffix}`;
// The original name keys the Electron profile, installer IDs and URL scheme.
const profileName = `AFFiNE${suffix}`;
const iconDir = path.join(ROOT, 'resources/icons');
const icoPath = path.join(iconDir, 'icon.ico');
const icnsPath = path.join(iconDir, 'icon.icns');
const iconX64PngPath = path.join(iconDir, 'icon_64x64.png');
const iconX512PngPath = path.join(iconDir, 'icon_512x512.png');
const iconPngPath = path.join(iconDir, 'icon.png');

log(`buildType=${buildType}, productName=${productName}, icoPath=${icoPath}`);

const {
  values: { arch, platform },
} = parseArgs({
  options: {
    arch: {
      type: 'string',
      description: 'The architecture to build for',
      default: process.arch,
    },
    platform: {
      type: 'string',
      description: 'The platform to build for',
      default: process.platform,
    },
  },
  allowPositionals: true,
  strict: false,
});

log(`parsed args: arch=${arch}, platform=${platform}`);

const appIdMap = {
  internal: 'pro.affine.internal',
  canary: 'pro.affine.canary',
  beta: 'pro.affine.beta',
  stable: 'pro.affine.app',
};

export {
  appIdMap,
  arch,
  buildType,
  icnsPath,
  iconPngPath,
  iconX64PngPath,
  iconX512PngPath,
  icoPath,
  platform,
  productName,
  profileName,
  REPO_ROOT,
  ROOT,
  stableBuild,
};
