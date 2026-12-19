// 상황판의 속: 확인 · 배포 기록 · 통계 · 저장하는 칸. 바깥 부름은 모두 가짜다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard } from '../src/board.js';
import { 가짜세상, 메모함, 분, 하루, 처음 } from './fake.mjs';
import { 배포CSV, 날CSV, 화면, 때글 } from '../src/view.js';

function 판차리기(세상, env) {
  const 함 = 메모함();
  const board = createBoard({ 함, env: env ?? 세상.env, fetchImpl: 세상.fetch, now: () => 세상.때 });
  return { 함, board, 틱: async (지남 = 5 * 분) => { 세상.때 += 지남; await board.tick(); } };
}
const 토큰없이 = { TARGET_URL: 'https://site.test', TARGET_SCRIPT: 'oreum-gil', GITHUB_REPO: 'o/r' };

test('확인: 화면은 200, 이름 없는 조회는 400이 기대값. 넥슨을 부르는 이름은 넣지 않는다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상, 토큰없이);
  await 틱();
  assert.deepEqual(세상.부른.map((x) => x.url), ['https://site.test/', 'https://site.test/api/climb']);
  assert.equal(세상.부른[1].headers['sec-fetch-site'], 'same-origin');
  const s = await board.상태();
  assert.deepEqual([s.상태, s.화면.code, s.서버.code, s.서버.ms], ['정상', 200, 400, 140]);
});

test('확인: 한 번 안 되면 주의, 두 번 이어서면 멈춤(처음 안 된 때부터), 되면 정상', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상, 토큰없이);
  await 틱();
  세상.서버코드 = 500;
  await 틱();
  assert.equal((await board.상태()).상태, '주의');
  const 첫실패 = (await board.상태()).때;
  await 틱();
  let s = await board.상태();
  assert.deepEqual([s.상태, s.연속실패, s.멈춤부터], ['멈춤', 2, 첫실패]);
  assert.match(s.말, /넥슨 키가 없다/);
  세상.서버코드 = 400;
  await 틱();
  s = await board.상태();
  assert.deepEqual([s.상태, s.멈춤부터], ['정상', null]);
});

test('확인: 답이 없으면 0, 확인 자체가 멈추면 「모름」', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상, 토큰없이);
  assert.equal((await board.상태()).상태, '모름');
  세상.서버코드 = 0;
  await 틱();
  assert.equal((await board.상태()).서버.code, 0);
  세상.때 += 17 * 분;
  assert.equal((await board.상태()).상태, '모름');
});

test('토큰이 없으면 확인만 돌고 Cloudflare · GitHub는 부르지 않는다. 화면은 「토큰 없음」', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상, 토큰없이);
  for (let i = 0; i < 4; i++) await 틱();
  assert.ok(세상.부른.every((x) => x.url.startsWith('https://site.test/')));
  const d = await board.읽을것();
  assert.equal(d.토큰, false);
  assert.match(화면(d), /토큰 없음/);
});

test('배포: 저절로 쌓인다. 이름 없는 줄도 남고, 되돌릴 판 · 키 · PR · 커밋 · 검사가 붙는다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  await 틱();
  await 틱(61 * 분);
  const { 배포 } = await board.읽을것();
  assert.deepEqual(배포.map((r) => r.id), ['d3', 'd2', 'd1']);
  const [셋, 둘, 하나] = 배포;
  assert.deepEqual([셋.이름, 셋.pr, 셋.커밋, 셋.커밋짐작, 셋.검사], ['통계 화면 고침 (#28)', 28, 'c'.repeat(40), false, '통과']);
  assert.deepEqual([셋.되돌릴판, 셋.되돌릴판키], ['ver-2', true]);
  // 이름이 빈 배포: 이름은 비워 두고, 커밋 · PR 번호는 올린 때 바로 앞의 것을 「짐작」이라고 붙여서
  assert.deepEqual([둘.이름, 둘.커밋, 둘.커밋짐작, 둘.pr, 둘.검사], [null, 'b'.repeat(40), true, 21, '실패']);
  assert.deepEqual([하나.커밋, 하나.커밋짐작], ['a'.repeat(40), true]); // 짧은 제목 「처음」은 「처음 올림」과 맞았다고 보지 않는다
  assert.deepEqual([둘.되돌릴판, 둘.되돌릴판키], ['ver-1', false]);
  assert.deepEqual([하나.되돌릴판, 하나.되돌릴판키], [null, null]);
  assert.match(화면(await board.읽을것()), /이름 없음/);
  assert.match(화면(await board.읽을것()), /<code>ver-1<\/code> \(키 없음, 여기로 되돌리지 않기\)/);
});

