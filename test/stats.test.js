// 랭킹 통계: 하루 한 번만 모으고, 상한을 넘지 않고, 남의 이름이 답 · 저장 · 기록에 남지 않는다. 넥슨은 가짜다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/worker.js';
import { createMemoryStore } from '../server/cache.js';
import entry, { OreumDesk, 영구함 } from '../server/cloudflare.js';
import { kstDate } from '../server/time.js';
import { 레벨묶음, 장비묶음, 루트주레벨 } from '../lib/stats.js';
import { makeFakeNexon, nexonError, fixture, FAKE_KEY } from './fake/nexon.mjs';

const 집 = 'https://oreum.test', 우리 = { 'sec-fetch-site': 'same-origin' };
function 차림({ 지금 = '2026-12-27T10:00:00+09:00', env = {} } = {}) {
  const clock = { t: Date.parse(지금) }, now = () => clock.t, logs = [];
  const fake = makeFakeNexon({ today: () => kstDate(clock.t), now });
  const store = createMemoryStore({ now });
  const sleep = async (ms) => { await new Promise((r) => setImmediate(r)); clock.t += ms; };
  const app = createApp({ fetchImpl: fake.fetch, now, sleep, random: () => 0.5, store, log: (...a) => logs.push(a.join(' ')) });
  const 부르기 = async (덧env = {}) => {
    const res = await app.fetch(new Request(`${집}/api/stats`, { headers: 우리 }), { NEXON_API_KEY: FAKE_KEY, ...env, ...덧env });
    return { status: res.status, j: await res.json() };
  };
  const 수 = (끝) => fake.calls.filter((c) => c.길.endsWith(끝)).length;
  return { clock, fake, store, logs, 부르기, 수, 분뒤: (n) => { clock.t += n * 60000; } };
}
const 이름없음 = (글) => assert.doesNotMatch(글, /랭커|character_name|ocid|rank-/);

test('처음 한 번: 랭킹 4(월드 넷) + 식별자 20 + 장비 20 = 44번, 지난 주 1주는 4번 더. 같은 날은 다시 안 부른다', async () => {
  const { 부르기, fake, 수, 분뒤 } = 차림(), { status, j } = await 부르기();
  assert.equal(status, 200);
  assert.deepEqual([수('/ranking/overall'), 수('/v1/id'), 수('/item-equipment'), fake.calls.length], [8, 20, 20, 48]);
  assert.deepEqual([j.기준일, j.직업, j.표본, j.덜], ['2026-12-27', '히어로', 20, false]);
  assert.deepEqual(j.주.map((w) => [w.주, w.날, w.사람]), [[1, '2026-12-23', 20], [2, '2026-12-27', 20]]);
  assert.deepEqual([j.주[0].중앙, j.주[0].최저, j.주[0].최고], [276, 274, 278]);
  assert.equal(j.장비.사람, 20);
  assert.equal(j.장비.부위.gm['특수 반지'], 20);
  assert.equal(j.장비.부위.gm['방어구'], 0);
  assert.deepEqual(j.장비.칸['무기'], [['지어낸 두손검', 20]]);
  assert.ok(fake.calls.filter((c) => c.길.endsWith('/ranking/overall')).every((c) => c.날 === '2026-12-27' || c.날 === '2026-12-23'));
  분뒤(600);
  await 부르기();
  assert.equal(fake.calls.length, 48);
});

test('다음 날은 44번: 끝난 주는 둔 것을 쓴다', async () => {
  const { 부르기, fake, 분뒤 } = 차림();
  await 부르기();
  분뒤(24 * 60);
  const { j } = await 부르기();
  assert.equal(fake.calls.length, 48 + 44);
  assert.equal(j.기준일, '2026-12-28');
});

test('남의 이름과 식별자는 답 · 저장 · 기록 어디에도 남지 않는다', async () => {
  const { 부르기, store, logs, fake } = 차림();
  fake.가로채기 = (c) => (c.길.endsWith('/item-equipment') ? nexonError(400, 'OPENAPI00004') : null);
  const { j } = await 부르기();
  이름없음(JSON.stringify(j));
  for (const k of store.keys()) { assert.match(k, /^stats\//); 이름없음(JSON.stringify((await store.get(k)).값)); }
  이름없음(logs.join('\n'));
  assert.ok(logs.length > 0);
});

test('「내 캐릭터 빼 주세요」의 이름은 표본에서 빠지고, 목록이 바뀌면 그날 것도 다시 센다', async () => {
  const { 부르기, fake } = 차림();
  await 부르기();
  const 처음 = fake.calls.length;
  await 부르기({ REMOVED_NAMES: '가짜랭커A1' });
  assert.ok(fake.calls.length > 처음);
  assert.equal(fake.calls.slice(처음).filter((c) => c.이름 === '가짜랭커A1').length, 0);
});

test('하루 상한: 91일차에 처음 모아도 상한(여기서는 60)을 넘지 않고, 다음 날 남은 주를 채운다', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ 지금: '2027-03-17T10:00:00+09:00', env: { STATS_DAILY_CALLS: '60' } });
  const { j } = await 부르기();
  assert.equal(fake.calls.length, 60);
  assert.equal(j.덜, true);
  assert.ok(j.주.length >= 1 && j.주.length < 13);
  분뒤(90);
  await 부르기(); // 같은 날: 몫이 끝나 더 나가지 않는다
  assert.equal(fake.calls.length, 60);
  분뒤(24 * 60);
  const 다음 = (await 부르기()).j;
  assert.ok(fake.calls.length <= 120);
  assert.ok(다음.주.length > j.주.length);
});

