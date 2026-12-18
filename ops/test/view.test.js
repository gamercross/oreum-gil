// 상황판의 화면: 상태 넷과 토큰 없음, 색 없이도 구별, 스크립트 · style 속성 없음, 대비, 셋까지 보이기. 바깥 부름은 모두 가짜다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, 읽는답, 느림문턱 } from '../src/board.js';
import { createWorker } from '../src/worker.js';
import { 화면, 모양 } from '../src/view.js';
import { 가짜세상, 메모함, 분 } from './fake.mjs';

function 판차리기(세상, env) {
  const board = createBoard({ 함: 메모함(), env: env ?? 세상.env, fetchImpl: 세상.fetch, now: () => 세상.때 });
  return { board, 틱: async (지남 = 5 * 분) => { 세상.때 += 지남; await board.tick(); } };
}
const 토큰없이 = { TARGET_URL: 'https://site.test', TARGET_SCRIPT: 'oreum-gil', GITHUB_REPO: 'o/r' };
const 지금칸 = (html) => html.match(/<section class="now[\s\S]*?<\/section>/)[0];
const 글만 = (html) => html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

// 상태마다의 화면을 만든다
async function 상태화면(꼴) {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상, 꼴 === '토큰없음' ? 토큰없이 : undefined);
  if (꼴 !== '처음') await 틱();
  if (꼴 === '느림') { 세상.걸림 = 느림문턱 + 1200; await 틱(); }
  if (꼴 === '한번') { 세상.서버코드 = 503; await 틱(); }
  if (꼴 === '멈춤') { 세상.서버코드 = 0; await 틱(); await 틱(); }
  if (꼴 === '모름') 세상.때 += 40 * 분;
  return { html: 화면(await board.읽을것()), 상태: await board.상태() };
}

test('상태 넷: 잘 됨 · 느림 · 멈춤 · 아직 모름이 저마다 다른 말 · 다른 모양 · 다른 색으로 선다', async () => {
  const 본 = {};
  for (const 꼴 of ['잘됨', '느림', '멈춤', '모름']) 본[꼴] = 지금칸((await 상태화면(꼴)).html);
  assert.match(본.잘됨, /class="now 정상"[\s\S]*지금 잘 돌아가요/);
  assert.match(본.느림, /class="now 주의"[\s\S]*답은 오는데 느려요[\s\S]*서버 답 · 느림/);
  assert.match(본.멈춤, /class="now 멈춤"[\s\S]*지금 멈춰 있어요[\s\S]*서버가 답하지 않아요\.[\s\S]*부터 안 돼요/);
  assert.match(본.모름, /class="now 모름"[\s\S]*아직 몰라요[\s\S]*확인이 멈춰 있어요[\s\S]*마지막으로 본 값/);
  // 색이 없어도: 제목 글이 다 다르고, 그림의 모양(동그라미 · 세모 · 채운 네모 · 점선 동그라미)이 다 다르다
  const 제목들 = Object.values(본).map((s) => s.match(/<\/span>([^<]+)<\/span><\/h2>/)[1]);
  const 그림들 = Object.values(본).map((s) => s.match(/<svg class="i"[^>]*>([\s\S]*?)<\/svg>/)[1]);
  assert.equal(new Set(제목들).size, 4);
  assert.equal(new Set(그림들).size, 4);
  assert.deepEqual(그림들.map((g) => g.match(/^<(\w+)/)[1] + (/^<[^>]*stroke-dasharray/.test(g) ? ' 점선' : '')), ['circle', 'path', 'rect', 'circle 점선']);
  for (const s of Object.values(본)) assert.match(s, /<span class="sr">지금 상태: <\/span>/); // 화면 읽기 프로그램에도 「지금 상태」라고 읽힌다
});

