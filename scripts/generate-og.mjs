import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'public/og-card.png');

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f5f1e8"/>
  <circle cx="1230" cy="-20" r="370" fill="#ead0c2" opacity="0.68"/>
  <circle cx="-80" cy="700" r="260" fill="#e3d9c9" opacity="0.72"/>
  <rect x="80" y="74" width="68" height="68" rx="17" fill="#a8462c"/>
  <text x="114" y="123" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="48" font-weight="700" fill="#f8f3e9">Y</text>
  <text x="170" y="101" font-family="Consolas, monospace" font-size="19" font-weight="700" letter-spacing="3" fill="#a8462c">PERSONAL NOTEBOOK</text>
  <text x="170" y="131" font-family="'Microsoft YaHei', sans-serif" font-size="18" letter-spacing="4" fill="#61665f">个人博客</text>
  <text x="80" y="292" font-family="'Noto Serif SC', SimSun, 'Microsoft YaHei', serif" font-size="82" font-weight="700" fill="#20251f">把想法写下来，</text>
  <text x="80" y="404" font-family="'Noto Serif SC', SimSun, 'Microsoft YaHei', serif" font-size="82" font-weight="700" fill="#a8462c">让它们慢慢长成文章。</text>
  <line x1="82" y1="523" x2="1118" y2="523" stroke="#d3cabb" stroke-width="2"/>
  <text x="80" y="579" font-family="Consolas, monospace" font-size="28" font-weight="700" letter-spacing="1" fill="#20251f">yangoppai.live</text>
  <text x="1120" y="577" text-anchor="end" font-family="Consolas, monospace" font-size="18" letter-spacing="2" fill="#61665f">YANG'S BLOG</text>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(output);
console.log(`Generated ${output}`);