test('상한은 STATS_DAILY_CALLS로 바꾸고, 조회의 하루 몫(DAILY_BUDGET)도 같이 넘지 않는다', async () => {
  const a = 차림({ env: { STATS_DAILY_CALLS: '10' } });
  await a.부르기();
  assert.equal(a.fake.calls.length, 10);
  const b = 차림({ env: { DAILY_BUDGET: '7' } });
  await b.부르기();
  assert.equal(b.fake.calls.length, 7);
});

test('랭킹을 못 받으면 말로 알리고, 한 시간 안에는 다시 묻지 않는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림();
  fake.가로채기 = () => nexonError(400, 'OPENAPI00010');
  const { status, j } = await 부르기();
  assert.equal(status, 200);
  assert.equal(j.없음, true);
  const 처음 = fake.calls.length;
  assert.ok(처음 <= 4);
  분뒤(30);
  await 부르기();
  assert.equal(fake.calls.length, 처음);
  fake.가로채기 = null;
  분뒤(31);
  assert.equal((await 부르기()).j.표본, 20);
});

test('시즌 첫날에는 아직 랭킹이 없다(넥슨을 부르지 않는다)', async () => {
  const { 부르기, fake } = 차림({ 지금: '2026-12-17T15:00:00+09:00' });
  const { j } = await 부르기();
  assert.match(j.말, /12-18부터/);
  assert.equal(fake.calls.length, 0);
});

test('올린 곳: 서버가 다시 켜져도 저장 장치의 것을 써서 같은 날 다시 부르지 않는다. 기한이 지나면 지운다', async (t) => {
  const 장치 = new Map();
  let 알람 = null;
  const storage = { get: async (k) => 장치.get(k), put: async (k, v) => { 장치.set(k, v); }, delete: async (k) => { 장치.delete(k); }, list: async () => new Map(장치), getAlarm: async () => 알람, setAlarm: async (x) => { 알람 = x; } };
  const fake = makeFakeNexon({ today: () => kstDate(Date.now()) });
  let 부른 = 0;
  // 벽시계로 도는 책상: 시즌 앞이면 부르지 않으므로, 시계를 시즌 안으로 둔다
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-27T10:00:00+09:00') });
  t.mock.method(globalThis, 'fetch', (...a) => { 부른++; return fake.fetch(...a); });
  const env = { NEXON_API_KEY: FAKE_KEY, NEXON_PER_SEC: '500' };
  const 부름 = () => new OreumDesk({ storage }, env).fetch(new Request(`${집}/api/stats`, { headers: 우리 }));
  assert.equal((await (await 부름()).json()).표본, 20);
  const 처음 = 부른;
  assert.equal((await (await 부름()).json()).표본, 20);
  assert.equal(부른, 처음);
  이름없음(JSON.stringify([...장치]));
  assert.ok(알람 > Date.now());
  t.mock.timers.setTime(Date.now() + 30 * 86400000);
  await 영구함(storage).치우기();
  assert.equal(장치.size, 0);
});

test('올린 곳: /api/stats는 우리 화면의 GET만 책상에 간다', async () => {
  const 간곳 = [];
  const env = { NEXON_API_KEY: 'x', DESK: { idFromName: (n) => n, get: () => ({ fetch: async (u, o) => { 간곳.push(JSON.parse(o.body).url); return new Response('{}'); } }) } };
  const 부름 = (opt) => entry.fetch(new Request(`${집}/api/stats`, opt), env);
  assert.equal((await 부름({ headers: 우리 })).status, 200);
  assert.equal((await 부름({ headers: {} })).status, 403);
  assert.equal((await 부름({ headers: 우리, method: 'POST' })).status, 405);
  assert.deepEqual(간곳, [`${집}/api/stats`]);
});