test('느림은 속의 상태 길에도 같다: 답은 맞는데 3초 넘게 걸리면 「주의」와 느림 표시, 한 번 안 된 것과는 다른 말', async () => {
  const 느림 = await 상태화면('느림'), 한번 = await 상태화면('한번'), 잘됨 = await 상태화면('잘됨');
  assert.deepEqual([느림.상태.상태, 느림.상태.느림, 느림.상태.연속실패], ['주의', true, 0]);
  assert.deepEqual([한번.상태.상태, 한번.상태.느림], ['주의', false]);
  assert.deepEqual([잘됨.상태.상태, 잘됨.상태.느림], ['정상', false]);
  assert.match(지금칸(한번.html), /방금 한 번 안 됐어요[\s\S]*서버가 다른 답을 했어요\(503\)\. 한 번 더 안 되면 「멈춤」이 돼요\.[\s\S]*서버 답 · 안 됨/);
});

test('토큰 없음 화면: 지금 상태는 그대로 서고, 배포 · 통계 자리에는 무엇을 하면 되는지가 선다', async () => {
  const { html } = await 상태화면('토큰없음');
  assert.match(지금칸(html), /지금 잘 돌아가요[\s\S]*터짐 · 토큰 없음/);
  assert.match(html, /<h2>배포 기록과 통계<\/h2><div class="empty"><p><b>토큰 없음<\/b>/);
  assert.match(html, /Workers Scripts: Read · Account Analytics: Read[\s\S]*CF_API_TOKEN[\s\S]*새로 읽기/);
  assert.doesNotMatch(html, /<h2>통계로 보면<\/h2>|막대는 그 판에서/);
  const 처음 = (await 상태화면('처음')).html;
  assert.match(지금칸(처음), /아직 몰라요[\s\S]*아직 한 번도 확인하지 않았어요/);
  assert.doesNotMatch(지금칸(처음), /<dl/); // 본 적 없는 숫자는 그리지 않는다
  assert.match(처음, /아직 쌓인 배포가 없어요/);
});

test('차례: 지금 상태 → 배포 기록(맨 위가 마지막 배포) → 통계. 줄은 누르면 열리는 details이고 닫힌 채로 온다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  await 틱();
  await 틱(61 * 분);
  const html = 화면(await board.읽을것());
  const 자리 = ['class="now', '<h2>배포 기록</h2>', '마지막 배포', '<h2>통계로 보면</h2>', '<h3>날마다</h3>', '읽는 법', '/csv/checks.csv'].map((x) => html.indexOf(x));
  assert.ok(자리.every((x, i) => x > 0 && (i === 0 || x > 자리[i - 1])), String(자리));
  assert.equal((html.match(/<b>마지막 배포<\/b>/g) ?? []).length, 1);
  assert.match(html, /<details><summary><span class="r"><span class="t"><b>마지막 배포<\/b> <time datetime="2026-12-18T01:30:00\.000Z">12\/18 10:30<\/time>/);
  assert.doesNotMatch(html, /<details[^>]* open/);
  assert.equal((html.match(/<details/g) ?? []).length, (html.match(/<summary/g) ?? []).length);
});

test('셋까지: 배포는 마지막 것과 셋, 날은 셋까지 보이고 나머지는 「더」 속에 접힌다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  for (let i = 0; i < 4; i++) 세상.배포목록.unshift({ id: 'old' + i, created_on: `2026-12-1${i}T00:00:00Z`, versions: [{ version_id: 'ver-old' + i, percentage: 100 }], annotations: { 'workers/message': '옛 배포 ' + i } });
  for (let d = 9; d <= 17; d++) for (let i = 0; i < 35; i++) 세상.손님(Date.parse(`2026-12-${String(d).padStart(2, '0')}T03:00:00Z`) + i * 分초(i), 'ver-old0', 100 + i * 10);
  await 틱();
  for (let i = 0; i < 12; i++) await 틱(15 * 분);
  const html = 화면(await board.읽을것());
  const [배포, 통계] = [html.slice(html.indexOf('<h2>배포 기록</h2>'), html.indexOf('<h2>통계로 보면</h2>')), html.slice(html.indexOf('<h3>날마다</h3>'), html.indexOf('class="read"'))];
  const 보임 = (s) => (s.split('<details class="rest">')[0].match(/<details>/g) ?? []).length;
  assert.equal(보임(배포), 4);
  assert.match(배포, /<details class="rest"><summary>앞선 배포 3개 더<\/summary>/);
  assert.equal(보임(통계), 3);
  assert.match(통계, /<details class="rest"><summary>앞선 날 \d+일 더<\/summary>/);
});
function 分초(i) { return 60e3 + (i % 7) * 1000; }

