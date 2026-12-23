// 이 컴퓨터에서 켜는 껍데기(server/local.mjs) 시험. 진짜로 127.0.0.1에 켜고 불러 본다. 넥슨에는 나가지 않는다.
//   서버의 시계는 시험이 넣는다. 벽시계를 그대로 쓰면 시험을 돌린 때(분 · 날이 바뀌는 순간)에 따라 답이 달라질 수 있다.
//   다른 때로 돌려 보기: OREUM_TEST_START=2026-06-01T23:59:58.500+09:00 node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { startLocal } from '../server/local.mjs';

const 빈집 = () => fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-home-')); // 키 파일이 없는 집
// 머리글을 그대로 보내려고 fetch 대신 http를 쓴다
const 받기 = (port, 길, headers = {}) => new Promise((ok, 실패) => {
  const req = http.request({ host: '127.0.0.1', port, path: 길, method: 'GET', headers: { host: `127.0.0.1:${port}`, ...headers } }, (res) => {
    let 글 = '';
    res.setEncoding('utf8');
    res.on('data', (d) => { 글 += d; });
    res.on('end', () => ok({ status: res.statusCode, headers: res.headers, 글 }));
  });
  req.on('error', 실패);
  req.end();
});
const 우리 = { 'sec-fetch-site': 'same-origin' };
// 윈도우의 Node는 파일 권한을 늘 666(읽기 전용이면 444)으로 알려서 600인 키 파일을 만들 수 없다. 거기서만 건너뛰고, 다른 곳에서는 모두 잰다
const 권한못잼 = process.platform === 'win32' && '윈도우에는 파일 권한 600이 없어서 못 잰다';
const 시작때 = process.env.OREUM_TEST_START || '2026-06-01T10:00:05+09:00';
// 정한 때에서 시작해 진짜로 흐르는 시계(줄에서 기다리는 2초도 그대로 흐른다)
const 흐르는시계 = (글 = 시작때) => { const 바탕 = Date.parse(글), t0 = performance.now(); assert.ok(Number.isFinite(바탕), 'OREUM_TEST_START 꼴이 틀림'); return () => 바탕 + (performance.now() - t0); };
const 산길주소 = '/api/climb?name=' + encodeURIComponent('가짜눈사람');

test('키 파일이 없어도 켜지고, 첫 화면과 /api/climb이 200이다 (가짜 자료)', async (t) => {
  const 집 = 빈집(), 찍힌 = [];
  const s = await startLocal({ port: 0, now: 흐르는시계(), home: 집, env: {}, log: (m) => 찍힌.push(m) });
  t.after(() => s.close());
  assert.equal(s.address, '127.0.0.1');
  assert.equal(fs.readdirSync(집).length, 0);

  const 첫 = await 받기(s.port, '/');
  assert.equal(첫.status, 200);
  assert.match(첫.headers['content-type'], /^text\/html/);
  assert.match(첫.글, /Data based on NEXON Open API/);
  assert.match(첫.headers['content-security-policy'], /default-src 'none'/);

  const 산 = await 받기(s.port, 산길주소, 우리), j = JSON.parse(산.글);
  assert.equal(산.status, 200);
  assert.equal(j.가짜, true);
  assert.equal(j.이름, '가짜눈사람');
  assert.ok(j.길.length >= 4, '가짜 오늘은 시즌 안이어서 길이 보여야 한다');
  assert.match(찍힌.join('\n'), /가짜 자료/);
});