test('배포: Cloudflare 목록에서 밀려난 줄도 우리 쪽에는 남고, 새 배포가 더해진다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  await 틱();
  세상.배포목록 = [{ id: 'd4', created_on: '2026-12-18T03:00:00Z', versions: [{ version_id: 'ver-4', percentage: 100 }], annotations: { 'workers/triggered_by': 'secret' } }];
  await 틱();
  const { 배포 } = await board.읽을것();
  assert.deepEqual(배포.map((r) => r.id), ['d4', 'd3', 'd2', 'd1']);
  assert.equal(배포[0].되돌릴판, 'ver-3');
});

test('배포: 되돌림과 비밀 값 바꿈은 때로 짐작하지 않고 그 코드의 커밋을 물려받는다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  await 틱();
  await 틱();
  const 줄 = (id, 때, 판, 까닭, 말) => ({ id, created_on: 때, versions: [{ version_id: 판, percentage: 100 }], annotations: { 'workers/triggered_by': 까닭, ...(말 ? { 'workers/message': 말 } : {}) } });
  세상.배포목록 = [
    줄('d4', '2026-12-18T02:00:00Z', 'ver-2', 'rollback', '(#28) 때문에 되돌림'),
    줄('d5', '2026-12-18T02:01:00Z', 'ver-5', 'secret'),
    줄('d6', '2026-12-18T02:02:00Z', 'ver-9', 'rollback'),
  ];
  for (let i = 0; i < 3; i++) await 틱();
  const by = new Map((await board.읽을것()).배포.map((r) => [r.id, r]));
  assert.deepEqual([by.get('d4').커밋, by.get('d4').pr, by.get('d4').검사], ['b'.repeat(40), 21, '실패']);
  assert.deepEqual([by.get('d5').커밋, by.get('d5').pr], ['b'.repeat(40), 21]);
  assert.deepEqual([by.get('d6').커밋, by.get('d6').pr, by.get('d6').채우는중], [null, null, false]); // 모르는 판으로 되돌림
});

test('배포 말의 커밋 id(40자)는 가리지 않고, 메일 · IP는 가린다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  세상.배포목록[2].annotations['workers/message'] = 'b'.repeat(40) + ' a@b.co 198.51.100.3';
  await 틱();
  await 틱();
  const 셋 = (await board.읽을것()).배포[0];
  assert.equal(셋.이름, 'b'.repeat(40) + ' ··· ···');
  assert.deepEqual([셋.커밋, 셋.커밋짐작], ['b'.repeat(40), false]);
});

test('배포: GitHub이 안 되면 줄은 남기고 한 시간 뒤 다시 채운다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  세상.깃막힘 = true;
  await 틱();
  let d = await board.읽을것();
  assert.equal(d.배포.length, 3);
  assert.equal(d.배포[0].커밋, null);
  assert.equal(d.배포[0].채우는중, true);
  assert.match(d.배포오류, /GitHub 403/);
  세상.깃막힘 = false;
  for (let i = 0; i < 6; i++) await 틱(61 * 분);
  d = await board.읽을것();
  assert.ok(d.배포.every((r) => r.커밋 && !r.채우는중));
  assert.equal(d.배포오류, null);
});

