// 얼굴 가 — 지도 한 장. 위에서 내려다본 등산 지도: 띠 하나가 티어 하나, 길은 들머리(위)에서 꼭대기(아래)로 굽이친다.
//   띠의 색 · 굽이 · 깃발까지 모두 여기서 셈해 그린다(남의 그림을 쓰지 않는다).
import { 켜기, 티어들, 수, s, h, n1, 꺾 } from '/_시안/common.js';

const svg = document.querySelector('#trail'), who = document.querySelector('#who'), 말 = document.querySelector('#trail-say');
const 섞기 = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const 종이 = '#e3e2da', 풀 = '#b7c8be', 볼 = '#d6c4b8', 눈 = '#f3f1ea';
const 띠색 = (i) => (i <= 0 ? 종이 : i <= 5 ? 섞기(종이, 풀, i / 5) : i <= 8 ? 섞기(풀, 볼, (i - 5) / 3) : 섞기(볼, 눈, (i - 8) / 2));

// 지도의 꼴. 꼭대기를 가운데 아래에 두고, 띠는 위로 길게 퍼진다
function 지도꼴(W) {
  const 위 = 940, 아래 = 150, cx = W / 2, cy = 40 + 위, H = cy + 아래 + 16;
  const p = Math.log(Math.min(0.9, Math.max(0.05, (0.64 * W - 아래) / (위 - 아래)))) / Math.log(0.5);
  const 출 = (i, th) => 1 + 0.035 * Math.sin(3 * th + i * 1.3) + 0.025 * Math.sin(5 * th + i * 2.1);
  const R = (t, th) => { const i0 = Math.floor(t), f = t - i0; return (아래 + (위 - 아래) * ((1 - Math.sin(th)) / 2) ** p) * (1 - 0.094 * t) * (출(i0, th) * (1 - f) + 출(Math.min(10, i0 + 1), th) * f); };
  const 점 = (t, th) => [cx + R(t, th) * Math.cos(th), cy + R(t, th) * Math.sin(th)];
  const 띠 = (i) => { const ps = []; for (let d = 0; d < 360; d += 4) ps.push(점(i, d * Math.PI / 180)); return ps; };
  // 길: 좌우로 굽이치며 띠를 하나씩 건넌다. t가 정수인 곳이 띠의 가장자리 = 티어
  const 길점 = (t) => {
    const 옆 = 0.7 * Math.min(R(t, 0), R(t, Math.PI)), X = Math.max(-옆, Math.min(옆, 0.23 * W * Math.sin(1.15 * t + 0.5) * (1 - 0.93 * (t / 10) ** 2)));
    const 쪽 = X < 0 ? -1 : 1, f = (a) => R(t, -Math.PI / 2 + 쪽 * a) * Math.sin(a) - Math.abs(X);
    let 낮 = 0, 높 = 0; while (높 < 1.5 && f(높) < 0) { 낮 = 높; 높 += 0.03; }
    for (let k = 0; k < 24; k++) { const 가운데 = (낮 + 높) / 2; if (f(가운데) < 0) 낮 = 가운데; else 높 = 가운데; }
    return 점(t, -Math.PI / 2 + 쪽 * 높);
  };
  return { H, cx, 띠, 길점 };
}

