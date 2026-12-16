// 내 강화 기록: 셈, 받기(키는 머리글에만 · 넥슨에만), 화면(「기억하기」를 켠 때만 남고 지울 수 있다). 넥슨은 부르지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import fs from 'node:fs';

registerHooks({
  resolve(말, 곳, 다음) {
    if (!말.startsWith('/') || !곳.parentURL || !/\/(web|lib)\//.test(곳.parentURL)) return 다음(말, 곳);
    return 다음(new URL(말.startsWith('/lib/') ? '..' + 말 : '../web' + 말, import.meta.url).href, 곳);
  },
});

class 칸 {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.on = {}; this.글 = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  set textContent(v) { this.글 = String(v); this.kids = []; }
  get textContent() { return this.글 + this.kids.map((c) => (typeof c === 'string' ? c : c.textContent)).join(' '); }
  append(...a) { this.kids.push(...a.map((c) => (c instanceof 칸 ? c : String(c)))); }
  replaceChildren(...a) { this.kids = []; this.글 = ''; this.append(...a); }
  addEventListener(이름, f) { this.on[이름] = f; }
  focus() {}
  모두(고름) { return [this, ...this.kids.filter((c) => c instanceof 칸).flatMap((c) => c.모두(() => true))].filter(고름); }
}
const 창고 = new Map();
globalThis.localStorage = { getItem: (k) => 창고.get(k) ?? null, setItem: (k, v) => 창고.set(k, String(v)), removeItem: (k) => 창고.delete(k) };
globalThis.document = { createElement: (t) => new 칸(t), createElementNS: (_, t) => new 칸(t), getElementById: () => null };

const { 스타포스값, 재설정값, 스타포스한번, 세기, 레벨모음, 장비레벨, 메소말 } = await import('../lib/history.js');
const { 기록받기, 키꼴, 넥슨, 한국날, 함치우기 } = await import('../web/history-data.js');
const { 시험기록, 시험부름 } = await import('../web/history-demo.js');
const { 만들기, 기록비우기, 기록키 } = await import('../web/history.js');
const { 저장 } = await import('../web/view.js');

const 키 = 'test_' + 'k'.repeat(40);
const 때 = Date.parse('2026-12-21T03:00:00Z'); // 한국 12/21 낮
const 쉼 = async () => {};
const 답 = (몸, ok = true) => ({ ok, json: async () => 몸 });
const 찾기 = (뿌리, f) => 뿌리.모두((e) => e.attrs['data-f'] === f)[0];
const 끝까지 = () => new Promise((r) => setTimeout(r, 20));

test('스타포스 값: 0~9★ · 10★부터 · 슈페리얼, 백 단위로 반올림', () => {
  assert.equal(스타포스값(200, 0), 223200); // 1000 + 8,000,000/36
  assert.equal(스타포스값(160, 5), 683700);
  assert.ok(Math.abs(스타포스값(200, 17) - 1.307e8) < 2e5, String(스타포스값(200, 17)));
  assert.equal(스타포스값(150, 3, true), 스타포스값(150, 9, true)); // 슈페리얼은 별과 상관없다
});

test('한 번 누른 값: 이벤트 할인, 파괴 방지는 15~17★에서 원래 값의 200% 더, 레벨을 모르면 못 센다', () => {
  const 행 = { before_starforce_count: 15, destroy_defence: '파괴 방지 미적용', starforce_event_list: [] };
  const 원 = 스타포스값(200, 15);
  assert.equal(스타포스한번(행, 200), 원);
  assert.equal(스타포스한번({ ...행, destroy_defence: '파괴 방지 적용' }, 200), 원 * 3);
  assert.equal(스타포스한번({ ...행, destroy_defence: '파괴 방지 적용', starforce_event_list: [{ cost_discount_rate: '30' }] }, 200), Math.round(원 * 0.7) + 원 * 2);
  assert.equal(스타포스한번({ ...행, before_starforce_count: 18, destroy_defence: '파괴 방지 적용' }, 200), 스타포스값(200, 18));
  assert.equal(스타포스한번({ ...행, starforce_event_list: [{ cost_discount_rate: '30', starforce_event_range: '5,10' }] }, 200), 원);
  assert.equal(스타포스한번(행, undefined), null);
});

test('재설정 값: 레벨 구간 · 등급 · 에디셔널', () => {
  assert.equal(재설정값(150, '레어', false), 4000000);
  assert.equal(재설정값(200, '유니크', false), 38250000);
  assert.equal(재설정값(250, '레전드리', true), 98000000);
  assert.equal(재설정값(200, '없는 등급', false), null);
  assert.equal(재설정값(undefined, '레어', false), null);
});

test('세기: 누르기 전 등급의 값, 주문서는 0, 레벨 모르는 것은 따로', () => {
  const 셈 = 세기({
    스타포스: [
      { character_name: '가', target_item: '모자', before_starforce_count: 12, item_upgrade_result: '성공' },
      { character_name: '나', target_item: '모름', before_starforce_count: 12, item_upgrade_result: '파괴' },
      { character_name: '가', target_item: '모자', before_starforce_count: 0, item_upgrade_result: '성공', upgrade_item: '10성 강화권' },
    ],
    잠재: [
      { character_name: '가', potential_type: '잠재능력', item_level: 200, item_upgrade_result: '성공', potential_option_grade: '레전드리', before_potential_option: [{ grade: '유니크' }] },
      { character_name: '나', potential_type: '에디셔널 잠재능력', item_level: 200, item_upgrade_result: '성공', additional_potential_option_grade: '에픽' },
    ],
    큐브: [{ character_name: '가', cube_type: '수상한 큐브' }],
  }, new Map([['모자', 200]]), '가');
  assert.deepEqual(셈.스타포스, { 번: 3, 메소: 스타포스값(200, 12), 못센: 1, 성공: 2, 파괴: 1, 주문서: 1 });
  assert.equal(셈.잠재.메소, 38250000);
  assert.equal(셈.에디.메소, 11000000); // 성공해서 에픽이 됐으니 누를 때는 레어
  assert.deepEqual(셈.큐브, { 번: 1, 종류: { '수상한 큐브': 1 } });
  assert.equal(셈.메소, 스타포스값(200, 12) + 38250000 + 11000000);
  assert.deepEqual(셈.이캐릭터, { 번: 4, 메소: 스타포스값(200, 12) + 38250000 });
  assert.equal(메소말(130704000), '1.3억');
  assert.equal(메소말(4500000), '450만');
});

test('장비 레벨: 잠재 · 큐브 기록과 장착 장비(프리셋까지)에서', () => {
  const 것 = 레벨모음([{ target_item: '모자', item_level: 200 }]);
  장비레벨({ item_equipment: [{ item_name: '신발', item_base_option: { base_equipment_level: 160 } }], item_equipment_preset_2: [{ item_name: '반지', item_base_option: { base_equipment_level: 140 } }] }, 것);
  assert.deepEqual([...것], [['모자', 200], ['신발', 160], ['반지', 140]]);
});

test('받기: 넥슨에만, 키는 머리글에만. 날짜마다 셋, cursor를 따라가고, 429는 다시, 같은 id는 한 번', async () => {
  const 부른 = [];
  let 막음 = 1;
  const fetchImpl = async (주소, 속) => {
    부른.push({ 주소, 속 });
    const u = new URL(주소);
    if (막음-- > 0) return 답({ error: { name: 'OPENAPI00007' } }, false);
    if (u.pathname.endsWith('/id')) return 답({ ocid: 'abc' });
    if (u.pathname.endsWith('/item-equipment')) return 답({ item_equipment: [{ item_name: '신발', item_base_option: { base_equipment_level: 160 } }] });
    if (u.pathname.endsWith('/starforce')) {
      const 줄 = { id: 'x', character_name: '가', target_item: '신발', date_create: '2026-12-21T01:00:00.000+09:00', before_starforce_count: 1 };
      return 답(u.searchParams.has('cursor') ? { starforce_history: [줄] } : { starforce_history: [줄], next_cursor: u.searchParams.get('date') === '2026-12-21' ? 'c1' : null });
    }
    return 답({});
  };
  const r = await 기록받기(키, 2, { fetchImpl, 기다림: 쉼, 때 });
  assert.equal(r.오류, undefined);
  assert.equal(r.스타포스.length, 1);
  assert.equal(r.레벨들.get('신발'), 160);
  assert.deepEqual([r.부터, r.까지], ['2026-12-20', '2026-12-21']);
  assert.equal(부른.length, 1 + 3 * 2 + 1 + 2); // 다시 한 번 + 이틀 × 셋 + cursor 하나 + id · 장비
  for (const { 주소, 속 } of 부른) {
    assert.ok(주소.startsWith(넥슨 + '/maplestory/v1/'), 주소);
    assert.ok(!주소.includes(키));
    assert.equal(속.headers['x-nxopen-api-key'], 키);
    assert.deepEqual([속.cache, 속.credentials, 속.referrerPolicy], ['no-store', 'omit', 'no-referrer']);
  }
});

test('받기 실패: 틀린 키 · 끊김은 사람 말로, 키는 말에 섞이지 않는다. 준비 중인 날은 빼고 센다', async () => {
  const 틀림 = await 기록받기(키, 7, { fetchImpl: async () => 답({ error: { name: 'OPENAPI00005', message: 키 } }, false), 기다림: 쉼, 때 });
  assert.match(틀림.오류, /키가 맞지 않아요/);
  const 끊김 = await 기록받기(키, 7, { fetchImpl: async () => { throw new TypeError('bad header ' + 키); }, 기다림: 쉼, 때 });
  assert.match(끊김.오류, /닿지 못했어요/);
  assert.ok(!JSON.stringify([틀림, 끊김]).includes(키));
  const 준비 = await 기록받기(키, 2, { fetchImpl: async () => 답({ error: { name: 'OPENAPI00009' } }, false), 기다림: 쉼, 때 });
  assert.equal(준비.빠진날, 2);
  const 오늘만 = await 기록받기(키, 2, { fetchImpl: async (주소) => (주소.includes('date=2026-12-21') ? 답({ error: { name: 'OPENAPI00004' } }, false) : 답({})), 기다림: 쉼, 때 });
  assert.deepEqual([오늘만.오류, 오늘만.빠진날], [undefined, 1]);
});

test('키 꼴: 영문 · 숫자 · _ -만. 한글 · 빈칸은 보내지 않는다', () => {
  assert.ok(키꼴(키));
  for (const k of ['', 'short', '가'.repeat(30), 'a'.repeat(30) + '\n', 'a b'.repeat(10)]) assert.ok(!키꼴(k), k);
  assert.equal(한국날(Date.parse('2026-12-20T15:30:00Z')), '2026-12-21');
});

test('화면: 키는 「기억하기」를 켠 때만 남고, 「키 지우기」로 사라진다', async () => {
  창고.clear(); 기록비우기();
  const 부른 = [];
  const 틀 = 만들기('가', false, { fetchImpl: async (주소) => { 부른.push(주소); return 답({}); }, 기다림: 쉼 });
  assert.match(틀.textContent, /메소와 횟수를 세는 데만 써요/);
  const 칸1 = 찾기(틀, 'nx-key'), 기억 = 찾기(틀, 'nx-keep'), 누름 = async (f) => { 찾기(틀, f).on.click(); await 끝까지(); };
  assert.equal(칸1.attrs.type, 'password');

  await 누름('nx-7'); // 빈 칸
  assert.equal(부른.length, 0);
  assert.match(틀.textContent, /넥슨 API 키를 넣어 주세요/);

  칸1.value = 키;
  await 누름('nx-7');
  assert.equal(부른.length, 21);
  assert.equal(창고.size, 0, '기억하기를 끄면 남지 않는다');
  assert.match(틀.textContent, /강화 기록이 없어요/);

  기억.checked = true;
  await 누름('nx-7');
  assert.equal(부른.length, 21, '바로 다시 누르면 넥슨에 묻지 않는다');
  assert.equal(저장.키(), 키);
  assert.deepEqual([...창고.keys()], ['oreum:key:v1', 기록키]);
  assert.ok(!창고.get(기록키).includes(키), '받아 둔 기록에 키를 적지 않는다');
  assert.ok(!틀.textContent.includes(키), '키를 화면 글로 그리지 않는다');

  await 누름('nx-del');
  assert.deepEqual([저장.키(), 창고.size, 칸1.value, 기억.checked], ['', 0, '', false]);
});

test('화면: 장비 레벨을 하나도 모르면 「0만」 대신 못 셌다고 한다', async () => {
  창고.clear(); 기록비우기();
  const 틀 = 만들기('가', false, { fetchImpl: async (주소) => 답(주소.includes('/starforce') ? { starforce_history: [{ id: 'z', target_item: '지어낸 목걸이', before_starforce_count: 1, date_create: `${new URL(주소).searchParams.get('date')}T01:00:00.000+09:00` }] } : {}), 기다림: 쉼 });
  찾기(틀, 'nx-key').value = 키;
  찾기(틀, 'nx-7').on.click();
  await 끝까지();
  assert.match(틀.textContent, /메소는 못 셌어요/);
  assert.match(틀.textContent, /스타포스 1번 \(성공 0 · 파괴 0\) · 메소 모름/);
  assert.doesNotMatch(틀.textContent, /0만/);
});

test('화면: 지어낸 기록(?demo=1)은 키 없이 돌고 넥슨을 부르지 않는다', async () => {
  창고.clear();
  const 원래 = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('바깥을 불렀다'); };
  try {
    const 틀 = 만들기('시험', true);
    찾기(틀, 'nx-30').on.click();
    await 끝까지();
    assert.match(틀.textContent, /최근 30일 · 강화 8번/);
    assert.match(틀.textContent, /스타포스 4번 \(성공 2 · 파괴 1\)/);
    assert.match(틀.textContent, /지어낸 기록/);
    찾기(틀, 'nx-7').on.click();
    await 끝까지();
    assert.match(틀.textContent, /최근 7일 · 강화 6번/);
  } finally { globalThis.fetch = 원래; }
  assert.equal((await 시험부름('가', 때)(넥슨 + '/maplestory/v1/history/cube?date=2000-01-01').then((r) => r.json())).cube_history.length, 0);
  assert.equal(시험기록('가', 때).starforce.length, 4);
});

