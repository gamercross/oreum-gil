// 상황판의 셈을 손으로 셈한 값과 맞춘다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 백분위, 오류범위, 합치기, 묶음, 평소와, 판견주기, 표본만들기, kst날, 날시작, 날더하기 } from '../src/stats.js';

const 가까움 = (a, b, 틈 = 1e-5) => assert.ok(Math.abs(a - b) < 틈, `${a} ≠ ${b}`);

test('날은 한국 날이다: UTC 15시에 넘어간다', () => {
  assert.equal(kst날(Date.parse('2026-12-18T14:59:59Z')), '2026-12-18');
  assert.equal(kst날(Date.parse('2026-12-18T15:00:00Z')), '2026-12-19');
  assert.equal(new Date(날시작('2026-12-18')).toISOString(), '2026-12-17T15:00:00.000Z');
  assert.equal(날더하기('2027-01-01', -1), '2026-12-31');
});

test('가운데값 · 느린 10%: 손으로 셈한 값', () => {
  const 수 = [1000, 100, 400, 200, 300]; // 늘어놓으면 100 200 300 400 1000
  assert.equal(백분위(수, 0.5), 300);
  assert.equal(백분위(수, 0.9), 760); // 자리 3.6 → 400 + (1000 - 400) × 0.6
  assert.equal(백분위([40, 10, 30, 20], 0.5), 25);
  assert.equal(백분위([7], 0.9), 7);
  assert.equal(백분위([], 0.5), null);
});

test('오류율 범위: 0번이면 위 끝은 3/n, 0이라고 적지 않는다', () => {
  assert.deepEqual(오류범위(100, 0), { 낮: 0, 높: 0.03 });
  가까움(오류범위(200, 0).높, 0.015);
  assert.equal(오류범위(2, 0).높, 1); // 3/2는 100%에서 자른다
  assert.equal(오류범위(0, 0), null);
});

test('오류율 범위: 오류가 있으면 Wilson 95% (100번에 5번 → 2.15% ~ 11.18%)', () => {
  const r = 오류범위(100, 5);
  가까움(r.낮, 0.021544, 1e-4);
  가까움(r.높, 0.111750, 1e-4);
});

test('요청 30번: 29번이면 아직 모름, 30번이면 판단', () => {
  const s = (n) => ({ n, 오류: 0, ms: Array(n).fill(100) });
  assert.equal(묶음(s(29)).앎, false);
  assert.equal(묶음(s(30)).앎, true);
  const 빈 = 묶음(s(0));
  assert.deepEqual([빈.오류율, 빈.범위, 빈.가운데, 빈.가장느린, 빈.앎], [null, null, null, null, false]);
  assert.deepEqual(합치기([{ n: 2, 오류: 1, ms: [1, 2] }, { n: 1, 오류: 0, ms: [3] }]), { n: 3, 오류: 1, ms: [1, 2, 3] });
});

test('평소와 다름: 지난 7일 가운데값 100, 벌어짐(MAD) 5 → 문턱 22.239', () => {
  const 지난 = [90, 95, 100, 100, 105, 110, 300]; // 튄 하루(300)에 끌려가지 않는다
  assert.equal(평소와(122, 지난, 10), '평소');
  assert.equal(평소와(123, 지난, 10), '평소보다 높음');
  assert.equal(평소와(78, 지난, 10), '평소');
  assert.equal(평소와(77, 지난, 10), '평소보다 낮음');
});

test('평소와 다름: 이레 내내 같으면 바닥값이 문턱이다(오류율 2%p)', () => {
  const 지난 = Array(7).fill(0);
  assert.equal(평소와(0.02, 지난, 0.02), '평소');
  assert.equal(평소와(0.021, 지난, 0.02), '평소보다 높음');
});

test('평소와 다름: 7일이 안 되거나 모르는 날이 섞이면 아직 모름', () => {
  assert.equal(평소와(100, Array(6).fill(100), 10), '아직 모름');
  assert.equal(평소와(100, [...Array(6).fill(100), null], 10), '아직 모름');
  assert.equal(평소와(null, Array(7).fill(100), 10), '아직 모름');
});

test('배포 앞뒤: 30번이 안 되면 말하지 않는다', () => {
  const 판 = (n, k, ms) => 묶음({ n, 오류: k, ms: Array(n).fill(ms) });
  assert.deepEqual(판견주기(판(29, 0, 100), 판(100, 50, 9000)), { 오류: '아직 모름', 속도: '아직 모름' });
  assert.deepEqual(판견주기(null, 판(100, 0, 100)), { 오류: '아직 모름', 속도: '아직 모름' });
});

test('배포 앞뒤: 오류는 범위가 겹치지 않을 때만, 속도는 1.5배와 0.2초를 함께 넘을 때만', () => {
  const 판 = (k, ms) => 묶음({ n: 100, 오류: k, ms: Array(100).fill(ms) });
  // 0/100은 0 ~ 3%. 10/100의 아래 끝 5.5%는 3%보다 위, 3/100의 아래 끝 1.0%는 겹친다
  assert.equal(판견주기(판(0, 1000), 판(10, 1000)).오류, '늘었음');
  assert.equal(판견주기(판(10, 1000), 판(0, 1000)).오류, '줄었음');
  assert.equal(판견주기(판(0, 1000), 판(3, 1000)).오류, '차이를 말할 수 없음');
  assert.equal(판견주기(판(0, 1000), 판(0, 1500)).속도, '느려짐');
  assert.equal(판견주기(판(0, 1000), 판(0, 1499)).속도, '비슷');
  assert.equal(판견주기(판(0, 100), 판(0, 250)).속도, '비슷'); // 2.5배지만 0.15초
  assert.equal(판견주기(판(0, 1500), 판(0, 1000)).속도, '빨라짐');
});

test('통계 줄에서 상황판의 확인 부름을 뺀다: 마이크로초는 밀리초로', () => {
  const t = (s) => `2026-12-18T01:00:${s}Z`;
  const 줄 = (초, requests, errors, p50, p99) => ({ dimensions: { datetime: t(초), scriptVersion: 'v1' }, sum: { requests, errors }, quantiles: { wallTimeP50: p50, wallTimeP99: p99 } });
  const 창 = (a, b) => [Date.parse(t(a)), Date.parse(t(b))];
  const out = 표본만들기([
    줄('00', 1, 0, 5000, 5000), //           확인 부름만 → 빠진다
    줄('10', 2, 0, 1000000, 2000000), //      확인 + 손님 → 느린 쪽(2000ms) 하나
    줄('20', 3, 0, 100000, 900000), //        손님 셋 → 100, 100, 900
    줄('30', 1, 1, 7000, 7000), //            확인 창 안이어도 오류는 남긴다
    줄('40', 1, 0, 250000, 250000), //        창 밖 손님
  ], [창('00', '02'), 창('09', '12'), 창('29', '31')]);
  assert.equal(out.뺀확인, 2);
  assert.deepEqual(out.판, { v1: { n: 6, 오류: 1, ms: [2000, 100, 100, 900, 7, 250] } });
});

test('확인 창 하나는 부름 하나만 뺀다', () => {
  const 줄 = { dimensions: { datetime: '2026-12-18T01:00:00Z', scriptVersion: 'v' }, sum: { requests: 1, errors: 0 }, quantiles: { wallTimeP50: 3000, wallTimeP99: 3000 } };
  const out = 표본만들기([줄, 줄], [[Date.parse('2026-12-18T01:00:00Z'), Date.parse('2026-12-18T01:00:05Z')]]);
  assert.deepEqual([out.뺀확인, out.판.v.n], [1, 1]);
});
