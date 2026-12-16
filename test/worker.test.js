// 서버 시험. 넥슨은 가짜(test/fake/nexon.mjs)이고 시계도 가짜라 인터넷과 기다림이 없다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/worker.js';
import { createMemoryStore } from '../server/cache.js';
import { kstDate } from '../server/time.js';
import { 표 } from '../lib/table.js';
import { makeFakeNexon, nexonError, FAKE_KEY } from './fake/nexon.mjs';

const 집 = 'https://oreum.test';
const 열하루째 = '2026-12-27T10:00:00+09:00'; // 시즌 11일차 아침

function 차림({ 지금 = 열하루째, env = {} } = {}) {
  const clock = { t: Date.parse(지금) }, now = () => clock.t, logs = [];
  const fake = makeFakeNexon({ today: () => kstDate(clock.t), now });
  const store = createMemoryStore({ now });
  // 가짜 잠: 하던 일을 먼저 다 흘려보낸 뒤에 시계를 돌린다(진짜 시계는 코드가 도는 동안 건너뛰지 않으므로)
  const sleep = async (ms) => { await new Promise((r) => setImmediate(r)); clock.t += ms; };
  const app = createApp({ fetchImpl: fake.fetch, now, sleep, random: () => 0.5, store, log: (...a) => logs.push(a.join(' ')) });
  const 요청 = (path, { headers = {}, method = 'GET', ip = '203.0.113.7' } = {}) =>
    app.fetch(new Request(집 + path, { method, headers: { 'sec-fetch-site': 'same-origin', 'cf-connecting-ip': ip, ...headers } }), { NEXON_API_KEY: FAKE_KEY, ...env });
  const 부르기 = (name, opt) => 요청('/api/climb?name=' + encodeURIComponent(name), opt);
  return { clock, fake, store, app, 요청, 부르기, logs, 분뒤: (n) => { clock.t += n * 60000; } };
}
const 점검중 = () => nexonError(400, 'OPENAPI00010');
const 날짜들 = (fake) => fake.calls.filter((c) => c.날).map((c) => c.날).sort();

