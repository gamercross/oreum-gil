// 루트 카드: 칸의 꼴(data/routes/route.schema.json)과 그 길의 할 것 · 진도 · 비교를 본다. 넥슨은 부르지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 루트번호, 시각초, 근거, 루트할것, 루트진도, 루트비교, 할일들, 최소유튜버, 표시있나, 언제말, 길이름, 같이할일, 드문길 } from '../lib/routes.js';
import { 상태 } from '../lib/next.js';
import { 표 } from '../lib/table.js';
import { 낱말, 낱말찾기 } from '../lib/words.js';

const 곳 = new URL('../data/routes/', import.meta.url);
const 읽기 = (f) => JSON.parse(fs.readFileSync(new URL(f, 곳), 'utf8'));
const 스키마 = 읽기('route.schema.json');
const 카드들 = 루트번호.map((id) => 읽기(id + '.json'));
const [그마, 챌, 대장, 해방] = 카드들;

// 이 스키마가 쓰는 낱말만 아는 작은 검사기(바깥 패키지를 쓰지 않는다)
function 검사(v, s, 길 = '$') {
  if (s.$ref) return 검사(v, 스키마.$defs[s.$ref.split('/').at(-1)], 길);
  const 탈 = [], 꼴 = v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;
  if (s.enum && !s.enum.includes(v)) 탈.push(`${길}: 고를 수 없는 값 ${v}`);
  if (s.type && ![s.type].flat().includes(꼴)) return [`${길}: ${꼴}`];
  if (꼴 === 'string') {
    if (s.pattern && !new RegExp(s.pattern, 'u').test(v)) 탈.push(`${길}: 꼴 ${v}`);
    if (s.maxLength && [...v].length > s.maxLength) 탈.push(`${길}: 너무 길다`);
  }
  if (꼴 === 'integer' && (v < (s.minimum ?? -Infinity) || v > (s.maximum ?? Infinity))) 탈.push(`${길}: 범위 ${v}`);
  if (꼴 === 'array') {
    if (v.length < (s.minItems ?? 0) || v.length > (s.maxItems ?? Infinity)) 탈.push(`${길}: 개수 ${v.length}`);
    if (s.items) v.forEach((x, i) => 탈.push(...검사(x, s.items, `${길}[${i}]`)));
  }
  if (꼴 === 'object') {
    for (const k of s.required ?? []) if (!Object.hasOwn(v, k)) 탈.push(`${길}.${k}: 없음`);
    for (const [k, x] of Object.entries(v)) {
      if (s.properties?.[k]) 탈.push(...검사(x, s.properties[k], `${길}.${k}`));
      else if (s.additionalProperties === false) 탈.push(`${길}.${k}: 모르는 칸`);
    }
  }
  return 탈;
}

test('카드 파일은 네 장이고 모두 스키마에 맞는다', () => {
  assert.deepEqual(fs.readdirSync(곳).filter((f) => !f.endsWith('.schema.json')).sort(), 루트번호.map((id) => id + '.json').sort());
  for (const c of 카드들) assert.deepEqual(검사(c, 스키마), [], c.id);
});

test('스키마는 빠진 칸 · 모르는 칸 · 근거 시각 없는 줄 · 긴 글을 거른다', () => {
  const 나쁜 = structuredClone(그마);
  delete 나쁜.올린날;
  나쁜.자막 = '통째로';
  delete 나쁜.할것[0].시각;
  나쁜.할것[1].말 = '가'.repeat(61);
  나쁜.이벤트차례[0].시각 = '1:99';
  assert.equal(검사(나쁜, 스키마).length, 5);
});

test('카드: id가 파일 이름과 같고, 할 것 번호가 겹치지 않고, 보스 이름이 점수표에 있다', () => {
  const 보스 = new Set(표.점수표.보스.map((b) => b.난이도 + ' ' + b.이름));
  카드들.forEach((c, i) => {
    assert.equal(c.id, 루트번호[i]);
    assert.equal(new Set(c.할것.map((x) => x.id)).size, c.할것.length, c.id);
    for (const x of c.할것) for (const [이름, 난이도] of x.보스 ?? []) assert.ok(보스.has(난이도 + ' ' + 이름), `${c.id} ${난이도} ${이름}`);
  });
});

test('근거 시각은 영상의 그 자리 주소가 된다', () => {
  assert.equal(시각초('16:41'), 1001);
  assert.deepEqual(근거(그마, '1:52'), { 말: '영상 1:52', 주소: 'https://youtu.be/Ue2HinHvG_w?t=112' });
});

