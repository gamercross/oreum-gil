// 잠금: 확인이 안 되면 숫자가 하나도 안 나간다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorker } from '../src/worker.js';
import { createLock } from '../src/lock.js';
import { Board } from '../src/worker.js';
import { 가짜세상, 메모함, 처음, 분 } from './fake.mjs';
import { createBoard, 읽는답 } from '../src/board.js';

const 팀 = 'https://testteam.cloudflareaccess.com', 대상 = 'aud-tag-test', 주인 = 'owner@example.com';
const 열쇠쌍 = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const 진짜 = await 열쇠쌍(), 남 = await 열쇠쌍();
const 공개 = { ...(await crypto.subtle.exportKey('jwk', 진짜.publicKey)), kid: 'k1' };
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');

async function 표({ 덧 = {}, 머리 = {}, 열쇠 = 진짜 } = {}) {
  const 속 = b64({ alg: 'RS256', kid: 'k1', ...머리 }) + '.' + b64({ iss: 팀, aud: [대상], email: 주인, exp: 처음 / 1000 + 600, nbf: 처음 / 1000 - 10, ...덧 });
  return 속 + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', 열쇠.privateKey, new TextEncoder().encode(속))).toString('base64url');
}
const 잠금 = () => createLock({ now: () => 처음, fetchImpl: async (u) => (u === 팀 + '/cdn-cgi/access/certs' ? Response.json({ keys: [공개] }) : new Response('', { status: 404 })) });
const access = { ACCESS_TEAM_DOMAIN: 팀, ACCESS_AUD: 대상, ACCESS_EMAIL: 주인 };
const 길들 = ['/', '/api/board', '/api/status', '/csv/checks.csv', '/csv/deploys.csv', '/csv/days.csv', '/tick', '/read', '/favicon.ico', '/x?a=1'];

// 숫자가 쌓여 있는 진짜 상황판
async function 채운env(덧) {
  const 세상 = 가짜세상(), 함 = 메모함();
  const board = createBoard({ 함, env: 세상.env, fetchImpl: 세상.fetch, now: () => 세상.때 });
  for (let i = 0; i < 3; i++) { 세상.때 += 5 * 분; await board.tick(); }
  const 간곳 = [];
  const BOARD = { idFromName: (n) => n, get: () => ({ fetch: async (url, init) => { const p = new URL(url).pathname; 간곳.push((init?.method ?? 'GET') + ' ' + p); return p === '/tick' ? new Response('ok') : 읽는답(board, p); } }) };
  return { BOARD, 간곳, ...덧 };
}
const 부르기 = (worker, env, 길, headers = {}, method = 'GET') => worker.fetch(new Request('https://board.test' + 길, { method, headers }), env);

async function 모두잠김(env, headers = {}, status = 403) {
  const worker = createWorker(잠금());
  for (const 길 of 길들) {
    const res = await 부르기(worker, env, 길, headers);
    assert.equal(res.status, status, 길);
    const 몸 = await res.text();
    assert.equal(몸, '잠겨 있어요.', 길);
    assert.doesNotMatch(몸, /\d/, 길);
  }
  assert.deepEqual(env.간곳, []); // 쌓는 곳에 묻지도 않는다
}

test('잠금 설정이 하나도 없으면 모든 길이 잠긴다(숫자 0)', async () => {
  await 모두잠김(await 채운env({}));
  await 모두잠김(await 채운env({}), { 'cf-access-jwt-assertion': await 표() });
});

test('Access 설정이 덜 되면 잠긴다. 짧은 비밀번호도 잠긴다', async () => {
  for (const 덜 of [{ ACCESS_TEAM_DOMAIN: 팀 }, { ACCESS_TEAM_DOMAIN: 팀, ACCESS_AUD: 대상 }, { ACCESS_AUD: 대상, ACCESS_EMAIL: 주인 }]) await 모두잠김(await 채운env(덜), { 'cf-access-jwt-assertion': await 표() });
  await 모두잠김(await 채운env({ BOARD_PASSWORD: 'short' }), { authorization: 'Basic ' + Buffer.from('me:short').toString('base64') });
});