// ── 잘 될 때 ──
test('이름을 넣으면 레벨 · 전투력 · 시즌 길을 화면에 줄 값만 골라 준다', async () => {
  const { 부르기 } = 차림(), res = await 부르기('가짜눈사람'), j = await res.json();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual(Object.keys(j).sort(), ['경험치', '길', '능력치', '레벨', '묵은', '받은때', '빠진날', '본날', '새것까지', '시즌', '알림', '월드', '이름', '전투력', '직업', '챌린저스', '출처'].sort());
  assert.deepEqual([j.이름, j.월드, j.직업, j.챌린저스, j.레벨, j.경험치, j.전투력], ['가짜눈사람', '챌린저스', '히어로', true, 270, 88.3, 15234567]);
  assert.deepEqual(j.시즌, { 이름: 표.시즌.이름, 시작: '2026-12-17', 끝: '2027-03-17', 일차: 11, 때: '중' });
  assert.deepEqual(j.능력치, { final_stat: [{ stat_name: 'STR', stat_value: 12345 }] }); // 전투력 줄은 따로, 환산에 쓰는 줄만 수로
  assert.equal(j.출처, 'Data based on NEXON Open API');
  assert.deepEqual([j.묵은, j.빠진날, j.알림], [false, 0, []]);
  // 능력치는 환산 어림에 쓰는 줄만, 수로
  assert.deepEqual(j.길.map((p) => p.날), ['2026-12-17', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']);
  assert.deepEqual(j.길[0], { 날: '2026-12-17', 일차: 1, 레벨: 260, 경험치: 15, 레벨점수: 3000 });
  assert.deepEqual(j.길.at(-1), { 날: '2026-12-27', 일차: 11, 레벨: 270, 경험치: 88.3, 레벨점수: 6400, 지금: true });
});

test('한 화면에 넥슨을 몇 번 부르나: 11일차 처음 11번, 91일차 처음 22번', async () => {
  const a = 차림();
  await a.부르기('가짜눈사람');
  assert.equal(a.fake.calls.length, 11); // 이름 1 + 지금 2 + 지난 날 8(주 첫날 2 + 지난 이레 7, 겹침 1)
  const b = 차림({ 지금: '2027-03-17T10:00:00+09:00' });
  await b.부르기('가짜눈사람');
  assert.equal(b.fake.calls.length, 22); // 이름 1 + 지금 2 + 지난 날 19(주 첫날 13 + 지난 이레 7, 겹침 1)
});

test('넥슨을 한꺼번에 불러도 1초에 네 번을 넘지 않는다', async () => {
  const { 부르기, fake } = 차림({ 지금: '2027-03-17T10:00:00+09:00' });
  await Promise.all([부르기('가짜눈사람'), 부르기('시험용토끼', { ip: '203.0.113.8' })]);
  assert.ok(fake.calls.length > 40);
  for (const c of fake.calls) assert.ok(fake.calls.filter((d) => d.때 >= c.때 && d.때 < c.때 + 1000).length <= 4);
});

// ── 끝 기준의 열 가지 ──
test('① 없는 이름: 사람 말로 알리고, 같은 이름을 또 물어도 넥슨을 다시 부르지 않는다', async () => {
  const { 부르기, fake } = 차림(), res = await 부르기('없는사람'), j = await res.json();
  assert.equal(res.status, 404);
  assert.equal(j.오류, '없는이름');
  assert.match(j.말, /찾지 못했어요/);
  assert.equal(fake.calls.length, 1);
  assert.equal((await 부르기('없는사람')).status, 404);
  assert.equal(fake.calls.length, 1);
});

test('② 점검: 다시 부르지 않고 점검 중이라고 알린다 (게임 점검 · API 점검 둘 다)', async () => {
  for (const 답 of [점검중, () => nexonError(503, 'OPENAPI00011')]) {
    const { 부르기, fake } = 차림();
    fake.가로채기 = 답;
    const res = await 부르기('가짜눈사람'), j = await res.json();
    assert.equal(res.status, 503);
    assert.equal(j.오류, '점검');
    assert.match(j.말, /점검/);
    assert.equal(fake.calls.length, 1);
  }
});

test('② 점검: 저장해 둔 답이 있으면 그것을 보여 주고 받은 때를 같이 적는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림(), 처음 = await (await 부르기('가짜눈사람')).json();
  분뒤(16);
  fake.가로채기 = 점검중;
  const res = await 부르기('가짜눈사람'), j = await res.json();
  assert.equal(res.status, 200);
  assert.equal(j.묵은, true);
  assert.equal(j.받은때, 처음.받은때);
  assert.equal(j.레벨, 270);
  assert.equal(j.길.length, 처음.길.length);
  assert.match(j.알림.join(' '), /점검/);
});

test('③ 429: 한 번 막히면 조금 쉬고 다시 불러 답을 낸다', async () => {
  const { 부르기, fake, clock } = 차림(), 처음 = clock.t;
  let 막기 = 1;
  fake.가로채기 = () => (막기-- > 0 ? nexonError(429, 'OPENAPI00007') : null);
  const res = await 부르기('가짜눈사람');
  assert.equal(res.status, 200);
  assert.equal(fake.calls.length, 12);
  assert.ok(fake.calls[1].때 - 처음 >= 500, '다시 부르기 전에 쉬어야 한다');
});

test('③ 429: 계속 막히면 세 번에서 멈추고 잠시 뒤 다시 누르라고 알린다', async () => {
  const { 부르기, fake } = 차림();
  fake.가로채기 = () => nexonError(429, 'OPENAPI00007');
  const res = await 부르기('가짜눈사람'), j = await res.json();
  assert.equal(res.status, 503);
  assert.equal(j.오류, '붐빔');
  assert.equal(res.headers.get('retry-after'), '60');
  assert.equal(fake.calls.length, 3);
});

test('④ 하루 몫 끝: 몫을 넘겨 부르지 않고, 받은 데까지 보여 주며, 새 이름에는 「내일 다시」', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ env: { DAILY_BUDGET: '5' } });
  const res = await 부르기('가짜눈사람'), j = await res.json();
  assert.equal(res.status, 200);
  assert.equal(fake.calls.length, 5);
  assert.deepEqual(j.길.map((p) => p.날), ['2026-12-25', '2026-12-26', '2026-12-27']); // 가까운 날부터 받는다
  assert.equal(j.빠진날, 6);
  assert.match(j.알림.join(' '), /6일/);

  const 새 = await 부르기('시험용토끼'), 새답 = await 새.json();
  assert.equal(새.status, 503);
  assert.equal(새답.오류, '하루몫');
  assert.match(새답.말, /내일 다시/);

  분뒤(16); // 오늘 값이 낡았어도 저장된 답은 계속 보인다
  const 또 = await 부르기('가짜눈사람'), 또답 = await 또.json();
  assert.equal(또.status, 200);
  assert.equal(또답.묵은, true);
  assert.match(또답.알림.join(' '), /내일 다시/);
  assert.equal(fake.calls.length, 5);
});

