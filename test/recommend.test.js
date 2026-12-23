// 맞춤 추천: 하루 시간(분) · 메소(억) 두 칸으로 길 하나를 권하는 셈. 넥슨도 화면도 쓰지 않는다.
//   맛보기 여섯 줄은 구상 한 장(my-os 4_진행/메이플/오름길_맞춤추천_한장.md 4절, 2026-12-18)의 표와 글자까지 같아야 한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 루트번호 } from '../lib/routes.js';
import { 맞춤추천, 까닭, 적은수, 안내끝, 한계말, 차례말 } from '../lib/recommend.js';

const 카드들 = 루트번호.map((id) => JSON.parse(fs.readFileSync(new URL(`../data/routes/${id}.json`, import.meta.url), 'utf8')));
const [그마, 챌, 대장, 해방] = 카드들;

test('카드의 숫자: 견줄 수 있는 것은 지명 님 카드 둘뿐이고, 숫자가 있으면 영상의 그 자리(시각)가 있다', () => {
  assert.deepEqual(카드들.map((c) => [c.전제.하루시간.분, c.전제.메소.억]), [[60, 0], [120, 300], [null, null], [null, null]]);
  for (const c of 카드들) for (const [줄, 값] of [[c.전제.하루시간, c.전제.하루시간.분], [c.전제.메소, c.전제.메소.억]]) if (값 !== null) assert.match(줄.시각, /^\d{1,2}:\d\d$/, c.id);
  const r = 맞춤추천(카드들, {});
  assert.deepEqual(r.견줌.map((c) => c.id), ['jimyeong-gm', 'jimyeong-ch']);
  assert.deepEqual(r.같이볼.map((c) => c.id), ['daejang-hero', 'malgeum-genesis']);
});

test('맛보기 여섯 줄이 구상 한 장의 표와 같다', () => {
  const 표 = [
    [30, 0, '없음', '지명 · 그랜드마스터: 30분 모자람 / 지명 · 챌린저: 90분 · 300억 모자람'],
    [60, 0, '지명 · 그랜드마스터', '지명 · 챌린저: 60분 · 300억 모자람'],
    [120, 0, '지명 · 그랜드마스터', '지명 · 챌린저: 300억 모자람'],
    [120, 300, '지명 · 챌린저', '없음'],
    [180, null, '지명 · 그랜드마스터', '지명 · 챌린저: 메소 300억 필요(안 적음)'],
    [null, 500, '없음', '하루 시간을 적으면 골라 드려요'],
  ];
  for (const [분, 억, 권함, 다른] of 표) {
    const r = 맞춤추천(카드들, { 분, 억 });
    assert.equal(r.권함?.카드.이름 ?? '없음', 권함, `${분} · ${억}`);
    assert.equal(r.상태 === '안적음' ? '하루 시간을 적으면 골라 드려요' : r.모자람.map((x) => x.말).join(' / ') || '없음', 다른, `${분} · ${억}`);
  }
});

test('상태 셋: 하루 시간이 없으면 권하지 않고, 맞는 길이 없으면 없다고 하고 억지로 권하지 않는다', () => {
  assert.equal(맞춤추천(카드들, { 분: '', 억: '500' }).상태, '안적음');
  assert.equal(맞춤추천(카드들, { 분: '59', 억: '9999' }).상태, '없음');
  assert.equal(맞춤추천(카드들, { 분: '59', 억: '9999' }).권함, null);
  assert.equal(맞춤추천(카드들, { 분: '60', 억: '' }).상태, '권함');
  // 견줄 카드가 하나도 없으면 무엇을 적어도 권하지 않는다
  const 없 = 맞춤추천([대장, 해방], { 분: 600, 억: 9999 });
  assert.equal(없.상태, '없음');
  assert.match(한계말(없), /아직 없어서 권할 수 없어요/);
});

test('칸에 적힌 글: 빈칸 · 글자 · 음수는 안 적은 것, 0과 소수는 적은 것', () => {
  assert.deepEqual(['', '  ', null, undefined, 'abc', '-5', 'NaN', 'Infinity'].map(적은수), Array(8).fill(null));
  assert.deepEqual(['0', '90.5', 120, ' 300 '].map(적은수), [0, 90.5, 120, 300]);
  assert.equal(맞춤추천(카드들, { 분: '0', 억: '0' }).상태, '없음'); // 0분은 적은 것이라 「없음」
  assert.equal(맞춤추천(카드들, { 분: '-1', 억: '0' }).상태, '안적음');
  assert.equal(맞춤추천(카드들, { 분: '119.5', 억: '299.9' }).권함.카드.id, 'jimyeong-gm'); // 조금 모자라면 넘기지 않는다
});

