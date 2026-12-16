// 첫 쪽: 산 · 이름 칸 · 이번 시즌 한눈에. 이름을 넣으면 그 캐릭터의 쪽(/c/이름)으로 간다. 여기 위에 결과를 띄우지 않는다.
import { 표 } from '/lib/table.js';
import { 이름들_읽기, 이름_더하기, 시험이름, 캐릭터주소 } from '/lib/share.js';
import { 일차, 날수 } from '/lib/climb.js';
import { 시간줄, 주차 } from '/lib/next.js';
import { 후원주소 } from '/config.js';
import { 시험 } from '/nav.js';
import { 산 } from '/mountain.js';
import { 예시사람 } from '/climb-data.js';
import { $, h, 저장 } from '/view.js';

// 예전에 주고받은 주소(/#이름,이름)는 캐릭터 쪽으로 보낸다
const 옛 = 이름들_읽기(location.hash);
if (옛.length) location.replace(캐릭터주소(옛[0], 시험, 옛.slice(1)));

const p = 예시사람();
산($('#peak'), () => {})([{ ...p, c: 0 }], p.이름);
$('#peak-say').textContent = `예시: ${p.한줄}`;
$('#now').textContent = p.한줄;
$('#when').textContent = p.언제글;
$('#who').replaceChildren(h('li', { 'data-c': 0 }, h('span', { class: 'pick', 'aria-pressed': 'true' }, h('span', { class: 'dot' }), h('span', { text: p.이름 }))));

const 칸 = $('#name'), 말 = $('#say');
if (시험) 칸.value = 시험이름; // 「산길 보기」만 누르면 된다
$('#ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const { 이름들, 까닭 } = 이름_더하기([], 칸.value);
  말.textContent = 까닭 ? '이름은 한글 · 영문 · 숫자로 12자까지예요.' : '';
  if (까닭) { 칸.setAttribute('aria-invalid', 'true'); 칸.focus(); return; }
  location.assign(캐릭터주소(이름들[0], 시험));
});
칸.addEventListener('input', () => { 칸.removeAttribute('aria-invalid'); 말.textContent = ''; });

// 이번 시즌 한눈에. 「오늘」은 한국 시간(시험용은 시즌 5일차)
const 오늘 = 시험 ? '2026-12-21' : new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
const 남 = 날수(표.시즌.시작) - 날수(오늘);
if (남 > 0) $('#week').textContent = `시즌 시작까지 ${남}일. 첫 주에는 ${시간줄(저장.목표())[0].템}.`;
else if (오늘 > 표.시즌.끝) $('#week').textContent = '이번 시즌은 끝났어요.';
else { const w = 시간줄(저장.목표())[주차(오늘) - 1]; $('#week').textContent = `오늘은 시즌 ${일차(오늘, 표.시즌.시작)}일차, ${w.주}주차 · 이번 주 템: ${w.템}`; }

// 후원 칸: 받는 곳 주소(web/config.js)가 https 주소일 때만 보인다
try {
  const u = new URL(후원주소);
  if (u.protocol === 'https:') { $('#give a').href = u.href; $('#give').hidden = false; }
} catch { /* 비어 있거나 주소 꼴이 아니면 칸을 두지 않는다 */ }