test('④ 하루 몫 끝: 한국 날짜가 바뀌면 다시 받아 온다', async () => {
  const { 부르기, clock } = 차림({ env: { DAILY_BUDGET: '5' } });
  await 부르기('가짜눈사람');
  assert.equal((await 부르기('시험용토끼')).status, 503);
  clock.t = Date.parse('2026-12-28T00:05:00+09:00');
  assert.equal((await 부르기('멈춘거북이', { ip: '203.0.113.9' })).status, 200);
});

test('⑤ 전 필드 null인 200(지금 값): 0레벨로 꾸미지 않고 자료가 없다고 알린다', async () => {
  const { 부르기, fake } = 차림();
  fake.가로채기 = (c) => (c.길.endsWith('/character/basic') && !c.날
    ? new Response(JSON.stringify({ date: null, character_name: null, world_name: null, character_class: null, character_level: null, character_exp_rate: null }), { status: 200 }) : null);
  const res = await 부르기('가짜눈사람'), j = await res.json();
  assert.equal(res.status, 404);
  assert.equal(j.오류, '자료없음');
  assert.equal('레벨' in j, false);
});

test('⑤ 전 필드 null인 200(지난 날): 그날은 길에서 빼고, 다시 묻지 않는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림(); // 시험용토끼는 12/20에 만들어 12/17 값이 없다
  const j = await (await 부르기('시험용토끼')).json();
  assert.equal(j.길.some((p) => p.날 === '2026-12-17'), false);
  assert.equal(j.길.some((p) => p.레벨 === null || p.레벨 === 0), false);
  assert.equal(j.길[0].날, '2026-12-20');
  assert.equal(j.빠진날, 0);
  const 앞 = fake.calls.length;
  분뒤(16);
  await 부르기('시험용토끼');
  assert.deepEqual(fake.calls.slice(앞).map((c) => c.날), [null, null]); // 지금 값 둘만 새로
});

test('⑥ 한글 이름: 주소에 실려 온 한글(맥이 풀어 쓴 꼴도)을 바로 읽어 넥슨에 그대로 넘긴다', async () => {
  const { 요청, fake } = 차림();
  const res = await 요청('/api/climb?name=' + encodeURIComponent('가짜눈사람'.normalize('NFD')));
  assert.equal(res.status, 200);
  assert.equal(fake.calls[0].이름, '가짜눈사람'.normalize('NFC'));
  assert.equal((await res.json()).이름, '가짜눈사람');
});

test('⑦ 시즌 전 날짜: 시즌이 열리기 전에는 날짜를 넣어 부르지 않는다', async () => {
  const { 부르기, fake } = 차림({ 지금: '2026-12-15T10:00:00+09:00' });
  const res = await 부르기('TestClimber'), j = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(날짜들(fake), []);
  assert.equal(fake.calls.length, 3);
  assert.equal(j.시즌.때, '전');
  assert.deepEqual(j.길, []);
  assert.equal(j.레벨, 285);
});

