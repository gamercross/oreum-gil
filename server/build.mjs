// 올릴 화면 파일을 dist/에 모은다: web/ 바로 아래 파일과 lib/*.js, 루트 카드(data/routes/*.json) 만. 바깥 패키지 없음.
//   하위 폴더(시안 따위)는 올리지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { 화면머리 } from './headers.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const 올릴꼴 = new Set(['.html', '.css', '.js', '.svg', '.ico', '.png', '.txt']);

export function build(out = path.join(ROOT, 'dist')) {
  fs.rmSync(out, { recursive: true, force: true });
  const 옮김 = (from, to, 고름) => {
    fs.mkdirSync(to, { recursive: true });
    for (const f of fs.readdirSync(from, { withFileTypes: true })) {
      if (f.isFile() && !f.name.startsWith('.') && 고름(path.extname(f.name))) fs.copyFileSync(path.join(from, f.name), path.join(to, f.name));
    }
  };
  옮김(path.join(ROOT, 'web'), out, (e) => 올릴꼴.has(e));
  옮김(path.join(ROOT, 'lib'), path.join(out, 'lib'), (e) => e === '.js');
  // 루트 카드(data/routes/<id>.json). 스키마는 올리지 않는다
  const 카드곳 = path.join(out, 'data', 'routes');
  fs.mkdirSync(카드곳, { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'data', 'routes'))) if (/^[a-z0-9-]+\.json$/.test(f)) fs.copyFileSync(path.join(ROOT, 'data', 'routes', f), path.join(카드곳, f));
  fs.writeFileSync(path.join(out, '_headers'), ['/*', ...Object.entries(화면머리).map(([k, v]) => `  ${k}: ${v}`), ''].join('\n'));
  return out;
}

if (process.argv[1] && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url) build();
