// 늦게 온 값: 가진 흔적을 적은 뒤에 잡은 보스 · 쪽을 열어 둔 채 지난 목요일 0시 · 늦게 온 답이 쓰던 수를 지우지 않는 것. 넥슨은 부르지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 켜기, 화면, 찾기 } from './fake/dom.mjs';

const 이름 = '가짜눈사람';
const { 곳, 창고, 문서일 } = 켜기({ pathname: '/c/' + encodeURIComponent(이름) });
const 때 = (글) => Date.parse(글 + '+09:00');
const 읽기 = (길) => fs.readFileSync(new URL('../' + 길, import.meta.url), 'utf8');
const 카드 = JSON.parse(읽기('data/routes/malgeum-genesis.json'));

// 시계 · 박자 · 서버를 손에 쥔다. 서버의 답은 풀어 줄 때까지 오지 않는다
const 원래 = { now: Date.now, setInterval: globalThis.setInterval, fetch: globalThis.fetch };
let 시각 = 때('2026-12-23T23:59:00');
const 박자 = [], 기다린 = {};
Date.now = () => 시각;
globalThis.setInterval = (f) => { 박자.push(f); return 0; };
const 답 = (값) => ({ ok: true, status: 200, json: async () => 값 });
globalThis.fetch = (주소) => new Promise((풀) => {
  const u = String(주소);
  if (u.includes('/api/')) { const 키 = u.includes('stats') ? '통계' : '캐릭터'; (기다린[키] ??= []).push((값, 상태 = 200) => 풀({ ...답(값), ok: 상태 === 200, status: 상태 })); } else 풀(u.includes('malgeum-genesis') ? 답(카드) : { ok: false, status: 500, json: async () => ({}) });
});
test.after(() => { Date.now = 원래.now; globalThis.setInterval = 원래.setInterval; globalThis.fetch = 원래.fetch; });
const 쉼 = () => new Promise((r) => setTimeout(r, 30));
const 때맞춤 = (글) => { 시각 = 때(글); for (const f of 박자) f(); };

const { 저장 } = await import('../web/view.js');
const { 해방칸 } = await import('../web/genesis.js');
const { 체크 } = await import('../lib/boss.js');
const 묶음 = await import('../web/sections.js');
const 셈 = await import('../lib/next.js');

// ── 가진 흔적을 적은 때 ──
const 고른 = { '스우': '하드', '데미안': '하드', '루시드': '하드', '윌': '하드' }; // 한 주 235 × 패스 3 = 705
const 해방화면 = () => 화면([해방칸({ 이름: '시험', s: 셈.상태(null), 때: 시각, 루트들: [카드], 다시() {} })]);
const 주 = () => Number(찾기(해방화면(), 'id', 'gn-result').textContent.match(/(\d+)주차/)[1]);
const 가진적기 = (v) => { const i = 찾기(해방화면(), 'id', 'gn-have'); i.value = v; i.on.change(); };
const 잡기 = (고름 = 고른) => { for (const [이, 난] of Object.entries(고름)) 저장.잡은쓰기('시험', 체크({ 키: `${난} ${이}`, 켬: true, 때: 시각, 누른때: Date.now(), 적힌: 저장.잡은('시험') }).적힌); };

test('해방: 가진 흔적을 적은 뒤에 체크한 보스는 더하고, 적기 전에 체크한 보스는 더하지 않는다', () => {
  창고.clear();
  저장.해방쓰기('시험', { 보스: 고른 });
  시각 = 때('2026-12-24T10:00:00'); // 2주차
  가진적기('705');
  assert.equal(주(), 10);
  시각 += 60000;
  잡기();
  assert.equal(주(), 10); // 이번 주 몫은 가진 705에 없다
  assert.equal(찾기(해방화면(), 'id', 'gn-already'), undefined);
  // 잡은 뒤의 값으로 다시 적으면 그 안에 들어 있다
  시각 += 60000;
  가진적기('1410');
  assert.equal(주(), 10);
  assert.match(찾기(해방화면(), 'id', 'gn-already').textContent, /하드|스우/);
});
test('해방: 적기 전에 셋, 적은 뒤에 하나를 잡았으면 뒤의 하나만 더한다', () => {
  창고.clear();
  저장.해방쓰기('시험', { 보스: 고른 });
  시각 = 때('2026-12-24T10:00:00');
  const { 윌, ...셋 } = 고른;
  잡기(셋); 시각 += 60000; 가진적기('480'); 시각 += 60000; 잡기({ 윌 });
  assert.doesNotMatch(찾기(해방화면(), 'id', 'gn-already').textContent, /윌/);
  assert.match(찾기(해방화면(), 'id', 'gn-already').textContent, /스우 · 데미안 · 루시드/);
});
test('해방: 때가 없는 옛 저장값은 예전처럼 센다(체크한 보스는 가진 흔적에 든 것으로 본다)', () => {
  창고.clear();
  시각 = 때('2026-12-24T10:00:00');
  const 옛체크 = Object.fromEntries(Object.entries(고른).map(([이, 난]) => [`${난} ${이}`, ['2026-12-24', true]]));
  저장.해방쓰기('시험', { 보스: 고른, 가진: '705' });
  저장.잡은쓰기('시험', 옛체크);
  assert.equal(주(), 11);
  저장.해방쓰기('시험', { 보스: 고른, 가진: '705', 가진때: 시각 }); // 체크만 옛것
  assert.equal(주(), 11);
  저장.해방쓰기('시험', { 보스: 고른, 가진: '705' }); // 가진만 옛것
  잡기();
  assert.equal(주(), 11);
});