test('?demo=1: 지어낸 랭킹으로 통계가 나오고 밖으로 나가지 않는다', async () => {
  const app = createApp({ fetchImpl: () => { throw new Error('밖으로 나가면 안 된다'); }, log: () => {} });
  const res = await app.fetch(new Request(`${집}/api/stats?demo=1`, { headers: 우리 }), {});
  const j = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual([j.기준일, j.표본, j.주.length, j.덜], ['2026-12-21', 20, 1, false]);
  assert.ok(j.장비.부위.gm['방어구'] > 0 && j.장비.부위.gm['방어구'] < 20);
  이름없음(JSON.stringify(j));
});

test('통계 셈: 다섯 명이 안 되면 내지 않고, 셋이 안 낀 장비 이름은 세지 않는다', () => {
  assert.equal(레벨묶음([270, 271, 272, 273]), null);
  assert.deepEqual(레벨묶음([270, 280, 272, 275, 274, 276]), { 사람: 6, 중앙: 274, 최저: 270, 최고: 280 });
  const 한벌 = (무기) => [{ 칸: '무기', 이름: 무기, 별: 0, 잠재: null, 특수: 0, 재감: false }];
  assert.equal(장비묶음([한벌('가'), 한벌('가')]), null);
  assert.deepEqual(장비묶음([한벌('가'), 한벌('가'), 한벌('가'), 한벌('나'), 한벌('나')]).칸, { 무기: [['가', 3]] });
});

test('루트 카드의 주차별 레벨: 그 주에 말한 것만', () => {
  const 카드 = { 레벨기준: [{ 일차: 5, 레벨: 270 }, { 일차: 7, 레벨: 274 }, { 일차: 22, 레벨: 285 }], 할것: [{ 됨레벨: 276, 때: { 주차: 2 } }] };
  assert.deepEqual([1, 2, 3, 4].map((w) => 루트주레벨(카드, w)), [274, 276, null, 285]);
});

test('덜 받은 날 다시 모을 때는 그날 이미 받은 주 · 장비를 다시 부르지 않는다', async () => {
  const { 부르기, fake, 수, 분뒤 } = 차림();
  fake.가로채기 = (c) => (c.길.endsWith('/ranking/overall') && c.날 === '2026-12-23' ? nexonError(400, 'OPENAPI00009') : null); // 1주차 끝 날만 아직 준비 중
  const 처음 = (await 부르기()).j;
  assert.equal(처음.덜, true);
  assert.deepEqual(처음.주.map((w) => w.주), [2]);
  fake.가로채기 = null;
  분뒤(61);
  const 앞 = fake.calls.length, 다시 = (await 부르기()).j;
  assert.equal(fake.calls.length - 앞, 4, '못 받은 주의 랭킹 넷만');
  assert.deepEqual([다시.덜, 다시.주.map((w) => w.주), 다시.장비], [false, [1, 2], 처음.장비]);
  assert.equal(수('/item-equipment'), 20);
});

// 시즌 둘째 날(12/18): 12/17 랭킹은 시즌이 열리기 전에 찍힌 것이라 챌린저스 월드가 비어 있다
const 빈랭킹 = () => new Response(JSON.stringify({ ranking: [] }), { status: 200 });
const 첫날빔 = (c) => (c.길.endsWith('/ranking/overall') && c.날 <= '2026-12-17' ? 빈랭킹() : null);

test('시즌 둘째 날 아침 8시 30분 뒤에는 오늘 랭킹으로 통계를 낸다(12/17 랭킹은 비어 있다)', async () => {
  const { 부르기, fake } = 차림({ 지금: '2026-12-18T10:00:00+09:00' });
  fake.가로채기 = 첫날빔;
  const { j } = await 부르기();
  assert.deepEqual([j.기준일, j.주.map((w) => [w.주, w.날])], ['2026-12-18', [[1, '2026-12-18']]]);
});

test('8시 30분 전에는 첫 랭킹이 아직이라고 말하고 넥슨을 부르지 않는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ 지금: '2026-12-18T08:29:00+09:00' });
  const { j } = await 부르기();
  assert.equal(j.없음, true);
  assert.match(j.말, /8시 30분/);
  assert.equal(fake.calls.length, 0);
  분뒤(1);
  assert.equal((await 부르기()).j.표본, 20);
});

test('랭킹이 비어 있으면 「아직 없음」이고 다 받은 것으로 두지 않는다. 세 시간 뒤에 다시 묻는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ 지금: '2026-12-18T09:00:00+09:00' });
  fake.가로채기 = () => 빈랭킹();
  const { j } = await 부르기();
  assert.equal(j.없음, true);
  assert.match(j.말, /아직/);
  assert.equal(fake.calls.length, 4);
  분뒤(179);
  await 부르기();
  assert.equal(fake.calls.length, 4);
  fake.가로채기 = null;
  분뒤(1);
  assert.equal((await 부르기()).j.표본, 20);
});

