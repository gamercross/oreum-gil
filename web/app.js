// 오름길 첫 화면 — 진열대 위의 산. 옆에서 본 눈 산 하나를 면으로 접어 그린다. 그림 안에는 글자를 넣지 않는다.
//   길은 밝은 왼쪽 면을 지그재그로 오르고, 들머리 뒤의 점 아홉 개와 깃발이 티어 열 개다. 고른 사람의 값이 이름 칸 양옆에 나온다.
//   같이 볼 이름은 주소의 # 뒤에, 보스 체크는 이 브라우저(localStorage)에만 둔다. 둘 다 서버로 보내지 않는다.
//   서버에서 온 글은 모두 textContent로 넣는다(HTML로 풀지 않는다).
import { 표 } from '/lib/table.js';
import { 오름셈, 레벨점수, 날수, 날글 } from '/lib/climb.js';
import { 이름들_읽기, 이름들_쓰기, 이름_더하기, 이름_빼기, 시험이름, 시험인가 } from '/lib/share.js';
import { 후원주소 } from '/config.js';

const 시험 = 시험인가(location.search); // 주소의 ?demo=1 — 지어낸 캐릭터로 보는 중

const $ = (q) => document.querySelector(q);
const 티어들 = 표.티어.filter((t) => t.이름 !== '슈퍼챌린저'); // 열 개
const 문턱 = [0, ...티어들.map((t) => t.점수)];
const 수 = (n) => Number(n).toLocaleString('ko-KR');
const 월일 = (날) => `${Number(날.slice(5, 7))}/${Number(날.slice(8, 10))}`;

// 점수 → 산길 위 자리(0 = 들머리, 1 = 브론즈 … 10 = 챌린저). 티어 사이는 점수만큼 나눈다
function 자리(점수) {
  if (점수 === null || 점수 === undefined) return 0;
  for (let i = 0; i < 티어들.length; i++) if (점수 < 문턱[i + 1]) return i + (점수 - 문턱[i]) / (문턱[i + 1] - 문턱[i]);
  return 티어들.length;
}

// ── 그림 도우미 ──
const NS = 'http://www.w3.org/2000/svg';
const 채우기 = (e, 속, 아이들) => {
  for (const [k, v] of Object.entries(속)) { if (k === 'text') e.textContent = v; else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); }
  e.append(...아이들.filter((c) => c !== null && c !== undefined && c !== false));
  return e;
};
const s = (tag, 속 = {}, ...아이들) => 채우기(document.createElementNS(NS, tag), 속, 아이들);
const h = (tag, 속 = {}, ...아이들) => 채우기(document.createElement(tag), 속, 아이들);
const n1 = (v) => Math.round(v * 10) / 10;
const 꺾 = (ps) => 'M' + ps.map((p) => n1(p[0]) + ' ' + n1(p[1])).join('L');
// 꺾은선의 처음에서 f(0 ~ 1)만큼 간 점과 그때까지의 선
function 따라(ps, f) {
  const L = []; let 모두 = 0;
  for (let i = 1; i < ps.length; i++) { L.push(Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1])); 모두 += L[i - 1]; }
  let 남 = 모두 * Math.min(1, Math.max(0, f)); const 간 = [ps[0]];
  for (let i = 0; i < L.length; i++) {
    if (남 <= L[i]) { const r = L[i] ? 남 / L[i] : 0, p = [ps[i][0] + (ps[i + 1][0] - ps[i][0]) * r, ps[i][1] + (ps[i + 1][1] - ps[i][1]) * r]; 간.push(p); return { 점: p, 간 }; }
    남 -= L[i]; 간.push(ps[i + 1]);
  }
  return { 점: ps[ps.length - 1], 간 };
}

// ── 보스 체크: 이 브라우저에 남은 값을 읽기만 한다(누르는 곳은 아직 없다) ──
const 보스키 = (b) => b.난이도 + ' ' + b.이름;
function 보스읽기(이름) {
  let j = {};
  try { j = JSON.parse(localStorage.getItem('oreum:boss:v1') || '{}') || {}; } catch { j = {}; }
  const a = Object.hasOwn(j, 이름) && Array.isArray(j[이름]) ? j[이름] : [];
  return 표.점수표.보스.filter((b) => a.includes(보스키(b)));
}

