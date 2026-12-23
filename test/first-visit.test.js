// 처음 온 사람처럼 눌러 보다 찾은 흠: 시즌 길의 「오늘」 · 끝없이 도는 셈 · 음수 · 이름의 빈칸 · Green의 뜻 · 누르는 곳
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { 켜기, 화면, 찾기 } from './fake/dom.mjs';

const { 창고 } = 켜기();
const 묶음 = await import('../web/sections.js');
const { 저장 } = await import('../web/view.js');
const 셈 = await import('../lib/next.js');
const share = await import('../lib/share.js');

const 길 = (지금, 더 = {}) => 화면(묶음.일주일({ 이름: '', s: { ...셈.상태(null), 지금 }, 목표id: 'gm', 읽기만: true, 다시() {}, ...더 }));
const 오늘줄 = (e) => e.모두((x) => x.tag === 'li' && / today/.test(' ' + x.attrs.class)).map((x) => x.textContent.match(/(\d+)일차/)[1]);
const 오늘말 = (e) => e.모두((x) => x.attrs.class === 'from' && / · 오늘$/.test(x.textContent)).length;

test('시즌 길: 「오늘」은 진짜 오늘에만 붙는다(7일차면 7일차, 8일차부터는 없음)', () => {
  assert.deepEqual(오늘줄(길('2026-12-17T12:00')), ['1']);
  assert.deepEqual(오늘줄(길('2026-12-23T12:00')), ['7']);
  assert.equal(오늘말(길('2026-12-23T12:00')), 1);
  assert.deepEqual(오늘줄(길('2026-12-24T12:00')), []);
  assert.equal(오늘말(길('2026-12-24T12:00')), 0);
});
test('캐릭터 쪽: 값을 못 받아도 「오늘」은 지금 시각으로 센다', () => {
  assert.deepEqual(오늘줄(길(셈.시즌첫때, { 때: Date.parse('2026-12-20T03:00:00Z') })), ['4']);
});
test('시즌 길: 캐릭터가 없으면 1일차를 펼친 채로 둔다', () => {
  const 펼친 = 길('2026-12-23T12:00').모두((x) => x.tag === 'details' && x.attrs.class === 'day' && 'open' in x.attrs);
  assert.deepEqual(펼친.map((x) => x.textContent.match(/(\d+)일차/)[1]), ['1']);
});

test('하이퍼 셈: 터무니없는 레벨에도 바로 끝난다(300레벨에서 멈춘다)', () => {
  // 고치기 전에는 끝나지 않으므로 따로 켜서 5초 뒤에 끊는다
  const 글 = `const m = await import(${JSON.stringify(new URL('../lib/spec.js', import.meta.url).href)}); console.log([300, 270275, 1e20, Infinity, NaN, -5].map(m.하이퍼총).join());`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', 글], { encoding: 'utf8', timeout: 5000 });
  assert.equal(r.stdout.trim(), '1699,1699,1699,1699,0,0');
});

test('음수: 가진 재화와 환산은 안 적은 것으로 본다', () => {
  창고.clear();
  저장.재화쓰기('가', { 환산: '-5', 메소: '-1', 조각: '3', 에르다: '0' });
  assert.deepEqual(저장.재화('가'), { 조각: '3', 에르다: '0' });
  const c = { 이름: '가', s: 셈.상태(null), 목표id: 'gm', 읽기만: false, 다시() {} };
  assert.equal(찾기(화면(묶음.환산칸(c, null)), 'id', 'hw-left').textContent, '내 값을 적으면 컷까지 남은 것이 나와요.');
});
test('음수: 지금 가진 흔적도 안 적은 것으로 본다', () => {
  창고.clear();
  const 루트들 = [JSON.parse(fs.readFileSync(new URL('../data/routes/malgeum-genesis.json', import.meta.url), 'utf8'))];
  const c = { 이름: '가', s: 셈.상태(null), 목표id: 'gm', 읽기만: false, 다시() {}, 루트들 };
  const i = 찾기(화면(묶음.해방칸(c)), 'id', 'gn-have');
  i.value = '-5'; i.on.change();
  assert.equal(저장.해방('가').가진, '');
  저장.해방쓰기('가', { 가진: '-7' }); // 고치기 전에 남은 값
  assert.equal(찾기(화면(묶음.해방칸(c)), 'id', 'gn-have').value, '');
});

