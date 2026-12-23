// 계산판에 이상한 값을 넣었을 때: 레벨은 260 ~ 350만 셈하고, 음수 능력치는 빼고 셈한다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 켜기 } from './fake/dom.mjs';

const { 곳 } = 켜기({ pathname: '/calc' });
곳('#lv').value = '270'; 곳('#use').value = '보스';
await import('../web/calc.js');
const 레벨 = (v) => { 곳('#lv').value = v; 곳('#lv').on.change(); return 곳('#hyper').textContent; };

test('레벨 칸: 260 ~ 350이면 셈하고, 아니면 셈하지 않고 까닭을 말한다', () => {
  assert.match(레벨('270'), /270레벨 · 포인트 1,186/);
  assert.match(레벨('300'), /300레벨 · 포인트 1,699/);
  assert.doesNotMatch(레벨('300'), /300레벨까지만/);
  for (const v of ['301', '350']) assert.match(레벨(v), new RegExp(v + '레벨 · 포인트 1,699.*300레벨까지만 받아요'), v); // 공식 818
  assert.match(fs.readFileSync(new URL('../web/calc.html', import.meta.url), 'utf8'), /id="lv" type="number" min="260" max="350"/);
  for (const v of ['2700', '27000', '259', '351', '-5', '0', '', '270.5']) {
    const 글 = 레벨(v);
    assert.match(글, /레벨은 260부터 350까지 적어 주세요/, v);
    assert.doesNotMatch(글, /포인트/, v);
  }
});
test('능력치: 음수는 빼고 셈하고 그렇다고 말한다', () => {
  const 칸들 = 곳('#stats').querySelectorAll('input');
  const 적기 = (o) => { for (const i of 칸들) { i.value = o[i.attrs['data-k']] ?? ''; } 곳('#stats').on.input(); return 곳('#result').textContent; };
  const 바탕 = { STR: '20000', DEX: '3000', 공격력: '2000', 데미지: '60', '방어율 무시': '90' };
  assert.doesNotMatch(적기(바탕), /0보다 작은/);
  const 빈 = 적기({ ...바탕, 데미지: '' }), 음 = 적기({ ...바탕, 데미지: '-5' });
  assert.equal(빈.match(/추정 환산 [\d,]+/)[0], 음.match(/추정 환산 [\d,]+/)[0]);
  assert.match(음, /0보다 작은 수는 빼고 셈했어요/);
  assert.match(적기({ ...바탕, 공격력: '-1' }), /0보다 작은 수는 빼고 셈했어요/);
});
test('이름 칸: 빈칸이 든 이름은 부르지 않고 까닭을 말한다', async () => {
  곳('#name').value = '가짜 눈사람';
  await 곳('#load').on.submit({ preventDefault() {} });
  assert.equal(곳('#say').textContent, '이름에 빈칸이 있어요. 한 사람이면 붙여 적고, 둘이면 한 사람씩 적어 주세요.');
});