// ── 서버의 답 → 그릴 값 ──
function 언제글(r, 시즌) {
  if (시즌.때 !== '중') return 시즌.때 === '전' ? `${월일(시즌.시작)}에 열려요` : '시즌이 끝났어요';
  const w = r.언제;
  if (w.앎) return `이 속도면 ${w.티어} ${월일(w.날)}쯤 (${w.시즌안 ? '추정' : '추정 · 시즌 뒤'})`;
  if (w.까닭 === '날모자람') return '사흘 뒤부터 날짜가 나와요';
  if (w.까닭 === '멈춤') return `${w.잰날}일째 그대로예요`;
  return w.말;
}
function 풀기(답, 예시 = false) {
  const r = 답.챌린저스 ? 오름셈(표, { 길: 답.길, 깬: 예시 ? [] : 보스읽기(답.이름) }) : null, 점수 = r ? r.점수 : null;
  return {
    이름: 답.이름, 예시, 가짜: !!답.가짜, 오름: 점수 !== null, 자리: 자리(점수),
    한줄: !r ? '챌린저스 월드 캐릭터가 아니에요' : 점수 === null ? '아직 길이 없어요' : `${r.티어 ?? '티어 전'} · ${수(점수)}점`,
    언제글: r ? 언제글(r, 답.시즌) : '',
  };
}
const 못푼 = (이름, 한줄) => ({ 이름, 예시: false, 가짜: false, 오름: false, 자리: 0, 한줄, 언제글: '' });

// 처음 온 사람에게 보여 줄 예시 한 명. 지어낸 길이고 서버를 부르지 않는다
const 예시길 = [[260, 10], [261, 60], [262, 80], [264, 5], [265, 20], [266, 40], [267, 30], [268, 10], [268, 90], [269, 70], [270, 40]];
const 예시사람 = 풀기({
  이름: '예시', 챌린저스: true, 가짜: false,
  시즌: { 시작: 표.시즌.시작, 끝: 표.시즌.끝, 일차: 예시길.length, 때: '중' },
  길: 예시길.map(([레벨, 경험치], i) => ({ 날: 날글(날수(표.시즌.시작) + i), 일차: i + 1, 레벨, 경험치, 레벨점수: 레벨점수(표, 레벨, 경험치) })),
}, true);

async function 받기(이름) {
  try {
    const res = await fetch('/api/climb?name=' + encodeURIComponent(이름) + (시험 ? '&demo=1' : ''));
    const j = await res.json();
    return res.ok ? { 답: j } : { 오류: typeof j.말 === 'string' ? j.말 : '받아 오지 못했어요.' };
  } catch { return { 오류: '서버에 닿지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.' }; }
}

// ── 산 ──
const svg = $('#peak'), 산말 = $('#peak-say'), who = $('#who'), 지금칸 = $('#now'), 언제칸 = $('#when');
const 면 = (ps, 색) => s('path', { d: 꺾(ps) + 'Z', fill: `var(--${색})` });
const 나무 = (x, y, k) => [면([[x, y - 34 * k], [x + 11 * k, y - 12 * k], [x - 11 * k, y - 12 * k]], 'pine'), 면([[x, y - 22 * k], [x + 14 * k, y], [x - 14 * k, y]], 'pine')];
const 길점 = [[92, 440], [164, 410], [104, 372], [182, 340], [124, 302], [196, 266], [152, 226], [205, 192], [180, 152], [208, 120], [205, 72]];
const 틈 = 0.3; // 점끼리 띄우는 거리(티어 한 칸 = 1). 점 하나의 너비쯤

