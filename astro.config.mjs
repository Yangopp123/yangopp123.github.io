import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 留空的栏目页会输出 noindex；sitemap 在页面写盘之后生成，
 * 因此这里直接读取生成后的 meta，避免 sitemap 与 noindex 互相矛盾。
 */
function excludeNoindexPages(page) {
  try {
    const pathname = new URL(page).pathname;
    const file = join(process.cwd(), 'dist', pathname.replace(/^\//, ''), 'index.html');
    return !readFileSync(file, 'utf8').includes('name="robots" content="noindex');
  } catch {
    return true;
  }
}

export default defineConfig({
  site: 'https://yangoppai.live',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: excludeNoindexPages })],
});