test('Access를 걸었는데 표가 없거나 꾸민 것이면 잠긴다', async () => {
  const env = await 채운env(access);
  await 모두잠김(env);
  const 바른 = await 표(), [h, p, s] = 바른.split('.');
  const 나쁜것 = {
    다른열쇠: await 표({ 열쇠: 남 }),
    지남: await 표({ 덧: { exp: 처음 / 1000 - 1 } }),
    아직: await 표({ 덧: { nbf: 처음 / 1000 + 600 } }),
    남의앱: await 표({ 덧: { aud: ['other'] } }),
    남의팀: await 표({ 덧: { iss: 'https://other.cloudflareaccess.com' } }),
    다른사람: await 표({ 덧: { email: 'stranger@example.com' } }),
    고친속: h + '.' + b64({ iss: 팀, aud: 대상, email: 주인, exp: 9e9 }) + '.' + s,
    서명없음: b64({ alg: 'none', kid: 'k1' }) + '.' + p + '.',
    모르는kid: await 표({ 머리: { kid: 'k9' } }),
    엉터리: 'a.b.c',
  };
  for (const [이름, t] of Object.entries(나쁜것)) {
    const res = await 부르기(createWorker(잠금()), env, '/api/board', { 'cf-access-jwt-assertion': t });
    assert.equal(res.status, 403, 이름);
  }
  // Access 쪽 열쇠를 못 받아도 잠긴 채다
  const 끊김 = createWorker(createLock({ now: () => 처음, fetchImpl: async () => { throw new Error('down'); } }));
  assert.equal((await 부르기(끊김, env, '/', { 'cf-access-jwt-assertion': 바른 })).status, 403);
  assert.deepEqual(env.간곳, []);
});

test('Access를 걸었으면 비밀번호로는 안 열린다', async () => {
  const 비번 = 'x'.repeat(32);
  await 모두잠김(await 채운env({ ...access, BOARD_PASSWORD: 비번 }), { authorization: 'Basic ' + Buffer.from('me:' + 비번).toString('base64') });
});

test('주인의 표면 열린다. 대소문자는 가리지 않는다', async () => {
  const env = await 채운env(access), worker = createWorker(잠금());
  const headers = { 'cf-access-jwt-assertion': await 표({ 덧: { email: 'Owner@Example.com' } }) };
  for (const 길 of ['/', '/api/board', '/api/status', '/csv/checks.csv', '/csv/deploys.csv', '/csv/days.csv']) {
    const res = await 부르기(worker, env, 길, headers);
    assert.equal(res.status, 200, 길);
    assert.match(await res.text(), /\d/, 길);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  }
  assert.equal((await 부르기(worker, env, '/tick', headers)).status, 404); // 안쪽 길은 밖에서 못 부른다
  assert.equal((await 부르기(worker, env, '/toString', headers)).status, 404);
  assert.equal((await 부르기(worker, env, '/', headers, 'POST')).status, 405);
  assert.ok(env.간곳.every((x) => !x.includes('/tick')));
});

test('자동화의 서비스 표는 상태 길만 연다', async () => {
  const env = await 채운env({ ...access, ACCESS_SERVICE_ID: 'svc.access' }), worker = createWorker(잠금());
  const headers = { 'cf-access-jwt-assertion': await 표({ 덧: { email: undefined, common_name: 'svc.access' } }) };
  const res = await 부르기(worker, env, '/api/status', headers);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).상태, '정상');
  for (const 길 of 길들.filter((p) => p !== '/api/status')) assert.equal((await 부르기(worker, env, 길, headers)).status, 403, 길);
  const 남의것 = { 'cf-access-jwt-assertion': await 표({ 덧: { email: undefined, common_name: 'else.access' } }) };
  assert.equal((await 부르기(worker, env, '/api/status', 남의것)).status, 403);
});

test('긴 비밀번호(고른 길): 20자 넘는 비밀번호만 연다', async () => {
  const 비번 = 'p'.repeat(24), env = await 채운env({ BOARD_PASSWORD: 비번 }), worker = createWorker(잠금());
  const 머리 = (pw) => ({ authorization: 'Basic ' + Buffer.from('me:' + pw).toString('base64') });
  await 모두잠김(await 채운env({ BOARD_PASSWORD: 비번 }), {}, 401);
  const 틀림 = await 부르기(worker, env, '/', 머리(비번 + 'q'));
  assert.equal(틀림.status, 401);
  assert.doesNotMatch(await 틀림.text(), /\d/);
  assert.match(틀림.headers.get('www-authenticate'), /^Basic /);
  assert.equal((await 부르기(worker, env, '/', 머리(비번))).status, 200);
});

// ── 긴 비밀번호 길(2026-12-22 고름): 비밀번호 없이는 자료가 한 글자도 안 나간다 ──
// 시험 때마다 새로 만든 값이라 어디에도 적히지 않는다
const 새비번 = () => Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString('base64');
const 기본 = (pw, 이름 = 'me') => 'Basic ' + Buffer.from(이름 + ':' + pw).toString('base64');
const 방법들 = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'];
const 잠긴머리 = ['cache-control', 'content-type', 'strict-transport-security', 'www-authenticate', 'x-content-type-options'];

