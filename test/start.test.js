// 낱말 풀이 · 앞섬과 뒤짐 · 처음 / 돌아옴 첫 주. 셈은 파일 · 인터넷 없이, 「?」 붙이기는 쓰는 만큼만 흉내 낸 화면으로 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { 낱말, 낱말찾기, 풀이말 } from '../lib/words.js';
import { 계획점, 며칠, 앞뒤 } from '../lib/pace.js';
import { 가름, 갈래들 } from '../lib/start.js';
import { 상태 } from '../lib/next.js';

const 찾은 = (글) => 낱말찾기(글).map((x) => [x.w.말, 글.slice(x.시작, x.끝)]);

test('낱말: 겹치면 긴 것이 이기고, 같은 낱말은 한 번만 낸다', () => {
  assert.deepEqual(찾은('솔 에르다 조각 3 · 솔 에르다 1 · 조각 에르다'), [['솔 에르다 조각', '솔 에르다 조각'], ['솔 에르다', '솔 에르다']]);
  assert.deepEqual(찾은('챌린저스 챌린저 헥사 환산 제네시스 해방'), [['챌린저스', '챌린저스'], ['챌린저', '챌린저'], ['환산', '헥사 환산'], ['해방', '제네시스 해방']]);
  assert.deepEqual(찾은('도전자의 문장 · 도전자 장비'), [['도전의 문장', '도전자의 문장'], ['도전자 장비', '도전자 장비']]);
  assert.deepEqual(찾은('주문의 흔적 1,000'), []);
});