test('통계: 상황판의 확인 부름을 빼고 날 · 판마다 센다. 오류 0번', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  for (let i = 0; i < 4; i++) await 틱();
  // 손님: ver-3에 10번(0.1초 ~ 1.0초)
  for (let i = 1; i <= 10; i++) 세상.손님(세상.때 - 60e3 + i * 1000, 'ver-3', i * 100);
  await 틱(15 * 분);
  const d = await board.읽을것();
  const 오늘 = d.날[0];
  // 마지막 틱의 확인 부름은 아직 통계에 안 실린 때에 받으므로, 앞의 것들이 모두 빠진다
  assert.equal(오늘.n, 10);
  assert.equal(오늘.뺀확인, 오늘.확인수);
  assert.deepEqual([오늘.가운데, 오늘.느린10, 오늘.가장느린], [550, 910, 1000]);
  assert.deepEqual([오늘.오류, 오늘.범위.낮, 오늘.범위.높], [0, 0, 0.3]);
  assert.equal(오늘.앎, false); // 30번 아래
  assert.deepEqual(오늘.평소, { 요청: '아직 모름', 오류율: '아직 모름', 가운데: '아직 모름', 느린10: '아직 모름' });
  assert.equal(d.배포.find((r) => r.판 === 'ver-3').통계.n, 10);
});

test('통계: 확인 부름을 못 찾으면 속도를 믿지 않는다고 표시한다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  세상.어긋남 = 60e3; // 통계의 시각이 우리 시계와 1분 어긋난 꼴
  for (let i = 0; i < 16; i++) await 틱();
  const [오늘] = (await board.읽을것()).날;
  assert.equal(오늘.못뺌, true);
  assert.match(화면(await board.읽을것()), /확인 부름을 다 못 빼서/);
});

async function 쌓아둔(함, 날, n, ms, 오류 = 0) {
  await 함.put('q/' + 날, { 날, 받은때: Date.parse(날 + 'T00:00:00+09:00') + 2 * 하루, 판: { v: { n, 오류, ms: Array(n).fill(ms) } }, 뺀확인: 0, 확인수: 0, 잘림: false });
}

test('평소와 다름: 앞선 날이 6일이면 아직 모름, 7일이면 말한다', async () => {
  const 세상 = 가짜세상(), { 함, board } = 판차리기(세상);
  세상.때 = Date.parse('2026-12-20T12:00:00+09:00');
  for (let i = 13; i <= 18; i++) await 쌓아둔(함, `2026-12-${i}`, 100, 200);
  await 쌓아둔(함, '2026-12-19', 300, 2000, 30);
  let [x] = (await board.읽을것()).날;
  assert.deepEqual(x.평소, { 요청: '아직 모름', 오류율: '아직 모름', 가운데: '아직 모름', 느린10: '아직 모름' });
  await 쌓아둔(함, '2026-12-12', 100, 200);
  [x] = (await board.읽을것()).날;
  assert.deepEqual(x.평소, { 요청: '평소보다 높음', 오류율: '평소보다 높음', 가운데: '평소보다 높음', 느린10: '평소보다 높음' });
});

test('평소와 다름: 앞선 이레에 30번이 안 되는 날이 있으면 속도 · 오류는 아직 모름', async () => {
  const 세상 = 가짜세상(), { 함, board } = 판차리기(세상);
  세상.때 = Date.parse('2026-12-20T12:00:00+09:00');
  for (let i = 12; i <= 17; i++) await 쌓아둔(함, `2026-12-${i}`, 100, 200);
  await 쌓아둔(함, '2026-12-18', 29, 200);
  await 쌓아둔(함, '2026-12-19', 100, 200);
  const [x] = (await board.읽을것()).날;
  assert.deepEqual(x.평소, { 요청: '평소', 오류율: '아직 모름', 가운데: '아직 모름', 느린10: '아직 모름' });
});