test('막대: 길이는 속성으로, 가장 큰 값이 100%. 30번이 안 된 줄은 점선 막대와 「아직 모름」 글이 같이 선다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  for (let i = 0; i < 40; i++) 세상.손님(세상.때 - 20 * 60 * 분 + i * 61e3, 'ver-2', 300 + i * 20); // 40번: 말할 수 있다
  for (let i = 0; i < 5; i++) 세상.손님(세상.때 - 10 * 분 + i * 61e3, 'ver-3', 150 + i * 30); // 5번: 아직 모름
  await 틱();
  await 틱(15 * 분);
  const html = 화면(await board.읽을것());
  const 줄 = [...html.matchAll(/<svg class="b( e)?" width="(\d+)%" height="14" aria-hidden="true"><\/svg><span class="v"><span class="sr">느린 10% <\/span>[\d.]+초(<span class="sr"> 아직 모름<\/span>)?<\/span>/g)].map((m) => [!!m[1], Number(m[2]), !!m[3]]);
  assert.ok(줄.length >= 3, String(줄.length));
  assert.ok(줄.every(([점선, 폭, 글]) => 점선 === 글 && 폭 >= 2 && 폭 <= 100), JSON.stringify(줄));
  assert.ok(줄.some(([점선]) => 점선) && 줄.some(([점선, 폭]) => !점선 && 폭 === 100));
  assert.match(html, /요청 5번 · 30번이 안 돼 아직 모름/); // 마지막 배포 줄에 글로도 적힌다
});

test('스크립트 · style 속성 · 바깥 주소가 없다. 들머리는 화면에만 그 <style> 하나의 지문을 열어 준다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  세상.배포목록[2].annotations['workers/message'] = '"><script>alert(1)</script><p style="x" onclick="y">';
  await 틱();
  const html = 화면(await board.읽을것());
  const 꼬리표 = html.replace(/<style>[\s\S]*?<\/style>/, '').match(/<[^>]+>/g).join(''); // 글 속의 < 는 &lt; 가 되므로 진짜 꼬리표만 남는다
  assert.doesNotMatch(꼬리표, /<script|<link|<img|<iframe|<object|<embed|\sstyle=|\son\w+=|https?:\/\//i);
  assert.doesNotMatch(모양, /@import|url\(|https?:/i);
  assert.match(html, /&quot;&gt;&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.equal((html.match(/<style>/g) ?? []).length, 1);
  assert.equal(html.match(/<style>([\s\S]*?)<\/style>/)[1], 모양);

  const 비번 = 'p'.repeat(24), 머리 = { authorization: 'Basic ' + Buffer.from('me:' + 비번).toString('base64') };
  const env = { BOARD_PASSWORD: 비번, BOARD: { idFromName: (n) => n, get: () => ({ fetch: async (url) => 읽는답(board, new URL(url).pathname) }) } };
  const 부르기 = (길) => createWorker().fetch(new Request('https://board.test' + 길, { headers: 머리 }), env);
  const 온 = await 부르기('/'), 몸 = await 온.text();
  const 지문 = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(몸.match(/<style>([\s\S]*?)<\/style>/)[1]))).toString('base64');
  assert.equal(온.headers.get('content-security-policy'), `default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; style-src 'sha256-${지문}'`);
  for (const 길 of ['/api/board', '/api/status', '/csv/days.csv']) assert.doesNotMatch((await 부르기(길)).headers.get('content-security-policy'), /style-src/, 길);
});

