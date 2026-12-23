// 이름 꼴이 아닌 캐릭터 주소: 받을 것이 없으니 「새로 받기」를 두지 않는다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 켜기 } from './fake/dom.mjs';

const { 곳 } = 켜기({ pathname: '/c/' + encodeURIComponent('나쁜 이름!') });
await import('../web/character.js');
test('틀린 주소: 「새로 받기」를 감춘다', () => {
  assert.equal(곳('#who-name').textContent, '없는 주소');
  assert.equal(곳('#fresh').hidden, true);
});
test('이름 칸: 빈칸이 든 이름은 까닭을 말한다', () => {
  곳('#name').value = '가짜 눈사람';
  곳('#ask').on.submit({ preventDefault() {} });
  assert.equal(곳('#say').textContent, '이름에 빈칸이 있어요. 한 사람이면 붙여 적고, 둘이면 한 사람씩 적어 주세요.');
});