// 바뀌지 않는 그림: 해 · 먼 산 · 큰 산의 면들 · 바위 · 나무 · 눈밭. 한 번만 붙이고, 처음 열 때 아래에서부터 차례로 선다
const 바탕 = [
  s('circle', { class: 'sun', cx: 322, cy: 108, r: 25, fill: 'var(--sun)' }),
  면([[8, 446], [58, 330], [92, 282], [124, 318], [150, 290], [200, 440]], 'far'),
  면([[250, 440], [296, 300], [334, 252], [362, 300], [396, 446]], 'far'),
  면([[205, 64], [224, 150], [214, 214], [236, 318], [224, 440], [380, 440], [340, 350], [316, 300], [288, 226], [262, 190], [240, 120]], 'shade'),
  면([[236, 318], [224, 440], [380, 440], [340, 350], [300, 334]], 'deep'),
  면([[205, 64], [168, 128], [140, 150], [112, 214], [84, 250], [58, 330], [24, 440], [224, 440], [236, 318], [214, 214], [224, 150]], 'lit'),
  면([[112, 214], [84, 250], [58, 330], [24, 440], [112, 440], [128, 334], [146, 262]], 'mid'),
  면([[262, 190], [288, 226], [268, 238]], 'rock'), 면([[300, 334], [340, 350], [316, 374]], 'rock'), 면([[140, 150], [112, 214], [134, 204]], 'rock'),
  ...나무(44, 446, 1), ...나무(72, 452, .7), ...나무(338, 446, 1.05), ...나무(366, 452, .75), ...나무(306, 452, .6),
  s('path', { d: 'M6 450C60 428 140 424 200 426S350 430 394 448C360 474 280 488 200 488S50 476 6 450Z', fill: 'var(--lit)' }),
];
바탕.forEach((e, i) => { e.classList.add('rise'); e.style.animationDelay = (i === 바탕.length - 1 ? 0 : 60 + i * 22) + 'ms'; }); // 눈밭이 먼저, 나머지는 뒤에서 앞으로
const 길층 = s('g');
svg.append(...바탕, 길층);
const 첫긋기 = performance.now() + 550; // 산이 선 뒤에 길을 긋는다
const 엑스 = () => s('svg', { viewBox: '0 0 12 12', 'aria-hidden': 'true' }, s('path', { d: 'M2.5 2.5l7 7M9.5 2.5l-7 7' }));

// 같은 곳에 선 사람들이 한 점으로 포개지지 않게, 앞사람 뒤로 한 칸씩 줄을 세운다(맨 앞사람은 제자리)
function 줄세우기(오른) {
  const 선 = new Map(); let 앞 = Infinity;
  for (const p of 오른.slice().sort((a, b) => b.자리 - a.자리)) { 앞 = Math.min(p.자리, 앞 - 틈); 선.set(p.이름, 앞); }
  const 밀림 = Math.max(0, -앞); // 들머리 아래로 내려간 만큼 모두 올린다
  for (const [k, v] of 선) 선.set(k, v + 밀림);
  return 선;
}

// 길 위의 움직임은 둘이다: 길이 바뀌면 들머리에서부터 긋기, 새로 온 사람의 점이 서기.
//   답이 잇달아 와서 다시 그려도 끊기지 않게, 시작한 때를 적어 두고 그만큼 지난 데서 잇는다
const 긋는시간 = 900, 서는시간 = 800;
const 잇기 = (e, 이름, 시작, 길이) => { const 지남 = performance.now() - 시작; if (지남 < 길이) { e.classList.add(이름); e.style.animationDelay = Math.round(-지남) + 'ms'; } return e; };
let 고른 = null, 본이름들 = null, 본멀리 = null, 그은때 = 0; const 선때 = new Map();
function 그리기(사람들) {
  사람들 = 사람들.map((p, i) => ({ ...p, c: i }));
  const 새 = 본이름들 && 사람들.find((p) => !본이름들.includes(p.이름));
  if (새) 고른 = 새.이름; else if (!사람들.some((p) => p.이름 === 고른)) 고른 = 사람들[0].이름; // 새로 넣은 이름을 먼저 보여 준다
  본이름들 = 사람들.map((p) => p.이름);
  const 본 = 사람들.find((p) => p.이름 === 고른), 오른 = 사람들.filter((p) => p.오름), 선 = 줄세우기(오른);
  const 멀리 = Math.max(0, ...오른.map((p) => p.자리)) / 10, g = [];
  g.push(s('path', { class: 'path todo', d: 꺾(길점) }));
  if (멀리 !== 본멀리) { 본멀리 = 멀리; 그은때 = Math.max(performance.now(), 첫긋기); }
  if (멀리 > 0) g.push(잇기(s('path', { class: 'path', pathLength: 1, d: 꺾(따라(길점, 멀리).간) }), 'draw', 그은때, 긋는시간));
  for (let i = 0; i < 10; i++) { const [x, y] = 따라(길점, i / 10).점; g.push(s('circle', { class: 'stop' + (멀리 >= i / 10 - 1e-9 ? ' done' : ''), cx: n1(x), cy: n1(y), r: 4.5 })); }
  g.push(s('path', { class: 'pole', d: 'M205 72v-36' }), s('path', { d: 'M206.5 36l24 8l-24 9Z', fill: 'var(--flag)' }));
  for (const p of 오른.slice().sort((a, b) => (a.이름 === 고른) - (b.이름 === 고른))) {
    const [x, y] = 따라(길점, 선.get(p.이름) / 10).점, 나 = p.이름 === 고른;
    if (!선때.has(p.이름)) 선때.set(p.이름, Math.max(performance.now(), 첫긋기));
    const 점 = 잇기(s('circle', { class: 'pin', 'data-c': p.c, cx: n1(x), cy: n1(y), r: 나 ? 10 : 7 }), 'new', 선때.get(p.이름), 서는시간);
    점.addEventListener('click', () => { 고른 = p.이름; 내보내기(); });
    g.push(점);
  }
  for (const k of [...선때.keys()]) if (!오른.some((p) => p.이름 === k)) 선때.delete(k);
  길층.replaceChildren(...g);
  산말.textContent = 오른.length ? 오른.map((p) => `${p.이름}: ${p.한줄}`).join(', ') : '시즌 산. 아래에서 꼭대기까지 티어 열 곳';
  지금칸.textContent = 본.한줄; 언제칸.textContent = 본.언제글;
  who.replaceChildren(...사람들.map((p) => {
    const 고르기 = h('button', { class: 'pick', type: 'button', 'aria-pressed': String(p.이름 === 고른) }, h('span', { class: 'dot' }), h('span', { text: p.이름 }));
    고르기.addEventListener('click', () => { 고른 = p.이름; 내보내기(); who.querySelector('[aria-pressed="true"]').focus(); });
    const 빼기 = !p.예시 && h('button', { class: 'out', type: 'button', 'aria-label': `${p.이름} 빼기` }, 엑스());
    if (빼기) 빼기.addEventListener('click', () => { location.hash = 이름들_쓰기(이름_빼기(이름들_읽기(location.hash), p.이름)); $('#name').focus(); });
    return h('li', { 'data-c': p.c }, 고르기, 빼기);
  }));
}

