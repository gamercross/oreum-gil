// 보스 장부: 표가 점수 · 해방 흔적 · 결정석 값과 맞는지, 0시 · 목요일 0시 · 1일 0시에 다시 비는지, 추천이 근거 있는 것만 내는지, 체크가 브라우저에만 남는지.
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
globalThis.location = { search: '', origin: 'https://x.test', hash: '', pathname: '/c/x' };
globalThis.addEventListener = () => {};
globalThis.document = { createElement: (t) => new 칸(t), createElementNS: (_, t) => new 칸(t), documentElement: { classList: { add() {} } }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
let 서버부름 = 0;
globalThis.fetch = async () => { 서버부름++; throw new Error('부르면 안 된다'); };

const 묶음 = await import('../web/sections.js');
const 보 = await import('../lib/boss.js');
const 셈 = await import('../lib/next.js');
const { 표 } = await import('../lib/table.js');
const { 흔적값 } = await import('../lib/genesis.js');
const { 주들 } = await import('../lib/guide.js');
const { 깬보스 } = await import('../web/climb-data.js');

const 때 = (글) => Date.parse(글 + '+09:00');
const 한줄 = (키) => 보.장부.find((x) => x.키 === 키);

test('표: 점수표 · 해방 흔적의 보스가 빠짐없이 있고 값이 같다. 키는 겹치지 않는다', () => {
  assert.equal(new Set(보.장부.map((x) => x.키)).size, 보.장부.length);
  for (const b of 표.점수표.보스) assert.equal(한줄(셈.보스키(b))?.점수, b.점수, 셈.보스키(b));
  for (const [이름, 것] of Object.entries(흔적값)) for (const [난이도, n] of Object.entries(것)) assert.equal(한줄(`${난이도} ${이름}`)?.흔적, n, `${난이도} ${이름}`);
});

test('표: 줄마다 근거(주소 · 확인한 날)와 뜻 한 줄이 있고, 근거에 없는 레벨은 비운다', () => {
  for (const x of 보.장부) {
    assert.match(x.근거.주소, /^https:\/\/(gi\.)?maplestory\.nexon\.com\//, x.키);
    assert.match(x.근거.확인, /^\d{4}-\d{2}-\d{2}$/, x.키);
    assert.ok(['일', '주', '달'].includes(x.주기), x.키);
    assert.ok(x.레벨 === null || (x.레벨 >= 50 && x.레벨 <= 300), x.키);
    assert.ok(보.뜻(x).length > 5, x.키);
  }
  assert.deepEqual([한줄('하드 스우').레벨, 한줄('익스트림 스우').레벨, 한줄('이지 감시자 칼로스').레벨, 한줄('하드 림보').레벨], [190, null, null, 285]);
  assert.deepEqual([한줄('하드 스우').결정석, 한줄('노멀 힐데').결정석, 한줄('이지 자쿰').결정석], [48900000, null, null]);
  assert.equal(보.뜻(한줄('하드 스우')), '처음 한 번 1,500점 · 제네시스 해방 흔적 50(패스면 3배)');
  assert.equal(보.뜻(한줄('노멀 듄켈')), '처음 한 번 1,000점 · 제네시스 해방 흔적 25(패스면 3배) · 도전자 장비 5단계 조건');
  assert.match(보.뜻(한줄('익스트림 힐데')), /^챌린저 티어 조건 · 처음 한 번 13,000점/);
  for (const 키 of ['하드 스우', '노멀 진 힐라']) assert.equal(한줄(키).주기, '주');
  assert.equal(한줄('하드 검은 마법사').주기, '달');
  assert.equal(한줄('노멀 자쿰').주기, '일');
});

test('초기화: 일은 0시, 주는 목요일 0시, 달은 1일 0시(한국 시각)', () => {
  const 누름 = (키, t) => 보.체크({ 키, 켬: true, 때: 때(t) }).적힌;
  const 남음 = (적힌, t) => 보.잡음(때(t), 적힌).length;
  const 일 = 누름('노멀 자쿰', '2026-12-21T22:00:00');
  assert.deepEqual([남음(일, '2026-12-21T23:59:59'), 남음(일, '2026-12-22T00:00:00')], [1, 0]);
  const 주 = 누름('하드 스우', '2026-12-17T00:00:00');
  assert.deepEqual([남음(주, '2026-12-23T23:59:59'), 남음(주, '2026-12-24T00:00:00')], [1, 0]);
  const 달 = 누름('하드 검은 마법사', '2026-12-17T12:00:00');
  assert.deepEqual([남음(달, '2026-12-31T23:59:59'), 남음(달, '2027-01-01T00:00:00')], [1, 0]);
});

test('체크: 처음 깸에도 들어가고, 같은 보스의 다른 난이도는 풀린다. 지난 주에 깬 것은 남는다', () => {
  const 월 = 때('2026-12-21T12:00:00'), 다음주 = 때('2026-12-28T12:00:00');
  let r = 보.체크({ 키: '노멀 스우', 켬: true, 때: 월 });
  assert.deepEqual(r.깬, ['노멀 스우']);
  r = 보.체크({ 키: '하드 스우', 켬: true, 때: 월, ...r });
  assert.deepEqual([Object.keys(r.적힌), r.깬], [['하드 스우'], ['하드 스우']]);
  // 켰다가 바로 끄면 처음 깸도 없던 일
  assert.deepEqual(보.체크({ 키: '하드 스우', 켬: false, 때: 월, ...r }), { 적힌: {}, 깬: [] });
  // 다음 주에 다시 켰다가 꺼도 지난 주의 처음 깸은 남는다
  let n = 보.체크({ 키: '하드 스우', 켬: true, 때: 다음주, ...r });
  n = 보.체크({ 키: '하드 스우', 켬: false, 때: 다음주, ...n });
  assert.deepEqual(n.깬, ['하드 스우']);
  // 「했어요」로 먼저 깬 것은 장부에서 꺼도 남는다
  const e = 보.체크({ 키: '하드 데미안', 켬: true, 때: 월, 깬: ['하드 데미안'] });
  assert.deepEqual(보.체크({ 키: '하드 데미안', 켬: false, 때: 월, ...e }).깬, ['하드 데미안']);
  // 같은 이름이라도 일간(노멀 자쿰)과 주간(카오스 자쿰)은 따로
  let z = 보.체크({ 키: '노멀 자쿰', 켬: true, 때: 월 });
  z = 보.체크({ 키: '카오스 자쿰', 켬: true, 때: 월, ...z });
  assert.equal(Object.keys(z.적힌).length, 2);
});

test('결정석 합: 주간은 비싼 것부터 12마리, 달 보스는 따로, 값 없는 것은 센 수만', () => {
  const 고름 = (...키) => 키.map(한줄);
  assert.deepEqual(보.결정석합(고름('하드 스우', '하드 데미안', '하드 검은 마법사', '노멀 힐데', '노멀 자쿰')), { 주: 95300000, 달: 465000000, 주간: 2, 넘침: 0, 모름: 2 });
  const 많이 = 보.장부.filter((x) => x.주기 === '주' && x.결정석).slice(0, 14), r = 보.결정석합(많이);
  assert.deepEqual([r.넘침, r.주], [2, 많이.map((x) => x.결정석).sort((a, b) => b - a).slice(0, 12).reduce((a, b) => a + b, 0)]);
});

test('다음 보스: 근거가 없으면 「추천 근거 없음」, 있으면 계획 컷 · 입장 레벨 안에서 점수가 가장 느는 것', () => {
  const s = (레벨, 깬 = []) => ({ 레벨, 깬 });
  for (const r of [보.다음보스(s(null), 50000), 보.다음보스(s(280), ''), 보.다음보스(s(280), 20000)]) assert.match(r.말, /^추천 근거 없음/);
  assert.equal(보.다음보스(s(280), 38000).키, '노멀 선택받은 세렌');
  assert.equal(보.다음보스(s(250), 36000).키, '하드 진 힐라'); // 듄켈은 255부터
  assert.match(보.다음보스(s(280), 38000).말, /처음 깨면 \+6,000점, 계획 컷 환산 38,000쯤/);
  assert.equal(보.다음보스(s(190), 63000).키, null);
  for (const c of 보.컷) {
    assert.equal(c.환산, 주들[c.주 - 1].환산, c.키);
    assert.ok(c.환산 > 0 && 한줄(c.키), c.키);
    assert.ok(주들[c.주 - 1].보스.includes(c.키.split(' ').at(-1)), `${c.주}주차 글에 ${c.키}`);
  }
});

test('화면: 누르면 브라우저에만 남고 합이 바뀐다. 서버에는 묻지 않고, 읽기만이면 장부가 없다', () => {
  창고.clear(); 서버부름 = 0;
  const 이름 = '시험';
  const 화면 = (t = '2026-12-21T12:00:00', 덧 = {}) => {
    const e = new 칸('div');
    e.append(...묶음.할일({ 이름, s: 셈.상태(null), 목표id: 'gm', 읽기만: false, 다시: () => {}, 때: 때(t), ...덧 }).flat().filter(Boolean));
    return e;
  };
  const 상자 = (뿌리, 키) => 뿌리.모두((e) => e.tag === 'input' && e.attrs.id === 'boss ' + 키)[0];
  assert.match(화면().textContent, /보스 장부 .*이번 주 결정석 0만 메소 · 주간 보스 0 \/ 12 .*추천 근거 없음/);
  assert.equal(보.장부.filter((x) => 상자(화면(), x.키)).length, 보.장부.length);
  const c = 상자(화면(), '하드 스우'); c.checked = true; c.on.change();
  assert.match(화면().textContent, /이번 주 결정석 4,890만 메소 · 주간 보스 1 \/ 12/);
  assert.deepEqual(JSON.parse(창고.get('oreum:kill:v1'))[이름]['하드 스우'].slice(0, 2), ['2026-12-17', true]); // 셋째는 누른 때
  assert.deepEqual(JSON.parse(창고.get('oreum:boss:v1'))[이름], ['하드 스우']);
  assert.match(화면('2026-12-24T00:00:00').textContent, /이번 주 결정석 0만 메소 · 주간 보스 0 \/ 12/);
  assert.equal(서버부름, 0);
  assert.doesNotMatch(화면('2026-12-21T12:00:00', { 읽기만: true }).textContent, /보스 장부/);
});

test('처음 깸: 점수표에 없는 위 난이도를 깨도 아래 점수가 인정된다', () => {
  창고.clear();
  창고.set('oreum:boss:v1', JSON.stringify({ 시험: ['익스트림 검은 마법사', '하드 진 힐라'] }));
  const s = 셈.상태({ 챌린저스: true, 레벨: 260, 경험치: 0, 시즌: { 때: '전' } }, 깬보스('시험'));
  assert.equal(s.점수, 3000 + 6000 + 5000);
});
