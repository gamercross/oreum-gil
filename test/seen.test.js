// 겹치면 부르지 않는다: 브라우저 저장(web/seen.js), 지난 날 알려 주기(have), 서버가 동시에 온 같은 것을 하나로 묶기. 넥슨은 가짜다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createApp } from '../server/worker.js';
import { createMemoryStore } from '../server/cache.js';
import { kstDate } from '../server/time.js';
import { makeFakeNexon, nexonError, FAKE_KEY } from './fake/nexon.mjs';

registerHooks({
  resolve(말, 곳, 다음) {
    if (!말.startsWith('/lib/')) return 다음(말, 곳);
    return 다음(new URL('..' + 말, import.meta.url).href, 곳);
  },
});
const { 만든보관, 보관키 } = await import('../web/seen.js');

const 집 = 'https://oreum.test';
function 차림({ 지금 = '2026-12-27T10:00:00+09:00', env = {} } = {}) {
  const clock = { t: Date.parse(지금) }, now = () => clock.t;
  const fake = makeFakeNexon({ today: () => kstDate(clock.t), now });
  const sleep = async (ms) => { await new Promise((r) => setImmediate(r)); clock.t += ms; };
  const 새서버 = () => createApp({ fetchImpl: fake.fetch, now, sleep, random: () => 0.5, store: createMemoryStore({ now }), log: () => {} });
  let app = 새서버();
  const 서버부름 = [];
  const 화면fetch = (길, ip = '203.0.113.7') => {
    서버부름.push(길);
    return app.fetch(new Request(집 + 길, { headers: { 'sec-fetch-site': 'same-origin', 'cf-connecting-ip': ip } }), { NEXON_API_KEY: FAKE_KEY, ...env });
  };
  const 창고 = new Map();
  const 저장소 = () => ({ getItem: (k) => 창고.get(k) ?? null, setItem: (k, v) => 창고.set(k, String(v)), removeItem: (k) => 창고.delete(k) });
  const 보관 = 만든보관({ 저장소, fetchImpl: (길) => 화면fetch(길), now });
  return {
    clock, fake, 창고, 서버부름, 보관, 화면fetch,
    분뒤: (n) => { clock.t += n * 60000; },
    서버재시작: () => { app = 새서버(); }, // Cloudflare의 책상은 한동안 아무도 안 오면 기억이 빈다
    넥슨: (앞 = 0) => fake.calls.slice(앞).map((c) => c.길.split('/').pop() + (c.날 ? ' ' + c.날 : '')),
  };
}
const 캐릭터 = (이름) => '/api/climb?name=' + encodeURIComponent(이름);

test('같은 캐릭터를 15분 안에 다시 보면 서버에 묻지 않는다(fetch 0번)', async () => {
  const { 보관, 서버부름, 분뒤 } = 차림();
  const 처음 = await 보관.받기('가짜눈사람', true);
  assert.equal(서버부름.length, 1);
  분뒤(14);
  const 다시 = await 보관.받기('가짜눈사람', true);
  assert.deepEqual(다시, 처음);
  assert.deepEqual((await 보관.받기('가짜눈사람')).답, 처음.답); // 더 받은 답은 산길만 달라는 곳에도 쓴다
  assert.equal(서버부름.length, 1);
  분뒤(2);
  await 보관.받기('가짜눈사람', true);
  assert.equal(서버부름.length, 2);
});

test('산길만 받아 둔 것은 장비까지 달라는 부름에 쓰지 않는다', async () => {
  const { 보관, 서버부름 } = 차림();
  await 보관.받기('가짜눈사람');
  assert.ok((await 보관.받기('가짜눈사람', true)).답.장비);
  assert.equal(서버부름.length, 2);
});

test('한국 날짜가 바뀌면 15분이 안 됐어도 다시 묻는다', async () => {
  const { 보관, 서버부름, 분뒤 } = 차림({ 지금: '2026-12-27T23:55:00+09:00' });
  await 보관.받기('가짜눈사람');
  분뒤(8);
  await 보관.받기('가짜눈사람');
  assert.equal(서버부름.length, 2);
});

test('서버의 기억이 비어도 브라우저가 가진 지난 날은 넥슨에 다시 묻지 않고, 길은 온전히 그려진다', async () => {
  const { 보관, 서버부름, fake, 넥슨, 분뒤, 서버재시작 } = 차림();
  const 처음 = (await 보관.받기('가짜눈사람')).답;
  assert.equal(fake.calls.length, 11);
  분뒤(16); 서버재시작();
  const 앞 = fake.calls.length, 다시 = (await 보관.받기('가짜눈사람')).답;
  assert.deepEqual(넥슨(앞), ['id', 'basic', 'stat']); // 지난 날 8번이 빠졌다
  assert.match(서버부름.at(-1), /&have=2026-12-17,/);
  assert.deepEqual(다시.길, 처음.길);
  assert.equal(다시.빠진날, 0);
});