const s = (레벨, 날 = '2026-12-21', 깬 = []) => 상태({ 챌린저스: true, 레벨, 경험치: 0, 받은때: 날 + 'T03:00:00.000Z', 시즌: { 때: '중' } }, 깬);

test('할 것: 그 길 차례대로. 눌렀거나 레벨 · 격파로 알 수 있는 것은 빠진다', () => {
  const 모두 = 루트할것(그마, s(200));
  assert.equal(모두.length, 그마.할것.length);
  assert.equal(모두[0].말, 그마.할것[0].말);
  assert.equal(모두[0].왜, '1일차');
  assert.ok(모두.every((x) => x.출처[0].주소.startsWith(그마.주소 + '?t=')));

  const 뒤 = 루트할것(그마, s(272, '2026-12-21', [{ 이름: '스우', 난이도: '노멀' }]), { '루트 jimyeong-gm hyper': true });
  const 번호 = 뒤.map((x) => x.id.split(' ').at(-1));
  for (const id of ['260', '270', 'hyper']) assert.ok(!번호.includes(id), id);
  assert.ok(번호.includes('274'));
  const 첫보스 = 뒤.find((x) => x.id.endsWith(' boss1'));
  assert.equal(첫보스.말, 그마.할것.find((x) => x.id === 'boss1').말);
  assert.deepEqual(첫보스.보스, [{ 이름: '벨룸', 난이도: '카오스' }]);
  assert.match(첫보스.왜, /1일차 · 처음 깨면 250점/);
});

test('진도: 영상이 말한 날의 레벨하고 견줘 앞섬 · 뒤짐을 한 줄로', () => {
  assert.equal(루트진도(그마, s(272)).줄, '5일차 270레벨보다 2레벨 앞서요 · 할 것 26개 가운데 2개 함');
  assert.match(루트진도(그마, s(268)).줄, /2레벨 뒤져요/);
  assert.match(루트진도(그마, s(270)).줄, /딱 맞아요/);
  assert.match(루트진도(챌, s(272)).줄, /아직 견줄 레벨이 없어요 \(첫 기준은 7일차 276레벨\)/);
  assert.match(루트진도(대장, s(272)).줄, /레벨 차례가 없어요/);
  assert.match(루트진도(그마, 상태(null)).줄, /캐릭터 값을 받으면/);
});

test('비교: 줄마다 같은지 다른지', () => {
  const 줄 = 루트비교(카드들);
  assert.ok(줄.length >= 6 && 줄.every((r) => r.값.length === 4));
  assert.equal(줄.find((r) => r.항목 === '목표 티어').값[3], '제네시스 해방');
  assert.equal(줄.find((r) => r.항목 === '하루 시간').같음, false);
  assert.equal(루트비교([그마, 그마]).every((r) => r.같음), true);
});

test('해방 카드: 목표 값 · 경고 둘 · 주차별 누적표(영상 최소컷 13주차 6,582)', () => {
  assert.equal(해방.목표.티어, '제네시스 해방');
  assert.equal(해방.경고.length, 2);
  assert.match(해방.경고[0].말, /6,582.*6,500/);
  assert.match(해방.경고[1].말, /테스트월드 211.*본 서버 확인 전.*공식이 이김/);
  assert.deepEqual(해방.흔적표.map((x) => x.주), Array.from({ length: 13 }, (_, i) => i + 1));
  assert.ok(해방.흔적표.every((x, i, a) => !i || x.누적 >= a[i - 1].누적));
  assert.equal(해방.흔적표.at(-1).누적, 6582);
  assert.equal(루트진도(해방, s(272)).줄, `어둠의 흔적으로 해방하는 길이에요 · 할 것 ${해방.할것.length}개 가운데 0개 함`);
});

