// 원문과 다시 맞춘 것(2026-12-24에 읽음): 해방 셈 · 크확 · HEXA 차례와 레벨 · 메소 글 · 끝나는 이벤트 · 근거 없는 말. 넥슨은 부르지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 켜기, 화면, 찾기 } from './fake/dom.mjs';

const { 창고 } = 켜기();
const { 해방칸 } = await import('../web/genesis.js');
const 묶음 = await import('../web/sections.js');
const { 저장 } = await import('../web/view.js');
const 셈 = await import('../lib/next.js');
const { 해방셈 } = await import('../lib/genesis.js');
const { 크확, 평균크리 } = await import('../lib/spec.js');
const { 스펙표 } = await import('../lib/spec-table.js');
const { 헥사 } = await import('../lib/hexa-table.js');
const { 다음헥사, 다음강화 } = await import('../lib/mine.js');
const { 메소말 } = await import('../lib/history.js');
const { 첫주 } = await import('../lib/plan.js');
const { 갈래들 } = await import('../lib/start.js');
const { 낱말 } = await import('../lib/words.js');
const guide = await import('../lib/guide.js');
const 읽기 = (길) => fs.readFileSync(new URL('../' + 길, import.meta.url), 'utf8');
const 때 = (글) => Date.parse(글 + '+09:00');

// ── 해방 셈 ──
// 한 주 235 × 패스 3 = 705
const 고른 = { '스우': '하드', '데미안': '하드', '루시드': '하드', '윌': '하드' };
const 목록 = (o) => Object.entries(o).map(([이름, 난이도]) => ({ 이름, 난이도 }));
const 카드들 = [JSON.parse(읽기('data/routes/malgeum-genesis.json'))];
const 해방화면 = (t) => 화면([해방칸({ 이름: '시험', s: { ...셈.상태(null), 지금: t }, 때: 때(t), 루트들: 카드들, 다시() {} })]);
const 결과 = (t) => 찾기(해방화면(t), 'id', 'gn-result').textContent;
const 누르기 = (e, 값) => { e.checked = 값; e.on.change(); };

test('해방 셈: 이번 주에 벌써 잡은 보스의 몫은 가진 흔적에 또 더하지 않는다', () => {
  const 한주 = 해방셈({ 보스: 목록(고른) }).줄[0].얻음;
  const 셈하기 = (이미) => 해방셈({ 보스: 목록(고른), 시작주: 2, 가진: 한주 * 2, 이미 });
  const 전 = 셈하기([]), 뒤 = 셈하기(Object.keys(고른));
  assert.deepEqual([전.줄[0].얻음, 뒤.줄[0].얻음, 뒤.줄[1].얻음], [한주, 0, 한주]);
  assert.equal(뒤.해방주, 전.해방주 + 1);
});

test('해방 화면: 「이번 주 보스는 돌았어요」를 누르면 한 주 늦어지고, 다음 주에는 저절로 풀린다', () => {
  창고.clear();
  저장.해방쓰기('시험', { 보스: 고른, 가진: '1410' });
  const 주 = (t) => Number(결과(t).match(/(\d+)주차/)[1]), 날 = '2026-12-26T12:00:00';
  const 전 = 주(날), 칸 = 찾기(해방화면(날), 'id', 'gn-돈주');
  assert.ok(칸, '체크 칸이 있다');
  누르기(칸, true);
  assert.equal(주(날), 전 + 1);
  assert.equal(찾기(해방화면(날), 'id', 'gn-돈주').checked, true);
  assert.notEqual(찾기(해방화면('2026-12-31T00:00:00'), 'id', 'gn-돈주').checked, true);
  저장.해방쓰기('시험', { 보스: 고른, 가진: '' });
  assert.equal(찾기(해방화면(날), 'id', 'gn-돈주'), undefined); // 가진 흔적을 안 적었으면 묻지 않는다
});

test('해방 화면: 보스 장부에 이번 주 잡았다고 누른 보스도 빼고 센다', () => {
  창고.clear();
  저장.해방쓰기('시험', { 보스: 고른, 가진: '1410' });
  const 날 = '2026-12-26T12:00:00', 주 = () => Number(결과(날).match(/(\d+)주차/)[1]), 전 = 주();
  저장.잡은쓰기('시험', Object.fromEntries(목록(고른).map((b) => [`${b.난이도} ${b.이름}`, ['2026-12-24', false]])));
  assert.equal(주(), 전 + 1);
  assert.match(찾기(해방화면(날), 'id', 'gn-already').textContent, /다시 더하지 않았어요/);
  저장.잡은쓰기('시험', Object.fromEntries(목록(고른).map((b) => [`${b.난이도} ${b.이름}`, ['2026-12-17', false]]))); // 지난주 체크
  assert.equal(주(), 전);
});