test('통계: 지난 30일을 나눠 받아 두고, 끝난 날은 다시 묻지 않는다', async () => {
  const 세상 = 가짜세상(), { 함, 틱 } = 판차리기(세상);
  for (let i = 0; i < 10; i++) await 틱(15 * 분);
  assert.equal((await 함.list('q/')).length, 31);
  const 앞 = 세상.통계부름;
  await 틱(15 * 분);
  assert.equal(세상.통계부름 - 앞, 1); // 오늘 것만
});

test('통계가 안 되면 까닭을 보여 주되 계정 id와 긴 값은 가린다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  세상.통계탈 = `unknown field "wallTimeP50" for account ${'f'.repeat(32)}`;
  await 틱();
  const d = await board.읽을것();
  assert.match(d.통계오류, /wallTimeP50/);
  assert.doesNotMatch(JSON.stringify(d), /f{32}/);
  assert.equal(d.지금.상태, '정상'); // 확인은 따로 돈다
});

test('저장하는 칸은 이것뿐이다: 캐릭터 이름 · IP · 메일 · 토큰이 없다', async () => {
  const 세상 = 가짜세상(), { 함, 틱 } = 판차리기(세상);
  세상.서버코드 = 500;
  for (let i = 0; i < 4; i++) { 세상.손님(세상.때 + 1000, 'ver-3', 300); await 틱(20 * 분); }
  const 칸 = new Set(), 열쇠 = new Set();
  const 훑기 = (v, 위) => {
    if (Array.isArray(v)) return v.forEach((x) => 훑기(x, 위));
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) { if (위 !== '판') 칸.add(k); 훑기(x, 위 === '판' ? '' : k === '판' && typeof x === 'object' ? '판' : k); }
  };
  for (const [k, v] of 함.전부()) { 열쇠.add(k.split('/')[0]); 훑기(v, ''); }
  assert.deepEqual([...열쇠].sort(), ['c', 'deploys', 'meta', 'q', 'state']);
  assert.deepEqual([...칸].sort(), [
    'id', 'ms', 'n', '검사', '까닭', '날', '다음', '되돌릴판', '되돌릴판키', '때', '뺀확인', '마지막', '받은때', '멈춤부터', '배포막힘', '배포본때', '배포오류', '시도', '연속실패', '오류',
    '이름', '잘림', '처음실패', '커밋', '커밋제목', '커밋짐작', '통계때', '통계막힘', '통계본때', '통계오류', '판', '할일', '확인수', 'pr',
  ].sort());
  const 글 = JSON.stringify([...함.전부()]);
  assert.doesNotMatch(글, /가짜눈사람|198\.51\.100|@|read-token|acct-id|author/);
});

test('CSV: 표 계산기의 셈 글이 되지 않게 막고, 화면은 글을 그대로 끼워 넣지 않는다', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  세상.배포목록[2].annotations['workers/message'] = '=HYPERLINK("x","y") <img src=x>';
  await 틱();
  const d = await board.읽을것();
  assert.match(배포CSV(d), /,"'=HYPERLINK\(""x"",""y""\) <img src=x>",/);
  assert.doesNotMatch(화면(d), /<img/);
});