// ── 켜기: 이름 칸 · 주소의 # 뒤 · 서버를 잇는다 ──
const 까닭말 = { 꼴: '이름은 한글 · 영문 · 숫자로 12자까지예요.', 있음: '이미 보고 있는 이름이에요.', 꽉참: '여섯 명까지 같이 볼 수 있어요.' };
const 받은 = new Map(), 칸 = $('#name'), 말 = $('#say');
function 내보내기() {
  const 사람들 = 이름들_읽기(location.hash).map((n) => 받은.get(n)).filter(Boolean);
  document.documentElement.dataset.fake = 시험 || 사람들.some((p) => p.가짜) ? '1' : '0';
  그리기(사람들.length ? 사람들 : [예시사람]);
}
function 다시() {
  const 이름들 = 이름들_읽기(location.hash);
  for (const k of [...받은.keys()]) if (!이름들.includes(k)) 받은.delete(k);
  for (const 이름 of 이름들) {
    if (받은.has(이름)) continue;
    받은.set(이름, 못푼(이름, '받아 오는 중이에요'));
    받기(이름).then(({ 답, 오류 }) => {
      if (!받은.has(이름)) return;
      받은.set(이름, 답 ? 풀기(답) : 못푼(이름, 오류));
      내보내기();
    });
  }
  내보내기();
}
$('#ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const { 이름들, 까닭 } = 이름_더하기(이름들_읽기(location.hash), 칸.value);
  말.textContent = 까닭 ? 까닭말[까닭] : '';
  if (까닭) { 칸.setAttribute('aria-invalid', 'true'); 칸.focus(); return; }
  칸.removeAttribute('aria-invalid');
  칸.value = '';
  location.hash = 이름들_쓰기(이름들);
});
칸.addEventListener('input', () => { 칸.removeAttribute('aria-invalid'); 말.textContent = ''; });
addEventListener('hashchange', 다시);
if (시험) {
  $('#demo').hidden = false;
  document.title = '[시험용] ' + document.title;
  if (!이름들_읽기(location.hash).length) 칸.value = 시험이름; // 「산길 보기」만 누르면 된다
}
다시();

const 복사 = $('#copy');
복사.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); 복사.textContent = '복사했어요'; } catch { 복사.textContent = '주소창에서 복사해 주세요'; }
  setTimeout(() => { 복사.textContent = '주소 복사'; }, 1800);
});

// 후원 칸: 받는 곳 주소(web/config.js)가 https 주소일 때만 보인다
try {
  const u = new URL(후원주소);
  if (u.protocol === 'https:') { $('#give a').href = u.href; $('#give').hidden = false; }
} catch { /* 비어 있거나 주소 꼴이 아니면 칸을 두지 않는다 */ }