test('못 받은 것(오류)은 「아직 없음」과 다른 말로 알린다', async () => {
  const { 부르기, fake } = 차림();
  fake.가로채기 = () => nexonError(400, 'OPENAPI00010');
  const { j } = await 부르기();
  assert.match(j.말, /문제/);
  assert.doesNotMatch(j.말, /아직/);
});

// 2026-12-21: 07:49에 전날 랭킹을 모은 44번이 그날 몫에서 나가, 08:30 모으기가 16번만 받고 장비 5명에서 멈췄다
test('새벽에 전날 랭킹을 모아도 8시 30분 모으기는 온 몫으로 다 받는다(상한이 60이어도)', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ 지금: '2026-12-21T07:49:00+09:00', env: { STATS_DAILY_CALLS: '60' } });
  assert.equal((await 부르기()).j.기준일, '2026-12-20');
  assert.equal(fake.calls.length, 44);
  분뒤(41);
  const { j } = await 부르기();
  assert.deepEqual([j.기준일, j.장비.사람, j.덜, fake.calls.length], ['2026-12-21', 20, false, 88]);
});

// 장비를 n명까지만 주고 그 뒤는 「한도 넘음」
const 장비막힘 = (n) => { let 수 = 0; return (c) => (c.길.endsWith('/item-equipment') && ++수 > n ? nexonError(429, 'OPENAPI00007') : null); };

test('거의 다 받고 막혀도 10분 뒤에 처음부터 다시 다 받을 몫이 남아 있다', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ 지금: '2026-12-21T08:30:00+09:00' });
  fake.가로채기 = 장비막힘(19);
  assert.equal((await 부르기()).j.덜, true);
  const 처음 = fake.calls.length;
  fake.가로채기 = null;
  분뒤(9);
  await 부르기();
  assert.equal(fake.calls.length, 처음, '10분 안에는 다시 묻지 않는다');
  분뒤(1);
  const { j } = await 부르기();
  assert.deepEqual([j.덜, j.장비.사람, fake.calls.length - 처음], [false, 20, 44]);
});

test('10분 뒤에도 덜이면 그다음은 한 시간 뒤에 묻는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ 지금: '2026-12-21T08:30:00+09:00' });
  fake.가로채기 = 장비막힘(0);
  await 부르기();
  분뒤(10);
  assert.equal((await 부르기()).j.덜, true);
  const 둘 = fake.calls.length;
  분뒤(59);
  await 부르기();
  assert.equal(fake.calls.length, 둘);
  fake.가로채기 = null;
  분뒤(1);
  assert.equal((await 부르기()).j.덜, false);
});

test('다시 모으다 또 막혀 더 적게 받으면 먼저 받은 장비를 그대로 둔다', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ 지금: '2026-12-21T08:30:00+09:00' });
  fake.가로채기 = 장비막힘(10);
  await 부르기();
  분뒤(10);
  fake.가로채기 = 장비막힘(10);
  assert.equal((await 부르기()).j.장비.사람, 10);
  fake.가로채기 = null;
  분뒤(60);
  const 앞 = fake.calls.length, { j } = await 부르기(); // 남은 몫이 모자라 열 명을 다 못 받는다
  assert.ok(fake.calls.length > 앞);
  assert.deepEqual([j.덜, j.장비.사람], [true, 10]);
});

test('날이 바뀌어 첫 랭킹이 빈 뒤 장비를 일부만 받으면 어제 장비가 아니라 오늘 받은 것을 낸다', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ 지금: '2026-12-21T10:00:00+09:00' });
  assert.equal((await 부르기()).j.장비.사람, 20);
  분뒤(22.5 * 60); // 다음 날 8시 30분: 랭킹이 아직 비어 어제 답이 오늘 날짜로 담긴다
  fake.가로채기 = () => 빈랭킹();
  assert.equal((await 부르기()).j.기준일, '2026-12-21');
  분뒤(180);
  fake.가로채기 = 장비막힘(3); // 다섯 명이 안 되면 장비를 내지 않는다. 어제 것으로 채우지도 않는다
  const 셋 = (await 부르기()).j;
  assert.deepEqual([셋.기준일, 셋.덜, 셋.장비], ['2026-12-22', true, null]);
  분뒤(10);
  fake.가로채기 = 장비막힘(19);
  const { j } = await 부르기();
  assert.deepEqual([j.기준일, j.덜, j.장비.사람], ['2026-12-22', true, 19]);
});

test('계속 막혀 하루 종일 다시 물어도 상한 100번을 넘지 않는다', async () => {
  const { 부르기, fake, 분뒤 } = 차림({ 지금: '2026-12-21T08:30:00+09:00' });
  fake.가로채기 = (c) => (c.길.endsWith('/item-equipment') ? nexonError(429, 'OPENAPI00007') : null);
  for (let i = 0; i < 23; i++) { await 부르기(); 분뒤(60); }
  assert.equal(fake.calls.length, 100);
});