test('검은 마법사: 매월 1일이 든 주에 새 달 몫을 받는다(3 · 7 · 11주차)', () => {
  const r = 해방셈({ 보스: 목록({ '검은 마법사': '하드' }), 패스: false });
  assert.deepEqual(r.줄.filter((x) => x.얻음).map((x) => x.주), [1, 3, 7, 11]);
  // 3주차 첫날(12/31)에 처음이면 12월과 1월 몫, 1월 2일이면 1월 몫만
  const 셋 = (더) => 해방셈({ 보스: 목록({ '검은 마법사': '하드' }), 패스: false, 시작주: 3, ...더 }).줄[0].얻음;
  assert.deepEqual([셋({}), 셋({ 오늘: '2027-01-02' })], [1200, 600]);
  assert.deepEqual([셋({ 이미: ['검은 마법사'] }), 셋({ 오늘: '2027-01-02', 이미: ['검은 마법사'] })], [600, 0]);
});

test('해방 화면: 「이번 달 검은 마법사는 잡았어요」는 검은 마법사를 골랐을 때만 있고, 이번 달 몫을 뺀다', () => {
  창고.clear();
  const 날 = '2027-01-09T12:00:00';
  저장.해방쓰기('시험', { 보스: 고른, 가진: '2000' });
  assert.equal(찾기(해방화면(날), 'id', 'gn-돈달'), undefined);
  저장.해방쓰기('시험', { 보스: { '검은 마법사': '하드' }, 가진: '4700' });
  assert.match(결과(날), /4주차/);
  누르기(찾기(해방화면(날), 'id', 'gn-돈달'), true);
  assert.match(결과(날), /7주차/); // 2월 1일이 든 주
});

test('해방 화면: 「지금 가진 흔적」 칸이 누적이라고 말한다', () => {
  창고.clear();
  assert.match(해방화면('2026-12-26T12:00:00').모두((e) => e.tag === 'label' && e.attrs.for === 'gn-have')[0].textContent, /누적/);
});

// ── 크확 ──
test('챌린저스 버프 크확: 골드까지 30, 플래티넘 40, 에메랄드 50, 사파이어부터 60', () => {
  const 값 = (티어) => 크확({ 티어 }).합 - 크확({ 티어, 챌섭: false }).합;
  assert.deepEqual(['브론즈', '실버', '골드', '플래티넘', '에메랄드', '사파이어', '다이아몬드', '챌린저'].map(값), [30, 30, 30, 40, 50, 60, 60, 60]);
  assert.equal(크확({ 직업: '히어로', 주: 1 }).합, 100); // 첫 주 계획은 플래티넘
});

test('평균크리: 크확 195% · 크뎀 300% 언저리에서도 비율을 다시 나누지 않는다', () => {
  assert.ok(Math.abs(평균크리(1, 3.01) - 4.36) < 1e-9);
  assert.ok(Math.abs(평균크리(2.01, 0.5) - 1.85) < 1e-9);
  assert.ok(평균크리(1, 3.01) > 평균크리(1, 2.99));
});

// ── HEXA ──
test('HEXA 차례: 스탯 Ⅳ는 업라이징 17 뒤이고 날짜 글도 12-19판이다', () => {
  const i = 헥사.차례.findIndex(([, n], k) => 헥사.차례[k][0] === '스탯' && n === 4);
  assert.deepEqual([헥사.차례[i - 1].at(-1), 헥사.차례출처.at(-1)], [17, '2026-12-19 갱신, 12/17 패치(1.2.422) 기준']);
  assert.match(읽기('web/sections.js'), /메이플스캐너 · 2026-12-19 갱신/);
});

