import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'public/og-card.png');
const cover = resolve(root, 'src/assets/cover-rooftop.jpg');

const backdrop = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f7f4ec"/>
  <circle cx="1160" cy="20" r="330" fill="#def2fa"/>
  <circle cx="760" cy="620" r="250" fill="#faeccb" opacity="0.68"/>
  <rect width="16" height="630" fill="#58b8de"/>
  <text x="64" y="91" font-family="Consolas, monospace" font-size="18" font-weight="700" letter-spacing="3" fill="#b44732">YANG'S JOURNAL / 个人杂志</text>
  <text x="64" y="131" font-family="Georgia, 'Times New Roman', serif" font-size="24" fill="#5c6c73">Vol. 01 · 2026</text>
  <text x="58" y="274" font-family="'Noto Serif SC', SimSun, 'Microsoft YaHei', serif" font-size="82" font-weight="700" letter-spacing="-3" fill="#172830">把日子，写成</text>
  <text x="58" y="390" font-family="'Noto Serif SC', SimSun, 'Microsoft YaHei', serif" font-size="82" font-weight="700" letter-spacing="-3" fill="#b44732">值得重读的句子。</text>
  <line x1="64" y1="468" x2="780" y2="468" stroke="#d8d0c2" stroke-width="2"/>
  <text x="64" y="526" font-family="'Microsoft YaHei', sans-serif" font-size="25" letter-spacing="3" fill="#172830">随笔 · 记录 · 议论文</text>
  <text x="62" y="583" font-family="Consolas, monospace" font-size="27" font-weight="700" fill="#167d9c">yangoppai.live</text>
  <rect x="807" y="34" width="346" height="562" rx="22" fill="#fffaf1" stroke="#d8d0c2" stroke-width="2" transform="rotate(1.2 980 315)"/>
  <rect x="905" y="22" width="140" height="24" rx="2" fill="#f1bd57" transform="rotate(-2.5 975 34)"/>
</svg>`);

const coverCard = await sharp(cover)
  .resize(322, 534, { fit: 'cover', position: 'centre' })
  .png()
  .toBuffer();

const radiusMask = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="322" height="534"><rect width="322" height="534" rx="15" fill="#fff"/></svg>',
);

const roundedCover = await sharp(coverCard)
  .composite([{ input: radiusMask, blend: 'dest-in' }])
  .png()
  .toBuffer();

await sharp(backdrop)
  .composite([{ input: roundedCover, left: 819, top: 48 }])
  .png({ compressionLevel: 9 })
  .toFile(output);

console.log(`Generated ${output}`);
