// 시즌 길을 열어 둔 채 자정이 지났을 때: 「오늘」이 다음 날로 옮겨 가고, 쓰던 칸은 건드리지 않는다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 켜기, 찾기 } from './fake/dom.mjs';

const { 곳, 문서일 } = 켜기({ pathname: '/road' });
const 원래 = { now: Date.now, setInterval: globalThis.setInterval, fetch: globalThis.fetch };
let 시각 = Date.parse('2026-12-20T23:59:00+09:00');
const 박자 = [];
Date.now = () => 시각;
globalThis.setInterval = (f) => { 박자.push(f); return 0; };
const 해방카드 = JSON.parse(fs.readFileSync(new URL('../data/routes/malgeum-genesis.json', import.meta.url), 'utf8'));
globalThis.fetch = async (주소) => (String(주소).includes('malgeum-genesis') ? { ok: true, json: async () => 해방카드 } : { ok: false, status: 500, json: async () => ({}) });
await import('../web/road.js');
await new Promise((r) => setTimeout(r, 20));
test.after(() => { Date.now = 원래.now; globalThis.setInterval = 원래.setInterval; globalThis.fetch = 원래.fetch; });

const 오늘 = () => 곳('#sec-week .body').모두((x) => x.tag === 'li' && / today/.test(' ' + x.attrs.class)).map((x) => x.textContent.match(/(\d+)일차/)[1]);
const 때맞춤 = (글) => { 시각 = Date.parse(글); for (const f of 박자) f(); };
const 해방 = () => 곳('#sec-genesis .body').kids[0];

test('자정이 지나면 「오늘」이 옮겨 간다', () => {
  assert.deepEqual(오늘(), ['4']);
  때맞춤('2026-12-21T00:00:30+09:00');
  assert.deepEqual(오늘(), ['5']);
});
test('칸에 쓰던 중이면 그 칸은 두고 「오늘」만 옮긴다. 칸을 나가면 나머지도 따라온다', () => {
  const 전 = 해방();
  assert.ok(전);
  document.activeElement = 찾기(곳('#sec-genesis .body'), 'id', 'gn-have');
  assert.ok(document.activeElement);
  때맞춤('2026-12-22T00:00:30+09:00');
  assert.deepEqual(오늘(), ['6']);
  assert.equal(해방(), 전);
  document.activeElement = null;
  때맞춤('2026-12-22T00:01:30+09:00');
  assert.notEqual(해방(), 전);
});
test('시즌 전날에는 1일차에 「오늘」을 붙이지 않고, 1일차는 펼쳐 둔다', () => {
  때맞춤('2026-12-16T12:00:00+09:00');
  assert.deepEqual(오늘(), []);
  assert.doesNotMatch(곳('#sec-week .body').textContent, / · 오늘/);
  assert.match(곳('#sec-week .body').모두((x) => x.tag === 'details' && x.attrs.class === 'day' && 'open' in x.attrs)[0].textContent, /1일차/);
});
test('다른 창에 갔다가 돌아와도 옮긴다', () => {
  시각 = Date.parse('2026-12-23T09:00:00+09:00');
  문서일.visibilitychange();
  assert.deepEqual(오늘(), ['7']);
});
