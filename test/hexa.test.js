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

const 스탯 = (stat_grade) => [{ slot_id: '0', main_stat_name: '보스 데미지 증가', sub_stat_name_1: '데미지 증가', sub_stat_name_2: '방어율 무시 증가', main_stat_level: 0, sub_stat_level_1: 0, sub_stat_level_2: 0, stat_grade }];
const 스탯답 = (...레벨) => ({ date: null, character_class: '히어로', ...Object.fromEntries(['', '_2', '_3'].map((k, i) => ['character_hexa_stat_core' + k, 레벨[i] === undefined ? [] : 스탯(레벨[i])])) });

// 스탯답 = hexamatrix-stat 응답(없으면 안 연 것), 'x'면 그 부름만 실패. 부른 = 넥슨에 간 길의 끝 말
async function 받기(코어들, 스탯응답 = 스탯답(), 부른 = [], 레벨 = null) {
  const now = () => 시험때;
  const 답하기 = (b, status = 200) => new Response(JSON.stringify(b), { status });
  const fetchImpl = async (주소, 속) => {
    const 길 = new URL(String(주소)).pathname.split('/').at(-1);
    부른.push(길);
    if (길 === 'hexamatrix') return 답하기({ date: null, character_hexa_core_equipment: 코어들 });
    if (길 === 'hexamatrix-stat') return 스탯응답 === 'x' ? 답하기({ error: { name: 'OPENAPI00004' } }, 400) : 답하기(스탯응답);
    const res = await 시험넥슨(주소, 속);
    if (레벨 === null || 길 !== 'basic') return res;
    return 답하기({ ...(await res.json()), character_level: 레벨 });
  };
  const app = createApp({ fetchImpl, now, sleep: async () => {}, store: createMemoryStore({ now }), log: () => {} });
  const res = await app.fetch(new Request('https://x.test/api/climb?more=1&name=' + encodeURIComponent(시험이름), { headers: { 'sec-fetch-site': 'same-origin' } }), { NEXON_API_KEY: 'test', NEXON_PER_SEC: '500' });
  assert.equal(res.status, 200);
  return res.json();
}
const 맥락 = (답, 덧 = {}) => ({ 이름: 답.이름, s: 셈.상태(답), 목표id: 'gm', 다시: () => {}, 직업: 답.직업, 헥사: 답.헥사, 헥사스탯: 답.헥사스탯, ...덧 });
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
  assert.match(글, /모두 만렙까지 · 솔 에르다 1,619 · 조각 46,092 남음/); // 안 연 HEXA 스탯 넷(50 · 1,110)까지
  assert.match(글, /레이징 블로우 VI · 4 → 5 \(솔 에르다 1 · 조각 23\) · 30까지 솔 에르다 77 · 조각 2,149/);
  assert.match(글, /2026-12-09 확인/);
  assert.doesNotMatch(글, /아무것도 안 올렸다고/);
});

