// 「오늘 · 이번 주 남은 것」: 0시 · 목요일 0시(한국 시각)에 다시 차는지, 체크가 브라우저에만 남는지. 시계는 모두 넣어 준다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(말, 곳, 다음) {
    if (!말.startsWith('/') || !곳.parentURL || !/\/(web|lib)\//.test(곳.parentURL)) return 다음(말, 곳);
    return 다음(new URL(말.startsWith('/lib/') ? '..' + 말 : '../web' + 말, import.meta.url).href, 곳);
  },
});
class 칸 {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.on = {}; this.글 = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'checked') this.checked = true; }
  set textContent(v) { this.글 = String(v); this.kids = []; }
  get textContent() { return this.글 + this.kids.map((c) => (typeof c === 'string' ? c : c.textContent)).join(' '); }
  append(...a) { this.kids.push(...a.map((c) => (c instanceof 칸 ? c : String(c)))); }
  addEventListener(이름, f) { this.on[이름] = f; }
  모두(고름) { return [this, ...this.kids.filter((c) => c instanceof 칸).flatMap((c) => c.모두(() => true))].filter(고름); }
}
const 창고 = new Map();
globalThis.localStorage = { getItem: (k) => 창고.get(k) ?? null, setItem: (k, v) => 창고.set(k, String(v)) };
globalThis.CSS = { escape: (s) => s };
globalThis.document = { createElement: (t) => new 칸(t), createElementNS: (_, t) => new 칸(t), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
let 서버부름 = 0;
globalThis.fetch = async () => { 서버부름++; throw new Error('부르면 안 된다'); };

const 묶음 = await import('../web/sections.js');
const 셈 = await import('../lib/next.js');
const { 첫주 } = await import('../lib/plan.js');

const 때 = (글) => Date.parse(글 + '+09:00');
const 말들 = (줄) => 줄.map((x) => x.말);
const 다 = (r) => Object.fromEntries([...r.오늘, ...r.주].map((x) => [x.id, x.열쇠]));

test('열쇠: 날은 한국 0시, 주는 목요일 0시에 바뀐다', () => {
  assert.deepEqual([셈.날열쇠(때('2026-12-23T23:59:59')), 셈.날열쇠(때('2026-12-24T00:00:00'))], ['2026-12-23', '2026-12-24']);
  assert.deepEqual(['2026-12-17T00:00:00', '2026-12-23T23:59:59', '2026-12-24T00:00:00', '2026-12-30T23:59:59', '2027-01-07T00:00:00'].map((t) => 셈.주열쇠(때(t))),
    ['2026-12-17', '2026-12-17', '2026-12-24', '2026-12-24', '2027-01-07']);
});

test('날마다 여섯 · 주간 몫 여섯은 계획 데이터 그대로. 첫날은 일일 보스만, 시즌 밖이면 없다', () => {
  const r = 셈.되풀이(때('2026-12-21T12:00:00'));
  assert.deepEqual(말들(r.오늘), 첫주.날마다.map((x) => x.말));
  assert.deepEqual(말들(r.주), ['레벨 범위 몬스터 1만 마리', '심볼 일일 퀘스트 12번', '주간 보스 12번', '몬스터파크 6번', '에픽 던전 1번', 'HEXA 버닝 광산 4번 5만 마리']);
  assert.deepEqual(말들(셈.되풀이(때('2026-12-17T12:00:00')).오늘), ['일일 보스 (결정석 값 비싼 것부터)']);
  assert.equal(셈.되풀이(때('2026-12-16T23:59:00')), null);
  assert.equal(셈.되풀이(때('2027-03-18T00:00:00')), null);
});

test('체크는 0시에 날마다 것만, 목요일 0시에 주간 것까지 다시 빈다', () => {
  const 적힌 = 다(셈.되풀이(때('2026-12-23T22:00:00'))); // 수요일 밤에 다 체크
  const 됨 = (t) => { const r = 셈.되풀이(때(t), 적힌); return [r.오늘.filter((x) => x.됨).length, r.주.filter((x) => x.됨).length]; };
  assert.deepEqual(됨('2026-12-23T23:59:59'), [6, 6]);
  assert.deepEqual(됨('2026-12-24T00:00:00'), [0, 0]); // 목요일 0시
  const 금 = 다(셈.되풀이(때('2026-12-25T10:00:00')));
  const r = 셈.되풀이(때('2026-12-26T00:00:00'), 금);
  assert.deepEqual([r.오늘.filter((x) => x.됨).length, r.주.filter((x) => x.됨).length], [0, 6]); // 토요일 0시는 날마다만
});

const 이름 = '시험';
const 맥락 = (t, 덧 = {}) => ({ 이름, s: 셈.상태(null), 목표id: 'gm', 읽기만: false, 다시: () => {}, 때: 때(t), ...덧 });
const 화면 = (ctx) => { const e = new 칸('div'); e.append(...묶음.할일(ctx).flat().filter(Boolean)); return e; };
const 체크 = (뿌리) => 뿌리.모두((e) => e.tag === 'input' && e.attrs.type === 'checkbox' && e.attrs.id.startsWith('repeat '));

test('화면: 남은 수와 체크 상자. 누르면 브라우저에 남고 서버에는 묻지 않는다', () => {
  창고.clear(); 서버부름 = 0;
  const 보기 = (t = '2026-12-21T12:00:00') => 화면(맥락(t));
  assert.match(보기().textContent, /오늘 남은 것 6 \/ 6 .*이번 주 남은 것 6 \/ 6 .*목요일 0시/);
  assert.equal(체크(보기()).length, 12);
  const 한칸 = (t, id) => 체크(보기(t)).find((c) => c.attrs.id === id);
  const 누르기 = (id, 값) => { const c = 한칸(undefined, id); c.checked = 값; c.on.change(); };
  누르기('repeat 날 일보', true);
  누르기('repeat 주 주간 보스', true);
  assert.match(보기().textContent, /오늘 남은 것 5 \/ 6 .*이번 주 남은 것 5 \/ 6/);
  assert.equal(한칸(undefined, 'repeat 날 일보').checked, true);
  assert.deepEqual(JSON.parse(창고.get('oreum:repeat:v1'))[이름], { '날 일보': '2026-12-21', '주 주간 보스': '2026-12-17' });
  assert.match(보기('2026-12-22T00:00:00').textContent, /오늘 남은 것 6 \/ 6 .*이번 주 남은 것 5 \/ 6/);
  누르기('repeat 날 일보', false);
  assert.match(보기().textContent, /오늘 남은 것 6 \/ 6/);
  assert.equal(서버부름, 0);
});

test('화면: 0시 근거가 없는 것에는 「확인 필요」가 붙고, 시각을 안 넘기거나 읽기만이면 칸이 없다', () => {
  창고.clear();
  const 글 = 화면(맥락('2026-12-21T12:00:00')).textContent;
  assert.match(글, /심볼 일일 퀘스트 · 초기화 시각 확인 필요/);
  assert.match(글, /몬스터파크 2번 · 초기화 시각 확인 필요/);
  assert.doesNotMatch(글, /일일 보스 \(결정석 값 비싼 것부터\) · 초기화/);
  for (const 덧 of [{ 때: undefined }, { 읽기만: true }]) assert.doesNotMatch(화면(맥락('2026-12-21T12:00:00', 덧)).textContent, /남은 것/);
});
