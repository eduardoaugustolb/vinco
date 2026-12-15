import { defineConfig } from 'astro/config';

const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  site:
    process.env.SITE_URL ||
    (productionDomain ? `https://${productionDomain}` : undefined),
  devToolbar: { enabled: false },
});
