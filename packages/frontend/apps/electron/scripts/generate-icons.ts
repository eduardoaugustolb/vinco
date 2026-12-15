// Run with Bun, librsvg and ImageMagick when the shared brand artwork changes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../resources/icons/', import.meta.url)));
const render = (asset: string, size: number) =>
  execFileSync('rsvg-convert', [
    '-w',
    String(size),
    `../../../../brand/${asset}.svg`,
  ]);

function convert(input: Buffer, ...args: string[]) {
  execFileSync('magick', ['png:-', '-strip', ...args], { input });
}

function chunk(type: string, data: Buffer) {
  const header = Buffer.alloc(8);
  header.write(type);
  header.writeUInt32BE(data.length + 8, 4);
  return Buffer.concat([header, data]);
}

const icon = (size: number) => render('app-icon', size);
writeFileSync('icon.png', icon(1024));
for (const size of [64, 512]) {
  writeFileSync(`icon_${size}x${size}.png`, icon(size));
}
convert(
  icon(1024),
  '-define',
  'icon:auto-resize=256,128,64,48,32,16',
  'icon.ico'
);
const sizes = {
  icp4: 16,
  icp5: 32,
  icp6: 64,
  ic07: 128,
  ic08: 256,
  ic09: 512,
  ic10: 1024,
  ic11: 32,
  ic12: 64,
  ic13: 256,
  ic14: 512,
};
const entries = Object.entries(sizes).map(([type, size]) =>
  chunk(type, icon(size))
);
const icns = chunk('icns', Buffer.concat(entries));
assert.equal(icns.readUInt32BE(4), icns.length);
writeFileSync('icon.icns', icns);

convert(
  render('mark', 72),
  '-trim',
  '+repage',
  '-background',
  'none',
  '-gravity',
  'center',
  '-extent',
  '54x54',
  'tray-icon.png'
);
const paper = [
  '-background',
  '#FFFAF0',
  '-gravity',
  'center',
  '-alpha',
  'remove',
  '-alpha',
  'off',
  '-extent',
];
convert(render('logo', 256), ...paper, '650x278', 'installing.gif');
convert(render('logo', 234), ...paper, '328x628', 'BMP3:nsis-sidebar.bmp');
convert(
  render('logo', 300),
  ...paper,
  '1220x730-0+250',
  '-fill',
  '#E44321',
  '-draw',
  'polygon 549,377 646,377 618,349 628,339 673,384 628,429 618,419 646,391 549,391',
  '-write',
  'dmg-background@2x.png',
  '-resize',
  '50%',
  'dmg-background.png'
);