test('⑦ 시즌 전 날짜: 시즌 첫날에도 그 앞 날짜는 묻지 않고, 오늘과 앞날도 묻지 않는다', async () => {
  const 첫날 = 차림({ 지금: '2026-12-17T10:00:00+09:00' });
  const j = await (await 첫날.부르기('가짜눈사람')).json();
  assert.deepEqual(날짜들(첫날.fake), []);
  assert.deepEqual(j.길.map((p) => [p.날, p.일차]), [['2026-12-17', 1]]);

  const 끝난뒤 = 차림({ 지금: '2027-03-25T10:00:00+09:00' });
  const k = await (await 끝난뒤.부르기('가짜눈사람')).json();
  assert.equal(k.시즌.때, '뒤');
  for (const 판 of [차림(), 차림({ 지금: '2027-03-17T10:00:00+09:00' }), 끝난뒤]) {
    await 판.부르기('가짜눈사람');
    for (const 날 of 날짜들(판.fake)) assert.ok(날 >= 표.시즌.시작 && 날 <= 표.시즌.끝 && 날 < kstDate(판.clock.t), 날);
  }
  assert.equal(k.길.at(-1).날, '2027-03-17'); // 시즌이 끝난 뒤의 오늘 값은 길에 넣지 않는다
});

test('⑦ 날짜 규칙: 새벽 2시 전에는 어제 값이 아직 없으므로 그제까지만 묻는다', async () => {
  const { 부르기, fake } = 차림({ 지금: '2026-12-27T01:30:00+09:00' });
  await 부르기('가짜눈사람');
  assert.equal(날짜들(fake).at(-1), '2026-12-25');
});

test('⑧ 같은 이름 두 번: 두 번째는 넥슨을 부르지 않는다', async () => {
  const { 부르기, fake } = 차림(), a = await (await 부르기('가짜눈사람')).json();
  const 앞 = fake.calls.length;
  const res = await 부르기('가짜눈사람');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), a);
  assert.equal(fake.calls.length, 앞);
});

test('⑧ 저장: 오늘 값은 15분 뒤 다시 받고(2번), 지난 날 값은 다시 받지 않는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림();
  await 부르기('가짜눈사람');
  분뒤(14);
  await 부르기('가짜눈사람');
  assert.equal(fake.calls.length, 11);
  분뒤(2);
  await 부르기('가짜눈사람');
  assert.deepEqual(fake.calls.slice(11).map((c) => [c.길.split('/').pop(), c.날]), [['basic', null], ['stat', null]]);
});

test('⑧ 같은 이름이 동시에 와도 넥슨은 한 벌만 부른다', async () => {
  const { 부르기, fake } = 차림();
  const [a, b] = await Promise.all([부르기('가짜눈사람'), 부르기('가짜눈사람', { ip: '203.0.113.8' })]);
  assert.deepEqual([a.status, b.status], [200, 200]);
  assert.equal(fake.calls.length, 11);
});

test('⑨ 응답 · 기록 · 저장 이름 어디에도 식별자와 키 조각이 없다', async () => {
  const { 부르기, fake, store, logs, 분뒤 } = 차림({ env: { DAILY_BUDGET: '15' } });
  const 본것 = [];
  const 담기 = async (res) => { 본것.push(await res.text(), JSON.stringify([...res.headers])); };
  await 담기(await 부르기('가짜눈사람'));
  await 담기(await 부르기('없는사람'));
  fake.가로채기 = 점검중;
  분뒤(16);
  await 담기(await 부르기('가짜눈사람'));
  await 담기(await 부르기('멈춘거북이'));
  fake.가로채기 = () => nexonError(400, 'OPENAPI00005');
  await 담기(await 부르기('시험용토끼'));
  fake.가로채기 = null;
  await 담기(await 부르기('TestClimber')); // 하루 몫이 끝남
  const 글 = 본것.join('\n') + '\n' + logs.join('\n') + '\n' + store.keys().join('\n');
  assert.ok(logs.length > 0, '기록이 한 줄은 있어야 이 시험이 뜻이 있다');
  const 조각들 = (s) => Array.from({ length: s.length - 7 }, (_, i) => s.slice(i, i + 8));
  for (const 이름 of ['가짜눈사람', '멈춘거북이', '시험용토끼', 'TestClimber']) for (const 조각 of 조각들(fake.ocidOf(이름))) assert.equal(글.includes(조각), false, '식별자 조각이 새어 나감');
  for (const 조각 of 조각들(FAKE_KEY)) assert.equal(글.includes(조각), false, '키 조각이 새어 나감');
  assert.equal(/ocid|OPENAPI|x-nxopen/i.test(본것.join('\n')), false, '넥슨 쪽 말이 응답에 그대로 나감');
  for (const k of store.keys()) assert.equal(/가짜눈사람|멈춘거북이|시험용토끼|TestClimber/.test(k), false, '저장 이름에 캐릭터 이름이 들어감');
});

