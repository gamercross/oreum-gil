// 장착 장비 · 심볼 · HEXA · 공지 · 이벤트. 넥슨은 가짜(test/fake/nexon.mjs + test/fixtures)이고 시계도 가짜다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/worker.js';
import { createMemoryStore } from '../server/cache.js';
import { kstDate } from '../server/time.js';
import { 시험넥슨 } from '../server/demo.js';
import { 낀템비교, 다음헥사, 다음심볼, 새소식 } from '../lib/mine.js';
import { 낄템 } from '../lib/guide.js';
import * as 셈 from '../lib/next.js';
import { 시험이름 } from '../lib/share.js';
import { makeFakeNexon, nexonError, fixture, FAKE_KEY } from './fake/nexon.mjs';

const 집 = 'https://oreum.test';
function 차림() {
  const clock = { t: Date.parse('2026-12-27T10:00:00+09:00') }, now = () => clock.t;
  const fake = makeFakeNexon({ today: () => kstDate(clock.t), now });
  const sleep = async (ms) => { await new Promise((r) => setImmediate(r)); clock.t += ms; };
  const app = createApp({ fetchImpl: fake.fetch, now, sleep, random: () => 0.5, store: createMemoryStore({ now }), log: () => {} });
  const 부르기 = async (name, 덧 = '&more=1') => {
    const res = await app.fetch(new Request(`${집}/api/climb?name=${encodeURIComponent(name)}${덧}`, { headers: { 'sec-fetch-site': 'same-origin' } }), { NEXON_API_KEY: FAKE_KEY });
    return { status: res.status, j: await res.json() };
  };
  const 길들 = () => fake.calls.map((c) => c.길.replace('/maplestory/v1/', ''));
  return { fake, 부르기, 길들, 분뒤: (n) => { clock.t += n * 60000; } };
}
const 더길 = ['character/item-equipment', 'character/symbol-equipment', 'character/hexamatrix', 'notice', 'notice-update', 'notice-event'];

// ── 서버 ──
test('more=1이 없으면 새 길을 부르지 않고 답의 칸도 그대로다', async () => {
  const { 부르기, 길들 } = 차림(), { j } = await 부르기('가짜눈사람', '');
  for (const k of ['장비', '심볼', '헥사', '소식']) assert.equal(k in j, false, k);
  assert.equal(길들().filter((p) => 더길.includes(p)).length, 0);
});

test('more=1이면 여섯 길을 한 번씩 부르고 화면에 쓰는 칸만 준다. 15분 안에는 다시 부르지 않는다', async () => {
  const { 부르기, 길들, 분뒤 } = 차림(), { status, j } = await 부르기('가짜눈사람');
  assert.equal(status, 200);
  for (const p of 더길) assert.equal(길들().filter((x) => x === p).length, 1, p);
  assert.deepEqual(j.장비.find((x) => x.칸 === '반지1'), { 칸: '반지1', 이름: '리스트레인트 링', 별: 0, 잠재: null, 특수: 4, 재감: false });
  assert.deepEqual(j.심볼[1], { 이름: '아케인심볼 : 츄츄 아일랜드', 레벨: 11, 모인: 132, 필요: 132 });
  assert.deepEqual(j.헥사[0], { 이름: '레이징 블로우 VI', 레벨: 4, 이벤트: 0 });
  assert.deepEqual(j.소식.이벤트[0], { 번호: 900201, 제목: '[가짜] 겨울 출석 이벤트', 주소: 'https://maplestory.nexon.com/', 날: '2026-12-24', 시작: '2026-12-24', 끝: '2027-01-07' });
  assert.doesNotMatch(JSON.stringify(j), /ocid|item_icon|symbol_force/);
  const 수 = 길들().length;
  분뒤(10);
  await 부르기('가짜눈사람');
  assert.equal(길들().length, 수);
});