test('해방: 적은 뒤에 체크해 더한 보스는 이름과 되돌리는 법을 말하고, 누르면 뺀 셈으로 돌아온다', () => {
  const 줄 = () => 찾기(해방화면(), 'id', 'gn-added')?.textContent;
  const 누르기 = (id) => { const c = 찾기(해방화면(), 'id', id); c.checked = true; c.on.change(); };
  const 처음 = (보스) => { 창고.clear(); 시각 = 때('2026-12-24T10:00:00'); 저장.해방쓰기('시험', { 보스 }); };
  const 뒤 = () => { 시각 += 60000; };
  const 끄기 = (키) => 저장.잡은쓰기('시험', 체크({ 키, 켬: false, 때: 시각, 적힌: 저장.잡은('시험') }).적힌);
  const 보기 = {
    '껐다 켬': () => { 잡기(); 뒤(); 가진적기('1410'); assert.equal(줄(), undefined); 뒤(); for (const [이, 난] of Object.entries(고른)) 끄기(`${난} ${이}`); 잡기(); },
    '먼저 적고 체크': () => { 가진적기('1410'); 뒤(); 잡기(); },
    '노멀을 하드로': () => { 잡기({ '스우': '노멀', '데미안': '노멀', '루시드': '노멀', '윌': '노멀' }); 뒤(); 가진적기('1410'); 뒤(); 잡기(); },
  };
  for (const [말, 하기] of Object.entries(보기)) {
    처음(고른); 하기();
    assert.equal(주(), 9, 말);
    assert.match(줄() ?? '', /스우 · 데미안 · 루시드 · 윌.*이미 가진 흔적에 들었으면 「이번 주 보스는 돌았어요」를 누르세요/, 말);
    누르기('gn-돈주');
    assert.deepEqual([주(), 줄()], [10, undefined], 말);
  }
  // 검은 마법사는 달마다라 누를 칸이 다르다
  처음({ ...고른, '검은 마법사': '하드' });
  가진적기('3210'); 뒤(); 잡기({ ...고른, '검은 마법사': '하드' });
  const 전 = 주();
  assert.match(줄(), /검은 마법사.*「이번 주 보스는 돌았어요」 · 「이번 달 검은 마법사는 잡았어요」를 누르세요/);
  누르기('gn-돈주');
  assert.match(줄(), /체크한 검은 마법사: .*들었으면 「이번 달 검은 마법사는 잡았어요」를 누르세요/);
  누르기('gn-돈달');
  assert.deepEqual([전, 주(), 줄()], [3, 5, undefined]);
});
test('해방: 주가 바뀌면 지난주에 적은 값이라고 말하고, 같은 수라도 다시 적으면 사라진다', () => {
  창고.clear();
  const 줄 = () => 찾기(해방화면(), 'id', 'gn-old')?.textContent;
  저장.해방쓰기('시험', { 보스: 고른, 가진: '705' });
  시각 = 때('2026-12-31T10:00:00');
  assert.equal(줄(), undefined); // 언제 적었는지 모르는 옛 저장값
  시각 = 때('2026-12-30T23:59:00'); 가진적기('705');
  assert.equal(줄(), undefined);
  시각 = 때('2026-12-31T00:00:30');
  assert.match(줄() ?? '', /가진 흔적은 지난주에 적은 값이에요/);
  const i = 찾기(해방화면(), 'id', 'gn-have');
  i.on.blur(); // 들렀다 나가기만 한 것은 적은 것이 아니다
  assert.match(줄(), /지난주/);
  적기(i, '70'); 적기(i, '705'); i.on.blur(); // 같은 수라 브라우저가 change를 내지 않는다
  assert.equal(줄(), undefined);
  assert.equal(저장.해방('시험').가진, '705');
  시각 = 때('2027-01-14T10:00:00');
  assert.match(줄(), /2주 전에 적은 값/);
});

