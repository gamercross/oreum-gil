// 한도 시험: 넥슨으로 가는 줄(초 · 하루)과 손님 한 사람 몫
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGate, createClientLimit, createClientBudget } from '../server/limit.js';

const 시계 = (글) => { const c = { t: Date.parse(글) }; return { c, now: () => c.t, sleep: async (ms) => { c.t += ms; } }; };

test('줄: 어느 1초를 잘라도 정한 수보다 많이 내보내지 않는다', async () => {
  const { now, sleep } = 시계('2026-12-27T10:00:00+09:00'), gate = createGate({ perSec: 4, perDay: 1000, now, sleep });
  const 때 = [];
  await Promise.all(Array.from({ length: 22 }, () => gate.take().then(() => 때.push(now()))));
  assert.equal(때.length, 22);
  for (const t of 때) assert.ok(때.filter((u) => u >= t && u < t + 1000).length <= 4, '1초 안에 4건을 넘음');
  assert.ok(때[21] - 때[0] >= 5000, '22건은 5초 넘게 걸려야 한다');
});

test('줄: 하루 몫을 다 쓰면 바로 「하루몫」으로 멈추고 기다리게 하지 않는다', async () => {
  const { now, sleep } = 시계('2026-12-27T10:00:00+09:00'), gate = createGate({ perSec: 4, perDay: 3, now, sleep });
  await gate.take(); await gate.take(); await gate.take();
  await assert.rejects(gate.take(), (e) => e.kind === '하루몫');
  assert.equal(gate.used(), 3);
  assert.equal(gate.left(), 0);
});

test('줄: 하루 몫은 한국 날짜가 바뀌면 다시 찬다', async () => {
  const { c, now, sleep } = 시계('2026-12-27T23:59:00+09:00'), gate = createGate({ perSec: 4, perDay: 1, now, sleep });
  await gate.take();
  await assert.rejects(gate.take(), (e) => e.kind === '하루몫');
  c.t = Date.parse('2026-12-28T00:01:00+09:00'); // UTC로는 아직 12/27
  await gate.take();
  assert.equal(gate.used(), 1);
});

test('손님: 1분에 정한 수까지만 받고, 넘으면 몇 초 뒤에 다시 되는지 알려 준다', () => {
  const { c, now } = 시계('2026-12-27T10:00:10+09:00'), limit = createClientLimit({ perMin: 3, now });
  assert.deepEqual([limit.hit('a'), limit.hit('a'), limit.hit('a')], [0, 0, 0]);
  assert.equal(limit.hit('a'), 50); // 이 1분이 끝날 때까지 50초
  assert.equal(limit.hit('b'), 0); // 다른 손님은 따로 센다
  c.t += 50000;
  assert.equal(limit.hit('a'), 0);
});

test('손님: 손님이 아무리 많아도 세는 표가 끝없이 커지지 않는다', () => {
  const { now } = 시계('2026-12-27T10:00:10+09:00'), limit = createClientLimit({ perMin: 3, now, max: 100 });
  for (let i = 0; i < 1000; i++) limit.hit('손님' + i);
  assert.ok(limit.size() <= 100);
});

test('손님 하루 몫: 손님마다 따로 세고, 넘으면 「하루몫」, 한국 날짜가 바뀌면 다시 찬다', () => {
  const { c, now } = 시계('2026-12-27T23:00:00+09:00'), 몫 = createClientBudget({ perDay: 2, now });
  몫.take('a'); 몫.take('a');
  assert.throws(() => 몫.take('a'), (e) => e.kind === '하루몫');
  몫.take('b');
  c.t = Date.parse('2026-12-28T00:10:00+09:00');
  몫.take('a');
});
