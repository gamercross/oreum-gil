// 캐릭터 쪽 /c/<이름>. 새로 고치거나 주소를 복사해 열어도 같은 쪽이 나온다. 같이 볼 이름은 # 뒤에 둔다.
import { 이름들_읽기, 이름들_쓰기, 이름_더하기, 이름_빼기, 이름말, 캐릭터주소, 주소이름 } from '/lib/share.js';
import * as 셈 from '/lib/next.js';
import { 시험 } from '/nav.js';
import { 산 } from '/mountain.js';
import { 받기, 풀기, 못푼, 깬보스, 루트받기, 통계받기, 비우기 } from '/climb-data.js';
import { 기록비우기 } from '/history.js';
import { $, h, s as 그림, 수, 그대로, 저장, 알림 } from '/view.js';
import * as 묶음 from '/sections.js';
import { 풀이달기 } from '/words.js';
import { 낀템비교 } from '/lib/mine.js';

const 이름 = 주소이름(location.pathname);
const 받은 = new Map(); // 이름 → { 답 } | { 오류 } | null(받는 중)
let 고른 = 이름;
let 루트들 = null; // 받기 전에는 null
let 통계; // 랭킹 통계. 받기 전 undefined, 못 받으면 null
const 까닭말 = { 있음: '이미 이 산에 있는 이름이에요.', 꽉참: '여섯 명까지 같이 볼 수 있어요.' };

const 그리기 = 산($('#peak'), (n) => { 고른 = n; 다시(); });
const 사람들 = () => [이름, ...이름들_읽기(location.hash).filter((n) => n !== 이름)].slice(0, 6);
const 속 = (id) => document.querySelector(`#sec-${id} .body`);
const 요약 = (id, 말) => { document.querySelector(`#sec-${id} .sum`).textContent = 말; };
const 채움 = (e, 것) => e.replaceChildren(...것.flat().filter(Boolean));

function 산그림(사람) {
  const 목록 = 사람.map((n, i) => { const r = 받은.get(n); return { ...(!r ? 못푼(n, '받아 오는 중이에요') : r.답 ? 풀기(r.답) : 못푼(n, '값을 받지 못했어요')), c: i }; });
  if (!사람.includes(고른)) 고른 = 이름;
  그리기(목록, 고른);
  const 본 = 목록.find((p) => p.이름 === 고른);
  $('#peak-say').textContent = 목록.filter((p) => p.오름).map((p) => `${p.이름}: ${p.한줄}`).join(', ') || '시즌 산';
  $('#now').textContent = 본.한줄;
  $('#when').textContent = 본.언제글;
  $('#who').replaceChildren(...(목록.length > 1 ? 목록.map((p) => {
    const 고르기 = h('button', { class: 'pick', type: 'button', 'aria-pressed': String(p.이름 === 고른), 'data-f': 'pick ' + p.이름 }, h('span', { class: 'dot' }), h('span', { text: p.이름 }));
    고르기.addEventListener('click', () => { 고른 = p.이름; 다시(); });
    const 빼기 = p.이름 !== 이름 && h('button', { class: 'out', type: 'button', 'aria-label': `${p.이름} 빼기` }, 그림('svg', { viewBox: '0 0 12 12', 'aria-hidden': 'true' }, 그림('path', { d: 'M2.5 2.5l7 7M9.5 2.5l-7 7' })));
    if (빼기) 빼기.addEventListener('click', () => { location.hash = 이름들_쓰기(이름_빼기(이름들_읽기(location.hash), p.이름)); $('#name').focus(); });
    return h('li', { 'data-c': p.c }, 고르기, 빼기);
  }) : []));
}