test('해방: 더한 보스를 알리는 줄은 일부만 들었을 때 할 것도 말한다', () => {
  창고.clear(); 시각 = 때('2026-12-24T10:00:00');
  저장.해방쓰기('시험', { 보스: 고른 });
  가진적기('855'); 시각 += 60000; 잡기();
  assert.match(찾기(해방화면(), 'id', 'gn-added').textContent, /를 누르세요\. 일부만 들었으면 지금 흔적을 다시 적으세요\.$/);
});
test('해방: 가진 흔적을 적고 바로 누른 칸이 한 번에 먹고, 다시 그리기는 누름과 탭 이동이 끝난 뒤에 한다', async () => {
  for (const [말, v, 일] of [['같은 수', '1410', 'blur'], ['다른 수', '1500', 'change']]) for (const 마우스 of [true, false]) {
    창고.clear(); 시각 = 때('2026-12-24T10:00:00');
    저장.해방쓰기('시험', { 보스: 고른, 가진: '1410', 가진때: 시각 });
    시각 += 60000;
    let 그림 = 0;
    const 화 = 화면([해방칸({ 이름: '시험', s: 셈.상태(null), 때: 시각, 루트들: [카드], 다시() { 그림 += 1; } })]), 이름표 = `${말} ${마우스 ? '마우스' : '탭'}`;
    const i = 찾기(화, 'id', 'gn-have');
    적기(i, v);
    if (마우스) 문서일.pointerdown?.();
    i.on[일]();
    assert.deepEqual([저장.해방('시험').가진, 저장.해방('시험').가진때, 그림], [v, 시각, 0], 이름표); // 저장은 바로, 그리기는 나중
    if (마우스) {
      await 쉼();
      assert.equal(그림, 0, 이름표); // 누르고 있는 동안에는 단추를 바꾸지 않는다
      문서일.pointerup();
      const c = 찾기(화, 'id', 'gn-돈주'); c.checked = true; c.on.change(); // 옛 그림의 칸을 누른 것
      assert.deepEqual([저장.해방('시험').가진, 저장.해방('시험').돈주], [v, '2026-12-24'], 이름표); // 방금 적은 수를 옛 수로 덮지 않는다
    }
    await 쉼();
    assert.ok(그림 >= 1, 이름표);
  }
});

// ── 글과 눈금 ──
test('도전자 장비 5단계: 듄켈 · 265레벨 · 문장 1,750개를 다 말하고 단계표와 같다', async () => {
  const { 첫주, 도전자 } = await import('../lib/plan.js');
  const 다섯 = 도전자.단계.find((d) => d.단계 === 5);
  assert.deepEqual([다섯.레벨, 다섯.문장, 다섯.보스], [265, 1750, '듄켈(노멀) 1인 격파']);
  assert.match(JSON.stringify(첫주), /듄켈을 깨고 265레벨에 도전의 문장 1,750개가 있으면 도전자 장비가 5단계/);
});
test('성장 그림: 286레벨을 조금 넘어도 285 눈금이 남는다', () => {
  const 눈금 = (레벨, 경험치) => 화면(묶음.성장그림({ s: 셈.상태(null), 목표id: 'gm' }, [{ 일차: 50, 레벨, 경험치 }])).모두((x) => x.tag === 'text' && x.attrs.x === '4').map((x) => [Number(x.textContent), Number(x.attrs.y)]);
  for (const [lv, 경] of [[285, 0], [286, 0], [286, 50], [289, 99]]) {
    const a = 눈금(lv, 경);
    assert.deepEqual(a.map(([v]) => v), [260, 270, 280, 285], `${lv}.${경}`);
    a.slice(1).forEach(([, y], i) => assert.ok(a[i][1] - y >= 26, `${lv}.${경} 눈금이 겹친다`)); // 폰의 글자 높이
  }
  assert.deepEqual(눈금(290, 0).map(([v]) => v), [260, 270, 280, 290]);
});
test('그림표: 계산판 레벨 칸의 범위가 쪽과 같다', async () => {
  const { 쪽들 } = await import('../docs/ui-sheets/pages.mjs');
  const [, 작은, 큰] = 읽기('web/calc.html').match(/id="lv" type="number" min="(\d+)" max="(\d+)"/);
  assert.equal(쪽들.flatMap((x) => x.목록).find(([q]) => q === '#lv')[2], `${작은} ~ ${큰}`);
});

