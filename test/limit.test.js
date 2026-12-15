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

test('손님: 지난 60초 동안 정한 수까지만 받고, 넘으면 몇 초 뒤에 다시 되는지 알려 준다', () => {
  const { c, now } = 시계('2026-12-27T10:00:10+09:00'), limit = createClientLimit({ perMin: 3, now });
  assert.deepEqual([limit.hit('a'), limit.hit('a'), limit.hit('a')], [0, 0, 0]);
  assert.equal(limit.hit('a'), 60); // 처음 누른 것이 60초 뒤에 빠진다
  assert.equal(limit.hit('b'), 0); // 다른 손님은 따로 센다
  c.t += 59000;
  assert.equal(limit.hit('a'), 1); // 59초 뒤에도 아직 막힌다(달력의 분이 바뀌었어도)
  c.t += 1000;
  assert.equal(limit.hit('a'), 0); // 꼭 60초 뒤에 풀린다. 막힌 동안 누른 것은 세지 않는다
});

// 달력의 분 · 날이 바뀌는 순간에 센 수가 0으로 돌아가면, 그 앞뒤로 두 배를 받게 된다
for (const 때 of ['2026-12-27T10:00:59.500+09:00', '2026-12-27T23:59:59.500+09:00', '2026-12-28T08:59:59.500+09:00']) {
  test(`손님: 분 · 날이 바뀌는 순간을 걸쳐도 60초 안에 정한 수를 넘겨 받지 않는다 (${때.slice(11, 23)})`, () => {
    const { c, now } = 시계(때), limit = createClientLimit({ perMin: 3, now });
    assert.deepEqual([limit.hit('a'), limit.hit('a'), limit.hit('a')], [0, 0, 0]);
    c.t += 1000; // 분(둘째는 한국 날짜, 셋째는 UTC 날짜)이 바뀜
    assert.equal(limit.hit('a'), 59);
    c.t += 58999;
    assert.equal(limit.hit('a'), 1);
    c.t += 1;
    assert.deepEqual([limit.hit('a'), limit.hit('a'), limit.hit('a'), limit.hit('a') > 0], [0, 0, 0, true]);
  });
}

test('손님: 조금씩 이어서 눌러도 어느 60초를 잘라 봐도 정한 수를 넘지 않는다', () => {
  const { c, now } = 시계('2026-12-27T10:00:47+09:00'), limit = createClientLimit({ perMin: 5, now }), 받은때 = [];
  for (let i = 0; i < 600; i++) { if (limit.hit('a') === 0) 받은때.push(c.t); c.t += 700; } // 7분 동안 0.7초마다
  for (const t of 받은때) assert.ok(받은때.filter((u) => u >= t && u < t + 60000).length <= 5);
  assert.ok(받은때.length >= 30, '막기만 하고 받지 않으면 안 된다');
});

test('손님: 손님이 아무리 많아도 세는 표가 끝없이 커지지 않는다', () => {
  const { now } = 시계('2026-12-27T10:00:10+09:00'), limit = createClientLimit({ perMin: 3, now, max: 100 });
  for (let i = 0; i < 1000; i++) limit.hit('손님' + i);
  assert.ok(limit.size() <= 100);
});

test('손님: 표가 찼을 때 새 손님이 몰려와도, 막혀 있던 손님이 풀리지 않는다', () => {
  const { now } = 시계('2026-12-27T10:00:10+09:00'), limit = createClientLimit({ perMin: 3, now, max: 100 });
  for (let i = 0; i < 50; i++) limit.hit('먼저온손님' + i);
  for (let i = 0; i < 4; i++) limit.hit('많이누른손님');
  for (let i = 0; i < 60; i++) limit.hit('새손님' + i); // 표(100칸)가 넘친다 → 가장 먼저 온 손님부터 자리를 내준다
  assert.ok(limit.hit('많이누른손님') > 0);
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

test('손님 하루 몫: 표가 찼을 때 새 손님이 몰려와도, 몫을 다 쓴 손님이 다시 채워지지 않는다', () => {
  const { now } = 시계('2026-12-27T10:00:00+09:00'), 몫 = createClientBudget({ perDay: 2, now, max: 100 });
  for (let i = 0; i < 50; i++) 몫.take('먼저온손님' + i);
  몫.take('다쓴손님'); 몫.take('다쓴손님');
  for (let i = 0; i < 60; i++) 몫.take('새손님' + i);
  assert.throws(() => 몫.take('다쓴손님'), (e) => e.kind === '하루몫');
  assert.ok(몫.size() <= 100);
});