test('⑩ 다른 사이트에서 온 부름: 답하지 않고 넥슨도 부르지 않는다', async () => {
  const { 요청, fake } = 차림(), 길 = '/api/climb?name=' + encodeURIComponent('가짜눈사람');
  const 막을것 = [
    { 'sec-fetch-site': 'cross-site', origin: 'https://evil.example' },
    { 'sec-fetch-site': 'same-site' },
    { 'sec-fetch-site': 'none' }, // 주소 칸에 API 주소를 바로 친 것
    { 'sec-fetch-site': 'same-origin', origin: 'https://evil.example' },
    { 'sec-fetch-site': '', referer: 'https://evil.example/page' },
    { 'sec-fetch-site': '' }, // 브라우저가 아닌 곳(스크립트)
  ];
  for (const headers of 막을것) {
    const res = await 요청(길, { headers }), j = await res.json();
    assert.equal(res.status, 403, JSON.stringify(headers));
    assert.equal(j.오류, '우리화면아님');
    assert.equal(res.headers.get('access-control-allow-origin'), null);
  }
  assert.equal(fake.calls.length, 0);
});

test('⑩ 우리 화면에서 온 부름은 받는다 (옛 브라우저는 Referer로 본다)', async () => {
  const { 요청 } = 차림(), 길 = '/api/climb?name=' + encodeURIComponent('가짜눈사람');
  assert.equal((await 요청(길, { headers: { 'sec-fetch-site': 'same-origin', origin: 집 } })).status, 200);
  const 옛 = await 요청(길, { headers: { 'sec-fetch-site': '', referer: 집 + '/' } });
  assert.equal(옛.status, 200);
  assert.equal(옛.headers.get('access-control-allow-origin'), null); // 다른 사이트가 읽을 수 있게 열어 주지 않는다
});

// ── 그 밖 ──
test('넥슨이 느림: 정한 시간만 기다리고 멈춘 뒤 사람 말로 알린다', async (t) => {
  // AbortSignal.timeout의 타이머는 Node를 붙들지 않는다. Node 22에서는 기다리는 도중 시험이 끝나 버려 하나 붙들어 둔다
  const 붙들기 = setInterval(() => {}, 1000);
  t.after(() => clearInterval(붙들기));
  const { 부르기, fake } = 차림({ env: { NEXON_TIMEOUT_MS: '30' } });
  fake.가로채기 = (_, init) => new Promise((_ok, 실패) => init.signal.addEventListener('abort', () => 실패(init.signal.reason)));
  const res = await 부르기('가짜눈사람'), j = await res.json();
  assert.equal(res.status, 504);
  assert.equal(j.오류, '느림');
  assert.match(j.말, /늦어서/);
  assert.equal(fake.calls.length, 1);
});

test('손님 한 사람이 1분에 스무 번 넘게 누르면 막고, 다른 손님과 1분 뒤는 받는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림();
  for (let i = 0; i < 20; i++) assert.equal((await 부르기('가짜눈사람')).status, 200);
  const res = await 부르기('가짜눈사람'), j = await res.json();
  assert.equal(res.status, 429);
  assert.equal(j.오류, '너무많이');
  assert.ok(Number(res.headers.get('retry-after')) >= 1);
  assert.equal((await 부르기('가짜눈사람', { ip: '203.0.113.99' })).status, 200);
  분뒤(1);
  assert.equal((await 부르기('가짜눈사람')).status, 200);
  assert.equal(fake.calls.length, 11);
});

test('이름 꼴이 아니면 넥슨을 부르지 않고 돌려보낸다', async () => {
  const { 요청, fake } = 차림();
  for (const q of ['', '?name=', '?name=' + 'a'.repeat(13), '?name=' + encodeURIComponent('<script>'), '?name=' + encodeURIComponent('눈 사람'), '?name=' + encodeURIComponent('../etc'), '?name=%E0%A4%A']) {
    const res = await 요청('/api/climb' + q), j = await res.json();
    assert.equal(res.status, 400, q);
    assert.equal(j.오류, '이름꼴');
  }
  assert.equal(fake.calls.length, 0);
});