test('소식은 한 시간 동안 모두가 같이 쓴다. 챌린저스가 아니면 장비는 묻지 않는다', async () => {
  const { 부르기, 길들 } = 차림();
  await 부르기('가짜눈사람');
  const { j } = await 부르기('TestClimber');
  assert.equal(j.챌린저스, false);
  assert.deepEqual([j.장비, j.심볼, j.헥사], [null, null, null]);
  assert.equal(j.소식.공지.length, 2);
  for (const p of 더길) assert.equal(길들().filter((x) => x === p).length, 1, p);
});

test('새 길이 막혀도 산길은 그대로 나간다. 받아 둔 것이 있으면 그것을 쓴다', async () => {
  const { 부르기, fake, 분뒤 } = 차림();
  let 막힘 = true;
  fake.가로채기 = (c) => (막힘 && /item-equipment|notice-event/.test(c.길) ? nexonError(400, 'OPENAPI00010') : null);
  const 첫 = await 부르기('가짜눈사람');
  assert.equal(첫.status, 200);
  assert.ok(첫.j.길.length > 0);
  assert.equal(첫.j.장비, null);
  assert.equal(첫.j.소식.이벤트, null);
  assert.ok(첫.j.심볼.length > 0);
  막힘 = false;
  assert.ok((await 부르기('가짜눈사람')).j.장비.length > 0);
  막힘 = true;
  분뒤(61);
  const 낡음 = await 부르기('가짜눈사람');
  assert.ok(낡음.j.장비.length > 0);
  assert.ok(낡음.j.소식.이벤트.length > 0);
});

test('공지 링크는 메이플 공식 주소만 남긴다', async () => {
  const { 부르기, fake } = 차림();
  const 글 = (url, notice_id) => ({ title: '글', url, notice_id, date: '2026-12-24T00:00+09:00' });
  fake.가로채기 = (c) => (c.길.endsWith('/notice') ? new Response(JSON.stringify({ notice: [
    글('javascript:alert(1)', 1), 글('https://maplestory.nexon.com.example/', 2), 글('http://maplestory.nexon.com/x', 3), 글('https://maplestory.nexon.com/News/Notice/4', 4)] })) : null);
  assert.deepEqual((await 부르기('가짜눈사람')).j.소식.공지.map((x) => x.번호), [4]);
});

test('?demo=1&more=1: 지어낸 장비 · 소식이 오고, 응답의 칸 이름은 test/fixtures 안에 있다', async () => {
  const app = createApp({ fetchImpl: () => { throw new Error('밖으로 나가면 안 된다'); }, log: () => {} });
  const res = await app.fetch(new Request(`${집}/api/climb?demo=1&more=1&name=${encodeURIComponent(시험이름)}`, { headers: { 'sec-fetch-site': 'same-origin' } }), {});
  const j = await res.json();
  assert.equal(res.status, 200);
  assert.ok(j.장비.length && j.심볼.length && j.헥사.length && j.소식.이벤트.length);

  const 첫줄 = (x) => Object.keys(Object.values(x).find(Array.isArray)[0]);
  for (const [길, 이름] of [['character/item-equipment', 'item-equipment'], ['character/symbol-equipment', 'symbol-equipment'], ['character/hexamatrix', 'hexamatrix'], ['notice', 'notice'], ['notice-update', 'notice-update'], ['notice-event', 'notice-event']]) {
    const 답 = await (await 시험넥슨(`https://open.api.nexon.com/maplestory/v1/${길}?ocid=demo`)).json();
    const 본 = fixture(이름);
    for (const k of Object.keys(답)) assert.ok(k in 본, `${이름}.${k}`);
    for (const k of 첫줄(답)) assert.ok(첫줄(본).includes(k), `${이름}[].${k}`);
  }
});

// ── ① 맨 위 한 줄 ──
test('① 한 줄: 남은 레벨 · 점수 · 환산. 적은 환산이 있으면 컷에서 뺀다', () => {
  const s = { 레벨: 272, 경험치: 0, 깬: [], 점수: 7800, 지금: '2026-12-21T12:00' };
  assert.equal(셈.한줄(s, 'gm', {}).앞, '그랜드마스터까지 13레벨 · 102,200점 + 하드 힐데 · 환산 컷 50,000');
  assert.match(셈.한줄(s, 'gm', {}, '38000').앞, / · 환산 12,000 모자람$/);
  assert.match(셈.한줄(s, 'ch', {}, 70000).앞, / · 환산 컷 넘음$/);
  assert.match(셈.한줄({ ...s, 레벨: 286 }, 'gm', {}).앞, /^그랜드마스터까지 102,200점/);
  assert.match(셈.한줄({ ...s, 레벨: null }, 'gm', {}).앞, /^그랜드마스터까지 102,200점/);
});