test('비밀번호 없이는 어느 길 · 어느 방법으로도 한 글자도 안 나가고, 쌓는 곳에 묻지도 않는다', async () => {
  const env = await 채운env({ BOARD_PASSWORD: 새비번() }), worker = createWorker(잠금());
  for (const 방법 of 방법들) for (const 길 of 길들) {
    const res = await 부르기(worker, env, 길, {}, 방법);
    assert.equal(res.status, 401, 방법 + ' ' + 길);
    assert.equal(await res.text(), '잠겨 있어요.', 방법 + ' ' + 길);
    assert.deepEqual([...res.headers.keys()].sort(), 잠긴머리, 방법 + ' ' + 길);
  }
  assert.deepEqual(env.간곳, []);
});

test('잠긴 답은 쌓인 것과 상관없이 글자 하나 다르지 않다: 숫자가 찬 상황판과, 건드리면 터지는 빈 상황판', async () => {
  const 비번 = 새비번(), 찬 = await 채운env({ BOARD_PASSWORD: 비번 });
  const 빈 = { BOARD_PASSWORD: 비번, BOARD: { idFromName: () => { throw new Error('잠긴 채로 쌓는 곳을 찾음'); }, get: () => { throw new Error('잠긴 채로 쌓는 곳을 부름'); } } };
  const 꼴 = async (env, 길, headers) => { const r = await 부르기(createWorker(잠금()), env, 길, headers); return JSON.stringify([r.status, [...r.headers].sort(), await r.text()]); };
  for (const headers of [{}, { authorization: 기본(비번 + 'x') }, { authorization: 'Bearer ' + 비번 }, { cookie: 'pw=' + 비번 }]) for (const 길 of 길들) assert.equal(await 꼴(찬, 길, headers), await 꼴(빈, 길, headers), 길);
  // 열린 답에는 숫자가 있다(견줄 것이 비어 있지 않다는 것)
  assert.match(await (await 부르기(createWorker(잠금()), 찬, '/api/board', { authorization: 기본(비번) })).text(), /\d/);
});

test('비슷한 비밀번호 · 엉뚱한 꼴은 모두 잠긴다. 이름 칸은 아무거나, 비밀번호에 쌍점이 있어도 된다', async () => {
  const 비번 = 'ab:' + 새비번(), env = await 채운env({ BOARD_PASSWORD: 비번 });
  const 틀린것 = {
    한글자모자람: 기본(비번.slice(0, -1)), 앞글자빠짐: 기본(비번.slice(1)), 뒤에빈칸: 기본(비번 + ' '), 앞에빈칸: 기본(' ' + 비번), 대문자로: 기본(비번.toUpperCase()), 두번이어: 기본(비번 + 비번),
    빈것: 기본(''), 이름칸에넣음: 기본('', 비번.replaceAll(':', '')), 소문자방식: 기본(비번).replace('Basic', 'basic'), 다른방식: 'Bearer ' + 비번, 풀리지않는글: 'Basic %%%', 날것: 'Basic ' + 비번,
  };
  for (const [이름, authorization] of Object.entries(틀린것)) {
    const res = await 부르기(createWorker(잠금()), env, '/api/board', { authorization });
    assert.equal(res.status, 401, 이름);
    assert.equal(await res.text(), '잠겨 있어요.', 이름);
  }
  assert.deepEqual(env.간곳, []);
  for (const 이름 of ['me', '', '재엽', 'a b']) assert.equal((await 부르기(createWorker(잠금()), env, '/', { authorization: 기본(비번, 이름) })).status, 200, 이름);
});

test('틀린 비밀번호: 한 주소에서 10분에 열 번 틀리면 그 10분이 끝날 때까지 맞는 비밀번호도 안 받는다', async () => {
  let 때 = 처음;
  const 비번 = 새비번(), env = await 채운env({ BOARD_PASSWORD: 비번 }), worker = createWorker(createLock({ now: () => 때 }));
  const 부름 = (pw, 주소 = '203.0.113.7') => 부르기(worker, env, '/api/status', { ...(pw === null ? {} : { authorization: 기본(pw) }), 'cf-connecting-ip': 주소 });
  // 비밀번호 없이 온 부름(브라우저가 창을 띄우기 전의 첫 부름)과 맞게 연 것은 세지 않는다
  for (let i = 0; i < 30; i++) assert.equal((await 부름(null)).status, 401);
  for (let i = 0; i < 30; i++) assert.equal((await 부름(비번)).status, 200);
  for (let i = 0; i < 10; i++) { 때 += 1000; assert.equal((await 부름('틀린 비밀번호 ' + i)).status, 401); }
  const 막힌 = await 부름(비번);
  assert.equal(막힌.status, 429);
  assert.equal(await 막힌.text(), '잠겨 있어요.');
  assert.equal(막힌.headers.get('www-authenticate'), null); // 창을 다시 띄우지 않는다
  assert.equal((await 부름(null)).status, 429);
  assert.equal((await 부름(비번, '198.51.100.9')).status, 200); // 다른 주소는 그대로
  때 = 처음 + 1000 + 10 * 분 - 1; // 처음 틀린 때부터 10분이 되기 바로 앞
  assert.equal((await 부름(비번)).status, 429);
  때 += 1;
  assert.equal((await 부름(비번)).status, 200);
  // 풀린 뒤에는 처음부터 다시 센다
  for (let i = 0; i < 9; i++) assert.equal((await 부름('또 틀림 ' + i)).status, 401);
  assert.equal((await 부름(비번)).status, 200);
});

