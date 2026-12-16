// 눈 산 하나를 면으로 접어 그린다. 그림 안에는 글자를 넣지 않는다. 첫 쪽과 캐릭터 쪽이 같이 쓴다.
//   길은 밝은 왼쪽 면을 지그재그로 오르고, 들머리 뒤의 점 아홉 개와 깃발이 티어 열 개다.
import { 표 } from '/lib/table.js';
import { s } from '/view.js';

const 티어들 = 표.티어.filter((t) => t.이름 !== '슈퍼챌린저'); // 열 개
const 문턱 = [0, ...티어들.map((t) => t.점수)];
// 점수 → 산길 위 자리(0 = 들머리, 1 = 브론즈 … 10 = 챌린저). 티어 사이는 점수만큼 나눈다
export function 자리(점수) {
  if (점수 === null || 점수 === undefined) return 0;
  for (let i = 0; i < 티어들.length; i++) if (점수 < 문턱[i + 1]) return i + (점수 - 문턱[i]) / (문턱[i + 1] - 문턱[i]);
  return 티어들.length;
}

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

// ── 산 ──
const 면 = (ps, 색) => s('path', { d: 꺾(ps) + 'Z', fill: `var(--${색})` });
const 나무 = (x, y, k) => [면([[x, y - 34 * k], [x + 11 * k, y - 12 * k], [x - 11 * k, y - 12 * k]], 'pine'), 면([[x, y - 22 * k], [x + 14 * k, y], [x - 14 * k, y]], 'pine')];
const 길점 = [[92, 440], [164, 410], [104, 372], [182, 340], [124, 302], [196, 266], [152, 226], [205, 192], [180, 152], [208, 120], [205, 72]];
const 틈 = 0.3; // 점끼리 띄우는 거리(티어 한 칸 = 1). 점 하나의 너비쯤

// 바뀌지 않는 그림: 해 · 먼 산 · 큰 산의 면들 · 바위 · 나무 · 눈밭. 한 번만 붙이고, 처음 열 때 아래에서부터 차례로 선다
const 바탕 = () => [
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

// svg에 산을 세우고, 「사람들」을 받아 길과 점을 다시 그리는 함수를 돌려준다
export function 산(svg, 누르면) {
  const 것 = 바탕();
  것.forEach((e, i) => { e.classList.add('rise'); e.style.animationDelay = (i === 것.length - 1 ? 0 : 60 + i * 22) + 'ms'; }); // 눈밭이 먼저, 나머지는 뒤에서 앞으로
  const 길층 = s('g');
  svg.append(...것, 길층);
  const 첫긋기 = performance.now() + 550; // 산이 선 뒤에 길을 긋는다
  let 본멀리 = null, 그은때 = 0; const 선때 = new Map();
  return (사람들, 고른) => {
    const 오른 = 사람들.filter((p) => p.오름), 선 = 줄세우기(오른);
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
      점.addEventListener('click', () => 누르면(p.이름));
      g.push(점);
    }
    for (const k of [...선때.keys()]) if (!오른.some((p) => p.이름 === k)) 선때.delete(k);
    길층.replaceChildren(...g);
  };
}