test('화면이 쓰는 파일만 내주고, 서버 코드 · 시험 자료 · 숨은 파일 · 폴더 밖은 내주지 않는다', async (t) => {
  const s = await startLocal({ port: 0, now: 흐르는시계(), home: 빈집(), env: {}, log: () => {} });
  t.after(() => s.close());
  for (const [길, 꼴] of [['/home.js', /javascript/], ['/character.js', /javascript/], ['/road', /text\/html/], ['/calc', /text\/html/], ['/about', /text\/html/], ['/c/abc', /text\/html/], ['/c/%EA%B0%80%EC%A7%9C%EB%88%88%EC%82%AC%EB%9E%8C?demo=1', /text\/html/], ['/style.css', /text\/css/], ['/lib/climb.js', /javascript/], ['/lib/table.js', /javascript/], ['/index.html', /text\/html/], ['/data/routes/jimyeong-gm.json', /application\/json/]]) {
    const r = await 받기(s.port, 길);
    assert.equal(r.status, 200, 길);
    assert.match(r.headers['content-type'], 꼴, 길);
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
  }
  for (const 길 of ['/server/worker.js', '/server/nexon.js', '/test/fake/characters.json', '/package.json', '/.git/config', '/lib/../package.json', '/lib/..%2Fpackage.json', '/..%2Fpackage.json',
    '/%2e%2e/package.json', '/lib/%2e%2e/server/worker.js', '/lib/..%5Cserver%5Cworker.js', '/lib/climb.js%00.html', '/data/routes/route.schema.json', '/data/routes/../../package.json', '/data/routes/nope.json', '/data/x.json', encodeURI('/없는파일.js'), '/nothing.js', '/lib/']) {
    assert.equal((await 받기(s.port, 길)).status, 404, 길);
  }
});

test('다른 이름(Host)으로 찾아온 부름과 우리 화면이 아닌 부름은 막는다', async (t) => {
  const s = await startLocal({ port: 0, now: 흐르는시계(), home: 빈집(), env: {}, log: () => {} });
  t.after(() => s.close());
  assert.equal((await 받기(s.port, '/', { host: 'evil.example' })).status, 403);
  assert.equal((await 받기(s.port, 산길주소, { ...우리, host: `evil.example:${s.port}` })).status, 403);
  assert.equal((await 받기(s.port, 산길주소)).status, 403); // 머리글 없이 바로 부름
  assert.equal((await 받기(s.port, 산길주소, { ...우리, host: `localhost:${s.port}` })).status, 200);
});

test('손님이 주소를 꾸며 보내도(cf-connecting-ip) 손님 한도를 피하지 못한다', async (t) => {
  const s = await startLocal({ port: 0, now: 흐르는시계(), home: 빈집(), env: {}, log: () => {} });
  t.after(() => s.close());
  let 끝 = null;
  for (let i = 0; i < 21; i++) 끝 = await 받기(s.port, 산길주소, { ...우리, 'cf-connecting-ip': '198.51.100.' + i });
  assert.equal(끝.status, 429);
});

test('--진짜: 키 파일이 없으면 켜지 않고, 무엇을 하면 되는지 알려 준다', async () => {
  await assert.rejects(startLocal({ port: 0, now: 흐르는시계(), 진짜: true, home: 빈집(), env: {}, log: () => {} }), (e) => e.name === 'KeyFileError' && /키 파일/.test(e.message));
});

test('--진짜: 키 파일을 읽되 어디에도 찍지 않는다', { skip: 권한못잼 }, async (t) => {
  const 집 = 빈집(), 키 = 'local_test_' + 'k'.repeat(40), 찍힌 = [];
  fs.mkdirSync(path.join(집, '.config', 'nexon'), { recursive: true });
  fs.writeFileSync(path.join(집, '.config', 'nexon', 'api_key'), 키 + '\n', { mode: 0o600 });
  const s = await startLocal({ port: 0, now: 흐르는시계(), 진짜: true, home: 집, env: {}, log: (m) => 찍힌.push(m) });
  t.after(() => s.close());
  assert.equal((await 받기(s.port, '/')).status, 200);
  assert.equal(찍힌.join('\n').includes('local_test_'), false);
  assert.match(찍힌.join('\n'), /진짜 넥슨/);
});

