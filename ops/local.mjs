#!/usr/bin/env node
// 올리지 않고 이 컴퓨터에서 상황판을 본다(화면 모양을 만들 때 쓴다). 127.0.0.1에만 열고 잠금은 없다.
//   node ops/local.mjs --꾸밈                          모두 지어낸 값(배포 · 통계까지 보인다)
//   node ops/local.mjs --꾸밈=느림                     상태를 골라 본다: 잘됨 · 느림 · 한번 · 멈춤 · 모름 · 토큰없음 · 토큰끝 · 처음
//   node ops/local.mjs --대상=http://127.0.0.1:8787    그 주소를 진짜로 확인한다(토큰 없음 화면). --주기=초
//   --port=8790. 화면에 붙는 머리글(CSP)은 올린 것과 같다. 진짜 토큰은 읽지 않는다.
//   --잠금    올린 곳과 같은 들머리(src/worker.js: 잠금 → 길 → 머리글)를 그대로 거친다. 올리기 전에 비밀번호 창을 브라우저로 미리 볼 때 쓴다.
//             비밀번호는 환경 변수 BOARD_PASSWORD에서만 읽고 어디에도 찍지 않는다(없거나 20자가 안 되면 올린 곳처럼 모두 잠긴다).
//             이 컴퓨터는 https가 아니라서 여기서만 평문을 받는다. 예: BOARD_PASSWORD="$(security find-generic-password -s oreum-gil-board-password -w)" node ops/local.mjs --꾸밈 --잠금
import http from 'node:http';
import { createBoard, 읽는답 } from './src/board.js';
import { 머리, 화면머리, createWorker } from './src/worker.js';
import { createLock } from './src/lock.js';
import { 가짜세상, 메모함, 분, 하루 } from './test/fake.mjs';

const 말 = Object.fromEntries(process.argv.slice(2).map((a) => a.normalize('NFC').replace(/^--/, '').split(/=(.*)/s)));
const port = Number(말.port ?? 8790), 꾸밈 = '꾸밈' in 말, 잠금 = '잠금' in 말, 주기 = Number(말.주기 ?? 300) * 1000, 꼴 = 말.꾸밈 || '잘됨';
const 꼴들 = ['잘됨', '느림', '한번', '멈춤', '모름', '토큰없음', '토큰끝', '처음'];
if ((!꾸밈 && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(말.대상 ?? '')) || (꾸밈 && !꼴들.includes(꼴))) {
  console.error(`쓰는 법: node ops/local.mjs --꾸밈[=${꼴들.join('|')}]  또는  --대상=http://127.0.0.1:8787 [--주기=초] [--port=8790] [--잠금]`);
  process.exit(1);
}

// 지어낸 지난 열흘: 배포 다섯, 날마다 손님 부름 40 ~ 70번. 숫자는 모두 꾸민 것이다
function 지난날(세상) {
  const 배포 = (id, 때, 판, 이름) => ({ id, created_on: 때, source: 'wrangler', versions: [{ version_id: 판, percentage: 100 }], annotations: { 'workers/triggered_by': 'deployment', 'workers/message': 이름 } });
  const 커밋 = (글자, 제목, 때) => ({ sha: 글자.repeat(40), commit: { message: 제목, committer: { date: 때 } } });
  세상.배포목록.unshift(배포('d-a', '2026-12-09T00:30:00Z', 'ver-a', '길 그림 고침 (#12)'), 배포('d-b', '2026-12-14T22:00:00Z', 'ver-b', '이름 칸 넓힘 (#14)'));
  세상.커밋들.push(커밋('e', '이름 칸 넓힘 (#14)', '2026-12-14T21:50:00Z'), 커밋('d', '길 그림 고침 (#12)', '2026-12-09T00:20:00Z'));
  const 올린때 = 세상.배포목록.map((d) => [Date.parse(d.created_on), d.versions[0].version_id]);
  const 판 = (t) => 올린때.findLast(([때]) => 때 <= t)?.[1] ?? 'ver-a';
  const 폭 = { 'ver-a': [110, 620], 'ver-b': [150, 560], 'ver-1': [100, 740], 'ver-2': [220, 2500], 'ver-3': [90, 880] };
  let 씨 = 7;
  const 주사위 = () => (씨 = (씨 * 1103515245 + 12345) % 2147483648) / 2147483648;
  세상.꾸민손님 = (t) => { const v = 판(t), [낮, 높] = 폭[v]; 세상.손님(t, v, Math.round(낮 + (높 - 낮) * 주사위() ** 2)); };
  const 끝 = 세상.때 - 10 * 60 * 분;
  for (let t = Date.parse('2026-12-09T01:00:00Z'); t < 끝; t += Math.round((하루 / (40 + 30 * 주사위())) * (0.6 + 0.8 * 주사위()))) 세상.꾸민손님(t);
}

