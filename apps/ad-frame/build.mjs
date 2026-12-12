// 広告の枠のページを dist に置く。まだ使っていない（GitHub Pages 版は広告を出さない。DEC-004）
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
mkdirSync(resolve(here, 'dist'), { recursive: true });
copyFileSync(resolve(here, 'src/index.html'), resolve(here, 'dist/index.html'));
console.log('ad-frame: dist/index.html');