test('권함은 맞는 것 중 하루 시간이 가장 큰 길, 같으면 메소가 큰 길. 나머지 맞는 길도 남는다', () => {
  const r = 맞춤추천(카드들, { 분: 600, 억: 5000 });
  assert.equal(r.권함.카드.id, 'jimyeong-ch');
  assert.deepEqual(r.다른맞음.map((x) => x.카드.id), ['jimyeong-gm']);
  assert.deepEqual(r.모자람, []);
  const 같은분 = { ...structuredClone(그마), id: 'x', 이름: '같은 시간 · 비싼 길', 전제: { ...그마.전제, 메소: { ...그마.전제.메소, 억: 50 } } };
  assert.equal(맞춤추천([그마, 같은분], { 분: 60, 억: 50 }).권함.카드.id, 'x');
  assert.equal(맞춤추천([그마, 같은분], { 분: 60, 억: 49 }).권함.카드.id, 'jimyeong-gm');
  // 모자란 길은 시간이 덜 모자란 것부터
  assert.deepEqual(맞춤추천(카드들, { 분: 10, 억: 0 }).모자람.map((x) => [x.카드.id, x.모분, x.모억]), [['jimyeong-gm', 50, 0], ['jimyeong-ch', 110, 300]]);
  assert.match(차례말, /오름길이 정한 것이라 근거가 없어요/);
});

test('까닭: 내 숫자와 영상 숫자를 나란히, 줄마다 영상의 그 자리. 드는 돈과 「시즌에 적어도 1,000억」이 같이 보인다', () => {
  const 줄 = 까닭(맞춤추천(카드들, { 분: 120, 억: 300 }));
  assert.deepEqual(줄.map((x) => x.말), [
    '하루 120분 ≥ 영상 120분 · 「2시간(4소재)」',
    '메소 300억 ≥ 영상 300억 · 「초기 300억, 시즌에 적어도 1,000억」',
    '드는 돈 · 패스 모두 · 웰컴 · 모멘텀 패스 2종 × 2, MVP 실버',
  ]);
  assert.deepEqual(줄.map((x) => x.출처.주소), ['https://youtu.be/4Oeew0rcJOU?t=240', 'https://youtu.be/4Oeew0rcJOU?t=69', 'https://youtu.be/4Oeew0rcJOU?t=89']);
  assert.ok(줄.every((x) => x.출처.확인 === false)); // 영상 말 · 확인 전
  assert.equal(줄[1].덧, '초기 300억만 견줌 · 시즌 1,000억은 견주지 않음');
  assert.equal(줄[2].덧, '이 돈은 견주지 않았어요');

  const 그 = 까닭(맞춤추천(카드들, { 분: 180, 억: '' }));
  assert.equal(그[0].말, '하루 180분 ≥ 영상 60분 · 「1시간(2소재) + 일일 퀘스트」');
  assert.equal(그[0].덧, '사냥 1시간만 셈 · 일일 퀘스트 시간은 영상에 없음');
  assert.equal(그[1].말, '메소 안 적음(0억으로 봄) ≥ 영상 0억 · 「추가 메소 0이 기준」');
  assert.deepEqual(까닭(맞춤추천(카드들, { 분: 1 })), []);
});

test('근거가 얇다는 말: 견줄 영상이 둘뿐이고 모두 한 사람 것', () => {
  assert.equal(한계말(맞춤추천(카드들, {})), '하루 시간과 메소를 둘 다 말한 영상은 지금 2편뿐이에요(지명 · 그랜드마스터, 지명 · 챌린저 · 모두 지명 님 영상). 그래서 답이 거의 늘 같을 수 있어요.');
  assert.doesNotMatch(한계말(맞춤추천([그마], {})), /모두/);
});

test('영상이 말한 마지막 날: 그랜드마스터 길은 7일차, 챌린저 길은 4주차(28일차)까지', () => {
  assert.equal(안내끝(그마), 7);
  assert.equal(안내끝(챌), 28);
  assert.equal(안내끝(대장), null);
});
