#!/usr/bin/env node
// 올리지 않고 이 컴퓨터에서 상황판을 본다(화면 모양을 만들 때 쓴다). 127.0.0.1에만 열고 잠금은 없다.
//   node ops/local.mjs --꾸밈                          모두 지어낸 값(배포 · 통계까지 보인다)
//   node ops/local.mjs --대상=http://127.0.0.1:8787    그 주소를 진짜로 확인한다(토큰 없음 화면). --주기=초
//   --port=8790. 올린 곳의 잠금(src/worker.js)은 여기서 쓰지 않는다. 진짜 토큰은 읽지 않는다.
import http from 'node:http';
import { createBoard, 읽는답 } from './src/board.js';
import { 가짜세상, 메모함, 분 } from './test/fake.mjs';

const 말 = Object.fromEntries(process.argv.slice(2).map((a) => a.normalize('NFC').replace(/^--/, '').split(/=(.*)/s)));
const port = Number(말.port ?? 8790), 꾸밈 = '꾸밈' in 말, 주기 = Number(말.주기 ?? 300) * 1000;
if (!꾸밈 && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(말.대상 ?? '')) {
  console.error('쓰는 법: node ops/local.mjs --꾸밈  또는  --대상=http://127.0.0.1:8787 [--주기=초] [--port=8790]');
  process.exit(1);
}

let board;
if (꾸밈) {
  const 세상 = 가짜세상();
  board = createBoard({ 함: 메모함(), env: 세상.env, fetchImpl: 세상.fetch, now: () => 세상.때 });
  세상.때 -= 40 * 15 * 분;
  for (let i = 0; i < 40; i++) {
    세상.때 += 15 * 분;
    for (let j = 0; j < 3; j++) 세상.손님(세상.때 - 6 * 분 + j * 2000, 'ver-3', 100 + ((i * 7 + j * 131) % 900));
    await board.tick();
  }
} else {
  board = createBoard({ 함: 메모함(), env: { TARGET_URL: 말.대상 } });
  await board.tick();
  setInterval(() => board.tick(), 주기);
}

const server = http.createServer(async (req, res) => {
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host)) { res.writeHead(403).end(); return; }
  try {
    const out = await 읽는답(board, req.url.split('?')[0]);
    res.writeHead(out.status, { ...Object.fromEntries(out.headers), 'cache-control': 'no-store' }).end(await out.text());
  } catch {
    res.writeHead(500).end('고장');
  }
});
server.listen(port, '127.0.0.1', () => console.log(`상황판(${꾸밈 ? '지어낸 값' : 말.대상}): http://127.0.0.1:${port}/`));