test('--진짜: oreum_key가 있으면 api_key보다 먼저 읽는다', { skip: 권한못잼 }, async (t) => {
  const 집 = 빈집();
  const 키집 = path.join(집, '.config', 'nexon');
  fs.mkdirSync(키집, { recursive: true });
  // 옛 파일은 남도 읽을 수 있게 둔다: 이 파일을 고르면 chmod 오류로 켜지지 않는다
  fs.writeFileSync(path.join(키집, 'api_key'), 'local_old_' + 'o'.repeat(40), { mode: 0o644 });
  fs.writeFileSync(path.join(키집, 'oreum_key'), 'local_new_' + 'n'.repeat(40), { mode: 0o600 });
  const s = await startLocal({ port: 0, now: 흐르는시계(), 진짜: true, home: 집, env: {}, log: () => {} });
  t.after(() => s.close());
  assert.equal((await 받기(s.port, '/')).status, 200);
});

test('--진짜: 남도 읽을 수 있는 키 파일은 쓰지 않는다', async () => {
  const 집 = 빈집();
  fs.mkdirSync(path.join(집, '.config', 'nexon'), { recursive: true });
  fs.writeFileSync(path.join(집, '.config', 'nexon', 'api_key'), 'local_test_' + 'k'.repeat(40), { mode: 0o644 });
  await assert.rejects(startLocal({ port: 0, now: 흐르는시계(), 진짜: true, home: 집, env: {}, log: () => {} }), (e) => e.name === 'KeyFileError' && /chmod 600/.test(e.message));
});

test('시계: 넣어 준 시계로만 돈다 — 가짜 오늘은 넣은 시계의 날을 시즌 안의 날로 옮긴 것이다', async (t) => {
  const s = await startLocal({ port: 0, now: 흐르는시계('2031-03-04T15:16:17+09:00'), home: 빈집(), env: {}, log: () => {} });
  t.after(() => s.close());
  const j = JSON.parse((await 받기(s.port, 산길주소, 우리)).글);
  assert.equal(j.받은때.slice(0, 16), '2026-12-27T06:16'); // 가짜 오늘 12/27의 15:16(한국) = 06:16(UTC)
  assert.equal(j.시즌.일차, 11);
});

test('한도 조절: 환경 변수로 준 한도가 서버에 그대로 간다', async (t) => {
  const s = await startLocal({ port: 0, now: 흐르는시계(), home: 빈집(), env: { CLIENT_PER_MIN: '2' }, log: () => {} });
  t.after(() => s.close());
  const 상태 = [];
  for (let i = 0; i < 3; i++) 상태.push((await 받기(s.port, 산길주소, 우리)).status);
  assert.deepEqual(상태, [200, 200, 429]);
});

// 멈춘 시계를 손으로 돌려, 분과 날이 바뀌는 바로 그 순간을 걸친다. 줄이 기다리지 않게 초당 한도를 크게 둔다(멈춘 시계에서는 기다림이 끝나지 않는다)
for (const 때 of ['2026-06-01T10:00:59.900+09:00', '2026-06-01T23:59:59.900+09:00', '2026-06-02T08:59:59.900+09:00', '2026-06-01T01:59:59.900+09:00']) {
  test(`손님 한도는 분 · 날이 바뀌는 순간을 걸쳐도 풀리지 않는다 (${때.slice(11, 23)})`, { timeout: 10000 }, async (t) => {
    const clock = { t: Date.parse(때) };
    const s = await startLocal({ port: 0, now: () => clock.t, home: 빈집(), env: { NEXON_PER_SEC: '500' }, log: () => {} });
    t.after(() => s.close());
    const 상태 = [];
    for (let i = 0; i < 10; i++) 상태.push((await 받기(s.port, 산길주소, 우리)).status);
    clock.t += 200; // 경계를 넘는다
    for (let i = 0; i < 11; i++) 상태.push((await 받기(s.port, 산길주소, 우리)).status);
    assert.deepEqual(상태, [...Array(20).fill(200), 429]);
  });
}
