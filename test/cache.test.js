// 저장(캐시) 시험
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore, nameKey } from '../server/cache.js';

test('저장: 넣은 값과 받은 때를 돌려주고, 기한이 지나면 없다고 한다', async () => {
  const c = { t: 1000 }, store = createMemoryStore({ now: () => c.t });
  await store.put('k', { 레벨: 270 }, 60);
  assert.deepEqual(await store.get('k'), { 값: { 레벨: 270 }, 받은때: 1000 });
  c.t += 59000;
  assert.equal((await store.get('k')).값.레벨, 270);
  c.t += 2000;
  assert.equal(await store.get('k'), null);
});

test('저장: 정한 개수를 넘으면 가장 먼저 넣은 것부터 버린다', async () => {
  const store = createMemoryStore({ now: () => 0, max: 3 });
  for (const k of ['a', 'b', 'c', 'd']) await store.put(k, k, 60);
  assert.equal(await store.get('a'), null);
  assert.equal((await store.get('d')).값, 'd');
  assert.equal(store.size(), 3);
});

test('저장 이름: 이름을 그대로 쓰지 않고, 같은 이름은 늘 같은 글이 된다', async () => {
  const a = await nameKey('가짜눈사람'), b = await nameKey('시험용토끼');
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.notEqual(a, b);
  assert.equal(a, await nameKey('가짜눈사람'));
  assert.equal(a.includes('가짜눈사람'), false);
  assert.equal(await nameKey('가짜눈사람'.normalize('NFD')), a); // 맥이 풀어 쓴 한글도 같은 칸
});

test('저장: 기한이 지난 것은 다시 찾는 사람이 없어도 한 시간 안팎에 지운다', async () => {
  const c = { t: 0 }, store = createMemoryStore({ now: () => c.t });
  await store.put('곧끝', 1, 60);
  await store.put('오래', 2, 29 * 86400);
  c.t += 30 * 60000; // 청소 때가 아직 아니다
  await store.put('a', 3, 60);
  assert.equal(store.keys().includes('곧끝'), true);
  c.t += 31 * 60000;
  await store.get('아무거나');
  assert.deepEqual(store.keys(), ['오래']);
  c.t += 29 * 86400000;
  await store.get('아무거나');
  assert.equal(store.size(), 0);
});