test('거의 만렙: 남은 것은 마지막 한 칸뿐. 다 올리면 차례표를 다 올렸다고 말한다', async () => {
  창고.clear();
  const 다연 = { ...스탯답(20, 20, 20), character_hexa_stat_core_4: 스탯(20) };
  const 답 = await 받기(가짜.거의만렙, 다연);
  const 현 = 셈.헥사현황(답.헥사, 답.헥사스탯);
  assert.deepEqual([현.남음, 현.채움], [{ 에르다: 10, 조각: 250 }, 99]);
  assert.match(헥사칸(맥락(답)), /HEXA 다음 · 레이징 블로우 VI 29 → 30 솔 에르다 10 · 조각 250 모자라요/);
  assert.equal(다음헥사(답.직업, 답.헥사, 답.헥사스탯).말, 'HEXA · 레이징 블로우 VI 29 → 30');

  const 다 = await 받기(만렙이름.map((n) => 코어(n, 30)), 다연);
  assert.equal(셈.헥사현황(다.헥사, 다.헥사스탯).채움, 100);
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

const 열기 = (걸음) => 걸음.filter((x) => x.이름.startsWith('HEXA 스탯')).map((x) => x.이름);

test('스탯 코어: 연 것은 걸음에서 빠지고, 안 연 것만 여는 재료를 센다', async () => {
  창고.clear();
  const 안엶 = await 받기(가짜.중간), 하나 = await 받기(가짜.중간, 스탯답(12));
  assert.deepEqual([안엶.헥사스탯, 하나.헥사스탯], [[false, false, false, false], [12, false, false, false]]);
  assert.deepEqual(열기(셈.헥사걸음(안엶.헥사, 안엶.헥사스탯)), ['HEXA 스탯 Ⅰ 열기', 'HEXA 스탯 Ⅱ 열기', 'HEXA 스탯 Ⅲ 열기', 'HEXA 스탯 Ⅳ 열기']);
  assert.deepEqual(열기(셈.헥사걸음(하나.헥사, 하나.헥사스탯)), ['HEXA 스탯 Ⅱ 열기', 'HEXA 스탯 Ⅲ 열기', 'HEXA 스탯 Ⅳ 열기']);

  // 합계: 코어 1569 · 44982에 안 연 스탯의 여는 값(5 · 10, 10 · 200, 15 · 350, 20 · 550)을 더한다
  const 현0 = 셈.헥사현황(안엶.헥사, 안엶.헥사스탯), 현1 = 셈.헥사현황(하나.헥사, 하나.헥사스탯);
  assert.deepEqual([현0.남음, 현1.남음], [{ 에르다: 1619, 조각: 46092 }, { 에르다: 1614, 조각: 46082 }]);
  assert.deepEqual(현1.스탯.map((x) => x.연), [12, false, false, false]);

  const 글 = 헥사칸(맥락(하나));
  assert.match(글, /HEXA 스탯 Ⅰ · 열었어요\(12레벨\) HEXA 스탯 Ⅱ · 안 열었어요 · 여는 데 솔 에르다 10 · 조각 200/);
  assert.match(글, /모두 만렙까지 · 솔 에르다 1,614 · 조각 46,082 남음/);
  assert.doesNotMatch(글, /지금 값을 아직 못 받아요|뺐어요/);
});

test('스탯 코어: 다음 강화가 안 연 스탯 차례를 말하고, 앞 코어가 20레벨 전이면 그것도 적는다', async () => {
  창고.clear();
  // 차례표에서 스탯 Ⅰ 앞까지 다 올린 코어
  const 앞 = 셈.헥사걸음().findIndex((x) => x.이름 === 'HEXA 스탯 Ⅰ 열기');
  const 올린 = new Map(셈.헥사걸음().slice(0, 앞).map((x) => [x.이름, x.뒤]));
  const 코어들 = [...올린].map(([n, 레벨]) => 코어(n, 레벨));
  const 답 = await 받기(코어들);
  assert.equal(다음헥사(답.직업, 답.헥사, 답.헥사스탯).말, 'HEXA · 스탯 Ⅰ 열기');
  assert.equal(다음헥사(답.직업, 답.헥사, 답.헥사스탯).재료, '솔 에르다 5 · 조각 10');
  const 연 = await 받기(코어들, 스탯답(3));
  assert.doesNotMatch(다음헥사(연.직업, 연.헥사, 연.헥사스탯).말, /스탯 Ⅰ/);
  assert.doesNotMatch(다음헥사(연.직업, 연.헥사, null).말, /스탯/); // 모르면 권하지 않는다

  const 만렙 = 만렙이름.map((n) => 코어(n, 30));
  const 둘째 = await 받기(만렙, 스탯답(12));
  assert.equal(다음헥사('히어로', 둘째.헥사, 둘째.헥사스탯).재료, '솔 에르다 10 · 조각 200 · Ⅰ이 20레벨이어야 열려요(지금 12)');
  const 다 = await 받기(만렙, 스탯답(20, 20, 20));
  assert.equal(다음헥사('히어로', 다.헥사, 다.헥사스탯), null); // Ⅳ는 열었는지 몰라 권하지 않는다
  const 넷 = await 받기(만렙, { ...스탯답(20, 20, 20), character_hexa_stat_core_4: [] });
  assert.equal(다음헥사('히어로', 넷.헥사, 넷.헥사스탯).말, 'HEXA · 스탯 Ⅳ 열기');
});

test('스탯 Ⅳ: 공식 응답에 칸이 없다. Ⅲ이 20레벨 전이면 안 연 것, 20이면 모름이라 빼고 그렇게 적는다', async () => {
  창고.clear();
  assert.deepEqual((await 받기(가짜.중간, 스탯답(20, 20, 19))).헥사스탯, [20, 20, 19, false]);
  const 답 = await 받기(가짜.중간, 스탯답(20, 20, 20));
  assert.deepEqual(답.헥사스탯, [20, 20, 20, null]);
  assert.deepEqual(열기(셈.헥사걸음(답.헥사, 답.헥사스탯)), []);
  assert.deepEqual(셈.헥사현황(답.헥사, 답.헥사스탯).남음, { 에르다: 1569, 조각: 44982 });
  assert.match(헥사칸(맥락(답)), /HEXA 스탯 Ⅳ · 지금 값을 몰라 합계에서 뺌 .*지금 값을 못 받은 HEXA 스탯 Ⅳ는 뺐어요/);
  // 응답에 Ⅳ 칸이 생기면 그 값을 쓴다
  const 넷 = await 받기(가짜.중간, { ...스탯답(20, 20, 20), character_hexa_stat_core_4: 스탯(5) });
  assert.deepEqual(넷.헥사스탯, [20, 20, 20, 5]);
});

test('스탯 코어를 못 받으면 코어 셈은 그대로 하고 스탯만 뺐다고 적는다. 260 전에는 묻지 않는다', async () => {
  창고.clear();
  const 답 = await 받기(가짜.중간, 'x');
  assert.equal(답.헥사스탯, null);
  assert.deepEqual(열기(셈.헥사걸음(답.헥사, 답.헥사스탯)), []);
  assert.match(헥사칸(맥락(답)), /지금 값을 못 받은 HEXA 스탯 Ⅰ · HEXA 스탯 Ⅱ · HEXA 스탯 Ⅲ · HEXA 스탯 Ⅳ는 뺐어요/);

  const 부른 = [];
  const 어린 = await 받기([], 스탯답(), 부른, 259);
  assert.deepEqual([어린.헥사스탯, 부른.includes('hexamatrix-stat')], [[false, false, false, false], false]);
  const 다시 = [];
  await 받기([], 스탯답(), 다시, 260);
  assert.ok(다시.includes('hexamatrix-stat'));
});