// 지금 상태 칸과 그 바로 아래(배포 기록 앞)
const 지금칸 = (html) => html.match(/<section class="now[\s\S]*?<\/section>/)[0];
const 지금아래 = (html) => html.slice(html.indexOf('</section>'), html.indexOf('<h2>배포 기록</h2>'));

test('토큰이 끝나면: 옛 숫자를 지금 값처럼 말하지 않고, 받다 만 날을 평소와 견주지 않는다. 새 토큰을 넣으면 다시 채운다', async () => {
  const 세상 = 가짜세상(), { 함, board, 틱 } = 판차리기(세상);
  // 앞선 여드레는 하루 100번씩 다 받아 둔 날. 오늘(12/18)은 40번을 받은 뒤 토큰이 끝난다
  for (let i = 10; i <= 17; i++) await 쌓아둔(함, `2026-12-${i}`, 100, 200);
  for (let i = 0; i < 40; i++) 세상.손님(세상.때 - 60 * 분 + i * 61e3, 'ver-3', 200);
  await 틱();
  await 틱(15 * 분);
  let d = await board.읽을것();
  assert.deepEqual([d.통계멈춤, d.배포멈춤, d.토큰막힘, d.날[0].n], [false, false, false, 40]);
  assert.doesNotMatch(화면(d), /못 읽고 있어요|토큰이 끝났/);
  const 본때 = d.통계본때, 본글 = 때글(본때);

  세상.토큰끝 = true;
  for (const 며칠 of [1, 9]) {
    while (세상.때 < 처음 + 며칠 * 하루 + 60 * 분) await 틱(15 * 분);
    d = await board.읽을것();
    const html = 화면(d), 글 = html.replace(/<[^>]+>/g, ' ');
    assert.equal(d.지금.상태, '정상', `${며칠}일 뒤`); // 확인은 토큰 없이도 돈다
    assert.deepEqual([d.통계멈춤, d.배포멈춤, d.토큰막힘, d.통계본때], [true, true, true, 본때]);
    // 받다 만 12/18: 요청 수를 평소와 견주지 않는다(하루의 일부다)
    const 멈춘날 = d.날[0];
    assert.deepEqual([멈춘날.날, 멈춘날.덜받음, 멈춘날.평소.요청], ['2026-12-18', true, '아직 모름']);
    assert.doesNotMatch(html, /평소와 달라요|평소보다/);
    // 첫 칸은 옛 수를 지금 값처럼 적지 않고, 지금 상태 바로 아래에 언제까지 본 값인지가 선다
    assert.match(지금칸(html), /<dt>터짐 · 통계 못 읽음<\/dt><dd>모름<\/dd>/);
    assert.doesNotMatch(지금칸(html), /이레 동안/);
    assert.match(지금아래(html), new RegExp(`Cloudflare 토큰이 끝났거나 권한이 없어요\\. 아래 배포 기록과 통계는 ${본글}까지 본 값이에요\\. 새 토큰 넣기`));
    assert.match(html, /<b>마지막으로 본 배포<\/b>/);
    assert.doesNotMatch(html, /<b>마지막 배포<\/b>/);
    // 이레의 수는 날이 가도 줄지 않는다(마지막으로 받은 날까지의 이레: 100번 × 6일 + 40번)
    assert.match(글, new RegExp(`마지막으로 본 오류율은 0\\.5% 아래\\s+${본글}까지 본 값 · 이레 동안 요청 640번에 오류 0번`));
    assert.match(글, new RegExp(`평소와 견주기는 지금 몰라요\\s+통계를 ${본글}까지만 봤어요`));
    assert.match(글, new RegExp(`12/18\\s+요청 40번[\\s\\S]*?${본글}까지만 받음`));
    assert.match(날CSV(d), /^date_kst,.*,received_utc,complete\r\n2026-12-18,40,.*,false\r\n2026-12-17,100,.*,true\r\n/);
  }

  세상.토큰끝 = false;
  for (let i = 0; i < 6; i++) await 틱(15 * 분);
  d = await board.읽을것();
  assert.deepEqual([d.통계멈춤, d.배포멈춤, d.토큰막힘, d.배포오류, d.통계오류], [false, false, false, null, null]);
  assert.equal(d.날[0].날, '2026-12-27');
  assert.equal(d.날.find((x) => x.날 === '2026-12-18').덜받음, false); // 받다 만 날을 다시 받아 채웠다
  assert.doesNotMatch(화면(d), /못 읽고 있어요|토큰이 끝났|마지막으로 본/);
});

test('통계만 못 읽으면: 지금 상태 아래에 알리고, 다시 읽히면 알림이 사라진다. 배포 기록은 그대로 「마지막 배포」', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  for (let i = 0; i < 35; i++) 세상.손님(세상.때 - 60 * 분 + i * 61e3, 'ver-3', 200);
  await 틱();
  세상.통계탈 = 'internal error';
  await 틱(15 * 분);
  let d = await board.읽을것(), html = 화면(d);
  assert.deepEqual([d.통계멈춤, d.배포멈춤, d.토큰막힘], [true, false, false]);
  assert.match(지금아래(html), new RegExp(`통계를 못 읽고 있어요\\. 아래 통계는 ${때글(d.통계본때)}까지 본 값이에요\\.`));
  assert.match(지금칸(html), /터짐 · 통계 못 읽음/);
  assert.match(html, /<b>마지막 배포<\/b>/);
  세상.통계탈 = null;
  await 틱(15 * 분);
  d = await board.읽을것();
  html = 화면(d);
  assert.equal(d.통계멈춤, false);
  assert.doesNotMatch(html, /못 읽고 있어요/);
  assert.match(지금칸(html), /<dt>이레 동안 터짐<\/dt><dd>0번<\/dd>/);
});

