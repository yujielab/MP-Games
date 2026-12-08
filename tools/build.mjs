// Assembles public/index.html from src/. Run: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => readFileSync(join(root, 'src', f), 'utf8');
const html = [
  src('head.html'),
  '<style>\n', src('fonts.css'), src('style.css'), src('fx.css'), '</style>\n</head>\n<body>\n',
  src('sprite.svg'), src('body.html'),
  '\n<script>\n', src('engine.js'), '</script>\n',
  '<script>\n', src('fx.js'), '</script>\n',
  '<script>\n', src('ui.js'), '</script>\n</body>\n</html>\n',
].join('');
mkdirSync(join(root, 'public'), { recursive: true });
writeFileSync(join(root, 'public', 'index.html'), html);
console.log(`public/index.html: ${(html.length / 1024).toFixed(1)} KiB`);
