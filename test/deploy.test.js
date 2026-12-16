import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import entry, { OreumDesk } from '../server/cloudflare.js';
import { build } from '../server/build.mjs';

const 집 = 'https://x.test';
const 키 = 'test_key_not_real';
const 우리 = { 'sec-fetch-site': 'same-origin' };
const 꾸민env = (덧 = {}) => {
  const 간곳 = [], 받은 = [];
  return {
    간곳,
    받은,
    NEXON_API_KEY: 키,
    ASSETS: { fetch: async (req) => { 간곳.push('화면'); return new URL(req.url).pathname === '/' ? new Response('첫 화면') : new Response(null, { status: 404 }); } },
    DESK: { idFromName: (n) => n, get: (id) => ({ fetch: async (...a) => { 간곳.push('책상 ' + id); 받은.push(new Request(...a)); return new Response('{}'); } }) },
    ...덧,
  };
};
// 책상 부름은 fetch(주소, 옵션) 꼴로 온다
const 책상요청 = (손님, search = '') => ['https://desk/api/climb', { method: 'POST', body: JSON.stringify({ url: 집 + '/api/climb' + search, headers: { ...우리, 'cf-connecting-ip': 손님 } }) }];
// ip마다 문 앞의 손님 한도를 따로 센다
const 부름 = (env, p, { headers = 우리, method = 'GET', ip = '198.51.100.1' } = {}) =>
  entry.fetch(new Request(집 + p, { method, headers: { 'cf-connecting-ip': ip, ...headers } }), env);
const 오류 = async (res) => [res.status, (await res.json()).오류];

test('올린 곳: 맞는 부름만 책상으로 간다. 이름이 빈 부름은 지켜보기용으로 보낸다', async () => {
  const env = 꾸민env();
  await 부름(env, '/api/climb?name=abc');
  await 부름(env, '/api/climb');
  assert.deepEqual(env.간곳, ['책상 one', '책상 one']);
});

test('올린 곳: 엉뚱한 길 · 방법 · 남의 화면 · 이상한 이름은 책상에 보내기 전에 우리 말로 거른다', async () => {
  const env = 꾸민env();
  for (const p of ['/api/maplestory/v1/id', '/api/climb/x', '/api/']) assert.deepEqual(await 오류(await 부름(env, p)), [404, '없는길'], p);
  const post = await 부름(env, '/api/climb?name=abc', { method: 'POST' });
  assert.equal(post.headers.get('allow'), 'GET');
  assert.deepEqual(await 오류(post), [405, '방법']);
  assert.deepEqual(await 오류(await 부름(env, '/api/climb?name=abc', { headers: {} })), [403, '우리화면아님']);
  for (const n of ['a'.repeat(13), '<script>', '눈 사람', '../etc']) assert.deepEqual(await 오류(await 부름(env, '/api/climb?name=' + encodeURIComponent(n))), [400, '이름꼴'], n);
  assert.deepEqual(env.간곳, []);
});

test('올린 곳: /api 밖의 없는 주소는 빈 404가 아니라 우리 말 404, 있는 화면 파일은 그대로', async () => {
  const env = 꾸민env();
  assert.equal(await (await 부름(env, '/')).text(), '첫 화면');
  const res = await 부름(env, '/maplestory/v1/id?character_name=a');
  assert.equal(res.status, 404);
  assert.equal((await res.json()).말, '없는 주소예요.');
  assert.deepEqual(env.간곳, ['화면', '화면']);
});

test('올린 곳: 너무 잦은 부름은 책상에 보내지 않는다', async () => {
  const env = 꾸민env(), ip = '198.51.100.20';
  for (let i = 0; i < 20; i++) assert.equal((await 부름(env, '/api/climb?name=abc', { ip })).status, 200);
  const res = await 부름(env, '/api/climb?name=abc', { ip });
  assert.ok(Number(res.headers.get('retry-after')) >= 1);
  assert.deepEqual(await 오류(res), [429, '너무많이']);
  assert.equal(env.간곳.length, 20);
});

test('올린 곳: 책상에 가는 주소와 머리글에는 손님 주소도 이름도 없고, 필요한 칸만 본문에 담긴다', async () => {
  const env = 꾸민env(), ip = '198.51.100.30';
  const 손님것 = { ...우리, referer: 집 + '/', 'x-real-ip': ip, 'x-forwarded-for': ip, 'true-client-ip': ip, 'user-agent': 'UA/1', cookie: 'a=1', 'cf-ipcountry': 'KR' };
  await 부름(env, '/api/climb?name=' + encodeURIComponent('가짜눈사람'), { ip, headers: 손님것 });
  const [넘김] = env.받은;
  assert.equal(넘김.url, 'https://desk/api/climb'); // ? 뒤가 없다
  assert.equal(넘김.method, 'POST');
  assert.deepEqual([...넘김.headers.keys()], ['content-type']); // 글 본문이라 붙는 것 하나
  const { url, headers } = await 넘김.json();
  assert.equal(new URL(url).searchParams.get('name'), '가짜눈사람');
  assert.deepEqual(headers, { 'sec-fetch-site': 'same-origin', referer: 집 + '/', 'cf-connecting-ip': ip });
});

