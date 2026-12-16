#!/usr/bin/env node
// 이 컴퓨터에서 오름길을 켜는 얇은 껍데기. Node 내장만 쓴다.
//   node server/local.mjs            가짜 자료로 켠다(키가 필요 없다). 기본.
//   node server/local.mjs --진짜     키 파일을 읽어 진짜 넥슨을 부른다.
//   --port=8787  --오늘=2026-12-27(가짜 자료일 때의 「오늘」)
//   한도를 바꿔 켜려면 환경 변수로: NEXON_PER_SEC · DAILY_BUDGET · CLIENT_PER_MIN · CLIENT_DAILY_CALLS · NEXON_TIMEOUT_MS
// 127.0.0.1에만 열어서 같은 와이파이의 다른 기기에서는 들어오지 못한다.
// 하는 일은 둘뿐이다: 화면 파일(web/ · lib/)을 내주기, 나머지는 server/worker.js에 그대로 넘기기.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createApp } from './worker.js';
import { kstDate } from './time.js';
import { 화면머리 } from './headers.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const 가짜오늘_기본 = '2026-12-27'; // 시즌 11일차. 가짜 자료에 길이 보이는 날
const 한도이름 = ['NEXON_PER_SEC', 'DAILY_BUDGET', 'CLIENT_PER_MIN', 'CLIENT_DAILY_CALLS', 'NEXON_TIMEOUT_MS'];
const 꼴 = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8' };
export class KeyFileError extends Error {
  constructor(message) { super(message); this.name = 'KeyFileError'; }
}

// 키 파일에서 키를 읽는다. 키는 돌려주기만 하고 찍지 않는다.
function 키읽기(home, env) {
  const 키집 = path.join(home, '.config', 'nexon');
  // 새 키(oreum_key, 서비스 단계 앱)를 먼저 쓰고, 그 파일이 없을 때만 옛 api_key
  const 이름 = ['oreum_key', 'api_key'].find((f) => fs.existsSync(path.join(키집, f))) || 'oreum_key';
  const 파일 = env.NEXON_KEY_FILE || path.join(키집, 이름);
  const 어디 = env.NEXON_KEY_FILE ? 'NEXON_KEY_FILE이 가리키는 파일' : `~/.config/nexon/${이름}`;
  if (!fs.existsSync(파일)) throw new KeyFileError(`키 파일이 없어요(${어디}). 넥슨 Open API에서 받은 키를 그 파일에 한 줄로 넣고 chmod 600 해 주세요. 키 없이 보려면 --진짜를 빼고 켜면 돼요.`);
  if (fs.statSync(파일).mode & 0o077) throw new KeyFileError(`키 파일을 다른 사람도 읽을 수 있어요(${어디}). chmod 600 한 뒤 다시 켜 주세요.`);
  const 키 = fs.readFileSync(파일, 'utf8').split(/\r?\n/)[0].trim();
  if (!키) throw new KeyFileError(`키 파일이 비어 있어요(${어디}).`);
  return 키;
}

// 화면 파일 내주기. web/ 과 lib/*.js, 루트 카드 만, 아는 꼴만. 그 밖은 모두 404
function 화면파일(pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { return null; }
  if (p.includes('\0') || p.includes('\\')) return null;
  const 칸 = p.split('/').slice(1);
  if (칸.some((s) => s === '' || s.startsWith('.')) && p !== '/') return null; // 빈 칸 · 숨은 파일 · 위 폴더(..)
  let 바탕, 파일;
  if (p === '/') { 바탕 = path.join(ROOT, 'web'); 파일 = path.join(바탕, 'index.html'); } else if (칸[0] === 'lib') {
    if (칸.length !== 2 || !칸[1].endsWith('.js')) return null;
    바탕 = path.join(ROOT, 'lib'); 파일 = path.join(바탕, 칸[1]);
  } else if (칸[0] === 'data') {
    if (칸.length !== 3 || 칸[1] !== 'routes' || !/^[a-z0-9-]+\.json$/.test(칸[2])) return null;
    바탕 = path.join(ROOT, 'data', 'routes'); 파일 = path.join(바탕, 칸[2]);
  } else { 바탕 = path.join(ROOT, 'web'); 파일 = path.join(바탕, ...칸); if (!path.extname(파일)) 파일 += '.html'; } // /road → road.html (올린 곳과 같게)
  if (!꼴[path.extname(파일)] || !파일.startsWith(바탕 + path.sep)) return null;
  try { return fs.statSync(파일).isFile() ? 파일 : null; } catch { return null; }
}
const ASSETS = {
  async fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('읽기만 돼요', { status: 405, headers: { allow: 'GET, HEAD', ...화면머리 } });
    const 파일 = 화면파일(new URL(request.url).pathname);
    if (!파일) return new Response('없는 주소예요', { status: 404, headers: { 'content-type': 꼴['.txt'], ...화면머리 } });
    return new Response(request.method === 'HEAD' ? null : fs.readFileSync(파일), { headers: { 'content-type': 꼴[path.extname(파일)], ...화면머리 } });
  },
};

