import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import entry, { OreumDesk } from '../server/cloudflare.js';
import { build } from '../server/build.mjs';
import { 기한 } from '../server/worker.js';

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
  const 파일 = fs.readdirSync(out, { recursive: true }).map((f) => f.split(path.sep).join('/')).sort(); // 윈도우의 길 가름표(\)만 /로. 맥 · 리눅스에서는 그대로다
  assert.deepEqual(파일, ['404.html', '_headers', 'about.html', 'calc.html', 'calc.js', 'character.html', 'character.js', 'climb-data.js', 'config.js', 'contact.js', 'data', 'data/routes', 'data/routes/daejang-hero.json', 'data/routes/jimyeong-ch.json', 'data/routes/jimyeong-gm.json', 'data/routes/malgeum-genesis.json', 'favicon.svg', 'genesis.js', 'history-data.js', 'history-demo.js', 'history.js', 'home.js', 'icon.png', 'index.html', 'lib',
    'lib/boss.js', 'lib/climb.js', 'lib/genesis.js', 'lib/guide.js', 'lib/hexa-table.js', 'lib/history.js', 'lib/mine.js', 'lib/next.js', 'lib/pace.js', 'lib/plan.js', 'lib/recommend.js', 'lib/routes.js', 'lib/share.js', 'lib/spec-table.js', 'lib/spec.js', 'lib/start.js', 'lib/stats.js', 'lib/table.js', 'lib/words.js',
    'mountain.js', 'nav.js', 'og.png', 'page.js', 'privacy.html', 'road.html', 'road.js', 'robots.txt', 'sections.js', 'seen.js', 'style.css', 'terms.html', 'view.js', 'visit.js', 'words.js']);
  assert.match(fs.readFileSync(path.join(out, '_headers'), 'utf8'), /content-security-policy: default-src 'none'/);
});

// 쪽이 부르는 스크립트와 그 스크립트가 가져오는 것을 끝까지 따라간다
function 따라가기(out, html) {
  const 할 = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)].map((m) => m[1]), 본 = new Set();
  while (할.length) {
    const p = 할.pop();
    if (본.has(p)) continue;
    본.add(p);
    const 파일 = path.join(out, p === '/' ? 'index.html' : path.extname(p) ? p : p + '.html');
    assert.ok(fs.existsSync(파일), p + ' 없음');
    if (!p.endsWith('.js')) continue;
    for (const [, 더] of fs.readFileSync(파일, 'utf8').matchAll(/(?:from|import) '([./][^']*)'/g)) 할.push(path.posix.resolve(path.posix.dirname(p), 더));
  }
  return 본;
}
const 쪽들 = ['index.html', 'character.html', 'road.html', 'calc.html', 'about.html', 'privacy.html', 'terms.html', '404.html'];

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
    // 태그에 적은 크기가 실제 그림과 같다(PNG 머리의 너비 · 높이)
    const 머리 = fs.readFileSync(path.join(out, u.pathname));
    assert.deepEqual([머리.readUInt32BE(16), 머리.readUInt32BE(20)], [Number(속('og:image:width')), Number(속('og:image:height'))]);
    assert.equal(u.origin + '/', 속('og:url'));
  }
  // 화면이 부르는 우리 파일(/로 시작)은 모두 묶음에 있다. 스크립트가 가져오는 것까지
  const 부름 = 따라가기(out, html);
  assert.ok(부름.size >= 10);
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

test('올린 곳: 브라우저로 없는 주소를 열면 맞춤 404 쪽, 404.html이 없으면 우리 말 JSON', async () => {
  const 간곳 = [];
  const env = 꾸민env({ ASSETS: { fetch: async (req) => { const p = new URL(req.url).pathname; 간곳.push(p); return p === '/404' ? new Response('길을 잘못', { headers: { 'content-type': 'text/html; charset=utf-8' } }) : new Response(null, { status: 404 }); } } });
  const res = await 부름(env, '/nope/x', { headers: { accept: 'text/html,application/xhtml+xml' } });
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type'), /^text\/html/);
  assert.equal(await res.text(), '길을 잘못');
  assert.deepEqual(간곳, ['/nope/x', '/404']);
  const 없음 = 꾸민env({ ASSETS: { fetch: async () => new Response(null, { status: 404 }) } });
  assert.deepEqual(await 오류(await 부름(없음, '/nope', { headers: { accept: 'text/html' } })), [404, '없는길']);
});