test('길은 /api/climb 하나뿐이고 GET만 받는다', async () => {
  const { 요청, fake } = 차림();
  assert.equal((await 요청('/api/other')).status, 404);
  assert.equal((await 요청('/api/climb/x?name=a')).status, 404);
  const res = await 요청('/api/climb?name=' + encodeURIComponent('가짜눈사람'), { method: 'POST' });
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'GET');
  assert.equal((await 요청('/')).status, 404); // 화면 파일은 서버 밖(ASSETS)이 준다. 없으면 404
  assert.equal(fake.calls.length, 0);
});

test('화면 파일은 ASSETS에 넘긴다', async () => {
  const { 요청 } = 차림({ env: { ASSETS: { fetch: async (req) => new Response('화면 ' + new URL(req.url).pathname) } } });
  assert.equal(await (await 요청('/index.html')).text(), '화면 /index.html');
});

test('키가 없거나 틀리면 넥슨 쪽 말을 내보내지 않고 서버 설정 문제라고만 알린다', async () => {
  const 없음 = 차림({ env: { NEXON_API_KEY: undefined } });
  const a = await 없음.부르기('가짜눈사람');
  assert.equal(a.status, 500);
  assert.equal((await a.json()).오류, '설정');
  assert.equal(없음.fake.calls.length, 0);

  const 틀림 = 차림({ env: { NEXON_API_KEY: 'wrong_' + 'x'.repeat(40) } });
  const b = await 틀림.부르기('가짜눈사람'), 글 = await b.text();
  assert.equal(b.status, 500);
  assert.equal(JSON.parse(글).오류, '설정');
  assert.equal(/OPENAPI|wrong_/.test(글), false);
  assert.equal(틀림.fake.calls.length, 1);
});

test('식별자가 바뀌었으면(저장한 것이 안 통하면) 이름으로 다시 받아 잇는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림();
  await 부르기('가짜눈사람');
  분뒤(16);
  let 한번 = true;
  fake.가로채기 = (c) => (c.길.endsWith('/character/basic') && 한번 ? (한번 = false, nexonError(400, 'OPENAPI00003')) : null);
  const res = await 부르기('가짜눈사람');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).묵은, false);
  assert.deepEqual(fake.calls.slice(11).map((c) => c.길.split('/').pop()), ['basic', 'id', 'basic', 'stat']);
});

test('방금 받은 식별자도 안 통하면(OPENAPI00003) 502가 아니라 404 「못받음」이고, 받아 둔 값이 있으면 그것을 보여 준다', async () => {
  const 막기 = (c) => (c.길.endsWith('/character/basic') ? nexonError(400, 'OPENAPI00003') : null);
  const 처음 = 차림();
  처음.fake.가로채기 = 막기;
  const res = await 처음.부르기('가짜눈사람'), j = await res.json();
  assert.equal(res.status, 404);
  assert.equal(j.오류, '못받음');
  assert.match(j.말, /넥슨이 이 캐릭터의 정보를 내주지 않아요/);
  assert.deepEqual(처음.fake.calls.map((c) => c.길.split('/').pop()), ['id', 'basic']);
  assert.equal((await 처음.부르기('가짜눈사람')).status, 404); // 10분 동안은 다시 묻지 않는다
  assert.equal(처음.fake.calls.length, 2);

  const 나중 = 차림();
  await 나중.부르기('가짜눈사람');
  나중.분뒤(16);
  나중.fake.가로채기 = 막기;
  const 묵은 = await 나중.부르기('가짜눈사람'), k = await 묵은.json();
  assert.equal(묵은.status, 200);
  assert.equal(k.묵은, true);
  assert.match(k.알림.join(' '), /내주지 않아요.*마지막으로 받은 값/);
});

test('가짜 자료로 켠 서버는 답에 가짜라고 적는다', async () => {
  const { 부르기 } = 차림({ env: { FAKE: '1' } });
  assert.equal((await (await 부르기('가짜눈사람')).json()).가짜, true);
});