test('올린 곳: 들머리에서 책상까지 이어 돌려도 서버가 적는 줄에 손님 주소와 이름이 없다', async (t) => {
  const 찍힌 = [];
  for (const 길 of ['log', 'warn', 'error', 'info']) t.mock.method(console, 길, (...a) => 찍힌.push(a.join(' ')));
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ error: { name: 'OPENAPI00004' } }), { status: 400 }));
  const desk = new OreumDesk(null, { NEXON_API_KEY: 키 });
  const env = 꾸민env({ DESK: { idFromName: (n) => n, get: () => ({ fetch: (...a) => desk.fetch(new Request(...a)) }) } });
  const res = await 부름(env, '/api/climb?name=' + encodeURIComponent('없는사람'), { ip: '198.51.100.31', headers: { ...우리, 'x-real-ip': '198.51.100.31' } });
  assert.deepEqual(await 오류(res), [404, '없는이름']);
  assert.deepEqual(찍힌, ['넥슨 id OPENAPI00004']);
});

test('올린 곳: 조회 · 지켜보기 · 키 없음 어느 길에서도 기록에 따라붙는 것에 손님 IP가 없다(x-real-ip · cf-connecting-ip · x-forwarded-for)', async (t) => {
  const 적힌 = [];
  for (const 길 of ['log', 'warn', 'error', 'info']) t.mock.method(console, 길, (...a) => 적힌.push(a.join(' ')));
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ error: { name: 'OPENAPI00004' } }), { status: 400 }));
  const ip = '198.51.100.77', 손님것 = { ...우리, 'x-real-ip': ip, 'x-forwarded-for': ip + ', 10.0.0.1' };
  for (const [NEXON_API_KEY, p] of [[키, '/api/climb?name=abc'], [키, '/api/climb'], [undefined, '/api/climb?name=abc']]) {
    const desk = new OreumDesk(null, { NEXON_API_KEY });
    // Workers 기록 줄에 붙는 것 = 책상이 받은 부름의 주소와 머리글
    const fetch = (...a) => { const r = new Request(...a); 적힌.push(r.method + ' ' + r.url, JSON.stringify([...r.headers])); return desk.fetch(r); };
    const env = 꾸민env({ NEXON_API_KEY, DESK: { idFromName: (n) => n, get: () => ({ fetch }) } });
    await 부름(env, p, { ip, headers: 손님것 });
  }
  const 글 = 적힌.join('\n');
  assert.match(글, /넥슨 id OPENAPI00004/);
  assert.match(글, /NEXON_API_KEY가 없다/);
  assert.doesNotMatch(글, /198\.51\.100\.77|10\.0\.0\.1|x-real-ip|cf-connecting-ip|x-forwarded-for/i);
});

test('올린 곳: 책상은 넘겨받은 손님 주소로 한도를 센다', async () => {
  const desk = new OreumDesk(null, { NEXON_API_KEY: 키, CLIENT_PER_MIN: '1' });
  const 책상부름 = (손님) => desk.fetch(new Request(...책상요청(손님)));
  assert.equal((await 책상부름('a')).status, 400);
  assert.equal((await 책상부름('a')).status, 429);
  assert.equal((await 책상부름('b')).status, 400);
});

test('올린 곳: 키가 없으면 책상까지 가서 우리 말 설정 오류를 내고 기록을 남긴다', async (t) => {
  const 찍힌 = [];
  t.mock.method(console, 'warn', (m) => 찍힌.push(String(m)));
  const env = 꾸민env({ NEXON_API_KEY: undefined });
  env.DESK = { idFromName: (n) => n, get: () => ({ fetch: (...a) => new OreumDesk(null, {}).fetch(new Request(...a)) }) };
  for (const p of ['/api/climb?name=abc', '/api/climb', '/api/climb?name=' + encodeURIComponent('눈 사람')]) {
    const res = await 부름(env, p, { ip: '198.51.100.40' });
    assert.equal(res.status, 500, p);
    assert.deepEqual(await res.json(), { 오류: '설정', 말: '서버 설정에 문제가 있어요. 고치고 있어요.' });
  }
  assert.equal(찍힌.length, 3);
  assert.match(찍힌[0], /NEXON_API_KEY가 없다/);
  assert.equal(/abc|198\.51|눈 사람/.test(찍힌.join('\n')), false);
});