test('HEXA 스탯: 260 · 265 · 270 · 275레벨부터만 권한다. 레벨을 모르면 거르지 않는다', () => {
  assert.deepEqual(헥사.스탯해제.map((v) => v.레벨), [260, 265, 270, 275]);
  const 연것 = (레벨) => 셈.헥사걸음([], [false, false, false, false], 레벨).filter((x) => / 열기$/.test(x.이름)).length;
  assert.deepEqual([259, 260, 264, 265, 270, 274, 275, null].map(연것), [0, 1, 1, 2, 3, 3, 4, 4]);
  const 만렙 = 셈.헥사걸음().reduce((m, x) => (x.뒤 ? m.set(x.이름, 30) : m), new Map());
  const 코어들 = [...만렙].map(([이름, 레벨]) => ({ 이름, 레벨 }));
  const 말 = (레벨) => 다음헥사('히어로', 코어들, [20, 20, 20, false], 레벨)?.말 ?? null;
  assert.deepEqual([말(274), 말(275), 말(null)], [null, 'HEXA · 스탯 Ⅳ 열기', 'HEXA · 스탯 Ⅳ 열기']);
  assert.deepEqual(다음강화({ 직업: '히어로', 헥사: 코어들, 헥사스탯: [20, 20, 20, false], 심볼: null, s: { 레벨: 274 } }), []);
});

test('메소 글: 1억으로 반올림되는 값은 「10,000만」이 아니라 「1억」', () => {
  assert.deepEqual([99994999, 99995000, 99999999, 1e8].map(메소말), ['9,999만', '1억', '1억', '1억']);
});

// ── 글 ──
test('날마다: 골드리치는 1/21부터, 화이트 아르크스는 2/18부터 안 보인다', () => {
  const 있나 = (날, 말) => [셈.되풀이(때(날 + 'T12:00:00')).오늘, 셈.첫주표({ ...셈.상태(null), 지금: 날 + 'T12:00' }).날마다].map((a) => a.some((x) => x.말.includes(말)));
  assert.deepEqual([있나('2027-01-20', '골드리치'), 있나('2027-01-21', '골드리치')], [[true, true], [false, false]]);
  assert.deepEqual([있나('2027-02-17', '아르크스'), 있나('2027-02-18', '아르크스')], [[true, true], [false, false]]);
  assert.match(첫주.날마다.find((x) => x.말.includes('아르크스')).왜, /저절로/);
  const 길 = (날) => 화면(묶음.일주일({ 이름: '', s: { ...셈.상태(null), 지금: 셈.시즌첫때 }, 때: 때(날 + 'T12:00:00'), 목표id: 'gm', 읽기만: true, 다시() {} })).textContent;
  assert.match(길('2027-01-20'), /골드리치의 비밀금고 응모/);
  assert.doesNotMatch(길('2027-01-21'), /골드리치의 비밀금고 응모/);
});

test('결정석: 주 90개는 공식 안내 458, 근거 없는 「하루 11개」는 없다', () => {
  const 계획 = JSON.stringify(첫주), 다름 = JSON.stringify(guide);
  assert.match(계획, /한 주에 90개까지 팔 수 있어요\(공식 안내 458/);
  assert.doesNotMatch(계획, /하루 11개|오늘 12개/);
  assert.match(다름, /공식 안내 458에도/);
});

test('모자 속 세상은 4차 전직까지, 도전자 4단계는 265레벨과 문장 1,000개', () => {
  const 글 = JSON.stringify([첫주, 갈래들]);
  assert.doesNotMatch(글, /200레벨과 5차 전직까지/);
  assert.equal(글.match(/200레벨까지 가요\. 4차 전직도/g).length, 2);
  assert.match(글, /265레벨에 도전의 문장 1,000개가 있으면 도전자 장비가 4단계/);
});

test('붙인 출처에 없던 여섯: 맞는 출처로 바꾸거나 「확인 못 함」으로 낮췄다', () => {
  assert.match(읽기('data/routes/daejang-hero.json'), /소울 컨트랙트도 링크 스킬이에요\(공식 안내 406\)/);
  assert.doesNotMatch(JSON.stringify(첫주), /조각 200 · 에르다 6/);
  const 글 = JSON.stringify(guide);
  assert.match(글, /이 이름이 없어요\. 이번에도 하는지는 확인 못 함/);
  assert.doesNotMatch(글, /4\.7 ~ 5\.0만/);
  assert.match(JSON.stringify(스펙표), /\+6%는 공식 글에 없어 확인 못 함/);
  assert.match(JSON.stringify(낱말), /수수료 5%/);
});