// ── ② 낄 템 ──
const 장비 = fixture('item-equipment').item_equipment.map((x) => ({ 칸: x.item_equipment_slot, 이름: x.item_name, 별: Number(x.starforce), 잠재: x.potential_option_grade, 특수: x.special_ring_level, 재감: false }));
const 심볼들 = fixture('symbol-equipment').symbol.map((x) => ({ 이름: x.symbol_name, 레벨: x.symbol_level, 모인: x.symbol_growth_count, 필요: x.symbol_require_growth_count }));

test('② 낄 템: 지금 낀 것이 목표 옆에 놓이고, 다음에 바꿀 부위는 때가 가장 이른 안 맞은 것 하나', () => {
  const 견 = 낀템비교('gm', 장비, 심볼들);
  assert.deepEqual(견.줄.map((x) => x.부위), 낄템.gm.map((x) => x.부위));
  const 줄 = Object.fromEntries(견.줄.map((x) => [x.부위, x]));
  assert.equal(줄['특수 반지'].됨, true);
  assert.equal(줄['방어구'].됨, false);
  assert.match(줄['방어구'].지금, /^신발 지어낸 가죽신 ★12, 망토 지어낸 천 망토 ★12$/);
  assert.match(줄['아케인 심볼'].지금, /6개 · 가장 낮은 것 8/);
  assert.equal(견.다음.부위, '방어구');
  // 방어구를 맞추면 다음은 모자
  const 맞춤 = 장비.map((x) => (['신발', '망토'].includes(x.칸) ? { ...x, 이름: '도전자 ' + x.칸 } : x));
  assert.equal(낀템비교('gm', 맞춤, 심볼들).다음.부위, '모자');
  assert.equal(낀템비교('ch', 장비, 심볼들).다음.부위, '방어구');
});

test('② 낄 템: 장비를 못 받았으면 견주지 않고, 심볼만 못 받았으면 그 줄은 모름', () => {
  assert.equal(낀템비교('gm', null), null);
  const 줄 = 낀템비교('gm', 장비, null).줄.find((x) => x.부위 === '아케인 심볼');
  assert.deepEqual([줄.됨, 줄.지금], [null, '못 받음']);
});

// ── ③ 다음 강화 ──
test('③ HEXA: 히어로 차례에서 아직 못 채운 첫 걸음과 재료. 히어로가 아니면 없다', () => {
  const 코어 = [{ 이름: '오라 블레이드 VI', 레벨: 1, 이벤트: 0 }, { 이름: '레이징 블로우 VI', 레벨: 4, 이벤트: 0 }, { 이름: '레이지 업라이징 VI', 레벨: 1, 이벤트: 0 }];
  const x = 다음헥사('히어로', 코어);
  assert.equal(x.말, 'HEXA · 레이징 블로우 VI 4 → 5');
  assert.match(x.재료, /^솔 에르다 \d+ · 조각 [\d,]+$/);
  assert.equal(다음헥사('비숍', 코어), null);
  assert.equal(다음헥사('히어로', null), null);
});

test('③ 심볼: 지금 올릴 수 있는 것이 먼저, 없으면 가장 낮은 것. 다 올렸으면 없다', () => {
  assert.equal(다음심볼(심볼들).말, '심볼 · 츄츄 아일랜드 11 → 12');
  assert.match(다음심볼(심볼들).재료, /132개 모임/);
  const 덜 = 심볼들.map((x) => ({ ...x, 모인: 0 }));
  assert.equal(다음심볼(덜).말, '심볼 · 모라스 8 → 9');
  assert.match(다음심볼(덜).재료, /심볼 75개 더 \(0\/75\)/);
  assert.equal(다음심볼([{ 이름: '아케인심볼 : 모라스', 레벨: 20, 모인: 0, 필요: 0 }]), null);
});