test('값이 없는 지난 날(만들기 전)도 다시 묻지 않는다', async () => {
  const { 보관, fake, 넥슨, 분뒤, 서버재시작 } = 차림();
  await 보관.받기('시험용토끼');
  분뒤(16); 서버재시작();
  const 앞 = fake.calls.length;
  await 보관.받기('시험용토끼');
  assert.deepEqual(넥슨(앞), ['id', 'basic', 'stat']);
});

test('다음 날에는 새로 생긴 어제 하루만 지난 날로 묻는다', async () => {
  const { 보관, fake, 넥슨, clock, 서버재시작 } = 차림();
  await 보관.받기('가짜눈사람');
  clock.t = Date.parse('2026-12-28T10:00:00+09:00'); 서버재시작();
  const 앞 = fake.calls.length, 답 = (await 보관.받기('가짜눈사람')).답;
  assert.deepEqual(넥슨(앞), ['id', 'basic', 'stat', 'basic 2026-12-27']);
  assert.ok(답.길.some((p) => p.날 === '2026-12-17'));
});

test('29일이 지난 것은 버리고, 「새로 받기」(비우기)는 모두 지운다', async () => {
  const { 보관, 서버부름, 창고, clock } = 차림();
  await 보관.받기('가짜눈사람');
  clock.t += 30 * 86400000;
  await 보관.받기('시험용토끼');
  assert.deepEqual(Object.keys(JSON.parse(창고.get(보관키)).사람), ['시험용토끼']);
  보관.비우기();
  assert.equal(창고.size, 0);
  await 보관.받기('시험용토끼');
  assert.equal(서버부름.length, 3);
  assert.doesNotMatch(서버부름.at(-1), /have=/);
});

test('없는 · 뺀 캐릭터가 되면 받아 둔 것을 지운다', async () => {
  const env = {}, { 보관, 창고, 분뒤 } = 차림({ env });
  await 보관.받기('가짜눈사람');
  env.REMOVED_NAMES = '가짜눈사람';
  분뒤(16);
  assert.equal((await 보관.받기('가짜눈사람')).상태, 404);
  assert.deepEqual(JSON.parse(창고.get(보관키)).사람, {});
});

test('넥슨이 막혀 낡은 값을 받았으면 새것으로 치지 않는다', async () => {
  const { 보관, 서버부름, fake, 분뒤 } = 차림();
  await 보관.받기('가짜눈사람');
  분뒤(16);
  fake.가로채기 = () => nexonError(400, 'OPENAPI00010');
  assert.equal((await 보관.받기('가짜눈사람')).답.묵은, true);
  await 보관.받기('가짜눈사람');
  assert.equal(서버부름.length, 3);
});

test('저장이 막힌 브라우저에서도 조회는 된다', async () => {
  const { 화면fetch } = 차림();
  const 보관 = 만든보관({ 저장소: () => { throw new Error('막힘'); }, fetchImpl: (길) => 화면fetch(길) });
  assert.equal((await 보관.받기('가짜눈사람')).답.레벨, 270);
  보관.비우기();
});

test('랭킹 통계: 오늘 다 받은 것이 있으면 서버에 묻지 않는다', async () => {
  const { 보관, 서버부름, clock, 분뒤 } = 차림();
  const 처음 = await 보관.통계();
  분뒤(120);
  assert.deepEqual(await 보관.통계(), 처음);
  assert.equal(서버부름.length, 1);
  clock.t = Date.parse('2026-12-28T09:00:00+09:00');
  await 보관.통계();
  assert.equal(서버부름.length, 2);
});

// ── 서버: 동시에 온 같은 것은 넥슨을 한 번만 ──
test('산길만 달라는 부름과 장비까지 달라는 부름이 동시에 와도 겹치는 것은 한 번만 부른다', async () => {
  const { 화면fetch, fake, 넥슨 } = 차림();
  const [a, b] = await Promise.all([화면fetch(캐릭터('가짜눈사람')), 화면fetch(캐릭터('가짜눈사람') + '&more=1', '203.0.113.8')]);
  assert.deepEqual([a.status, b.status], [200, 200]);
  assert.equal(fake.calls.length, 11 + 7, 넥슨().join()); // 산길 11 + 장비 · 심볼 · HEXA · HEXA 스탯 · 소식 셋
  assert.ok((await b.json()).장비);
});