// ── 뭘 하면 되나: 카드의 「표시」 ──
// 표시가 틀린 곳. 스키마(꼴)는 위에서 따로 본다. 여기서는 열쇠 · 근거 줄 · 시각 · 때 · 보스 · 「연습 / 하지 말라」를 카드와 맞대 본다
function 표시탈(카드) {
  const 탈 = [], 본 = new Set(), 줄들 = [...카드.할것, ...카드.이벤트차례, ...카드.매일];
  for (const m of 카드.표시?.줄 ?? []) {
    const 곳 = `${카드.id} ${m.할일}`;
    if (!Object.hasOwn(할일들, m.할일)) { 탈.push(`${곳}: 없는 열쇠`); continue; }
    if (본.has(m.할일)) 탈.push(`${곳}: 두 번 적음`);
    본.add(m.할일);
    const 줄 = 줄들.find((x) => x.말 === m.근거);
    if (!줄) { 탈.push(`${곳}: 카드에 없는 근거 줄`); continue; }
    if (줄.시각 !== m.시각) 탈.push(`${곳}: 시각이 다름`);
    const { 까지, ...때 } = m.언제 ?? {};
    if (JSON.stringify(때) !== JSON.stringify(줄.때 ?? {})) 탈.push(`${곳}: 때가 다름`);
    if (까지 && !줄.말.includes(`${때.주차} ~ ${까지}주차`)) 탈.push(`${곳}: 끝 주차가 줄에 없음`);
    // 괄호 속 「○○는 연습」은 그 보스만의 말이라 떼고, 남은 글이 연습 · 하지 말라면 잘못 적은 것
    if (/연습|않기|말기|말라|마세요|금지/.test(줄.말.replace(/\([^)]*\)/g, ''))) 탈.push(`${곳}: 연습이나 하지 말라는 줄`);
    // 카드 줄에 잡는 보스가 따로 적혀 있으면 그 안에 있어야 한다(「루시드는 연습」 줄에 루시드 잡기를 적은 것이 여기서 걸린다)
    if (줄.보스) for (const [이름, 난이도] of 할일들[m.할일][1] ?? []) if (!줄.보스.some(([a, b]) => a === 이름 && b === 난이도)) 탈.push(`${곳}: 그 줄에서 잡는 보스가 아님 ${이름}`);
  }
  return 탈;
}
const 카드꼴 = (id, 유튜버, 할것, 표시) => ({ ...그마, id, 유튜버, 할것, 매일: [], 이벤트차례: [], 표시: 표시 && { 확인: '초안, 사람 확인 전', 줄: 표시 } });
const 표시줄 = (할일, 언제 = null, 근거 = 'ㄱ', 시각 = '0:10') => ({ 할일, 언제, 근거, 시각 });

test('표시: 카드 네 장의 표시가 카드 글과 맞다', () => {
  for (const c of 카드들) {
    assert.ok(표시있나(c), c.id);
    assert.deepEqual(표시탈(c), [], c.id);
  }
});

test('표시: 틀린 표시는 하나하나 잡힌다', () => {
  const 바꿈 = (할일, 덮) => { const c = structuredClone(그마); Object.assign(c.표시.줄.find((m) => m.할일 === 할일), 덮); return 표시탈(c).join(); };
  assert.match(바꿈('hexa', { 할일: 'no-such' }), /없는 열쇠/);
  assert.match(바꿈('hexa', { 할일: 'hyper' }), /두 번 적음/);
  assert.match(바꿈('hexa', { 근거: 'HEXA 꼭 올리기' }), /카드에 없는 근거 줄/);
  assert.match(바꿈('hexa', { 시각: '0:01' }), /시각이 다름/);
  assert.match(바꿈('hexa', { 언제: { 일차: 1 } }), /때가 다름/);
  assert.match(바꿈('genesis-pass', { 언제: { 일차: 1 } }), /때가 다름/); // 안 적힌 때를 채워 넣은 것
  assert.match(바꿈('hexa', { 언제: { 일차: 7, 까지: 9 } }), /끝 주차가 줄에 없음/);
  const 나쁜 = structuredClone(그마);
  나쁜.표시.줄[0].덤 = 1; delete 나쁜.표시.줄[1].언제; 나쁜.표시.확인 = '아마 맞음';
  assert.equal(검사(나쁜, 스키마).length, 3);
});

test('표시: 연습이라는 줄이나 하지 말라는 줄에 적으면 잡힌다', () => {
  const 첫 = 그마.할것.find((x) => x.id === 'boss1'), c = structuredClone(그마);
  Object.assign(c.표시.줄.find((m) => m.할일 === 'lucid-normal'), { 근거: 첫.말, 시각: 첫.시각, 언제: 첫.때 });
  assert.match(표시탈(c).join(), /잡는 보스가 아님 루시드/);
  for (const 말 of ['HEXA는 연습 모드로만 보기', 'HEXA는 아직 올리지 않기', 'HEXA 올리지 말기'])
    assert.match(표시탈(카드꼴('x', '가', [{ id: 'a', 말, 시각: '0:10' }], [표시줄('hexa', null, 말)])).join(), /연습이나 하지 말라는 줄/, 말);
});

