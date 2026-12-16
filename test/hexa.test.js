// HEXA 「지금 레벨」부터 세는지 본다. 지어낸 hexamatrix 응답 셋(헥사 없음 · 중간 · 거의 만렙)을
//   서버 길(nexon.js → worker.js) 그대로 받아 화면 글까지 확인한다. 넥슨은 부르지 않는다.
//   30까지 합계는 손으로 견줄 수 있게 적는다: 오리진 145/4,400 · 어센트 150/4,500 · 3번째 117/3,442 · 마스터리 83/2,252 · 강화 123/3,383 · 공용 208/6,268 · 137/4,035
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
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.글 = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  set textContent(v) { this.글 = String(v); this.kids = []; }
  get textContent() { return this.글 + this.kids.map((c) => (typeof c === 'string' ? c : c.textContent)).join(' '); }
  append(...a) { this.kids.push(...a.map((c) => (c instanceof 칸 ? c : String(c)))); }
  addEventListener() {}
  모두(고름) { return [this, ...this.kids.filter((c) => c instanceof 칸).flatMap((c) => c.모두(() => true))].filter(고름); }
}
const 창고 = new Map();
globalThis.localStorage = { getItem: (k) => 창고.get(k) ?? null, setItem: (k, v) => 창고.set(k, String(v)) };
globalThis.CSS = { escape: (s) => s };
globalThis.document = { createElement: (t) => new 칸(t), createElementNS: (_, t) => new 칸(t), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };

const { createApp } = await import('../server/worker.js');
const { createMemoryStore } = await import('../server/cache.js');
const { 시험넥슨, 시험때 } = await import('../server/demo.js');
const 묶음 = await import('../web/sections.js');
const 셈 = await import('../lib/next.js');
const { 다음헥사 } = await import('../lib/mine.js');
const { 시험이름 } = await import('../lib/share.js');

const 코어 = (hexa_core_name, hexa_core_level, hexa_core_event_level = 0) => ({ hexa_core_name, hexa_core_level, hexa_core_event_level });
const 만렙이름 = ['레이징 블로우 VI', '오라 블레이드 VI', '레이지 업라이징 VI', '인사이징 VI', '스피릿 칼리버', '사일런트 클리브', '레이지 익스플로젼', '콤보 인스팅트 강화', '소드 오브 버닝 소울 강화', '소드 일루전 강화', '콤보 데스폴트 강화', '솔 헤카테', '블리츠 실드 VI'];
const 가짜 = {
  없음: [],
  중간: [코어('레이징 블로우 VI', 4), 코어('오라 블레이드 VI', 1), 코어('레이지 업라이징 VI', 1), 코어('스피릿 칼리버', 1), 코어('솔 야누스', 0, 30)],
  거의만렙: 만렙이름.map((n, i) => 코어(n, i ? 30 : 29)),
};

async function 받기(코어들) {
  const now = () => 시험때;
  const fetchImpl = async (주소, 속) => (String(주소).includes('/character/hexamatrix')
    ? new Response(JSON.stringify({ date: null, character_hexa_core_equipment: 코어들 }), { status: 200 })
    : 시험넥슨(주소, 속));
  const app = createApp({ fetchImpl, now, sleep: async () => {}, store: createMemoryStore({ now }), log: () => {} });
  const res = await app.fetch(new Request('https://x.test/api/climb?more=1&name=' + encodeURIComponent(시험이름), { headers: { 'sec-fetch-site': 'same-origin' } }), { NEXON_API_KEY: 'test', NEXON_PER_SEC: '500' });
  assert.equal(res.status, 200);
  return res.json();
}
const 맥락 = (답, 덧 = {}) => ({ 이름: 답.이름, s: 셈.상태(답), 목표id: 'gm', 다시: () => {}, 직업: 답.직업, 헥사: 답.헥사, ...덧 });
const 화면 = (것) => { const e = new 칸('div'); e.append(...것.flat().filter(Boolean)); return e; };
const 헥사칸 = (ctx) => 화면(묶음.재화칸(ctx)).모두((e) => e.tag === 'details' && e.kids[0].attrs['data-f'] === 'goods hexa')[0].textContent.replace(/\s+/g, ' ');

test('헥사 없음: 빈 목록이든 null이든 「아직 헥사 없음」, 걸음도 다음 강화도 내지 않는다', async () => {
  창고.clear();
  for (const 코어들 of [가짜.없음, null]) {
    const 답 = await 받기(코어들);
    const 글 = 헥사칸(맥락(답));
    assert.match(글, /아직 헥사 없음/);
    assert.doesNotMatch(글, /HEXA 다음|모자라요|→/);
    assert.equal(다음헥사('히어로', 답.헥사), null);
  }
});

