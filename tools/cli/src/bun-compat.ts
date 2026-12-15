import { createRequire } from 'node:module';

// require-like uses Module._load with synthetic parent modules, which returns
// undefined under Bun for vanilla-extract's CSS evaluation. Use the public
// createRequire API for that build-time helper instead.
if (process.versions.bun) {
  const require = createRequire(import.meta.url);
  const evaluation = require.resolve('eval');
  const helper = createRequire(evaluation).resolve('require-like');
  require(helper);
  const cached = require.cache[helper];
  if (cached) cached.exports = (filename: string) => createRequire(filename);
}