test('셈: 카드 글에 낱말이 있어도 표시가 없으면 세지 않는다', () => {
  const 글 = [{ id: 'a', 말: 'HEXA 올리기', 시각: '0:10' }, { id: 'b', 말: 'HEXA 쓰지 말기', 시각: '0:20' }, { id: 'c', 말: '이지 루시드는 연습', 시각: '0:30' }];
  const 가 = 카드꼴('a', '가', 글, [표시줄('hexa', null, 'HEXA 올리기')]);
  const 나 = 카드꼴('b', '나', 글, [표시줄('hyper')]);
  assert.deepEqual(같이할일([가, 나], 2), []);
  assert.deepEqual(같이할일([가, { ...나, 표시: 가.표시 }], 2).map((x) => [x.열쇠, x.편, x.명]), [['hexa', 2, 2]]);
  // 진짜 카드: 연습이라고 한 날(1일차)이 아니라 잡는 날(3일차)이 근거다
  const 루시드 = 같이할일(카드들, 2).find((x) => x.열쇠 === 'lucid-normal');
  assert.deepEqual(루시드.줄.map((z) => [z.카드.id, z.언제, z.시각]), [['jimyeong-gm', '3일차', '9:16'], ['malgeum-genesis', '4주차', '11:01']]);
});

test('셈: 한 사람이 영상 둘에서 말한 것은 한 명으로 센다', () => {
  assert.ok([그마, 챌].every((c) => c.표시.줄.some((m) => m.할일 === 'arcane')));
  assert.equal(같이할일(카드들, 2).some((x) => x.열쇠 === 'arcane'), false);
  assert.deepEqual(같이할일([그마, 챌], 2), []);
  assert.equal(같이할일([그마, 챌], 1).find((x) => x.열쇠 === 'arcane').편, 2);
});

test('셈: 표시 없는 카드가 섞여도 깨지지 않고 세지 않는다', () => {
  const 없는 = structuredClone(해방); delete 없는.표시;
  const 빈 = { ...structuredClone(대장), 표시: { 확인: '초안, 사람 확인 전', 줄: [] } };
  assert.deepEqual(검사(없는, 스키마), []);
  assert.deepEqual([없는, 빈].map(표시있나), [false, false]);
  assert.deepEqual(같이할일([그마, 챌, 빈, 없는], 2), []);
  assert.deepEqual(같이할일([그마, 챌, 대장, 없는], 2).map((x) => x.열쇠).sort(), ['ability', 'hexa', 'hyper', 'ring-continuous', 'vcore']);
});

test('셈: 이른 때부터 놓고, 때를 모르는 것은 맨 뒤', () => {
  const 둘 = (표시) => [카드꼴('a', '가', [], 표시), 카드꼴('b', '나', [], 표시)];
  const 순 = 같이할일(둘([표시줄('hyper'), 표시줄('ring-continuous', { 일차: 1 }), 표시줄('hexa', { 주차: 2 }), 표시줄('vcore', { 일차: 7 }), 표시줄('ability', { 주차: 1 })]), 2);
  assert.deepEqual(순.map((x) => x.열쇠), ['ring-continuous', 'ability', 'vcore', 'hexa', 'hyper']);
  const 날들 = 같이할일(카드들, 2).map((x) => x.날);
  assert.deepEqual(날들, 날들.toSorted((a, b) => a - b));
});

test('때 한 마디: 모르면 모른다고, 다르면 어느 길의 때인지 하나씩 붙인다', () => {
  const z = (카드, 언제, 날) => ({ 카드, 언제, 날 });
  assert.equal(언제말([z(그마, null, Infinity), z(대장, null, Infinity)]), '때는 안 나와요');
  assert.equal(언제말([z(대장, null, Infinity), z(그마, '7일차', 7)]), '7일차');
  assert.equal(언제말([z(그마, '2일차', 2), z(챌, '2일차', 2)]), '2일차');
  assert.equal(언제말([z(해방, '13주차', 85.5), z(챌, '2 ~ 3주차', 8.5)]), '챌린저 길은 2 ~ 3주차 · 제네시스 해방 길은 13주차');
  assert.equal(언제말([z(그마, '1일차', 1), z({ ...그마 }, '3일차', 3), z(대장, '2주차', 8.5)]), '그랜드마스터 길은 1일차 또는 3일차 · 「대장메린이 · 히어로 세팅」 길은 2주차');
});