test('중간: 지금 레벨 다음 걸음부터 세고, 코어마다 다음 레벨과 30까지 남은 재료가 나온다', async () => {
  창고.clear();
  const 답 = await 받기(가짜.중간);
  const 현 = 셈.헥사현황(답.헥사), 줄 = Object.fromEntries(현.코어.map((x) => [x.id, x]));
  assert.deepEqual([줄.레.지금, 줄.레.다음, 줄.레.남음], [4, { 뒤: 5, 에르다: 1, 조각: 23 }, { 에르다: 77, 조각: 2149 }]);
  assert.deepEqual([줄.칼.지금, 줄.칼.남음], [1, { 에르다: 145, 조각: 4400 }]);
  assert.deepEqual([줄.인.지금, 줄.인.다음], [0, { 뒤: 1, 에르다: 3, 조각: 50 }]);
  assert.deepEqual([줄.야.지금, 줄.야.뺌], [30, true]); // 이벤트로 받은 레벨
  assert.deepEqual([현.남음, 현.채움, 현.모름], [{ 에르다: 1569, 조각: 44982 }, 0, []]);

  const 헥 = 셈.헥사셈(1, 23, 답.헥사);
  assert.deepEqual([헥.걸음[0].이름, 헥.걸음[0].뒤, 헥.수, 헥.다음.이름, 헥.다음.뒤], ['레이징 블로우 VI', 5, 1, '인사이징 VI', 1]);
  assert.equal(헥.걸음.some((x) => x.이름.startsWith('HEXA 스탯')), false); // 스탯 코어는 지금 값을 모른다
  assert.equal(다음헥사(답.직업, 답.헥사).말, 'HEXA · 레이징 블로우 VI 4 → 5');

  const 글 = 헥사칸(맥락(답));
  assert.match(글, /HEXA 다음 · 레이징 블로우 VI 4 → 5 솔 에르다 1 · 조각 23 모자라요 지금 레벨부터 0걸음까지 됨/);
  assert.ok(글.includes(셈.차례한줄));
  assert.match(글, /모두 만렙까지 · 솔 에르다 1,569 · 조각 44,982 남음/);
  assert.match(글, /레이징 블로우 VI · 4 → 5 \(솔 에르다 1 · 조각 23\) · 30까지 솔 에르다 77 · 조각 2,149/);
  assert.match(글, /2026-12-09 확인/);
  assert.doesNotMatch(글, /아무것도 안 올렸다고/);
});

test('거의 만렙: 남은 것은 마지막 한 칸뿐. 다 올리면 차례표를 다 올렸다고 말한다', async () => {
  창고.clear();
  const 답 = await 받기(가짜.거의만렙);
  const 현 = 셈.헥사현황(답.헥사);
  assert.deepEqual([현.남음, 현.채움], [{ 에르다: 10, 조각: 250 }, 99]);
  assert.match(헥사칸(맥락(답)), /HEXA 다음 · 레이징 블로우 VI 29 → 30 솔 에르다 10 · 조각 250 모자라요/);
  assert.equal(다음헥사(답.직업, 답.헥사).말, 'HEXA · 레이징 블로우 VI 29 → 30');

  const 다 = await 받기(만렙이름.map((n) => 코어(n, 30)));
  assert.equal(셈.헥사현황(다.헥사).채움, 100);
  assert.match(헥사칸(맥락(다)), /HEXA 차례표는 다 올렸어요 .*레이징 블로우 VI · 30 · 다 올렸어요/);
});

test('이벤트 레벨이 내 레벨보다 높으면 그 다음 칸부터. 다음 강화와 가진 재화가 같은 걸음을 말한다', () => {
  const 코어들 = [{ 이름: '오라 블레이드 VI', 레벨: 1, 이벤트: 0 }, { 이름: '레이징 블로우 VI', 레벨: 1, 이벤트: 4 }, { 이름: '레이지 업라이징 VI', 레벨: 1, 이벤트: 0 }];
  assert.equal(다음헥사('히어로', 코어들).말, 'HEXA · 레이징 블로우 VI 4 → 5');
  assert.equal(셈.헥사셈(0, 0, 코어들).다음.뒤, 5);
});

test('히어로가 아니면 차례 근거가 없다고 하고, 지금 값을 받지 않는 화면(계산판)은 처음부터 셌다고 적는다', async () => {
  창고.clear();
  const 답 = await 받기(가짜.중간);
  assert.match(헥사칸(맥락(답, { 직업: '비숍' })), /차례 근거 아직 없음/);
  const 글 = 헥사칸(맥락(답, { 헥사: undefined, 직업: undefined }));
  assert.match(글, /차례 앞에서 0걸음까지 됨/);
  assert.match(글, /아직 아무것도 안 올렸다고 치고/);
});
