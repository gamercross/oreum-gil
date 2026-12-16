// 시험용 데이터(?demo=1) 길 시험. 넥슨 자리에 지어낸 캐릭터 하나를 끼워 같은 서버 길을 돈다.
//   여기서 가장 중요한 것: 넥슨을 한 번도 부르지 않고, 진짜 조회 길의 저장 · 몫과 섞이지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/worker.js';
import { createMemoryStore } from '../server/cache.js';
import entry, { OreumDesk } from '../server/cloudflare.js';
import { 표 } from '../lib/table.js';
import { 오름셈 } from '../lib/climb.js';
import { 시험이름, 시험인가, 이름들_읽기 } from '../lib/share.js';

const 집 = 'https://oreum.test';
const 진짜키 = 'real_key_must_not_be_used';

// 진짜 쪽 fetch는 불린 것을 적기만 하고 「없는 캐릭터」로 답한다
function 차림({ env = {}, 지금 = '2026-12-16T23:00:00+09:00' } = {}) {
  const 나간 = [], 적힌 = [], now = () => Date.parse(지금), store = createMemoryStore({ now });
  const fetchImpl = async (url, init) => { 나간.push({ url, init }); return new Response(JSON.stringify({ error: { name: 'OPENAPI00004' } }), { status: 400 }); };
  const app = createApp({ fetchImpl, now, store, sleep: async () => {}, log: (m) => 적힌.push(m) });
  const 부르기 = (query, { ip = '203.0.113.7' } = {}) =>
    app.fetch(new Request(`${집}/api/climb?${query}`, { headers: { 'sec-fetch-site': 'same-origin', 'cf-connecting-ip': ip } }), { NEXON_API_KEY: 진짜키, ...env });
  return { 나간, 적힌, store, 부르기 };
}
const 시험부름 = 'demo=1&name=' + encodeURIComponent(시험이름);

test('시험 이름은 게임에서 만들 수 없는 길이(한글 7자 넘음)이고 화면의 이름 꼴은 지킨다', () => {
  assert.match(시험이름, /^[가-힣]{7,12}$/);
  assert.deepEqual(이름들_읽기('#' + encodeURIComponent(시험이름)), [시험이름]);
});

test('주소에 demo=1이 있을 때만 시험이다', () => {
  assert.equal(시험인가('?demo=1'), true);
  for (const s of ['', '?', '?demo=0', '?demo=', '?demo=true', '?name=demo']) assert.equal(시험인가(s), false, s);
});

test('?demo=1: 지어낸 캐릭터의 산길이 나오고 넥슨은 부르지 않는다', async () => {
  const { 부르기, 나간, 적힌, store } = 차림(), res = await 부르기(시험부름), j = await res.json();
  assert.equal(res.status, 200);
  assert.equal(j.가짜, true);
  assert.equal(j.이름, 시험이름);
  assert.equal(j.월드, '챌린저스');
  assert.equal(j.직업, '히어로');
  assert.equal(j.챌린저스, true);
  assert.equal(j.레벨, 272);
  assert.deepEqual(j.시즌, { 이름: 표.시즌.이름, 시작: '2026-12-17', 끝: '2027-03-17', 일차: 5, 때: '중' });
  assert.deepEqual(j.길.map((p) => [p.날, p.레벨]), [['2026-12-17', 260], ['2026-12-18', 263], ['2026-12-19', 266], ['2026-12-20', 269], ['2026-12-21', 272]]);
  assert.equal(j.빠진날, 0);
  assert.deepEqual(j.알림, []);
  assert.equal(나간.length, 0);
  assert.deepEqual(적힌, []);
  assert.equal(store.size(), 0, '진짜 조회의 저장 칸에 아무것도 남기지 않는다');
});

test('?demo=1의 답으로 화면이 티어와 「이 속도면」 날짜까지 낸다', async () => {
  const j = await (await 차림().부르기(시험부름)).json();
  const r = 오름셈(표, { 길: j.길, 깬: [] });
  assert.equal(r.점수, 7800);
  assert.equal(r.티어, '브론즈');
  assert.equal(r.다음.이름, '실버');
  assert.equal(r.언제.앎, true);
  assert.equal(r.언제.날, '2026-12-23');
});

test('?demo=1: 다른 이름을 넣어도 넥슨에 묻지 않고 「없는 이름」이다', async () => {
  const { 부르기, 나간 } = 차림(), res = await 부르기('demo=1&name=' + encodeURIComponent('아무이름'));
  assert.equal(res.status, 404);
  assert.equal((await res.json()).오류, '없는이름');
  assert.equal(나간.length, 0);
});

test('?demo=1: 키가 없어도, 모두의 하루 몫이 없어도 되고, 여러 번 눌러도 멈추지 않는다', { timeout: 5000 }, async () => {
  for (const env of [{ NEXON_API_KEY: '' }, { DAILY_BUDGET: '0', CLIENT_DAILY_CALLS: '1' }]) {
    const { 부르기, 나간 } = 차림({ env });
    for (let i = 0; i < 15; i++) assert.equal((await 부르기(시험부름)).status, 200);
    assert.equal(나간.length, 0);
  }
});

test('?demo=1: 손님 1분 한도는 진짜 조회와 같이 걸리고, 우리 화면이 아니면 막는다', async () => {
  const { 부르기 } = 차림({ env: { CLIENT_PER_MIN: '2' } });
  assert.equal((await 부르기(시험부름)).status, 200);
  assert.equal((await 부르기(시험부름)).status, 200);
  assert.equal((await 부르기(시험부름)).status, 429);
  const 밖 = await createApp().fetch(new Request(`${집}/api/climb?${시험부름}`), {});
  assert.equal(밖.status, 403);
});

test('demo=1이 없으면 시험 이름도 진짜 길로 간다 (시험 자료가 새지 않는다)', async () => {
  const { 부르기, 나간 } = 차림(), res = await 부르기('name=' + encodeURIComponent(시험이름));
  assert.equal(res.status, 404);
  assert.equal(나간.length, 1);
  assert.equal(new URL(나간[0].url).origin, 'https://open.api.nexon.com');
  assert.equal(나간[0].init.headers['x-nxopen-api-key'], 진짜키);
});

test('올린 곳: ?demo=1은 들머리 → 책상까지 가서 답하고, 바깥으로 나가는 부름이 없다', async (t) => {
  const 바깥 = t.mock.method(globalThis, 'fetch', async () => { throw new Error('넥슨을 부르면 안 된다'); });
  const desk = new OreumDesk(null, { NEXON_API_KEY: 진짜키 });
  const env = { NEXON_API_KEY: 진짜키, DESK: { idFromName: (n) => n, get: () => ({ fetch: (...a) => desk.fetch(new Request(...a)) }) } };
  const res = await entry.fetch(new Request(`${집}/api/climb?${시험부름}`, { headers: { 'sec-fetch-site': 'same-origin', 'cf-connecting-ip': '198.51.100.90' } }), env);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).이름, 시험이름);
  assert.equal(바깥.mock.callCount(), 0);
});