// now = 서버가 볼 시계(밀리초). 넣지 않으면 벽시계. 시험은 분 · 날이 바뀌는 때를 골라 넣는다
export async function startLocal({ port = 8787, 진짜 = false, 오늘 = null, home = os.homedir(), env = process.env, log = console.log, now: 시계 = Date.now } = {}) {
  let app, workerEnv;
  const 한도 = Object.fromEntries(한도이름.filter((k) => env[k] != null && env[k] !== '').map((k) => [k, env[k]]));
  if (진짜) {
    app = createApp({ now: 시계 });
    workerEnv = { ...한도, NEXON_API_KEY: 키읽기(home, env), ASSETS };
  } else {
    // 가짜 자료: 넥슨 대신 test/fake의 지어낸 캐릭터가 답하고, 「오늘」도 시즌 안의 하루로 옮긴다. 인터넷에 나가지 않는다
    const { makeFakeNexon, FAKE_KEY } = await import('../test/fake/nexon.mjs');
    const 옮김 = Date.parse((오늘 || 가짜오늘_기본) + 'T00:00:00+09:00') - Date.parse(kstDate(시계()) + 'T00:00:00+09:00');
    const now = () => 시계() + 옮김; // 날만 옮기고 시 · 분 · 초는 그대로
    app = createApp({ fetchImpl: makeFakeNexon({ today: () => kstDate(now()) }).fetch, now });
    workerEnv = { ...한도, NEXON_API_KEY: FAKE_KEY, FAKE: '1', ASSETS };
  }

  const server = http.createServer(async (req, res) => {
    try {
      // 이 컴퓨터 이름으로 온 부름만 받는다(다른 사이트가 이름만 바꿔 이 서버를 부르는 것을 막는다)
      const 내이름 = [`127.0.0.1:${server.address().port}`, `localhost:${server.address().port}`];
      if (!내이름.includes(req.headers.host) || !req.url.startsWith('/')) { res.writeHead(403, { 'content-type': 꼴['.txt'] }).end('이 주소로는 들어올 수 없어요'); return; }
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (k !== 'cf-connecting-ip' && typeof v === 'string') headers.set(k, v);
      headers.set('cf-connecting-ip', req.socket.remoteAddress || '모름'); // 손님 주소는 손님이 보낸 글이 아니라 연결에서 읽는다
      const out = await app.fetch(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers }), workerEnv);
      res.writeHead(out.status, Object.fromEntries(out.headers));
      res.end(Buffer.from(await out.arrayBuffer()));
    } catch {
      if (!res.headersSent) res.writeHead(500, { 'content-type': 꼴['.txt'] });
      res.end('서버에 문제가 생겼어요');
    }
  });
  await new Promise((ok, 실패) => { server.once('error', 실패); server.listen(port, '127.0.0.1', ok); });
  const { address, port: 열린포트 } = server.address();
  log(`오름길이 켜졌어요: http://127.0.0.1:${열린포트}/  ` + (진짜 ? '(진짜 넥슨을 불러요 — 하루 몫이 줄어요)' : `(가짜 자료 · 가짜 오늘 ${오늘 || 가짜오늘_기본})`) + '  끄려면 Ctrl+C');
  return { server, address, port: 열린포트, close: () => new Promise((ok) => { server.closeAllConnections(); server.close(ok); }) };
}

// 명령으로 직접 불렀을 때만 켠다(시험이 함수만 가져다 쓸 때는 켜지 않는다)
const 직접부름 = (() => { try { return !!process.argv[1] && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url; } catch { return false; } })();
if (직접부름) {
  const opt = {};
  for (const a of process.argv.slice(2).map((s) => s.normalize('NFC'))) {
    if (a === '--진짜') opt.진짜 = true;
    else if (/^--port=\d{1,5}$/.test(a)) opt.port = Number(a.slice(7));
    else if (/^--오늘=\d{4}-\d{2}-\d{2}$/.test(a)) opt.오늘 = a.slice(5);
    else { console.error(`모르는 말: ${a}\n쓰는 법: node server/local.mjs [--진짜] [--port=8787] [--오늘=2026-12-27]`); process.exit(1); }
  }
  startLocal(opt).catch((e) => { console.error(e instanceof KeyFileError ? e.message : `켜지 못했어요: ${e.code || e.name}`); process.exit(2); });
}
