// 캐릭터 쪽을 열어 둔 채 자정이 지났을 때: 쓰던 칸의 수는 남고, 나머지 묶음은 새 날로 다시 그린다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 켜기, 찾기 } from './fake/dom.mjs';

const { 곳 } = 켜기({ pathname: '/c/' + encodeURIComponent('가짜눈사람') });
const 원래 = { now: Date.now, setInterval: globalThis.setInterval, fetch: globalThis.fetch };
let 시각 = Date.parse('2026-12-20T23:59:00+09:00');
const 박자 = [];
Date.now = () => 시각;
globalThis.setInterval = (f) => { 박자.push(f); return 0; };
const 해방카드 = JSON.parse(fs.readFileSync(new URL('../data/routes/malgeum-genesis.json', import.meta.url), 'utf8'));
globalThis.fetch = async (주소) => (String(주소).includes('malgeum-genesis') ? { ok: true, status: 200, json: async () => 해방카드 } : { ok: false, status: 500, json: async () => ({}) });
await import('../web/character.js');
await new Promise((r) => setTimeout(r, 50));
test.after(() => { Date.now = 원래.now; globalThis.setInterval = 원래.setInterval; globalThis.fetch = 원래.fetch; });

const 오늘 = () => 곳('#sec-week .body').모두((x) => x.tag === 'li' && / today/.test(' ' + x.attrs.class)).map((x) => x.textContent.match(/(\d+)일차/)[1]);
const 때맞춤 = (글) => { 시각 = Date.parse(글); for (const f of 박자) f(); };
let 일 = 20;
for (const [이름, 묶음, id] of [['메소', '#sec-goods .body', 'g-메소'], ['환산', '#sec-hw .body', 'hw'], ['가진 흔적', '#sec-genesis .body', 'gn-have']]) {
  test(`${이름} 칸에 쓰던 수는 자정이 지나도 남고, 칸을 나가면 그 묶음도 따라온다`, () => {
    const 칸 = 찾기(곳(묶음), 'id', id), 다른 = 곳('#sec-gear .body').kids[0];
    assert.ok(칸);
    칸.value = '123'; // 아직 칸을 나가지 않아 저장되지 않은 글
    document.activeElement = 칸;
    일 += 1;
    때맞춤(`2026-12-${일}T00:00:30+09:00`);
    assert.equal(찾기(곳(묶음), 'id', id), 칸);
    assert.equal(칸.value, '123');
    assert.deepEqual(오늘(), [String(일 - 16)]);
    assert.notEqual(곳('#sec-gear .body').kids[0], 다른);
    document.activeElement = null;
    때맞춤(`2026-12-${일}T00:01:30+09:00`);
    assert.notEqual(찾기(곳(묶음), 'id', id), 칸);
  });
}
