// 오름길 화면(뼈대). 글자만 있다 — 얼굴은 다음 걸음.
//   같이 볼 이름은 주소의 # 뒤에, 보스 체크는 이 브라우저(localStorage)에만 둔다. 둘 다 서버로 보내지 않는다.
//   서버에서 온 글은 모두 textContent로 넣는다(HTML로 풀지 않는다).
import { 표 } from '/lib/table.js';
import { 오름셈, 언제말 } from '/lib/climb.js';
import { 이름들_읽기, 이름들_쓰기, 이름_더하기, 이름_빼기 } from '/lib/share.js';

const $ = (s) => document.querySelector(s);
const 만들기 = (tag, 글 = '', cls = '') => { const e = document.createElement(tag); if (글 !== '') e.textContent = 글; if (cls) e.className = cls; return e; };
const 수 = (n) => (n === null || n === undefined ? '모름' : Number(n).toLocaleString('ko-KR'));
const 말하기 = (글) => { $('#say').textContent = 글; };

// ── 보스 체크: 이 브라우저에만 ──
const 보스칸 = 'oreum:boss:v1';
const 보스키 = (b) => b.난이도 + ' ' + b.이름;
function 보스전부() { try { const j = JSON.parse(localStorage.getItem(보스칸) || '{}'); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; } }
function 보스읽기(이름) { const j = 보스전부(), a = Object.hasOwn(j, 이름) && Array.isArray(j[이름]) ? j[이름] : []; return 표.점수표.보스.filter((b) => a.includes(보스키(b))); }
function 보스쓰기(이름, 깬) {
  const j = 보스전부();
  if (깬.length) j[이름] = 깬.map(보스키); else delete j[이름];
  try { localStorage.setItem(보스칸, JSON.stringify(j)); } catch { 말하기('이 브라우저에 보스 체크를 남기지 못했어요(저장이 꺼져 있어요).'); }
}

// ── 서버에 묻기 ──
async function 받기(이름) {
  try {
    const res = await fetch('/api/climb?name=' + encodeURIComponent(이름));
    const j = await res.json();
    return res.ok ? { 답: j } : { 오류: typeof j.말 === 'string' ? j.말 : '받아 오지 못했어요.' };
  } catch { return { 오류: '서버에 닿지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.' }; }
}

// ── 산길 자리: 지금은 날마다 점수 선 하나 ──
function 선그림(길) {
  const NS = 'http://www.w3.org/2000/svg', W = 320, H = 96, P = 10;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'trail'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 길.length ? `시즌 ${길[0].일차}일차부터 ${길.at(-1).일차}일차까지 레벨 점수가 ${수(길[0].레벨점수)}점에서 ${수(길.at(-1).레벨점수)}점으로 올랐어요` : '아직 길이 없어요');
  if (!길.length) return svg;
  const ys = 길.map((p) => p.레벨점수), 낮 = Math.min(...ys), 높 = Math.max(...ys), 끝일 = Math.max(14, 길.at(-1).일차);
  const 자리 = (p) => [P + (W - 2 * P) * (p.일차 - 1) / (끝일 - 1), H - P - (H - 2 * P) * (높 === 낮 ? 0.5 : (p.레벨점수 - 낮) / (높 - 낮))];
  const 선 = document.createElementNS(NS, 'polyline');
  선.setAttribute('points', 길.map((p) => 자리(p).map((v) => v.toFixed(1)).join(',')).join(' '));
  const 점 = document.createElementNS(NS, 'circle'), [x, y] = 자리(길.at(-1));
  점.setAttribute('cx', x.toFixed(1)); 점.setAttribute('cy', y.toFixed(1)); 점.setAttribute('r', '4');
  svg.append(선, 점);
  return svg;
}