function 지도(판) {
  const W = svg.parentElement.clientWidth; if (!W) return;
  const { H, cx, 띠, 길점 } = 지도꼴(W), 오른 = 판.사람들.map((p, i) => ({ ...p, c: i })).filter((p) => p.상태 === '됨' && p.챌린저스 && p.점수 !== null);
  const 멀리 = Math.max(0, ...오른.map((p) => p.자리));
  svg.setAttribute('viewBox', `0 0 ${W} ${n1(H)}`);
  const g = [];
  for (let i = 1; i <= 10; i++) g.push(s('path', { d: 꺾(띠(i)) + 'Z', fill: 띠색(i) }));
  for (let y = 300; y < H; y += 600) g.push(s('rect', { class: 'fold', x: 0, y, width: W, height: 300 })); // 접힌 자국
  const 선 = (a, b) => { const ps = []; for (let t = a; t < b; t += 0.04) ps.push(길점(t)); ps.push(길점(b)); return 꺾(ps); };
  g.push(s('path', { class: 'path todo', d: 선(멀리, 10) }));
  if (멀리 > 0) g.push(s('path', { class: 'path', d: 선(0, 멀리) }));
  // 들머리 · 티어 열 곳. 마스터부터는 힐데를 깨야 해서 마름모
  const 놓인 = [];
  const 글 = (x, y, 넓이, 색, ...칸) => { const 자리칸 = (오) => [오 ? x + 12 : x - 16 - 넓이, y - 14, 넓이 + 4], 겹침 = (r) => 놓인.some((q) => r[0] < q[0] + q[2] && q[0] < r[0] + r[2] && Math.abs(r[1] - q[1]) < 26);
    let 오른쪽 = x >= cx ? x + 22 + 넓이 <= W : x - 22 - 넓이 < 0; if (겹침(자리칸(오른쪽)) && !겹침(자리칸(!오른쪽))) 오른쪽 = !오른쪽; 놓인.push(자리칸(오른쪽)); return 글줄(x, y, 오른쪽, 색, ...칸); };
  const 글줄 = (x, y, 오른쪽, 색, ...칸) => s('text', { x: n1(x + (오른쪽 ? 16 : -16)), y: n1(y + 5), 'text-anchor': 오른쪽 ? 'start' : 'end', stroke: 색, 'stroke-width': 5, 'stroke-linejoin': 'round', 'paint-order': 'stroke' }, ...칸);
  const [sx, sy] = 길점(0);
  g.push(s('circle', { class: 'stop done', cx: n1(sx), cy: n1(sy), r: 6 }), 글(sx, sy, 92, 종이, s('tspan', { class: 'tier', text: '들머리' }), s('tspan', { class: 'pts', dx: 6, text: '12.17' })));
  티어들.forEach((t, k) => {
    const i = k + 1, [x, y] = 길점(i), 됨 = 멀리 >= i - 1e-9, 꼴 = t.힐데
      ? s('rect', { class: 'gem' + (됨 ? ' done' : ''), x: n1(x - 7), y: n1(y - 7), width: 14, height: 14, transform: `rotate(45 ${n1(x)} ${n1(y)})` })
      : s('circle', { class: 'stop' + (됨 ? ' done' : ''), cx: n1(x), cy: n1(y), r: 6.5 });
    g.push(꼴, 글(x, y, t.이름.length * 15 + 수(t.점수).length * 7.6 + 8, 띠색(i), s('tspan', { class: 'tier', text: t.이름 }), s('tspan', { class: 'pts', dx: 6, text: 수(t.점수) })));
  });
  const [tx, ty] = 길점(10);
  g.push(s('path', { class: 'pole', d: `M${n1(tx)} ${n1(ty - 12)}v-30` }), s('path', { class: 'flag', d: `M${n1(tx + 1.5)} ${n1(ty - 42)}l22 7l-22 8Z` }));
  svg.replaceChildren(말, ...g);
  // 사람들: 점 하나와 이름표. 이름표끼리 겹치면 아래로 민다
  for (const p of 오른.slice().sort((a, b) => a.자리 - b.자리)) {
    const [x, y] = 길점(p.자리), 이름 = s('text', { class: 'tagtext', text: p.이름 });
    svg.append(s('circle', { class: 'pin', 'data-c': p.c, cx: n1(x), cy: n1(y), r: 9 }), 이름);
    const w = 이름.getComputedTextLength() + 18, 오른쪽 = x >= cx; let bx = 오른쪽 ? x - 18 - w : x + 18, by = y - 36;
    bx = Math.max(6, Math.min(W - w - 6, bx));
    while (놓인.some((r) => bx < r[0] + r[2] + 4 && r[0] < bx + w + 4 && by < r[1] + 30 && r[1] < by + 30)) by += 30;
    놓인.push([bx, by, w]);
    이름.setAttribute('x', n1(bx + 9)); 이름.setAttribute('y', n1(by + 18));
    svg.insertBefore(s('rect', { class: 'tag', 'data-c': p.c, x: n1(bx), y: n1(by), width: n1(w), height: 26 }), 이름);
  }
  말.textContent = 오른.length ? 오른.map((p) => `${p.이름}: ${p.한줄}`).join(', ') : '시즌 산길 지도. 들머리에서 챌린저까지 티어 열 곳';
}

let 손잡이;
function 그리기(판) {
  who.replaceChildren(...판.사람들.map((p, i) => h('li', { 'data-c': i },
    h('span', { class: 'dot' }), h('b', { text: p.이름 }), h('span', { class: 'is', text: p.한줄 + (p.언제짧게 ? ' → ' + p.언제짧게 : '') }),
    !p.예시 && (() => { const b = h('button', { type: 'button', 'aria-label': `${p.이름} 빼기`, text: '×' }); b.addEventListener('click', () => 손잡이.빼기(p.이름)); return b; })())));
  지도(판);
}
손잡이 = 켜기({ 그리기 });
if (document.fonts) document.fonts.ready.then(() => 손잡이.다시그리기());
