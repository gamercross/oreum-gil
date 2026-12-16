// 얼굴 다 — 능선. 날마다 오른 길이 그대로 산의 능선이 된다(가로 = 시즌의 날, 세로 = 티어).
//   마지막 점에서 다음 티어의 줄까지 점선이 「이 속도면 언제」다. 값은 모두 서버의 길과 lib/climb.js의 셈에서 온다.
import { 켜기, 표, 티어들, 수, 월일, s, h, n1, 꺾 } from '/_시안/common.js';
import { 날수, 날글 } from '/lib/climb.js';

const svg = document.querySelector('#ridge'), 말 = document.querySelector('#ridge-say'), who = document.querySelector('#who'), 복사 = document.querySelector('#copy');
const 날짜 = (일차) => 월일(날글(날수(표.시즌.시작) + 일차 - 1));

function 능선(판) {
  const W = Math.round(svg.getBoundingClientRect().width); if (!W) return;
  const 좁 = W < 560, H = 좁 ? 340 : 380, L = 좁 ? 12 : 4, R = 좁 ? 84 : 124, T = 30, B = 34;
  const 오른 = 판.사람들.map((p, i) => ({ ...p, c: i })).filter((p) => p.상태 === '됨' && p.챌린저스 && p.길.length);
  const 오늘 = Math.max(1, ...오른.map((p) => p.길.at(-1).일차)), 닿는날 = Math.max(0, ...오른.map((p) => (p.언제 ? p.언제.일차 : 0)));
  const 끝날 = Math.min(91, Math.max(21, 오늘 + 7, 닿는날 + 3)), 높이 = Math.min(10, Math.max(3, Math.ceil(Math.max(0, ...오른.map((p) => Math.max(p.자리, p.언제 ? p.언제.자리 : 0)))) + 1));
  const x = (d) => L + (Math.min(끝날, d) - 1) / (끝날 - 1) * (W - L - R), y = (f) => T + (1 - Math.min(높이, f) / 높이) * (H - T - B);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const g = [];
  // 티어의 줄과 이름
  for (let i = 1; i <= 높이; i++) {
    g.push(s('path', { class: 'grid', d: `M${L} ${n1(y(i))}H${W - R + 6}` }),
      s('text', { x: W - R + 12, y: n1(y(i) + 4.5) }, s('tspan', { class: 'tier', text: 티어들[i - 1].이름 }), !좁 && s('tspan', { class: 'soft', dx: 5, text: 수(티어들[i - 1].점수) })));
  }
  if (높이 < 10) g.push(s('text', { class: 'soft', x: L, y: 16, text: `위로 ${10 - 높이}티어 더, 꼭대기는 챌린저` }));
  // 능선: 높은 사람이 뒤에
  for (const p of 오른.slice().sort((a, b) => b.자리 - a.자리)) {
    const 점 = p.길.map((q) => [x(q.일차), y(q.자리)]);
    g.push(s('path', { class: 'ridge', 'data-c': p.c, d: 꺾([[점[0][0], y(0)], ...점, [점.at(-1)[0], y(0)]]) + 'Z' }), s('path', { class: 'cap', d: 꺾(점.map((q) => [q[0], q[1] + 1.75])) }));
  }
  g.push(s('rect', { class: 'ground', x: L, y: n1(y(0)), width: W - L - R + 6, height: 5 }));
  // 날짜: 첫날 · 이레마다 · 오늘
  const 오늘x = x(오늘);
  for (let d = 1; d <= 끝날; d += 7) if (Math.abs(x(d) - 오늘x) > 52) g.push(s('text', { class: 'soft', x: n1(x(d)), y: H - 10, 'text-anchor': d === 1 ? 'start' : 'middle', text: 날짜(d) }));
  g.push(s('text', { class: 'today', x: n1(오늘x), y: H - 10, 'text-anchor': 'middle', text: `오늘 ${날짜(오늘)}` }));
  // 이 속도면: 마지막 점 → 다음 티어의 줄. 그리고 지금 자리와 이름
  const 이름줄 = [];
  for (const p of 오른.slice().sort((a, b) => a.자리 - b.자리)) {
    const 끝 = [x(p.길.at(-1).일차), y(p.자리)];
    if (p.언제 && p.언제.일차 <= 끝날) {
      const 닿 = [x(p.언제.일차), y(p.언제.자리)];
      g.push(s('path', { class: 'ahead', 'data-c': p.c, d: 꺾([끝, 닿]) }), s('circle', { class: 'goal', 'data-c': p.c, cx: n1(닿[0]), cy: n1(닿[1]), r: 5 }),
        s('text', { class: 'eta', 'data-c': p.c, x: n1(닿[0]), y: n1(닿[1] - 12), 'text-anchor': 'middle', text: 월일(p.언제.날) + '쯤' }));
    }
    let ny = 끝[1] - 14; while (이름줄.some((q) => Math.abs(q[0] - 끝[0]) < 70 && Math.abs(q[1] - ny) < 17)) ny -= 17;
    이름줄.push([끝[0], ny]);
    g.push(s('circle', { class: 'pin', 'data-c': p.c, cx: n1(끝[0]), cy: n1(끝[1]), r: 7 }), s('text', { class: 'name', 'data-c': p.c, x: n1(끝[0] - 10), y: n1(ny), 'text-anchor': 'end', text: p.이름 }));
  }
  svg.replaceChildren(말, ...g);
  말.textContent = 오른.length ? 오른.map((p) => `${p.이름}: ${p.한줄}. ${p.언제글}`).join(' / ') : '아직 능선이 없어요';
}

let 손잡이;
function 그리기(판) {
  능선(판);
  who.replaceChildren(...판.사람들.map((p, i) => {
    const 빼기 = !p.예시 && h('button', { type: 'button', 'aria-label': `${p.이름} 빼기`, text: '빼기' });
    if (빼기) 빼기.addEventListener('click', () => 손잡이.빼기(p.이름));
    return h('li', { 'data-c': i }, h('span', { class: 'dot' }), h('b', { text: p.이름 }), h('span', { class: 'num', text: p.한줄 }), h('span', { class: 'when', text: p.언제글 }), 빼기 || h('span'));
  }));
}
손잡이 = 켜기({ 그리기 });

복사.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); 복사.textContent = '복사했어요'; } catch { 복사.textContent = '주소창에서 복사해 주세요'; }
  setTimeout(() => { 복사.textContent = '주소 복사'; }, 1800);
});