test('챌린저스 월드가 아닌 캐릭터는 지난 날을 묻지 않는다 (시즌 점수가 없으므로 부름 3번)', async () => {
  const { 부르기, fake } = 차림(), j = await (await 부르기('TestClimber')).json();
  assert.equal(j.챌린저스, false);
  assert.equal(j.레벨, 285);
  assert.deepEqual(j.길, []);
  assert.equal(j.빠진날, 0);
  assert.equal(fake.calls.length, 3);
});

test('한 손님이 하루 몫을 혼자 다 쓰지 못한다: 손님마다 넥슨 부름에 하루 몫이 있고, 다른 손님은 그대로 본다', async () => {
  const { 부르기, fake, clock } = 차림({ env: { CLIENT_DAILY_CALLS: '12' } });
  assert.equal((await 부르기('가짜눈사람')).status, 200); // 11번
  const 둘째 = await 부르기('시험용토끼'), j = await 둘째.json(); // 이름 찾기 1번에서 몫이 끝남
  assert.equal(둘째.status, 503);
  assert.equal(j.오류, '하루몫');
  assert.equal(fake.calls.length, 12);
  assert.equal((await 부르기('없는사람')).status, 503); // 없는 이름을 마구 넣어 몫을 태우는 것도 막힌다
  assert.equal(fake.calls.length, 12);
  assert.equal((await 부르기('가짜눈사람')).status, 200); // 저장된 답은 계속 본다
  assert.equal((await 부르기('멈춘거북이', { ip: '203.0.113.50' })).status, 200); // 다른 손님
  clock.t = Date.parse('2026-12-28T09:00:00+09:00');
  assert.equal((await 부르기('시험용토끼')).status, 200); // 날이 바뀌면 다시
});

// 시험이 도는 사이에 달력의 분 · 날이 바뀌어도 손님 한도는 그대로여야 한다(처음 보기가 줄에서 2초쯤 기다리며 경계를 넘는다)
for (const 지금 of ['2026-12-27T10:00:58.500+09:00', '2026-12-27T23:59:58.500+09:00', '2026-12-28T08:59:58.500+09:00']) {
  test(`손님 한도는 분 · 날이 바뀌는 순간을 걸쳐도 풀리지 않는다 (${지금.slice(11, 23)}에 시작)`, async () => {
    const { 부르기, clock } = 차림({ 지금 }), 시작 = clock.t;
    for (let i = 0; i < 20; i++) assert.equal((await 부르기('가짜눈사람')).status, 200);
    assert.ok(Math.floor(clock.t / 60000) > Math.floor(시작 / 60000), '이 시험은 분이 바뀐 뒤여야 뜻이 있다');
    const res = await 부르기('가짜눈사람');
    assert.equal(res.status, 429);
    assert.ok(Number(res.headers.get('retry-after')) >= 57);
  });
}

test('모두의 하루 몫이 끝나면 기록에 남긴다(지켜보는 사람이 알 수 있게)', async () => {
  const { 부르기, logs } = 차림({ env: { DAILY_BUDGET: '0' } });
  assert.equal((await 부르기('가짜눈사람')).status, 503);
  assert.match(logs.join('\n'), /하루 몫 끝/);
});

// ── 내 캐릭터 빼 주세요 ──
test('뺀 이름은 저장해 둔 것도 넥슨도 보지 않고 「보여 주지 않는다」고 답한다. 영문 대소문자는 가리지 않는다', async () => {
  const { 부르기, fake } = 차림({ env: { REMOVED_NAMES: '가짜눈사람,\ntestclimber\n' } });
  for (const 이름 of ['가짜눈사람', '가짜눈사람'.normalize('NFD'), 'TestClimber', 'TESTCLIMBER']) {
    const res = await 부르기(이름);
    assert.equal(res.status, 404, 이름);
    assert.deepEqual(await res.json(), { 오류: '뺀이름', 말: '요청이 있어 여기서는 보여 주지 않는 캐릭터예요.' });
  }
  assert.equal(fake.calls.length, 0);
  assert.equal((await 부르기('시험용토끼')).status, 200); // 다른 이름은 그대로
  assert.equal((await 부르기('가짜눈')).status, 404); // 이름의 일부만 같은 것은 뺀 것이 아니다(가짜 넥슨에 없는 이름)
  assert.equal(fake.calls.at(-1).이름, '가짜눈');
});