// ── 열어 둔 쪽 ──
const 캐릭터답 = (받은때) => ({ 이름, 챌린저스: true, 가짜: false, 레벨: 270, 경험치: 10, 직업: '히어로', 받은때: new Date(받은때).toISOString(), 길: [], 시즌: { 시작: '2026-12-17', 끝: '2027-03-17', 때: '중', 일차: 7 }, 언제: { 앎: false, 까닭: '날모자람' } });
const 이번주 = () => 곳('#sec-time .body').모두((x) => x.tag === 'li' && x.attrs.class === 'today').map((x) => x.textContent.match(/(\d+)주차/)[1]);

test('캐릭터 쪽: 늦게 온 통계가 쓰던 수를 지우지 않고, 칸을 나가면 저장되고 다시 그린다', async () => {
  창고.clear();
  시각 = 때('2026-12-23T23:59:00');
  await import('../web/character.js');
  await 쉼();
  기다린.캐릭터.shift()(캐릭터답(시각));
  await 쉼();
  const 칸 = 찾기(곳('#sec-goods .body'), 'id', 'g-메소'), 다른 = 곳('#sec-gear .body').kids[0];
  칸.value = '123'; // 아직 칸을 나가지 않아 저장되지 않은 수
  document.activeElement = 칸;
  기다린.통계.shift()({ 주: [] });
  await 쉼();
  assert.equal(찾기(곳('#sec-goods .body'), 'id', 'g-메소'), 칸);
  assert.equal(칸.value, '123');
  assert.notEqual(곳('#sec-gear .body').kids[0], 다른); // 다른 묶음은 늦게 온 값으로 다시 그렸다
  document.activeElement = null;
  칸.on.change();
  assert.equal(저장.재화(이름).메소, '123');
  assert.notEqual(찾기(곳('#sec-goods .body'), 'id', 'g-메소'), 칸);
});
test('캐릭터 쪽: 열어 둔 채 목요일 0시가 지나면 「몇 주차」도 넘어간다', () => {
  때맞춤('2026-12-23T23:59:30');
  assert.deepEqual(이번주(), ['1']);
  assert.match(곳('#sec-time .sum').textContent, /^1주차/);
  때맞춤('2026-12-24T00:00:30');
  assert.deepEqual(이번주(), ['2']);
  assert.match(곳('#sec-time .sum').textContent, /^2주차/);
  assert.match(곳('#todo').textContent, /이번 주\(2주차\)에 할 것/);
});
test('상태: 지금을 넘기지 않으면 받은 때로, 시즌 앞이면 시즌 첫날로 센다', () => {
  const r = 캐릭터답(때('2026-12-23T23:59:00'));
  assert.equal(셈.상태(r).지금, '2026-12-23T23:59');
  assert.equal(셈.상태(r, [], 때('2026-12-24T00:01:00')).지금, '2026-12-24T00:01');
  assert.equal(셈.상태({ ...r, 시즌: { ...r.시즌, 때: '전' } }, [], 때('2026-12-16T12:00:00')).지금, 셈.시즌첫때);
  assert.equal(셈.상태(null, [], 때('2027-01-20T12:00:00')).지금, 셈.시즌첫때); // 캐릭터 값이 없으면 1일차부터의 계획
});

// ── 계산판: 잇달아 부르기 ──
const 능력답 = (이, 레벨, STR) => ({ ...캐릭터답(시각), 이름: 이, 레벨, 능력치: { final_stat: [{ stat_name: 'STR', stat_value: STR }, { stat_name: 'DEX', stat_value: 200 }] } });
const 눈사람 = 능력답(이름, 268, 100), 등산가 = 능력답('TestClimber', 281, 999);
const 능력 = () => 곳('#stats').querySelectorAll('input');
const 부르기 = async (이) => { 곳('#name').value = 이; const 끝 = 곳('#load').on.submit({ preventDefault() {} }); await 쉼(); return { 끝, 옴: 기다린.캐릭터.shift() }; };
const 적기 = (칸, v) => { 칸.value = v; 칸.on.input?.(); };
const 보이는 = () => [곳('#say').textContent.split('의 ')[0], String(곳('#lv').value), String(능력()[0].value)];
const 계산판 = async () => {
  창고.clear(); document.activeElement = null;
  곳('#use').value = '보스';
  await import('../web/calc.js');
  곳('#lv').value = '270';
};
const 메소칸 = () => 찾기(곳('#goods'), 'id', 'g-메소');
// 먼저 부른 이의 재화를 보고 있는 데까지
const 눈사람보기 = async () => { await 계산판(); 저장.재화쓰기(이름, { 메소: '5' }); 저장.재화쓰기('TestClimber', { 메소: '900' }); const a = await 부르기(이름); a.옴(눈사람); await a.끝; assert.equal(메소칸().value, '5'); };