test('오름길 서버는 사용자의 키를 받지 않고, 화면은 넥슨 말고는 밖으로 부르지 않는다', () => {
  const 읽음 = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  for (const f of ['server/worker.js', 'server/cloudflare.js', 'server/local.mjs']) assert.doesNotMatch(읽음(f), /oreum:key|history\//, f);
  assert.match(읽음('server/headers.js'), /connect-src 'self' https:\/\/open\.api\.nexon\.com;/);
  for (const f of ['web/history.js', 'web/history-data.js', 'web/history-demo.js', 'lib/history.js']) assert.doesNotMatch(읽음(f), /console\./, f);
});

test('진짜 응답 꼴(2026-12-17에 맞춰 봄): 「슈페리얼 장비 미해당」 · 「파괴 방지 미적용」은 꺼짐이고 주문서는 빈 글', () => {
  const 행 = JSON.parse(fs.readFileSync(new URL('./fixtures/starforce-history.json', import.meta.url), 'utf8')).starforce_history;
  const 셈 = 세기({ 스타포스: 행 }, new Map([['지어낸 목걸이', 140]]), '가짜눈사람');
  assert.deepEqual(셈.스타포스, { 번: 2, 메소: 스타포스값(140, 0) + 스타포스값(140, 15), 못센: 0, 성공: 1, 파괴: 0, 주문서: 0 });
  assert.notEqual(스타포스값(140, 15), 스타포스값(140, 15, true));
});

// ── 이미 받은 기간은 다시 부르지 않는다 ──
function 기록넥슨(때) {
  const 부른 = [];
  const fetchImpl = async (주소) => {
    const u = new URL(주소), 길 = u.pathname.split('/').at(-1), 날 = u.searchParams.get('date');
    부른.push(길 + ' ' + (날 ?? u.searchParams.get('character_name') ?? ''));
    if (길 === 'id') return 답({ ocid: 'abc' });
    if (길 === 'item-equipment') return 답({ item_equipment: [{ item_name: '신발', item_base_option: { base_equipment_level: 160 } }] });
    if (길 !== 'starforce' || !날) return 답({});
    return 답({ starforce_history: [{ id: 날, character_name: '가', target_item: '신발', before_starforce_count: 1, date_create: 날 + 'T01:00:00.000+09:00', 안쓰는칸: 'x'.repeat(100) }] });
  };
  return { 부른, fetchImpl };
}

test('겹치면 부르지 않는다: 같은 7일은 0번, 30일로 늘리면 새 23일만, 장비 레벨도 다시 안 묻는다', async () => {
  const { 부른, fetchImpl } = 기록넥슨(), 함 = {};
  const 처음 = await 기록받기(키, 7, { fetchImpl, 기다림: 쉼, 때, 함 });
  assert.equal(부른.length, 7 * 3 + 2); // 이레 × 셋 + id · 장비
  const 다시 = await 기록받기(키, 7, { fetchImpl, 기다림: 쉼, 때: 때 + 60000, 함 });
  assert.equal(부른.length, 23);
  assert.deepEqual([다시.스타포스.length, 다시.레벨들.get('신발'), 다시.빠진날], [처음.스타포스.length, 160, 0]);
  const 길게 = await 기록받기(키, 30, { fetchImpl, 기다림: 쉼, 때: 때 + 120000, 함 });
  assert.equal(부른.length, 23 + 23 * 3);
  assert.equal(길게.스타포스.length, 30);
  assert.ok(!JSON.stringify(함).includes(키) && !JSON.stringify(함).includes('안쓰는칸'));
});

test('오늘 것만 다시: 스타포스는 5분, 잠재 · 큐브는 30분. 지난 날은 다시 안 부른다', async () => {
  const { 부른, fetchImpl } = 기록넥슨(), 함 = {};
  await 기록받기(키, 7, { fetchImpl, 기다림: 쉼, 때, 함 });
  const 뒤 = async (분) => { const 앞 = 부른.length; await 기록받기(키, 7, { fetchImpl, 기다림: 쉼, 때: 때 + 분 * 60000, 함 }); return 부른.slice(앞); };
  assert.deepEqual(await 뒤(4), []);
  assert.deepEqual(await 뒤(6), ['starforce 2026-12-21']);
  assert.deepEqual(await 뒤(31), ['starforce 2026-12-21', 'potential 2026-12-21', 'cube 2026-12-21']);
});

test('자정 바로 뒤에 받은 어제는 아직 굳지 않았다(늦게 들어오는 기록), 1시 뒤에 받으면 굳는다', async () => {
  const { 부른, fetchImpl } = 기록넥슨(), 함 = {};
  const 자정뒤 = Date.parse('2026-12-22T00:10:00+09:00');
  await 기록받기(키, 2, { fetchImpl, 기다림: 쉼, 때: 자정뒤, 함 });
  const 앞 = 부른.length;
  await 기록받기(키, 2, { fetchImpl, 기다림: 쉼, 때: 자정뒤 + 3600000, 함 });
  assert.equal(부른.slice(앞).filter((x) => x.endsWith('2026-12-21')).length, 3);
  const 다음 = 부른.length;
  await 기록받기(키, 2, { fetchImpl, 기다림: 쉼, 때: 자정뒤 + 5 * 3600000, 함 });
  assert.equal(부른.slice(다음).filter((x) => x.endsWith('2026-12-21')).length, 0);
});

test('다른 키의 기록은 섞이지 않고, 틀린 키는 남지 않고, 29일 지난 것은 버린다', async () => {
  const { 부른, fetchImpl } = 기록넥슨(), 함 = {};
  await 기록받기(키, 2, { fetchImpl, 기다림: 쉼, 때, 함 });
  const 틀림 = await 기록받기('wrong_' + 'z'.repeat(40), 2, { fetchImpl: async () => 답({ error: { name: 'OPENAPI00005' } }, false), 기다림: 쉼, 때, 함 });
  assert.ok(틀림.오류);
  assert.equal(Object.keys(함).length, 1);
  const 앞 = 부른.length;
  await 기록받기('other_' + 'y'.repeat(40), 2, { fetchImpl, 기다림: 쉼, 때, 함 });
  assert.equal(부른.length - 앞, 앞, '다른 키는 처음부터 받는다');
  assert.deepEqual(함치우기(함, 때 + 29 * 86400000), {});
});

test('받다가 막혀도 받은 날까지는 남아 다음에는 그 뒤만 묻는다', async () => {
  const { 부른, fetchImpl } = 기록넥슨(), 함 = {};
  let 번 = 0;
  const 막힘 = await 기록받기(키, 7, { fetchImpl: async (주소) => (++번 > 6 ? 답({ error: { name: 'OPENAPI00010' } }, false) : fetchImpl(주소)), 기다림: 쉼, 때, 함 });
  assert.ok(막힘.오류);
  const 앞 = 부른.length;
  await 기록받기(키, 7, { fetchImpl, 기다림: 쉼, 때: 때 + 1000, 함 });
  assert.equal(부른.slice(앞).filter((x) => /^(starforce|potential|cube) /.test(x)).length, 5 * 3);
});