test('낱말: 조사 노트에 적은 것만 근거가 있고, 커뮤니티 말은 주소 없이 그렇게 적는다. 없으면 「근거 없음」', () => {
  assert.equal(new Set(낱말.map((w) => w.말)).size, 낱말.length);
  for (const w of 낱말) {
    assert.ok(w.뜻.length > 5, w.말);
    if (w.근거?.주소) assert.match(w.근거.주소, /^https:\/\/maplestory\.nexon\.com\//, w.말);
    else if (w.근거) assert.match(w.근거.말, /커뮤니티 말/, w.말);
  }
  for (const 말 of ['헥사', '솔 에르다', '결정석', '해방', '챌린저스', '티어', '심볼']) assert.ok(낱말.some((w) => w.말 === 말), 말);
  assert.match(풀이말({ 뜻: '뜻', 근거: null }), /근거 없음$/);
});

const 점들 = [{ 일차: 1, 레벨: 260 }, { 일차: 2, 레벨: 263 }, { 일차: 3, 레벨: 266 }, { 일차: 7, 레벨: 274 }, { 일차: 14, 레벨: 274 }, { 일차: 21, 레벨: 276 }];

test('며칠: 지난 날에 못 닿은 첫 날부터 뒤짐, 뒤 날의 레벨에 닿았으면 앞섬, 아니면 계획대로', () => {
  assert.deepEqual(며칠(점들, 100, 1), { 차이: 0, 끝: false }); // 첫날은 아직 뒤진 것이 없다
  assert.deepEqual(며칠(점들, 262, 4), { 차이: -2, 끝: false }); // 2일차 263을 못 넘음
  assert.deepEqual(며칠(점들, 263, 3), { 차이: 0, 끝: false }); // 오늘 몫은 아직 남음
  assert.deepEqual(며칠(점들, 266, 2), { 차이: 1, 끝: false });
  assert.deepEqual(며칠(점들, 274, 9), { 차이: 0, 끝: false }); // 같은 레벨이 이어지면 처음 적힌 날로 본다
  assert.deepEqual(며칠(점들, 276, 30), { 차이: 0, 끝: true });
});

test('계획점은 뒤로 갈수록 낮아지지 않고, 챌린저 목표의 첫 주 끝은 276이다', () => {
  for (const id of ['gm', 'ch']) 계획점(id).forEach((p, i, a) => assert.ok(!i || (p.일차 > a[i - 1].일차 && p.레벨 >= a[i - 1].레벨), `${id} ${p.일차}`));
  assert.equal(계획점('ch').find((p) => p.일차 === 7).레벨, 276);
  assert.equal(계획점('gm').find((p) => p.일차 === 7).레벨, 274);
});

const 답 = (레벨, 날) => ({ 챌린저스: true, 레벨, 경험치: 0, 직업: '히어로', 받은때: `${날}T03:00:00Z`, 시즌: { 때: '중' } });

test('앞뒤: 며칠과 「그래서 이번 주에 할 것」이 같이 나온다. 루트를 안 골라도 된다', () => {
  const 뒤 = 앞뒤(상태(답(262, '2026-12-22')), 'gm');
  assert.equal(뒤.차이, -4);
  assert.match(뒤.말, /13주 계획보다 4일 뒤져요/);
  assert.match(뒤.할것, /^그래서 이번 주\(1주차\)에 할 것 · 274레벨까지\(12레벨 남음\) · 그리고 /);
  assert.match(앞뒤(상태(답(272, '2026-12-21')), 'gm').말, /1일 앞서요/);
});

test('앞뒤: 고른 루트에 날짜별 레벨이 있으면 그 길과 견준다', () => {
  const 루트 = { id: 'x', 이름: '시험 길', 레벨기준: [{ 일차: 1, 레벨: 260 }, { 일차: 3, 레벨: 270 }], 할것: [{ id: 'a', 말: '첫 일', 때: { 일차: 1 }, 시각: '00:01' }], 매일: [] };
  const r = 앞뒤(상태(답(265, '2026-12-22')), 'gm', 루트);
  assert.match(r.말, /「시험 길」 길보다 3일 뒤져요/);
  assert.match(r.할것, /270레벨까지\(5레벨 남음\) · 그리고 첫 일/);
  assert.match(앞뒤(상태(답(265, '2026-12-22')), 'gm', { ...루트, 레벨기준: [] }).근거, /날짜별 레벨이 없어요/);
});

test('앞뒤: 레벨을 모르거나 시즌 밖이면 내지 않는다', () => {
  assert.equal(앞뒤(상태(null), 'gm'), null);
  assert.equal(앞뒤({ ...상태(답(270, '2026-12-22')), 지금: '2027-04-01T00:00' }, 'gm'), null);
});

test('처음 / 돌아옴: 지금 받은 레벨로 고른다(260 선). 값이 없으면 처음', () => {
  assert.equal(가름(null).갈래, '처음');
  assert.equal(가름({ 레벨: 259 }).갈래, '처음');
  assert.equal(가름({ 레벨: 260 }).갈래, '돌아옴');
});

test('갈래마다 첫 주 할 일 다섯 줄, 줄마다 출처가 있고, 돌아옴 전용 자료가 없음을 적는다', () => {
  for (const g of Object.values(갈래들)) {
    assert.equal(g.할것.length, 5);
    for (const x of g.할것) assert.ok(x.말 && x.까닭 && x.출처.every((c) => c.주소.startsWith('https://')) && x.출처.length, x.말);
  }
  assert.match(갈래들.돌아옴.덧말, /근거 없음/);
});

// ── 「?」 붙이기 ──
registerHooks({
  resolve(말, 곳, 다음) {
    if (!말.startsWith('/') || !곳.parentURL || !/\/(web|lib)\//.test(곳.parentURL)) return 다음(말, 곳);
    return 다음(new URL(말.startsWith('/lib/') ? '..' + 말 : '../web' + 말, import.meta.url).href, 곳);
  },
});
class 마디 {
  constructor(tag, 글) { this.tagName = tag?.toUpperCase(); this.nodeType = tag ? 1 : 3; this.nodeValue = 글 ?? null; this.childNodes = []; this.attrs = {}; this.on = {}; this.hidden = false; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  set textContent(v) { this.childNodes = [new 마디(null, String(v))]; }
  get textContent() { return this.nodeType === 3 ? this.nodeValue : this.childNodes.map((c) => c.textContent).join(''); }
  get firstChild() { return this.childNodes[0] ?? null; }
  get nextSibling() { const a = this.부모.childNodes; return a[a.indexOf(this) + 1] ?? null; }
  append(...a) { for (const c of a) this.insertBefore(c instanceof 마디 ? c : new 마디(null, String(c)), null); }
  insertBefore(n, 앞) { n.부모 = this; const i = 앞 ? this.childNodes.indexOf(앞) : this.childNodes.length; this.childNodes.splice(i, 0, n); }
  addEventListener(k, f) { this.on[k] = f; }
  querySelector(고름) { return this.childNodes.flatMap((c) => c.모두((e) => e.attrs.class === 고름.slice(1)))[0] ?? null; }
  모두(f) { return [...(f(this) ? [this] : []), ...this.childNodes.flatMap((c) => c.모두(f))]; }
}
globalThis.document = { createElement: (t) => new 마디(t), createElementNS: (_, t) => new 마디(t), createTextNode: (글) => new 마디(null, 글), getElementById: () => null };
const { 풀이달기 } = await import('../web/words.js');
const 칸 = (tag, 속 = {}, ...아이) => { const e = new 마디(tag); Object.assign(e.attrs, 속); e.append(...아이); return e; };
const 단추들 = (e) => e.모두((c) => c.attrs.class === 'q');

test('「?」: 낱말 바로 옆에 붙고, 누르면 풀이가 보인다. 두 번 그려도 다시 붙이지 않는다', () => {
  const 뿌리 = 칸('div', {}, 칸('p', {}, '이번 주 결정석 합 · 결정석 값'));
  풀이달기(뿌리, '가');
  풀이달기(뿌리, '가');
  const [단] = 단추들(뿌리);
  assert.equal(단추들(뿌리).length, 1);
  assert.equal(단.attrs['aria-label'], '결정석 뜻');
  assert.match(뿌리.textContent, /^이번 주 결정석\?보스에서 얻어/);
  const 뜻 = 뿌리.모두((c) => c.attrs.class === '뜻')[0];
  assert.equal(뜻.hidden, true);
  단.on.click();
  assert.equal(뜻.hidden, false);
  assert.equal(단.attrs['aria-expanded'], 'true');
});

test('「?」: 다시 그려도 그대로 남는 칸에는 겹쳐 붙이지 않고, 새로 들어온 칸에는 붙인다', () => {
  const 남는 = 칸('div', {}, 칸('p', {}, '결정석 · 결정석')), 뿌리 = 칸('div', {}, 남는);
  풀이달기(뿌리, '다');
  뿌리.childNodes = [];
  뿌리.append(칸('p', {}, '힐데'), 남는);
  풀이달기(뿌리, '다');
  assert.deepEqual(단추들(뿌리).map((b) => b.attrs['aria-label']), ['힐데 뜻', '결정석 뜻']);
});

test('「?」: 장비 이름 속 「도전자」에는 붙이지 않는다', () => {
  assert.deepEqual(찾은('도전자 워리어헬름'), []);
});

test('「?」: 적는 칸의 낱말은 칸 앞 한 줄에 모은다', () => {
  const 칸들 = 칸('div', { class: 'fields' }, 칸('p', { class: 'field' }, 칸('label', {}, '메소 (억)')), 칸('p', { class: 'field' }, 칸('label', {}, '솔 에르다')));
  const 뿌리 = 칸('div', {}, 칸들);
  풀이달기(뿌리, '라');
  assert.equal(단추들(칸들).length, 0);
  assert.deepEqual(단추들(뿌리).map((b) => b.attrs['aria-label']), ['메소 뜻', '솔 에르다 뜻']);
});

test('「?」: summary · label · 링크 안에는 넣지 않는다', () => {
  const 뿌리 = 칸('div', {},
    칸('details', {}, 칸('summary', {}, '헥사 다음'), 칸('div', { class: 'more' }, 칸('p', {}, '헥사 차례'))),
    칸('p', {}, 칸('label', {}, '솔 에르다'), 칸('a', {}, '심볼 안내')));
  풀이달기(뿌리, '나');
  for (const e of 뿌리.모두((c) => ['SUMMARY', 'LABEL', 'A'].includes(c.tagName))) assert.equal(단추들(e).length, 0, e.tagName);
  assert.deepEqual(단추들(뿌리).map((b) => b.attrs['aria-label']), ['헥사 뜻', '솔 에르다 뜻', '심볼 뜻']);
});