function 다시() {
  그대로(() => {
    const 사람 = 사람들(), r = 받은.get(이름), 답 = r?.답 ?? null;
    산그림(사람);
    document.documentElement.dataset.fake = 시험 || 답?.가짜 ? '1' : '0';
    묶음.목표단추($('#goals'), 다시);

    const 없는 = r && !답 && r.상태 === 404;
    document.body.classList.toggle('missing', !!없는);
    $('#retry').hidden = !(r && !답 && !없는);
    if (!r) return;

    const s = 셈.상태(답, 답 ? 깬보스(이름) : []), ctx = { 이름, s, 목표id: 저장.목표(), 읽기만: false, 다시, 시험: !!(시험 || 답?.가짜), 루트들: 루트들 ?? [], 루트: 루트들?.find((c) => c.id === 저장.루트(이름)) ?? null,
      직업: 답?.직업 ?? null, 장비: 답?.장비 ?? null, 심볼: 답?.심볼 ?? null, 헥사: 답?.헥사 ?? null, 헥사스탯: 답?.헥사스탯 ?? null, 소식: 답?.소식 ?? null, 오늘: 답 ? 셈.한국때(답.받은때).slice(0, 10) : null, 통계,
      때: 답 && (시험 || 답.가짜) ? Date.parse(답.받은때) : Date.now() }; // 지어낸 화면은 지어낸 「오늘」로 센다
    if (없는) {
      $('#line').textContent = `「${이름}」 캐릭터를 보여 드릴 수 없어요.`;
      $('#next').textContent = r.오류;
      return;
    }
    if (!답) {
      $('#line').textContent = r.오류;
      $('#next').textContent = '캐릭터 값 없이 1일차부터의 계획을 보여 드려요.';
    } else if (!답.챌린저스) {
      $('#line').textContent = `${이름}은 챌린저스 월드 캐릭터가 아니에요.`;
      $('#next').textContent = '챌린저스에서 새로 시작할 때의 계획을 보여 드려요.';
    } else {
      const 줄 = 셈.한줄(s, ctx.목표id, 저장.했음(이름), 저장.재화(이름).환산);
      $('#line').textContent = 줄.앞;
      // 루트를 골랐으면 「다음」도 그 길의 것
      const 다음 = ctx.루트 ? 묶음.할목록(ctx)[0] : null;
      $('#next').textContent = ctx.루트 ? (다음 ? `다음: ${다음.말}` : '') : 줄.뒤;
    }
    $('#say').textContent = 답 ? (답.알림 || []).join(' ') : '';
    $('#who-name').textContent = 이름;

    채움($('#todo'), [답?.챌린저스 ? h('p', { class: 'basis', text: `${s.레벨}레벨 · ${수(s.점수)}점${답.직업 && 답.직업 !== '히어로' ? ' · 계획은 히어로 기준이에요' : ''}` }) : null, 묶음.할일(ctx)]);
    채움($('#ways'), [...묶음.갈래칸(ctx), ...묶음.맞춤칸(ctx), h('h3', { text: '영상 루트' }), ...(루트들 ? 묶음.루트카드들(ctx) : [h('p', { text: '루트 카드를 받는 중이에요.' })])]);
    채움(속('week'), 묶음.일주일(ctx));
    채움(속('gear'), 묶음.템(ctx));
    채움(속('time'), 묶음.시간줄(ctx));
    채움(속('hw'), 묶음.환산칸(ctx, 답?.능력치 ?? null));
    채움(속('genesis'), 묶음.해방칸(ctx));
    요약('genesis', 루트들 ? 묶음.해방칸.한줄(루트들) : '최단 해방 주차');
    채움(속('goods'), 묶음.재화칸(ctx));
    채움(속('grow'), 묶음.성장그림(ctx, 답?.길 ?? []));
    채움(속('rank'), 묶음.랭킹칸({ 통계, 루트들: 루트들 ?? [], 내: { 주: 셈.주차(s.지금.slice(0, 10)), 레벨: s.레벨 } }));
    const 끝주 = 통계?.주?.at(-1);
    요약('rank', 끝주 ? `${끝주.주}주차 랭킹 상위 중앙값 ${끝주.중앙}레벨` : '실제로 앞선 사람들의 레벨 · 장비');
    const w = 셈.시간줄(ctx.목표id)[셈.주차(s.지금.slice(0, 10)) - 1];
    요약('time', `${w.주}주차 · ${w.템}`);
    const 바꿀 = 낀템비교(ctx.목표id, ctx.장비, ctx.심볼)?.다음;
    요약('gear', 바꿀 ? `다음에 바꿀 부위 · ${바꿀.부위}` : '이때 이 템');
    // 낱말 옆 「?」: 다 그린 다음에 붙인다. 접힌 묶음의 제목에 든 낱말은 펼친 칸 맨 위에
    풀이달기($('#next'), 'lead', $('#line').textContent);
    풀이달기($('#todo'), 'todo');
    풀이달기($('#ways'), 'ways');
    for (const d of document.querySelectorAll('.wide > .sec')) 풀이달기(d.querySelector('.body'), d.id, d.querySelector('summary').textContent);
  });
}