test('HEXA만 달라는 부름(계산판)은 HEXA 코어 · 스탯 코어 둘만 더 부르고, 15분 안에는 다시 묻지 않는다', async () => {
  const { 보관, 서버부름, fake, 넥슨, 분뒤 } = 차림();
  const { 답 } = await 보관.받기('가짜눈사람', '헥사');
  assert.match(서버부름.at(-1), /&hexa=1/);
  assert.equal(fake.calls.length, 11 + 2, 넥슨().join());
  assert.deepEqual(넥슨(11), ['hexamatrix', 'hexamatrix-stat']);
  assert.deepEqual([답.헥사[0].레벨, 답.헥사스탯, 답.장비, 답.소식], [4, [10, false, false, false], undefined, undefined]);
  분뒤(5);
  await 보관.받기('가짜눈사람', '헥사');
  await 보관.받기('가짜눈사람'); // 산길만 달라는 곳에도 쓴다
  assert.equal(서버부름.length, 1);
  // 장비까지 달라면 서버에 묻지만, 서버가 이미 가진 HEXA 둘은 다시 부르지 않는다
  const 앞 = fake.calls.length;
  await 보관.받기('가짜눈사람', true);
  assert.deepEqual(넥슨(앞).sort(), ['item-equipment', 'notice', 'notice-event', 'notice-update', 'symbol-equipment']);
  // 거꾸로, 다 받은 답은 HEXA만 달라는 곳에 그대로 쓴다
  const 앞서버 = 서버부름.length;
  assert.ok((await 보관.받기('가짜눈사람', '헥사')).답.헥사);
  assert.equal(서버부름.length, 앞서버);
});

test('HEXA 스탯 코어도 장비와 같은 캐시 규칙: 1시간 뒤에 다시, 막히면 낡은 것, 못 받았으면 다음에 다시 묻는다', async () => {
  const { 보관, fake, 넥슨, 분뒤 } = 차림();
  const 스탯부름 = () => 넥슨().filter((x) => x === 'hexamatrix-stat').length;
  fake.가로채기 = (부름) => (부름.길.endsWith('/hexamatrix-stat') ? nexonError(400, 'OPENAPI00010') : null);
  const 처음 = (await 보관.받기('가짜눈사람', true)).답;
  assert.deepEqual([처음.헥사스탯, !!처음.헥사, !!처음.장비], [null, true, true]); // 스탯만 못 받아도 나머지는 나온다
  fake.가로채기 = null;
  분뒤(1);
  assert.deepEqual((await 보관.받기('가짜눈사람', true)).답.헥사스탯, [10, false, false, false]);
  assert.equal(스탯부름(), 2);
  분뒤(59);
  await 보관.받기('가짜눈사람', true);
  assert.equal(스탯부름(), 2);
  분뒤(2);
  fake.가로채기 = (부름) => (부름.길.endsWith('/hexamatrix-stat') ? nexonError(400, 'OPENAPI00010') : null);
  assert.deepEqual((await 보관.받기('가짜눈사람', true)).답.헥사스탯, [10, false, false, false]);
  assert.equal(스탯부름(), 3);
});

test('서로 다른 캐릭터를 동시에 열어도 공지 · 패치 · 이벤트는 한 번씩만 부른다', async () => {
  const { 화면fetch, 넥슨 } = 차림();
  await Promise.all([화면fetch(캐릭터('가짜눈사람') + '&more=1'), 화면fetch(캐릭터('시험용토끼') + '&more=1', '203.0.113.8')]);
  assert.equal(넥슨().filter((x) => x.startsWith('notice')).length, 3);
});

test('먼저 온 손님의 하루 몫이 끝나 멈춰도, 같이 기다린 손님은 자기 몫으로 받는다', async () => {
  const { 화면fetch, fake } = 차림({ env: { CLIENT_DAILY_CALLS: '12' } });
  assert.equal((await 화면fetch(캐릭터('멈춘거북이'))).status, 200); // 손님 A가 자기 몫을 거의 쓴다
  const 앞 = fake.calls.length;
  const [a, b] = await Promise.all([화면fetch(캐릭터('가짜눈사람')), 화면fetch(캐릭터('가짜눈사람'), '203.0.113.8')]);
  assert.equal(b.status, 200);
  assert.ok([200, 503].includes(a.status));
  assert.equal((await b.json()).레벨, 270);
  assert.ok(fake.calls.length - 앞 <= 12);
});

test('랭킹 통계: 줄이 빈 답은 「다 받은 것」이 아니라서 다시 묻는다', async () => {
  const { 창고, 서버부름, 보관, clock } = 차림();
  창고.set(보관키, JSON.stringify({ 사람: {}, 통계: { 때: clock.t, 답: { 기준일: '2026-12-26', 주: [], 덜: false } } }));
  assert.equal((await 보관.통계()).표본, 20);
  assert.equal(서버부름.length, 1);
});
