// 겹치는 부름이 얼마나 줄었는지 센다. 가짜 넥슨 · 가짜 시계라 인터넷에 나가지 않는다.
//   node 과정/겹침_세기.mjs            지금 코드
//   node 과정/겹침_세기.mjs <폴더>     그 폴더의 코드(고치기 전 코드와 견줄 때. 브라우저 저장이 없으면 화면이 늘 서버에 묻는다)
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const 뿌리 = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const 곳 = (p) => pathToFileURL(path.join(뿌리, p)).href;
registerHooks({ resolve: (말, c, 다음) => (말.startsWith('/lib/') ? 다음(곳(말.slice(1)), c) : 다음(말, c)) });

const { createApp } = await import(곳('server/worker.js'));
const { createMemoryStore } = await import(곳('server/cache.js'));
const { kstDate } = await import(곳('server/time.js'));
const { 기록받기 } = await import(곳('web/history-data.js'));
const { makeFakeNexon, FAKE_KEY } = await import(곳('test/fake/nexon.mjs'));
const 보관있음 = fs.existsSync(path.join(뿌리, 'web/seen.js'));
const { 만든보관 } = 보관있음 ? await import(곳('web/seen.js')) : {};

function 판(지금 = '2026-12-27T10:00:00+09:00') {
  const clock = { t: Date.parse(지금) }, now = () => clock.t, fake = makeFakeNexon({ today: () => kstDate(clock.t), now });
  const sleep = async (ms) => { await new Promise((r) => setImmediate(r)); clock.t += ms; };
  const 새서버 = () => createApp({ fetchImpl: fake.fetch, now, sleep, store: createMemoryStore({ now }), log: () => {} });
  let app = 새서버(), 서버 = 0;
  const 화면 = (ip) => {
    const fetchImpl = (길) => { 서버++; return app.fetch(new Request('https://oreum.test' + 길, { headers: { 'sec-fetch-site': 'same-origin', 'cf-connecting-ip': ip } }), { NEXON_API_KEY: FAKE_KEY, DAILY_BUDGET: '100000', CLIENT_DAILY_CALLS: '100000' }); };
    const 창고 = new Map();
    const 보관 = 보관있음 ? 만든보관({ 저장소: () => ({ getItem: (k) => 창고.get(k) ?? null, setItem: (k, v) => 창고.set(k, v), removeItem: (k) => 창고.delete(k) }), fetchImpl, now }) : null;
    const 길 = (이름, 더) => '/api/climb?name=' + encodeURIComponent(이름) + (더 ? '&more=1' : '');
    return {
      보기: async (이름, 더 = true) => (보관 ? 보관.받기(이름, 더) : (await fetchImpl(길(이름, 더))).json()),
      통계: async () => (보관 ? 보관.통계() : (await fetchImpl('/api/stats')).json()),
    };
  };
  const 세기 = async (f) => { const 앞 = fake.calls.length, 앞서버 = 서버; await f(); return { 넥슨: fake.calls.length - 앞, 서버: 서버 - 앞서버 }; };
  return { clock, fake, 화면, 세기, 재시작: () => { app = 새서버(); } };
}

const 줄 = [];
const 적기 = (말, r) => 줄.push([말, r]);
{
  const p = 판(), 나 = p.화면('203.0.113.1'), 남 = p.화면('203.0.113.2');
  적기('캐릭터 쪽 처음(11일차)', await p.세기(() => 나.보기('가짜눈사람')));
  적기('바로 새로 고침', await p.세기(() => 나.보기('가짜눈사람')));
  p.clock.t += 5 * 60000; p.재시작();
  적기('5분 뒤(서버 기억이 빔)', await p.세기(() => 나.보기('가짜눈사람')));
  p.clock.t += 16 * 60000; p.재시작();
  적기('16분 뒤 더(서버 기억이 빔)', await p.세기(() => 나.보기('가짜눈사람')));
  p.clock.t = Date.parse('2026-12-28T10:00:00+09:00'); p.재시작();
  적기('다음 날(서버 기억이 빔)', await p.세기(() => 나.보기('가짜눈사람')));
  p.clock.t += 16 * 60000; p.재시작();
  적기('두 사람이 동시에: 산길만 + 장비까지', await p.세기(() => Promise.all([나.보기('멈춘거북이', false), 남.보기('멈춘거북이', true)])));
  p.재시작();
  적기('두 사람이 동시에: 서로 다른 캐릭터', await p.세기(() => Promise.all([p.화면('203.0.113.3').보기('가짜눈사람'), p.화면('203.0.113.4').보기('시험용토끼')])));
}
{
  const p = 판(), 나 = p.화면('203.0.113.1');
  적기('랭킹 통계 처음', await p.세기(() => 나.통계()));
  p.clock.t += 3 * 3600000;
  적기('랭킹 통계 3시간 뒤 다시', await p.세기(() => 나.통계()));
}
{
  // 내 키의 강화 기록: 넥슨을 브라우저가 바로 부른다
  let 부른 = 0;
  const fetchImpl = async (u) => { 부른++; const 길 = new URL(u).pathname.split('/').at(-1); return { ok: true, json: async () => ({ [길 + '_history']: [] }) }; };
  const 함 = {}, 때 = Date.parse('2026-12-27T10:00:00+09:00');
  const 세기 = async (일수, 분) => { const 앞 = 부른; await 기록받기('test_' + 'k'.repeat(40), 일수, { fetchImpl, 기다림: async () => {}, 때: 때 + 분 * 60000, 함 }); return { 넥슨: 부른 - 앞, 서버: 0 }; };
  적기('강화 기록 7일 처음', await 세기(7, 0));
  적기('강화 기록 30일(7일 뒤이어)', await 세기(30, 1));
  적기('강화 기록 30일 다시', await 세기(30, 2));
  적기('강화 기록 30일, 40분 뒤', await 세기(30, 40));
}

console.log('| 무엇 | 넥슨 부름 | 우리 서버 부름 |\n|---|---|---|');
for (const [말, r] of 줄) console.log(`| ${말} | ${r.넥슨} | ${r.서버} |`);
console.log(`| **합** | **${줄.reduce((a, [, r]) => a + r.넥슨, 0)}** | **${줄.reduce((a, [, r]) => a + r.서버, 0)}** |`);