test('때가 하나뿐인 줄은 근거에 어느 길의 때인지 있고, 때가 다른 줄은 첫 줄에 길 이름이 둘 이상 있다', () => {
  for (const x of 같이할일(카드들, 2)) {
    const 길들 = new Set(x.줄.filter((z) => z.언제).map((z) => 길이름(z.카드)));
    const 다름 = new Set(x.줄.filter((z) => z.언제).map((z) => z.언제)).size > 1;
    assert.ok(길들.size, x.열쇠);
    for (const 길 of 길들) assert.ok((다름 ? x.언제 : x.때근거).includes(길), `${x.열쇠} ${길}`);
    assert.equal(x.때근거 === '', 다름, x.열쇠);
  }
  assert.equal(같이할일(카드들, 2).find((x) => x.열쇠 === 'genesis-pass').때근거, '때는 제네시스 해방 길 영상에만 나와요');
});

test('한 영상만 한 말이 첫 줄에 있으면 누구의 말인지 근거에 나오고, 그 카드의 근거 줄에 정말 있다', () => {
  const 어빌 = 같이할일(카드들, 2).find((x) => x.열쇠 === 'ability');
  assert.equal(어빌.혼자말, '「사냥용 · 보스용」은 메이플 대장메린이 영상의 말이에요');
  const 줄 = 어빌.줄.find((z) => z.카드 === 대장).근거;
  for (const 말 of ['사냥용', '보스용']) assert.ok(줄.includes(말) && 어빌.말.includes(말), 말);
  assert.doesNotMatch(할일들.hyper[0], /사냥|보스/); // 지명 님만 한 말이라 첫 줄에 두지 않는다
});

test('드문 길: 때가 한 줄뿐이거나 없는 길만 알리고, 늘어나면 저절로 사라진다', () => {
  assert.deepEqual(드문길(카드들, 같이할일(카드들, 2)), ['챌린저 길의 때는 아직 「제네시스 무기 해방 끝내기」 한 줄에만 나와요.']);
  assert.deepEqual(드문길([챌], []), ['챌린저 길의 때는 아직 없어요.']);
  const 늘린 = structuredClone(챌);
  늘린.표시.줄.push({ 할일: 'hexa', 언제: { 주차: 1 }, 근거: 'ㄱ', 시각: '0:10' });
  const 새 = [그마, 늘린, 대장, 해방];
  assert.deepEqual(드문길(새, 같이할일(새, 2)), []);
});

test('제네시스 패스 값은 카드에 적힌 값이다', () => {
  const 값 = 할일들['genesis-pass'][0].match(/[\d,]+ 넥슨캐시/)[0];
  assert.ok(해방.전제.돈.말.includes(값));
});

test('낱말 풀이: 5차 코어는 HEXA 풀이로 열리지 않고, 다른 「코어」는 그대로 HEXA 풀이다', () => {
  const 풀이 = (글) => 낱말찾기(글).map(({ w }) => w.말);
  for (const 글 of ['5차 코어 강화', 'V매트릭스 강화 차례 맞추기', 할일들.vcore[0]]) assert.deepEqual(풀이(글), ['5차 코어'], 글);
  for (const 글 of ['코어', '마스터리 코어부터', '강화 · 공용 코어는 1레벨만', '강화 코어']) assert.deepEqual(풀이(글), ['코어'], 글);
  assert.deepEqual(풀이('5차 코어와 마스터리 코어'), ['5차 코어', '코어']);
  assert.match(낱말.find((w) => w.말 === '코어').뜻, /HEXA에서 키우는 칸/);
  const 다섯 = 낱말.find((w) => w.말 === '5차 코어');
  assert.doesNotMatch(다섯.뜻, /HEXA/);
  assert.match(다섯.근거.주소, /^https:\/\/maplestory\.nexon\.com\/Guide\/.*\/404$/);
});

test('할 일 이름: 게임 이름만 두지 않고 하는 말로 끝나고, 보스 이름은 점수표에 있다', () => {
  const 보스 = new Set(표.점수표.보스.map((b) => b.난이도 + ' ' + b.이름));
  for (const [열쇠, [말, 보스들 = []]] of Object.entries(할일들)) {
    assert.match(말, /기$/, 열쇠);
    assert.ok(/\(.+\)/.test(말) || 보스들.length, `${열쇠}: 풀이가 없다`);
    for (const [이름, 난이도] of 보스들) { assert.ok(보스.has(난이도 + ' ' + 이름), 열쇠); assert.ok(말.includes(이름) && 말.includes(난이도), 열쇠); }
  }
});

test('몇 명부터(임시): 숫자 하나가 셈의 기본값이다', () => {
  assert.deepEqual(같이할일(카드들), 같이할일(카드들, 최소유튜버));
  assert.ok(같이할일(카드들).every((x) => x.명 >= 최소유튜버));
});