// ── ⑥ 새 소식 ──
test('⑥ 새 소식: 이레 안에 올라온 것만, 끝난 이벤트와 「봤어요」는 뺀다. 이벤트 · 패치 · 공지 차례로 셋까지', () => {
  const 글 = (번호, 날, 덧 = {}) => ({ 번호, 제목: '글' + 번호, 주소: 'https://maplestory.nexon.com/', 날, ...덧 });
  const 소식 = { 이벤트: [글(1, '2026-12-24', { 시작: '2026-12-24', 끝: '2027-01-07' }), 글(2, '2026-12-22', { 시작: '2026-12-22', 끝: '2026-12-25' }), 글(3, '2026-12-01', { 시작: '2026-12-01', 끝: '2027-01-07' })], 패치: [글(4, '2026-12-24')], 공지: [글(5, '2026-12-22'), 글(6, '2026-12-21'), 글(7, '2026-12-19')] };
  assert.deepEqual(새소식(소식, '2026-12-27').map((x) => x.번호), [1, 4, 5]);
  assert.deepEqual(새소식(소식, '2026-12-27', { 'news 이벤트 1': true }).map((x) => x.번호), [4, 5, 6]);
  assert.deepEqual(새소식(null, '2026-12-27'), []);
  assert.deepEqual(새소식({ 이벤트: null, 패치: null, 공지: null }, '2026-12-27'), []);
});

test('진짜 응답에서 본 것: 데스티니 무기 · 컴플리트 언더컨트롤 하트 · 「예비 특수 반지」 칸(2026-12-17)', () => {
  const 템 = (칸, 이름, 더 = {}) => ({ 칸, 이름, 별: 22, 잠재: '레전드리', 특수: 0, 재감: false, ...더 });
  const 장비 = [템('무기', '데스티니 투핸드엑스'), 템('기계 심장', '컴플리트 언더컨트롤'), 템('반지1', '리스트레인트 링', { 특수: 4 }), 템('예비 특수 반지', '컨티뉴어스 링', { 특수: 5 })];
  for (const id of ['gm', 'ch']) {
    const 줄 = Object.fromEntries(낀템비교(id, 장비).줄.map((x) => [x.부위, x.됨]));
    assert.deepEqual([줄['무기'], 줄['하트'], 줄['특수 반지']], [true, true, true], id);
  }
  assert.equal(낀템비교('ch', 장비.slice(0, 3)).줄.find((x) => x.부위 === '특수 반지').됨, false);
});

test('장비 · 심볼 · HEXA는 1시간, 소식은 6시간 동안 다시 부르지 않고, 「새것까지」는 먼저 낡는 지금 값(15분)을 따른다', async () => {
  const { 부르기, 길들, 분뒤 } = 차림();
  const 수 = (p) => 길들().filter((x) => x === p).length;
  const 첫 = (await 부르기('가짜눈사람')).j;
  assert.equal(Date.parse(첫.새것까지) - Date.parse(첫.받은때), 15 * 60000);
  분뒤(59);
  const 둘 = (await 부르기('가짜눈사람')).j;
  assert.deepEqual([수('character/basic') > 1, 수('character/item-equipment'), 수('character/hexamatrix'), 수('notice')], [true, 1, 1, 1]);
  assert.ok(Math.abs(Date.parse(둘.새것까지) - Date.parse(첫.받은때) - 3600000) < 10000); // 지금 값은 새로 받았으니 먼저 낡는 것은 장비
  분뒤(2);
  await 부르기('가짜눈사람');
  assert.deepEqual([수('character/item-equipment'), 수('character/symbol-equipment'), 수('character/hexamatrix'), 수('notice')], [2, 2, 2, 1]);
  분뒤(5 * 60);
  await 부르기('가짜눈사람');
  assert.deepEqual([수('notice'), 수('notice-update'), 수('notice-event')], [2, 2, 2]);
});