test('글 쪽(처리방침 · 약관 · 404): 꼬리말에서 갈 수 있고, 링크가 살아 있고, 약속한 말이 있다', () => {
  const out = build(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-')), 'dist'));
  const 읽기 = (f) => fs.readFileSync(path.join(out, f), 'utf8');
  const 첫 = 읽기('index.html'), 방침 = 읽기('privacy.html'), 약관 = 읽기('terms.html');
  assert.match(첫, /<a href="\/privacy\.html">개인정보처리방침<\/a>/);
  assert.match(첫, /<a href="\/terms\.html">이용약관<\/a>/);
  for (const f of 쪽들) {
    const html = 읽기(f);
    따라가기(out, html);
    // 어느 쪽에서든 메뉴로 네 쪽에 한 번에 간다
    for (const p of ['/', '/road', '/calc', '/about']) assert.ok(new RegExp(`<li><a href="${p}"( aria-current="page")?>`).test(html), `${f} 메뉴에 ${p} 없음`);
    assert.match(html, /class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"/, f);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), `${f} → #${id} 없음`);
    for (const [img] of html.matchAll(/<img\b[^>]*>/g)) assert.match(img, /\balt="/, f);
    assert.doesNotMatch(html, /<script[^>]+src="https?:|\sstyle="/, f); // 바깥 스크립트 · 줄 안 모양 없음(CSP)
  }
  // 저장 기한은 코드의 값과 같아야 한다
  const 일 = 기한.오늘값_보관 / 86400;
  assert.equal(일, 기한.지난날 / 86400);
  assert.ok(방침.includes(`길어도 ${일}일`) && 방침.includes(`at most ${일} days`));
  for (const 말 of [/쿠키를 쓰지 않아요/, /14세 미만/, /children under 14/, /있는 그대로/, /"as is"/, /m\.nexon\.com\/terms\/1000/]) assert.match(방침, 말);
  for (const 말 of [/추정/, /estimate/, /14세 미만/, /넥슨 공식 서비스가 아니고/, /href="\/privacy\.html"/]) assert.match(약관, 말);
  // 빼기 요청 링크가 가리키는 양식이 저장소에 있다
  const 양식 = 방침.match(/issues\/new\?template=([a-z-]+\.yml)/)?.[1];
  assert.ok(양식 && fs.existsSync(new URL(`../.github/ISSUE_TEMPLATE/${양식}`, import.meta.url)));
  // 개인 메일 · 전화를 적지 않는다
  // 받는 곳 연락처(Cloudflare 공개 주소) 하나만 예외
  for (const html of [방침.replaceAll('privacyquestions@cloudflare.com', ''), 약관]) assert.doesNotMatch(html, /mailto:|tel:|[\w.+-]+@[\w-]+\.[a-z]{2,}|01[016789][- ]?\d{3,4}[- ]?\d{4}/i);
});

test('올린 곳: /c/<이름>은 캐릭터 쪽을 내주고, 책상에 가지 않고 아무 줄도 적지 않는다. 그 밖의 깊은 주소는 404', async (t) => {
  const 찍힌 = [], 간곳 = [];
  for (const 길 of ['log', 'warn', 'error', 'info']) t.mock.method(console, 길, (...a) => 찍힌.push(a.join(' ')));
  const env = 꾸민env({ ASSETS: { fetch: async (req) => { const p = new URL(req.url).pathname; 간곳.push(p); return p === '/character' ? new Response('캐릭터 쪽') : new Response(null, { status: 404 }); } } });
  for (const p of ['/c/' + encodeURIComponent('가짜눈사람'), '/c/abc/', '/c/abc?demo=1']) {
    const res = await 부름(env, p);
    assert.equal(res.status, 200, p);
    assert.equal(await res.text(), '캐릭터 쪽', p);
  }
  assert.equal((await 부름(env, '/c/a/b')).status, 404);
  assert.equal((await 부름(env, '/c/')).status, 404);
  assert.deepEqual(간곳, ['/character', '/character', '/character', '/c/a/b', '/c/']);
  assert.deepEqual(env.간곳, []);
  assert.deepEqual(찍힌, []);
});

test('캐릭터 쪽은 검색에 담기지 않고, 첫 쪽은 이름 칸만 있고 결과를 띄우지 않는다', () => {
  const out = build(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-')), 'dist'));
  const 읽기 = (f) => fs.readFileSync(path.join(out, f), 'utf8');
  assert.match(읽기('character.html'), /<meta name="robots" content="noindex">/);
  assert.match(읽기('home.js'), /location\.assign\(캐릭터주소\(/);
  assert.doesNotMatch(읽기('home.js'), /\/api\/climb|받기\(/);
  for (const g of ['gm', 'ch']) for (const f of ['character.html', 'road.html', 'calc.html']) assert.ok(읽기(f).includes(`data-goal="${g}"`), f);
  for (const id of ['g-', 'week', 'gear', 'time', 'hw', 'goods', 'grow']) assert.ok((읽기('character.html') + 읽기('sections.js', 'seen.js')).includes(id), id);
});
