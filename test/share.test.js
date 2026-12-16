// 같이 오르기: 이름은 주소의 # 뒤에 둔다(서버로 가는 주소에 실리지 않는다)
import test from 'node:test';
import assert from 'node:assert/strict';
import { 이름들_읽기, 이름들_쓰기, 이름_더하기, 이름_빼기, 최대인원, 캐릭터주소, 주소이름 } from '../lib/share.js';

test('# 뒤의 이름들을 읽는다 (쉼표로 나눔, 한글은 풀어 쓴 꼴도)', () => {
  assert.deepEqual(이름들_읽기('#' + encodeURIComponent('가짜눈사람') + ',TestClimber'), ['가짜눈사람', 'TestClimber']);
  assert.deepEqual(이름들_읽기('#가짜눈사람,시험용토끼'), ['가짜눈사람', '시험용토끼']);
  assert.deepEqual(이름들_읽기('#' + encodeURIComponent('가짜눈사람'.normalize('NFD'))), ['가짜눈사람']);
  assert.deepEqual(이름들_읽기(''), []);
  assert.deepEqual(이름들_읽기('#'), []);
});

test('이름 꼴이 아닌 것 · 겹친 것은 버리고 여섯 명까지만 읽는다', () => {
  assert.deepEqual(이름들_읽기('#a,<script>,a,' + 'x'.repeat(13) + ',%E0%A4%A,b c,나'), ['a', '나']);
  assert.equal(최대인원, 6);
  assert.deepEqual(이름들_읽기('#a,b,c,d,e,f,g,h'), ['a', 'b', 'c', 'd', 'e', 'f']);
});

test('이름들을 # 뒤에 쓰면 다시 읽어도 같다', () => {
  const 이름들 = ['가짜눈사람', 'TestClimber', '시험용토끼'];
  assert.deepEqual(이름들_읽기(이름들_쓰기(이름들)), 이름들);
  assert.equal(이름들_쓰기([]), '');
});

test('이름 더하기: 꼴이 틀리면 · 이미 있으면 · 여섯 명이 찼으면 까닭을 말한다', () => {
  assert.deepEqual(이름_더하기(['a'], ' 가짜눈사람 '), { 이름들: ['a', '가짜눈사람'], 까닭: null });
  assert.equal(이름_더하기(['a'], '눈 사람').까닭, '꼴');
  assert.equal(이름_더하기(['a'], 'a').까닭, '있음');
  assert.equal(이름_더하기(['a', 'b', 'c', 'd', 'e', 'f'], 'g').까닭, '꽉참');
  assert.deepEqual(이름_빼기(['a', 'b'], 'a'), ['b']);
});

test('캐릭터 쪽 주소: /c/<이름>, 시험은 ?demo=1, 같이 볼 이름은 # 뒤. 다시 읽으면 같은 이름', () => {
  assert.equal(캐릭터주소('abc'), '/c/abc');
  assert.equal(캐릭터주소('가짜눈사람', true), '/c/' + encodeURIComponent('가짜눈사람') + '?demo=1');
  assert.equal(캐릭터주소('abc', false, ['def']), '/c/abc#def');
  assert.equal(주소이름(new URL(캐릭터주소('가짜눈사람', true), 'https://x.test').pathname), '가짜눈사람');
  assert.equal(주소이름('/c/' + encodeURIComponent('가짜눈사람'.normalize('NFD')) + '/'), '가짜눈사람');
  for (const p of ['/c/', '/c/a/b', '/c/%E0%A4%A', '/c/' + 'x'.repeat(13), '/road', '/']) assert.equal(주소이름(p), null, p);
});