test('틀린 주소는 500개까지만 기억한다(기억이 끝없이 늘지 않는다)', async () => {
  const 때 = 처음, 비번 = 새비번(), env = await 채운env({ BOARD_PASSWORD: 비번 }), 잠 = createLock({ now: () => 때 });
  const 부름 = (pw, 주소) => 잠(new Request('https://board.test/', { headers: { authorization: 기본(pw), 'cf-connecting-ip': 주소 } }), env);
  for (let i = 0; i < 9; i++) await 부름('틀림', '203.0.113.1');
  for (let i = 0; i < 500; i++) await 부름('틀림', '198.18.' + (i >> 8) + '.' + (i & 255)); // 다른 주소 500개가 밀어낸다
  await 부름('틀림', '203.0.113.1'); // 잊혔으므로 열 번째가 아니라 첫 번째
  assert.equal((await 부름(비번, '203.0.113.1')).ok, true);
});

test('https가 아니면 비밀번호를 묻지도 받지도 않는다. 열린 답과 잠긴 답 모두 https만 쓰라고 알린다', async () => {
  const 비번 = 새비번(), env = await 채운env({ BOARD_PASSWORD: 비번 });
  const 평문 = (잠, headers = {}) => createWorker(잠).fetch(new Request('http://board.test/', { headers }), env);
  for (const headers of [{}, { authorization: 기본(비번) }]) {
    const res = await 평문(잠금(), headers);
    assert.equal(res.status, 403);
    assert.equal(res.headers.get('www-authenticate'), null);
    assert.equal(await res.text(), '잠겨 있어요.');
  }
  assert.deepEqual(env.간곳, []);
  // 이 컴퓨터에서 볼 때(ops/local.mjs --잠금)만 평문을 받는다
  assert.equal((await 평문(createLock({ 평문도: true }), { authorization: 기본(비번) })).status, 200);
  assert.equal((await 평문(createLock({ 평문도: true }))).status, 401);
  const 잠긴 = await 부르기(createWorker(잠금()), env, '/'), 열린 = await 부르기(createWorker(잠금()), env, '/', { authorization: 기본(비번) });
  for (const res of [잠긴, 열린]) assert.equal(res.headers.get('strict-transport-security'), 'max-age=31536000');
});

test('쌓는 곳이 무너져도 우리 말 502, 5분 깨우기는 안쪽 tick만 부른다', async () => {
  const env = await 채운env(access), 할일 = [];
  await createWorker(잠금()).scheduled({}, env, { waitUntil: (p) => 할일.push(p) });
  await Promise.all(할일);
  assert.deepEqual(env.간곳, ['POST /tick']);
  const 고장 = { ...access, BOARD: { idFromName: (n) => n, get: () => ({ fetch: async () => { throw new Error('secret 123'); } }) } };
  const res = await 부르기(createWorker(잠금()), 고장, '/', { 'cf-access-jwt-assertion': await 표() });
  assert.equal(res.status, 502);
  assert.doesNotMatch(await res.text(), /\d/);
});

test('쌓는 곳(Durable Object): 저장 장치의 get · put · list로 돈다', async (t) => {
  const 함 = 메모함();
  const storage = { get: 함.get, put: 함.put, list: async ({ prefix }) => new Map(await 함.list(prefix)) };
  t.mock.method(globalThis, 'fetch', async (url) => new Response('', { status: url.endsWith('/api/climb') ? 400 : 200 }));
  const desk = new Board({ storage }, { TARGET_URL: 'https://site.test' });
  await desk.fetch(new Request('https://board/tick', { method: 'POST' }));
  assert.equal((await (await desk.fetch(new Request('https://board/api/status'))).json()).상태, '정상');
  assert.equal((await (await desk.fetch(new Request('https://board/csv/checks.csv'))).text()).trim().split('\r\n').length, 2);
  assert.equal((await (await desk.fetch(new Request('https://board/api/board'))).json()).토큰, false);
  assert.equal((await desk.fetch(new Request('https://board/nope'))).status, 404);
});