test('색: 화면에 쓰는 글자 · 바탕 짝의 대비가 모두 4.5:1을 넘고, 글씨는 14px 아래로 가지 않는다', () => {
  const 색 = Object.fromEntries([...모양.matchAll(/--(\w+):(#[0-9A-F]{6})/g)].map((m) => [m[1], m[2]]));
  const 밝기 = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const 대비 = (a, b) => (Math.max(밝기(색[a]), 밝기(색[b])) + 0.05) / (Math.min(밝기(색[a]), 밝기(색[b])) + 0.05);
  // 남색 글씨는 모든 면에, 보조 글씨와 링크는 바탕과 줄(desk · paper) 위에만 쓴다
  const 짝 = [...['desk', 'paper', 'snow', 'ice', 'mint', 'gold', 'blush'].map((b) => ['ink', b]), ['mute', 'desk'], ['mute', 'paper'], ['sea', 'desk'], ['sea', 'paper']];
  for (const [글, 바탕] of 짝) assert.ok(대비(글, 바탕) >= 4.5, `${글} / ${바탕}: ${대비(글, 바탕).toFixed(2)}`);
  assert.ok(대비('sea', 'paper') >= 3 && 대비('mute', 'paper') >= 3); // 막대와 점선 막대(글이 아닌 그림)는 3:1
  // 색 있는 면(지금 칸 · 알림 · 빈 칸) 위에서 보조 글씨 · 링크 색을 쓰는 규칙이 없어야 한다
  for (const 줄 of 모양.split('\n').filter((l) => /^\.(now|note|empty)/.test(l))) assert.doesNotMatch(줄, /color:var\(--(mute|sea)\)/, 줄);
  const 크기 = [...모양.matchAll(/font(?:-size)?:(\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(크기.length > 5 && Math.min(...크기) >= 14, String(크기));
});

test('글만 읽어도 뜻이 선다: 느려진 배포와 평소와 다른 날은 글로 적힌다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  for (let i = 0; i < 40; i++) 세상.손님(Date.parse('2026-12-15T02:00:00Z') + i * 61e3, 'ver-1', 100 + i * 5);
  for (let i = 0; i < 40; i++) 세상.손님(Date.parse('2026-12-16T06:00:00Z') + i * 61e3, 'ver-2', 900 + i * 60);
  await 틱();
  for (let i = 0; i < 12; i++) await 틱(15 * 분);
  const 글 = 글만(화면(await board.읽을것()));
  assert.match(글, /이름 없음 \(#21 짐작\)[\s\S]*앞 판보다 느려짐 · 검사 실패/);
  assert.match(글, /앞 판과 견줌: 오류 차이를 말할 수 없음 · 속도 느려짐/);
});

test('모진 값: 아주 긴 배포 말은 줄에서 줄이고 펼친 속에 다 적는다. 못 읽었다는 알림은 마지막 배포 아래에 선다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  const 긴 = '띄어쓰기없이아주길게이어지는배포말'.repeat(8); // 136자: 줄에서는 80자까지
  세상.배포목록[2].annotations['workers/message'] = 긴;
  await 틱();
  세상.깃막힘 = true;
  세상.배포목록.push({ id: 'd4', created_on: '2026-12-18T01:50:00Z', versions: [{ version_id: 'ver-4', percentage: 100 }], annotations: {} });
  await 틱();
  const html = 화면(await board.읽을것());
  assert.match(html, new RegExp(`<span class="n">${긴.slice(0, 80)}…`));
  assert.match(html, new RegExp(`<li>배포 말: ${긴}</li>`));
  const [마지막, 알림] = [html.indexOf('<b>마지막 배포</b>'), html.indexOf('배포 기록을 못 읽었어요')];
  assert.ok(마지막 > 0 && 알림 > 마지막, `${마지막} ${알림}`);
  assert.doesNotMatch(html, /198\.51\.100/); // 오류 글의 주소는 가려져 있다
});
