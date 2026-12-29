// 루트 카드: 칸의 꼴(data/routes/route.schema.json)과 그 길의 할 것 · 진도 · 비교를 본다. 넥슨은 부르지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 루트번호, 시각초, 근거, 루트할것, 루트진도, 루트비교, 루트겹침 } from '../lib/routes.js';
import { 상태 } from '../lib/next.js';
import { 표 } from '../lib/table.js';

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

test('겹침: 유튜버 둘 이상이 말한 것만, 많은 것부터 「몇 편 · 몇 명」', () => {
  // 카드 네 장을 사람이 읽고 센 값이다
  assert.deepEqual(루트겹침(카드들).map((x) => [x.말, x.편, x.명]), [
    ['HEXA', 3, 2], ['제네시스 패스 · 해방', 3, 2], ['루시드', 3, 2],
    ['하이퍼 스탯', 2, 2], ['어빌리티', 2, 2], ['5차 코어(V매트릭스)', 2, 2], ['컨티뉴어스 반지', 2, 2],
    ['스우', 2, 2], ['데미안', 2, 2], ['윌', 2, 2], ['더스크 · 듄켈', 2, 2], ['진 힐라', 2, 2],
  ]);
});

test('겹침: 한 사람이 영상 둘에서 말한 것은 싣지 않는다', () => {
  assert.ok([그마, 챌].every((c) => c.할것.some((x) => x.말.includes('아케인 심볼'))));
  assert.equal(루트겹침(카드들).some((x) => x.말 === '아케인 심볼'), false);
  assert.deepEqual(루트겹침([그마, 챌]), []);
});

test('겹침: 영상마다 맨 앞 줄 하나를 카드 글 · 때 · 시각 그대로 붙인다', () => {
  const 스우 = 루트겹침(카드들).find((x) => x.말 === '스우');
  assert.deepEqual(스우.줄.map((z) => [z.카드.id, z.때, z.말, z.시각]), [
    ['jimyeong-gm', '1일차', '노멀 스우 · 카오스 벨룸 (이지 루시드는 연습)', '1:52'],
    ['malgeum-genesis', '2주차', '노멀 스우 · 데미안, 이지 루시드 · 윌', '8:55'],
  ]);
  // 날짜가 없는 카드는 때를 지어내지 않는다
  assert.equal(루트겹침(카드들).find((x) => x.말 === '하이퍼 스탯').줄[1].때, null);
});

test('겹침: 다른 유튜버의 카드를 한 장 더하면 코드를 고치지 않아도 같이 센다', () => {
  const 새 = { ...그마, id: 'new', 유튜버: '다른 사람', 매일: [], 이벤트차례: [], 할것: [{ id: 'a', 말: '아케인 심볼 올리기', 시각: '0:10' }] };
  const 심볼 = 루트겹침([...카드들, 새]).find((x) => x.말 === '아케인 심볼');
  assert.deepEqual([심볼.편, 심볼.명], [3, 2]);
});

test('겹침: 「연습」이라고 한 보스는 건너뛰고 진짜 잡는 줄을 붙인다', () => {
  const 그마줄 = (말) => 루트겹침(카드들).find((x) => x.말 === 말).줄.find((z) => z.카드 === 그마);
  assert.deepEqual([그마줄('루시드').때, 그마줄('루시드').시각], ['3일차', '9:16']);
  assert.deepEqual([그마줄('데미안').때, 그마줄('데미안').말], ['7일차', '하드 데미안']);
});