test('음수: 재화 칸에 적으면 빼고 셈했다고 한 줄 말하고, 고쳐 적으면 사라진다', () => {
  창고.clear();
  const 루트들 = [JSON.parse(fs.readFileSync(new URL('../data/routes/malgeum-genesis.json', import.meta.url), 'utf8'))];
  const c = { 이름: '나', s: 셈.상태(null), 목표id: 'gm', 읽기만: false, 다시() {}, 루트들 };
  for (const [칸, id] of [[() => 묶음.재화칸(c), 'g-메소'], [() => 묶음.환산칸(c, null), 'hw'], [() => 묶음.해방칸(c), 'gn-have']]) {
    const 적기 = (v) => { const i = 찾기(화면(칸()), 'id', id); i.value = v; i.on.change(); return 화면(칸()).textContent; };
    assert.match(적기('-5'), /0보다 작은 수는 빼고 셈했어요/, id);
    assert.doesNotMatch(적기('5'), /0보다 작은/, id);
  }
});

test('이름: 가운데가 떨어져 있으면 한 사람인지 둘인지에 맞춰 말한다', () => {
  // 게임의 이름은 한글 6자(영문 · 숫자 12자)까지라, 붙여서 그보다 길면 한 사람일 수 없다
  for (const 글 of ['가짜눈사람 시험용토끼', '가나, 다라', 'TestClimber Rabbit']) assert.equal(share.이름말(글), '한 번에 한 사람씩 적어 주세요.', 글);
  assert.equal(share.이름말('가짜 눈사람'), '이름에 빈칸이 있어요. 한 사람이면 붙여 적고, 둘이면 한 사람씩 적어 주세요.');
  for (const 글 of ['', '  ', '-1', ' ㄱㄴ ', '나쁜 이름!']) assert.equal(share.이름말(글), '이름은 한글 · 영문 · 숫자로 12자까지예요.');
});

test('Green: 뜻을 짧게 적고 뜻이 있는 공식 글로 잇는다', () => {
  const x = 셈.다음할것(셈.상태(null)).find((t) => t.id === '그린');
  assert.match(x.왜, /10개보다 적으면 저절로 Green/);
  assert.match(x.왜, /경험치도 드롭 아이템도 0/);
  assert.ok(x.출처.some((c) => /News\/Update\/808$/.test(c.주소) && c.확인));
});

test('쇼케이스 선물: 공식 글이 아니라 보도에서 온 것이라고 밝힌다', () => {
  const x = 셈.다음할것({ ...셈.상태(null), 레벨: 260, 지금: '2026-12-20T12:00' }).find((t) => t.id === '쇼케이스');
  assert.deepEqual(x.출처.map((c) => [c.주소, c.확인]), [['https://www.ggilbo.com/news/articleView.html?idxno=1199351', false]]);
  assert.match(x.왜, /보도로는 Yellow면 Green으로 지정한 뒤에 받아요/);
});

test('시즌 전날에는 1일차에 「오늘」을 붙이지 않는다', () => {
  assert.deepEqual(오늘줄(길(셈.시즌첫때, { 때: Date.parse('2026-12-16T12:00:00+09:00') })), []);
});

test('누르는 곳: 「빼기」 44px, 출처 링크는 위아래로 넓고 「?」보다 앞에 있다', () => {
  const css = fs.readFileSync(new URL('../web/style.css', import.meta.url), 'utf8');
  assert.match(css, /#who \.out \{[^}]*min-width: 2\.75rem/);
  assert.match(css, /\.src a[^{]*\{[^}]*padding-block/);
  assert.match(css, /\.뜻 a[^{]*\{[^}]*z-index: 1/);
});