let board;
if (꾸밈) {
  const 세상 = 가짜세상();
  if (꼴 === '토큰없음') delete 세상.env.CF_API_TOKEN;
  board = createBoard({ 함: 메모함(), env: 세상.env, fetchImpl: 세상.fetch, now: () => 세상.때 });
  if (꼴 !== '처음') {
    지난날(세상);
    세상.때 -= 40 * 15 * 분;
    for (let i = 0; i < 40; i++) {
      세상.때 += 15 * 분;
      for (let j = 0; j < 3; j++) 세상.꾸민손님(세상.때 - 6 * 분 + j * 2000);
      await board.tick();
    }
    const 더 = async (n) => { for (let i = 0; i < n; i++) { 세상.때 += 5 * 분; await board.tick(); } };
    if (꼴 === '느림') { 세상.걸림 = 4200; await 더(1); }
    if (꼴 === '한번') { 세상.서버코드 = 503; await 더(1); }
    if (꼴 === '멈춤') { 세상.서버코드 = 503; await 더(3); }
    if (꼴 === '모름') 세상.때 += 40 * 분;
    // 토큰이 끝나고 26시간: 확인은 돌지만 배포 · 통계는 못 읽는다. 받다 만 날이 어제가 된다
    if (꼴 === '토큰끝') { 세상.토큰끝 = true; await 더(26 * 12); }
  }
} else {
  board = createBoard({ 함: 메모함(), env: { TARGET_URL: 말.대상 } });
  await board.tick();
  setInterval(() => board.tick(), 주기);
}

// --잠금: 올린 곳의 들머리를 그대로 쓴다. 쌓는 곳(Durable Object) 자리에는 이 컴퓨터의 상황판을 끼운다
const 들머리 = 잠금 ? createWorker(createLock({ 평문도: true })) : null;
const 들env = { BOARD_PASSWORD: process.env.BOARD_PASSWORD, BOARD: { idFromName: (n) => n, get: () => ({ fetch: async (url) => 읽는답(board, new URL(url).pathname) }) } };

const server = http.createServer(async (req, res) => {
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host)) { res.writeHead(403).end(); return; }
  if (들머리) {
    try {
      const headers = new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === 'string'));
      const out = await 들머리.fetch(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers }), 들env);
      res.writeHead(out.status, Object.fromEntries(out.headers)).end(req.method === 'HEAD' ? undefined : Buffer.from(await out.arrayBuffer()));
    } catch {
      res.writeHead(500).end('고장');
    }
    return;
  }
  try {
    const out = await 읽는답(board, req.url.split('?')[0]);
    const 틀 = out.headers.get('content-type')?.startsWith('text/html') ? await 화면머리() : 머리;
    res.writeHead(out.status, { ...틀, 'content-type': out.headers.get('content-type') }).end(await out.text());
  } catch {
    res.writeHead(500).end('고장');
  }
});
const 비번됨 = typeof process.env.BOARD_PASSWORD === 'string' && process.env.BOARD_PASSWORD.length >= 20;
server.listen(port, '127.0.0.1', () => console.log(`상황판(${꾸밈 ? `지어낸 값 · ${꼴}` : 말.대상}${잠금 ? ` · 잠금 켬 · 비밀번호 ${비번됨 ? '있음' : '없음(또는 20자가 안 됨): 모두 잠겨요'}` : ''}): http://127.0.0.1:${port}/`));
