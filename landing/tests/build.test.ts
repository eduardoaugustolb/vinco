import { expect, test } from 'bun:test';

const output = new URL('../dist/', import.meta.url);
const html = await Bun.file(new URL('index.html', output)).text();
const localUrl = 'https://vinco.example';

test('a página estática inclui as seções, os assets locais e o link para Linux', async () => {
  expect(html).toContain('lang="pt-BR"');
  for (const section of ['recursos', 'baixar', 'duvidas']) {
    expect(html).toContain(`id="${section}"`);
    expect(html).toContain(`href="#${section}"`);
  }

  for (const [, path] of html.matchAll(/(?:src|href|data-src)="(\/[^"]+)"/g)) {
    expect(await Bun.file(new URL(path.slice(1), output)).exists()).toBe(true);
  }

  expect(html).toContain(
    process.env.VINCO_DOWNLOAD_URL ||
      'https://github.com/eduardoaugustolb/vinco/releases'
  );
  expect(html).toContain(`${localUrl}/compartilhar.jpg`);
});