function 불러오기() {
  for (const n of 사람들()) {
    if (받은.has(n)) continue;
    받은.set(n, null);
    받기(n, n === 이름).then((r) => { 받은.set(n, r); 다시(); });
  }
  다시();
}

if (!이름) {
  $('#line').textContent = 이름말();
  $('#fresh').hidden = true; // 받을 것이 없다
  $('#who-name').textContent = '없는 주소';
  document.body.classList.add('missing');
} else {
  document.title = (시험 ? '[시험용] ' : '') + `${이름} — 오름길`;
  $('#who-name').textContent = 이름;
  addEventListener('hashchange', 불러오기);
  // 열어 둔 채 0시가 지나면 오늘 · 이번 주 체크를 다시 그린다. 서버에는 묻지 않는다
  let 본날 = 셈.날열쇠(Date.now());
  const 날바뀜 = () => { const 날 = 셈.날열쇠(Date.now()); if (날 !== 본날) { 본날 = 날; 다시(); } };
  document.addEventListener('visibilitychange', 날바뀜);
  setInterval(날바뀜, 60000);
  불러오기();
  루트받기().then((a) => { 루트들 = a; 다시(); });
  통계받기().then((t) => { 통계 = t; 다시(); });
}

const 칸 = $('#name'), 말 = $('#say');
$('#ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const { 이름들, 까닭 } = 이름_더하기([], 칸.value);
  if (까닭) { 말.textContent = 까닭말[까닭] ?? 이름말(칸.value); 칸.setAttribute('aria-invalid', 'true'); 칸.focus(); return; }
  location.assign(캐릭터주소(이름들[0], 시험));
});
$('#together').addEventListener('click', () => {
  if (!이름) return;
  const 더 = 이름들_읽기(location.hash).filter((n) => n !== 이름);
  const { 이름들, 까닭 } = 이름_더하기([이름, ...더], 칸.value);
  말.textContent = 까닭 ? 까닭말[까닭] ?? 이름말(칸.value) : '';
  if (까닭) { 칸.setAttribute('aria-invalid', 'true'); 칸.focus(); return; }
  칸.value = '';
  location.hash = 이름들_쓰기(이름들.slice(1));
});
칸.addEventListener('input', () => { 칸.removeAttribute('aria-invalid'); 말.textContent = ''; });
$('#retry').addEventListener('click', () => { 받은.delete(이름); 불러오기(); });
// 이 브라우저에 받아 둔 조회 답 · 통계 · 강화 기록을 지우고 다시 받는다
$('#fresh').addEventListener('click', () => {
  if (!이름) return;
  비우기(); 기록비우기(); 받은.clear(); 불러오기();
  통계받기().then((t) => { 통계 = t; 다시(); });
  알림('이 브라우저에 받아 둔 것을 지우고 다시 받아요.');
});