test('올린 곳: 책상이 무너져도 우리 JSON으로 답하고, 들머리는 아무 줄도 적지 않는다', async (t) => {
  const 찍힌 = [];
  for (const 길 of ['log', 'warn', 'error', 'info']) t.mock.method(console, 길, (...a) => 찍힌.push(a.join(' ')));
  const env = 꾸민env({ DESK: { idFromName: (n) => n, get: () => ({ fetch: async () => { throw new TypeError('속 사정 name=abc'); } }) } });
  const res = await 부름(env, '/api/climb?name=abc', { ip: '198.51.100.50' });
  assert.deepEqual(await 오류(res), [502, '고장']);
  assert.deepEqual(찍힌, []);
});

test('올릴 파일: web/ 바로 아래와 lib/*.js, 머리글 파일뿐이다', () => {
  const out = build(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-')), 'dist'));
  const 파일 = fs.readdirSync(out, { recursive: true }).map(String).sort();
  assert.deepEqual(파일, ['_headers', 'app.js', 'config.js', 'favicon.svg', 'icon.png', 'index.html', 'lib', 'lib/climb.js', 'lib/share.js', 'lib/table.js', 'og.png', 'robots.txt', 'style.css']);
  assert.match(fs.readFileSync(path.join(out, '_headers'), 'utf8'), /content-security-policy: default-src 'none'/);
});

test('올릴 파일: 첫 화면이 부르는 파일과 공유 그림이 모두 dist/에 있고, 시안(web/_시안)은 올라가지 않는다', () => {
  const out = build(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-')), 'dist'));
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const 속 = (이름) => html.match(new RegExp(`<meta (?:property|name)="${이름}" content="([^"]*)"`))?.[1];
  for (const 이름 of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) assert.ok(속(이름), 이름 + ' 없음');
  assert.equal(속('twitter:card'), 'summary_large_image');
  // 공유 그림은 다른 사이트가 가져가므로 온전한 https 주소여야 하고, 그 파일이 올릴 묶음에 있어야 한다
  for (const 이름 of ['og:image', 'twitter:image']) {
    const u = new URL(속(이름));
    assert.equal(u.protocol, 'https:');
    assert.ok(fs.existsSync(path.join(out, u.pathname)), u.pathname + ' 없음');
    assert.equal(u.origin + '/', 속('og:url'));
  }
  // 화면이 부르는 우리 파일(/로 시작)은 모두 묶음에 있다
  const 부름 = [...html.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1]);
  const js = ['app.js', 'config.js'].map((f) => fs.readFileSync(path.join(out, f), 'utf8')).join('\n');
  부름.push(...[...js.matchAll(/from '(\/[^']*)'/g)].map((m) => m[1]));
  assert.ok(부름.length >= 6);
  for (const p of 부름) assert.ok(fs.existsSync(path.join(out, p)), p + ' 없음');
  assert.ok(!fs.readdirSync(out).some((f) => f.startsWith('_시안')));
});

test('검색에 나온다: 첫 화면 · 머리글 · robots.txt 어디에도 막는 말이 없고, 대표 주소가 공유 주소와 같다', () => {
  const out = build(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-')), 'dist'));
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /noindex|name="robots"/i);
  assert.doesNotMatch(fs.readFileSync(path.join(out, '_headers'), 'utf8'), /x-robots-tag|noindex/i);
  assert.equal(fs.readFileSync(path.join(out, 'robots.txt'), 'utf8'), 'User-agent: *\nAllow: /\n');
  const 대표 = html.match(/<link rel="canonical" href="([^"]*)">/)?.[1];
  assert.equal(대표, 'https://oreum-gil.oreum-gil.workers.dev/');
  assert.equal(대표, html.match(/<meta property="og:url" content="([^"]*)">/)?.[1]);
});

test('후원 칸은 주소가 비어 있는 동안 숨어 있고, 꼬리말에 자료 출처와 공식이 아니라는 말이 있다', async () => {
  const { 후원주소 } = await import('../web/config.js');
  assert.ok(후원주소 === '' || new URL(후원주소).protocol === 'https:');
  const html = fs.readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.match(html, /<p id="give" hidden><a rel="noopener noreferrer" target="_blank">후원하기<\/a><\/p>/);
  assert.match(html, /데이터 출처: 넥슨 Open API · 넥슨 공식 사이트가 아님/);
  assert.match(html, /Data based on NEXON Open API/);
});