// ── 한 사람 카드 ──
function 카드채우기(card, 이름, { 답, 오류 }) {
  const 머리 = 만들기('header'), 빼기 = 만들기('button', '빼기');
  빼기.type = 'button';
  빼기.setAttribute('aria-label', `${이름} 빼기`);
  빼기.addEventListener('click', () => { location.hash = 이름들_쓰기(이름_빼기(이름들_읽기(location.hash), 이름)); });
  머리.append(만들기('h2', 답 ? 답.이름 : 이름), 빼기);
  card.replaceChildren(머리);
  if (오류) { card.append(만들기('p', 오류, 'note')); return; }

  if (답.가짜) $('#fake').hidden = false;
  for (const 글 of 답.알림) card.append(만들기('p', 글, 'note'));
  if (!답.챌린저스) card.append(만들기('p', '챌린저스 월드 캐릭터가 아니에요. 시즌 점수와 티어는 챌린저스 월드에서만 쌓여요.', 'note'));

  const dl = 만들기('dl'), 줄 = (이름표, 글) => { const dd = 만들기('dd', 글); dl.append(만들기('dt', 이름표), dd); return dd; };
  줄('월드 · 직업', `${답.월드 ?? '모름'} · ${답.직업 ?? '모름'}`);
  줄('레벨', `${수(답.레벨)}${답.경험치 === null ? '' : ` (${답.경험치}%)`}`);
  줄('전투력', 수(답.전투력));
  줄('시즌', 답.시즌.때 === '전' ? `${답.시즌.시작}에 열려요` : 답.시즌.때 === '뒤' ? `${답.시즌.끝}에 끝났어요` : `${답.시즌.일차}일차 (${답.시즌.끝}까지)`);
  const 점수칸 = 줄('점수', ''), 티어칸 = 줄('티어', ''), 다음칸 = 줄('다음 티어까지', ''), 언제칸 = 줄('이 속도면', '');
  card.append(dl);

  const 셈하기 = () => {
    if (!답.챌린저스) { for (const 칸 of [점수칸, 티어칸, 다음칸, 언제칸]) 칸.textContent = '챌린저스 월드 캐릭터만 셈해요'; return; }
    const r = 오름셈(표, { 길: 답.길, 깬: 보스읽기(이름) });
    점수칸.textContent = r.점수 === null ? '아직 몰라요 (시즌 길이 없어요)' : `${수(r.점수)}점 (레벨 ${수(r.레벨점수)} + 보스 ${수(r.보스점수)})`;
    티어칸.textContent = r.티어 ?? (r.점수 === null ? '아직 몰라요' : '아직 없어요');
    다음칸.textContent = !r.다음 ? '가장 높은 티어예요' : r.점수 === null ? '아직 몰라요' : `${r.다음.이름}까지 ${수(r.다음.모자란점수)}점` + (r.다음.힐데남음 ? ` · ${r.다음.힐데남음} 힐데` : '');
    언제칸.textContent = 답.시즌.때 === '중' ? 언제말(표, r.언제) : '시즌 중에만 셈해요';
  };
  셈하기();
  const 때 = new Date(답.받은때).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' });
  const 받은때글 = 만들기('p', `받은 때: ${때}${답.묵은 ? ' (저장해 둔 값)' : ''}`, 'small');
  if (!답.챌린저스) { card.append(받은때글); return; } // 시즌 길 · 보스 체크는 챌린저스 월드 캐릭터에만

  const 그림 = 만들기('figure');
  그림.append(선그림(답.길), 만들기('figcaption', '산길 자리 — 산 그림은 다음 걸음에서 그려요. 지금은 날마다 레벨 점수 선만 있어요.'));
  card.append(그림);

  const 날마다 = 만들기('details'), 표틀 = 만들기('table'), 머리줄 = 만들기('tr');
  날마다.append(만들기('summary', `날마다 오른 길 (${답.길.length}일)`));
  for (const 글 of ['날', '일차', '레벨', '경험치', '레벨 점수']) { const th = 만들기('th', 글); th.scope = 'col'; 머리줄.append(th); }
  표틀.append(머리줄);
  for (const p of 답.길) {
    const tr = 만들기('tr');
    for (const 글 of [p.날 + (p.지금 ? ' (지금)' : ''), p.일차, p.레벨, p.경험치 === null ? '모름' : p.경험치 + '%', 수(p.레벨점수)]) tr.append(만들기('td', String(글)));
    표틀.append(tr);
  }
  날마다.append(표틀);
  card.append(날마다);

  const 보스 = 만들기('details'), 칸 = 만들기('div', '', 'boss'), 깬 = new Set(보스읽기(이름).map(보스키));
  보스.append(만들기('summary', '깬 보스 체크 (이 브라우저에만 남아요)'), 만들기('p', '보스 격파는 공개 정보에 없어서 직접 눌러요. 위 난이도를 누르면 아래 난이도도 인정돼요.', 'small'), 칸);
  for (const b of 표.점수표.보스) {
    const label = 만들기('label'), box = 만들기('input');
    box.type = 'checkbox'; box.checked = 깬.has(보스키(b));
    box.addEventListener('change', () => {
      if (box.checked) 깬.add(보스키(b)); else 깬.delete(보스키(b));
      보스쓰기(이름, 표.점수표.보스.filter((x) => 깬.has(보스키(x))));
      셈하기();
    });
    label.append(box, 만들기('span', `${b.난이도} ${b.이름} (${수(b.점수)}점)`));
    칸.append(label);
  }
  card.append(보스, 받은때글);
}

// ── 주소의 # 뒤 이름들 → 카드들 ──
const 카드들 = new Map(); // 이름 → article
function 그리기() {
  const 이름들 = 이름들_읽기(location.hash), 자리 = $('#climbers');
  for (const [이름, card] of 카드들) if (!이름들.includes(이름)) { card.remove(); 카드들.delete(이름); }
  for (const 이름 of 이름들) {
    let card = 카드들.get(이름);
    if (!card) {
      card = 만들기('article');
      card.append(만들기('h2', 이름), 만들기('p', '받아 오는 중이에요…'));
      카드들.set(이름, card);
      받기(이름).then((r) => { if (카드들.get(이름) === card) 카드채우기(card, 이름, r); });
    }
    자리.append(card); // 주소에 적힌 차례대로
  }
}

$('#ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const 칸 = $('#name'), { 이름들, 까닭 } = 이름_더하기(이름들_읽기(location.hash), 칸.value);
  if (까닭) { 말하기({ 꼴: '이름은 한글 · 영문 · 숫자로 12자까지예요.', 있음: '이미 보고 있는 이름이에요.', 꽉참: '여섯 명까지 같이 볼 수 있어요. 한 명을 빼고 넣어 주세요.' }[까닭]); return; }
  말하기('');
  칸.value = '';
  location.hash = 이름들_쓰기(이름들);
});
addEventListener('hashchange', 그리기);
그리기();
