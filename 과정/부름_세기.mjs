// 한 화면에 넥슨을 몇 번 부르는지 실제로 센다. 가짜 넥슨 · 가짜 시계라 인터넷에 나가지 않는다.
//   node 과정/부름_세기.mjs
import { createApp } from '../server/worker.js';
import { createMemoryStore } from '../server/cache.js';
import { kstDate } from '../server/time.js';
import { 날글, 날수 } from '../lib/climb.js';
import { 표 } from '../lib/table.js';
import { makeFakeNexon, FAKE_KEY } from '../test/fake/nexon.mjs';

function 판(지금) {
  const clock = { t: Date.parse(지금) }, now = () => clock.t, fake = makeFakeNexon({ today: () => kstDate(clock.t), now });
  const sleep = async (ms) => { await new Promise((r) => setImmediate(r)); clock.t += ms; };
  const app = createApp({ fetchImpl: fake.fetch, now, sleep, store: createMemoryStore({ now }), log: () => {} });
  const 보기 = async (이름) => {
    const 앞 = fake.calls.length, 시작 = clock.t;
    const res = await app.fetch(new Request('https://oreum.test/api/climb?name=' + encodeURIComponent(이름), { headers: { 'sec-fetch-site': 'same-origin', 'cf-connecting-ip': '203.0.113.7' } }), { NEXON_API_KEY: FAKE_KEY, DAILY_BUDGET: '100000', CLIENT_DAILY_CALLS: '100000' });
    return { 상태: res.status, 부름: fake.calls.length - 앞, 줄기다림초: (clock.t - 시작) / 1000 };
  };
  return { clock, 보기 };
}

console.log('| 시즌 일차 | 처음 볼 때 부름 | 줄에서 기다린 시간(초 4건) | 하루 950건이면 새 이름 몇 명 |');
console.log('|---|---|---|---|');
for (const 일 of [1, 2, 5, 8, 11, 15, 30, 60, 91]) {
  const { 보기 } = 판(날글(날수(표.시즌.시작) + 일 - 1) + 'T10:00:00+09:00'), r = await 보기('가짜눈사람');
  console.log(`| ${일} | ${r.부름} | ${r.줄기다림초.toFixed(0)}초 | ${Math.floor(950 / r.부름)} |`);
}

const { clock, 보기 } = 판('2026-12-27T10:00:00+09:00');
const 줄 = [['11일차에 처음', await 보기('가짜눈사람')]];
줄.push(['바로 다시', await 보기('가짜눈사람')]);
clock.t += 16 * 60000; 줄.push(['16분 뒤', await 보기('가짜눈사람')]);
clock.t += 24 * 3600000; 줄.push(['다음 날', await 보기('가짜눈사람')]);
줄.push(['없는 이름', await 보기('없는사람')]);
줄.push(['없는 이름 다시', await 보기('없는사람')]);
줄.push(['챌린저스 월드가 아닌 캐릭터', await 보기('TestClimber')]);
console.log('\n| 언제 | 부름 |\n|---|---|');
for (const [언제, r] of 줄) console.log(`| ${언제} | ${r.부름} |`);