test('계산판: 뒤 부름이 오류로 끝나면, 앞 캐릭터의 값이 남아 있을 때만 누구의 값인지 말한다', async () => {
  await 계산판();
  const 오류 = async () => { const b = await 부르기('TestClimber'); b.옴({ 오류: '없음', 말: '그런 캐릭터가 없어요.' }, 404); await b.끝; return 곳('#say').textContent; };
  assert.equal(await 오류(), '그런 캐릭터가 없어요.'); // 아직 받은 것이 없다
  const a = await 부르기(이름); a.옴(눈사람); await a.끝;
  assert.equal(await 오류(), `그런 캐릭터가 없어요. 칸은 ${이름}의 값이에요.`);
  assert.equal(String(곳('#lv').value), '268');
  for (const i of [곳('#lv'), ...능력()]) 적기(i, '300'); // 다 고쳐 적었으면 남은 값이 없다
  assert.equal(await 오류(), '그런 캐릭터가 없어요.');
});
test('계산판: 잇달아 두 이름을 부르면 어느 답이 먼저 와도 말과 수가 마지막에 부른 캐릭터의 것이다', async () => {
  for (const 거꾸로 of [false, true]) {
    await 계산판();
    const a = await 부르기(이름), b = await 부르기('TestClimber');
    const 차례 = [() => a.옴(눈사람), () => b.옴(등산가)];
    for (const f of 거꾸로 ? 차례.reverse() : 차례) { f(); await 쉼(); }
    await Promise.all([a.끝, b.끝]);
    assert.deepEqual(보이는(), ['TestClimber', '281', '999'], `거꾸로 ${거꾸로}`);
  }
});
test('계산판: 답을 기다리는 동안 사람이 고친 칸은 덮지 않는다. 같은 수로 고쳐도 고친 것이다', async () => {
  await 계산판();
  const a = await 부르기(이름);
  적기(곳('#lv'), '270'); 적기(능력()[0], '55555'); // 레벨은 처음과 같은 수
  a.옴(눈사람); await a.끝;
  assert.deepEqual([능력()[0].value, String(능력()[1].value), 곳('#lv').value], ['55555', '200', '270']);
  const b = await 부르기('TestClimber'); // 다시 부르면 다시 채운다
  b.옴(등산가); await b.끝;
  assert.deepEqual(보이는(), ['TestClimber', '281', '999']);
});
test('계산판 재화: 고치던 수는 그때 보이던 캐릭터의 것으로 남고, 뒤 캐릭터의 수를 건드리지 않는다', async () => {
  await 눈사람보기();
  const b = await 부르기('TestClimber'), 칸 = 메소칸();
  document.activeElement = 칸; 적기(칸, '57');
  b.옴(등산가); await b.끝;
  assert.equal(메소칸(), 칸); // 쓰는 동안에는 칸을 바꾸지 않는다
  document.activeElement = null;
  칸.on.change();
  assert.deepEqual([저장.재화(이름).메소, 저장.재화('TestClimber').메소, 메소칸().value], ['57', '900', '900']);
});
test('계산판 재화: 57로 고쳤다가 5로 되돌리고 나가도 뒤 캐릭터의 900이 나온다', async () => {
  await 눈사람보기();
  const b = await 부르기('TestClimber'), 칸 = 메소칸();
  document.activeElement = 칸; 적기(칸, '57');
  b.옴(등산가); await b.끝;
  적기(칸, '5'); // 처음 수와 같아 브라우저가 change를 내지 않는다
  document.activeElement = null;
  칸.on.focusout?.();
  await 쉼(); // 누르던 것이 끝난 뒤에 그린다
  assert.deepEqual([저장.재화(이름).메소, 저장.재화('TestClimber').메소, 메소칸().value], ['5', '900', '900']);
});