test('평소 칸: 오늘이 30번 전이면 어제를 보여 주고 진짜 까닭을 적는다(쌓인 날이 모자란 것이 아니다)', async () => {
  const 세상 = 가짜세상(), { 함, board } = 판차리기(세상);
  세상.때 = Date.parse('2026-12-28T01:30:00+09:00');
  for (let i = 18; i <= 27; i++) await 쌓아둔(함, `2026-12-${i}`, 90, 200);
  await 함.put('q/2026-12-28', { 날: '2026-12-28', 받은때: 세상.때, 판: { v: { n: 6, 오류: 0, ms: Array(6).fill(200) } }, 뺀확인: 0, 확인수: 0, 잘림: false });
  let 글 = 화면(await board.읽을것()).replace(/<[^>]+>/g, ' ');
  assert.match(글, /어제는 평소와 같았어요\s+12\/27 · 요청 수 · 오류율 · 가운데값 · 느린 10% · 오늘은 요청 6번, 30번부터 견줘요/);
  assert.doesNotMatch(글, /앞선 이레가 다 차야/);
  // 어제가 평소와 달랐으면 그렇게 적는다
  await 쌓아둔(함, '2026-12-27', 400, 200);
  글 = 화면(await board.읽을것()).replace(/<[^>]+>/g, ' ');
  assert.match(글, /어제는 평소와 달랐어요\s+12\/27 · 요청 수 높음 · 오늘은 요청 6번/);
  // 어제도 못 견주면(30번이 안 됐고, 받다 만 날): 날이 모자란 것이 아니라 요청이 모자란 것이라고 적는다
  await 함.put('q/2026-12-27', { 날: '2026-12-27', 받은때: Date.parse('2026-12-27T15:00:00+09:00'), 판: { v: { n: 5, 오류: 0, ms: Array(5).fill(200) } }, 뺀확인: 0, 확인수: 0, 잘림: false });
  글 = 화면(await board.읽을것()).replace(/<[^>]+>/g, ' ');
  assert.match(글, /평소와 견주기는 아직 몰라요\s+오늘은 요청 6번, 30번부터 견줘요 · 어제도 아직 못 견줘요/);
});

test('확인까지 멈춘 「모름」 화면: 알림을 따로 더하지 않고(위 칸이 이미 말한다), 배포는 「마지막으로 본 배포」', async () => {
  const 세상 = 가짜세상(), { board, 틱 } = 판차리기(세상);
  await 틱();
  세상.때 += 40 * 분;
  const d = await board.읽을것(), html = 화면(d);
  assert.deepEqual([d.지금.상태, d.배포멈춤], ['모름', true]);
  assert.match(지금칸(html), /마지막으로 본 값/);
  assert.doesNotMatch(지금아래(html), /class="note"/);
  assert.match(html, /<b>마지막으로 본 배포<\/b>/);
});
