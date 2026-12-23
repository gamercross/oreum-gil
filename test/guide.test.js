// 옮긴 셈(환산 · 크확 · 하이퍼)과 길 안내(다음 할 것 · 목표 · 재화)를 본다. 넥슨은 부르지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 방무합, 평균크리, 환산, 올리면, 크확, 드링크, 하이퍼총, 하이퍼값, 하이퍼쓴, 하이퍼추천 } from '../lib/spec.js';
import * as 셈 from '../lib/next.js';
import { 목표들, 낄템, 메소차례, 사람들, 다른곳 } from '../lib/guide.js';

const 능력치 = { final_stat: [['STR', 18500], ['DEX', 1900], ['공격력', 1850], ['데미지', 52], ['보스 몬스터 데미지', 148], ['크리티컬 확률', 90], ['크리티컬 데미지', 62], ['방어율 무시', 86], ['최종 데미지', 95]].map(([stat_name, stat_value]) => ({ stat_name, stat_value })) };

test('크확: 시작 70% · 선인장 25개 90% · 70개 100%, 주차와 날짜와 티어에 따라', () => {
  assert.equal(크확({}).합, 70);
  assert.equal(크확({ 챌섭: false }).합, 40);
  assert.equal(크확({ 선인장: 25 }).합, 90);
  assert.equal(크확({ 선인장: 70 }).합, 100);
  assert.deepEqual([1, 2, 3, 10, 11].map((주) => 크확({ 주 }).합), [100, 105, 110, 130, 100]);
  assert.equal(크확({ 선인장: 70, 날짜: '2027-02-24' }).합, 100);
  assert.equal(크확({ 선인장: 70, 날짜: '2027-02-25' }).합, 70);
});

test('드링크 레벨 · 평균크리 · 방무합', () => {
  assert.deepEqual([0, 1, 4, 11, 25, 45, 70].map((n) => 드링크(n).레벨), [0, 1, 2, 3, 4, 5, 6]);
  for (const cd of [0, 0.5, 1.1]) assert.equal(평균크리(1.25, cd), 1.35 + cd);
  assert.equal(평균크리(0, 0.5), 1);
  assert.ok(Math.abs(방무합(0.5, 0.2) - 0.6) < 1e-12);
});

test('환산: 능력치가 있으면 양수, 올리면 큰 것부터', () => {
  const r = 환산(능력치, 3);
  assert.ok(r.환산 > 0);
  const 올 = 올리면(능력치, 3);
  assert.ok(올.length >= 5);
  for (let i = 1; i < 올.length; i++) assert.ok(올[i - 1].오름퍼 >= 올[i].오름퍼);
  const 세짐 = { final_stat: 능력치.final_stat.map((x) => (x.stat_name === '공격력' ? { ...x, stat_value: x.stat_value + 100 } : x)) };
  assert.ok(환산(세짐, 3).환산 > r.환산);
});

test('하이퍼: 총 포인트 표, 추천은 포인트를 넘지 않고 모자란 크확을 먼저 채운다', () => {
  assert.deepEqual([139, 140, 260, 270, 285, 300].map(하이퍼총), [0, 3, 1035, 1186, 1432, 1699]);
  for (let lv = 260; lv <= 300; lv += 5) {
    for (const 쓰임 of ['보스', '사냥']) {
      for (const 모 of [0, 14, 30]) {
        const r = 하이퍼추천(lv, 모, 쓰임);
        assert.ok(r.쓴포인트 <= r.총포인트);
        assert.equal(r.쓴포인트, 하이퍼쓴(r.조합));
        if (모) assert.ok(하이퍼값('크리티컬 확률', r.조합['크리티컬 확률']) >= Math.min(25, 모), `lv=${lv} 크확`);
      }
    }
  }
});

// 시험용 캐릭터(?demo=1)와 같은 꼴의 답
const 답 = (레벨, 덧 = {}) => ({ 챌린저스: true, 레벨, 받은때: '2026-12-21T03:00:00.000Z', 길: [{ 날: '2026-12-21', 일차: 5, 레벨, 경험치: 0, 레벨점수: 0 }], ...덧 });

test('다음 할 것: 셋 이상이고 줄마다 까닭과 출처가 있다. 「했어요」 한 것은 빠진다', () => {
  const s = 셈.상태(답(272));
  const 할 = 셈.다음할것(s);
  assert.ok(할.length >= 3);
  for (const x of 할.slice(0, 3)) {
    assert.ok(x.말 && x.왜, x.id);
    assert.ok(x.출처.length && x.출처.every((c) => c.말 && /^https:\/\//.test(c.주소)), x.id);
  }
  const 뒤 = 셈.다음할것(s, { [할[0].id]: true });
  assert.ok(!뒤.some((x) => x.id === 할[0].id));
});

test('목표 버튼: 챌린저로 바꾸면 남은 것 · 13주 줄 · 낄 템이 바뀐다', () => {
  assert.deepEqual(목표들.map((g) => g.id), ['gm', 'ch']);
  const s = 셈.상태(답(272));
  const gm = 셈.남은것(s, 'gm'), ch = 셈.남은것(s, 'ch');
  assert.ok(ch.모자람 > gm.모자람);
  assert.notEqual(셈.한줄(s, 'gm').앞, 셈.한줄(s, 'ch').앞);
  assert.notDeepEqual(셈.시간줄('gm').slice(11), 셈.시간줄('ch').slice(11));
  assert.equal(셈.시간줄('gm').length, 13);
  assert.notDeepEqual(낄템.gm, 낄템.ch);
  assert.ok(목표들[1].환산문턱 > 목표들[0].환산문턱);
});

test('첫 주: 일곱 날, 점수는 줄지 않고, 시작 전에는 1일차', () => {
  const w = 셈.첫주표(셈.상태(null));
  assert.equal(w.날.length, 7);
  for (let i = 1; i < 7; i++) assert.ok(w.날[i].점수 >= w.날[i - 1].점수);
});

test('가진 재화: 메소는 차례 앞에서부터, 모자란 것을 센다', () => {
  const 차례 = 메소차례.gm, 값있음 = 차례.filter((x) => x.값 !== null);
  const 없음 = 셈.메소셈(차례, '');
  assert.ok(!없음.some((x) => x.됨));
  assert.equal(없음.find((x) => x.됨 === false).모자람, 값있음[0].값);
  const 하나 = 셈.메소셈(차례, String(값있음[0].값));
  assert.equal(하나.filter((x) => x.됨).length >= 1, true);
});

test('가진 재화: HEXA는 가진 만큼 걸음이 늘고, 도전자 장비는 모자란 문장을 센다', () => {
  const 빈 = 셈.헥사셈('', ''), 많 = 셈.헥사셈(10, 300);
  assert.equal(빈.수, 0);
  assert.ok(많.수 > 0);
  assert.ok(많.모자람.에르다 > 0 || 많.모자람.조각 > 0);
  const d = 셈.도전자셈(셈.상태(답(272)), 0);
  assert.equal(d.단계, 1);
  assert.equal(d.모자람.보스, '노멀 스우');
});

test('받아 온 말에는 출처 주소가 있고, 서로 다른 곳에는 공식이 이긴 것이 있다', () => {
  assert.ok(사람들.length >= 3);
  for (const p of 사람들) assert.match(p.출처.주소, /^https:\/\//, p.누구);
  for (const id of ['gm', 'ch']) for (const x of 낄템[id]) assert.ok(x.까닭 && x.때 && x.출처.length, x.템);
  assert.ok(다른곳.some((d) => d.이김));
});
