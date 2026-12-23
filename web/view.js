// 화면 부품. 서버에서 온 글과 안내 글은 모두 textContent로 넣는다(HTML로 풀지 않는다).
//   「짧게 → 자세히」 규칙: 줄마다 무엇 · 까닭 한 줄 · 출처 이름. 누르면 그 자리에서 펼친다(<details>).
export const NS = 'http://www.w3.org/2000/svg';
const 채우기 = (e, 속, 아이들) => {
  for (const [k, v] of Object.entries(속)) { if (k === 'text') e.textContent = v; else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); }
  e.append(...아이들.filter((c) => c !== null && c !== undefined && c !== false));
  return e;
};
export const s = (tag, 속 = {}, ...아이들) => 채우기(document.createElementNS(NS, tag), 속, 아이들);
export const h = (tag, 속 = {}, ...아이들) => 채우기(document.createElement(tag), 속, 아이들);
export const $ = (q) => document.querySelector(q);
export const 수 = (n) => Number(n).toLocaleString('ko-KR');
export const 월일 = (날) => `${Number(날.slice(5, 7))}/${Number(날.slice(8, 10))}`;

export const 링크 = (x) => h('a', { href: x.주소, rel: 'noopener noreferrer', target: '_blank', text: x.말 });
export const 출처줄 = (a, 덧말) => h('p', { class: 'src' }, ...a.map(링크), 덧말 && h('span', { text: 덧말 }));
export const 단추 = (말, 누르면, 속 = {}) => { const b = h('button', { type: 'button', class: 'link', text: 말, ...속 }); b.addEventListener('click', 누르면); return b; };

// 펼쳐 둔 것은 다시 그려도 펼친 채로 둔다
const 펼친 = new Set();
export function 접기(키, 머리, 속, 처음 = false, 종류 = 'item') {
  const d = h('details', { class: 종류, open: 펼친.has(키) || (처음 && !펼친.has('닫음 ' + 키)) }, h('summary', { 'data-f': 키 }, ...머리), h('div', { class: 'more' }, ...속));
  d.addEventListener('toggle', () => { if (d.open) { 펼친.add(키); 펼친.delete('닫음 ' + 키); } else { 펼친.delete(키); 펼친.add('닫음 ' + 키); } });
  return d;
}
// 짧게 보기 세 줄
export const 세줄 = (무엇, 까닭, 출처) => [h('span', { class: 'what', text: 무엇 }), 까닭 ? h('span', { class: 'why-line', text: 까닭 }) : null, 출처 ? h('span', { class: 'from', text: 출처 }) : null];

// 화면 낭독기에게 한 줄 알린다. 다시 그려도 남는 칸(#live)에 적어야 읽힌다
export const 알림 = (말) => { const e = document.getElementById('live'); if (e) e.textContent = 말; };

// 칸 속을 새로 채운다. 날이 바뀌어 다시 그리는 동안에는, 쓰던 칸이 든 묶음은 그대로 둔다
let 쓰던칸 = null;
export const 두는곳 = (e) => !!쓰던칸 && !!e?.contains?.(쓰던칸);
export const 채움 = (e, 것) => { if (!두는곳(e)) e.replaceChildren(...것.flat().filter(Boolean)); };
// 열어 둔 채 0시가 지나면 다시 그린다. 칸에 쓰던 중이면 그 묶음만 두고 그리고, 그 묶음은 칸을 나간 뒤에 그린다
export function 날지킴(오늘, 다시) {
  let 본날 = 오늘(), 밀림 = false;
  const 보기 = () => {
    const 날 = 오늘(), 지금칸 = document.activeElement, 칸 = 지금칸?.matches?.('input:not([type="checkbox"]), select') ? 지금칸 : null;
    if (날 === 본날 && !(밀림 && !칸)) return;
    본날 = 날;
    밀림 = !!칸;
    쓰던칸 = 칸;
    try { 다시(); } finally { 쓰던칸 = null; }
  };
  document.addEventListener('visibilitychange', 보기);
  setInterval(보기, 60000);
}

// 칸을 나가며 다시 그리는 일은 그 누름이나 탭 이동이 끝난 뒤에 한다. 바로 그리면 누르던 단추가 사라져 누름이 안 먹고, 옮겨 갈 자리도 없어진다
let 눌림 = false;
document.addEventListener?.('pointerdown', () => { 눌림 = true; }, true);
for (const 뗌 of ['pointerup', 'pointercancel']) document.addEventListener?.(뗌, () => { 눌림 = false; }, true);
export function 나간뒤(할일) {
  if (!눌림) { setTimeout(할일, 0); return; }
  let 한도 = null;
  const 끝 = () => { if (한도 === null) return; clearTimeout(한도); 한도 = null; 눌림 = false; setTimeout(할일, 0); };
  한도 = setTimeout(끝, 3000); // 스크롤 막대처럼 뗀 것을 알려 주지 않는 곳
  for (const 뗌 of ['pointerup', 'pointercancel']) document.addEventListener(뗌, 끝, { capture: true, once: true });
}

// 늦게 온 값(캐릭터 · 루트 · 통계)으로 다시 그릴 때: 적었지만 아직 저장되지 않은 수가 있으면 그 묶음은 그대로 둔다.
//   그 칸을 나갈 때 change가 저장하고 다시 그리므로 늦게 온 값도 그때 들어온다. 처음 수로 되돌리고 나가면 change가 없어서 여기서 다시 그린다.
//   키 칸(password)은 다시 만들지 않아 지킬 것이 없다. 적던 = 같은 수라도 다시 적은 칸(web/genesis.js)
export function 늦게그림(다시) {
  const 칸 = document.activeElement, 그대로임 = () => 칸.value === (칸.getAttribute('value') ?? '');
  쓰던칸 = 칸?.matches?.('input:not([type="checkbox"])') && 칸.getAttribute('type') !== 'password' && (칸.적던 || !그대로임()) ? 칸 : null;
  if (쓰던칸) 칸.addEventListener('focusout', () => 나간뒤(() => { if (칸.isConnected !== false && 그대로임()) 다시(); }));
  try { 다시(); } finally { 쓰던칸 = null; }
}

// 다시 그려도 키보드 자리를 지킨다
export function 그대로(그리기) {
  const f = document.activeElement?.getAttribute?.('data-f');
  그리기();
  if (f) document.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
}

// ── 이 브라우저에만 두는 것: 목표 · 했어요 · 보스 체크 · 가진 재화 · (원하면) 넥슨 키. 서버로 보내지 않는다 ──
function 읽기(키) { try { const j = JSON.parse(localStorage.getItem(키) || '{}'); return j && typeof j === 'object' ? j : {}; } catch { return {}; } }
function 쓰기(키, 값) { try { localStorage.setItem(키, JSON.stringify(값)); } catch { /* 저장이 막힌 브라우저에서는 이번 화면에만 남는다 */ 임시[키] = 값; } }
const 임시 = {};
const 모두 = (키) => 임시[키] || 읽기(키);
const 내것 = (키, 이름) => { const j = 모두(키); return Object.hasOwn(j, 이름) ? j[이름] : null; };
const 내것쓰기 = (키, 이름, 값) => 쓰기(키, { ...모두(키), [이름]: 값 });
// 0보다 작은 수는 안 적은 것으로 본다
const 음수뺌 = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => !(Number(v) < 0)));
// 적는 칸의 음수: 안 적은 것으로 두고, 그 칸을 다시 적을 때까지 한 줄 말한다. 키 = 이름과 칸
export const 음수글 = '0보다 작은 수는 빼고 셈했어요.';
const 음수칸 = new Set();
export const 적은값 = (키, v) => { if (Number(v) < 0) { 음수칸.add(키); return ''; } 음수칸.delete(키); return v; };
export const 음수말 = (...키들) => (키들.some((k) => 음수칸.has(k)) ? h('p', { class: 'muted', text: 음수글 }) : null);
export const 저장 = {
  목표: () => (모두('oreum:goal:v1').id === 'ch' ? 'ch' : 'gm'),
  목표쓰기: (id) => 쓰기('oreum:goal:v1', { id }),
  했음: (이름) => ({ ...(내것('oreum:done:v1', 이름) || {}) }),
  했음쓰기: (이름, v) => 내것쓰기('oreum:done:v1', 이름, v),
  보스: (이름) => { const a = 내것('oreum:boss:v1', 이름); return Array.isArray(a) ? a : []; },
  보스쓰기: (이름, a) => 내것쓰기('oreum:boss:v1', 이름, a),
  루트: (이름) => { const v = 내것('oreum:route:v1', 이름); return typeof v === 'string' ? v : null; },
  루트쓰기: (이름, id) => 내것쓰기('oreum:route:v1', 이름, id),
  // 처음 / 돌아옴을 직접 고른 것. 고른 적이 없으면 null(받은 레벨로 고른다)
  갈래: (이름) => { const v = 내것('oreum:start:v1', 이름); return v === '처음' || v === '돌아옴' ? v : null; },
  갈래쓰기: (이름, v) => 내것쓰기('oreum:start:v1', 이름, v),
  // 오늘 · 이번 주 체크: { id: 체크한 날(또는 그 주 목요일) }
  되풀이: (이름) => ({ ...(내것('oreum:repeat:v1', 이름) || {}) }),
  되풀이쓰기: (이름, v) => 내것쓰기('oreum:repeat:v1', 이름, v),
  // 보스 장부에서 잡았다고 누른 것: { '난이도 이름': [날짜 글(그 주의 목요일 · 달 · 날), 처음 깸을 새로 적었나] }
  잡은: (이름) => ({ ...(내것('oreum:kill:v1', 이름) || {}) }),
  잡은쓰기: (이름, v) => 내것쓰기('oreum:kill:v1', 이름, v),
  재화: (이름) => 음수뺌(내것('oreum:goods:v1', 이름)),
  재화쓰기: (이름, v) => 내것쓰기('oreum:goods:v1', 이름, v),
  // 해방 셈에 고른 것(보스 난이도 · 비는 주 · 가진 흔적). 고른 적이 없으면 null
  해방: (이름) => 내것('oreum:genesis:v1', 이름),
  해방쓰기: (이름, v) => 내것쓰기('oreum:genesis:v1', 이름, v),
  // 내 넥슨 API 키. 「기억하기」를 켠 때만 쓴다. 저장이 막혔으면 남기지 않는다
  키: () => { const k = 읽기('oreum:key:v1').키; return typeof k === 'string' ? k : ''; },
  키쓰기: (키) => { try { localStorage.setItem('oreum:key:v1', JSON.stringify({ 키 })); } catch { /* 저장이 막힌 브라우저 */ } },
  키지우기: () => { try { localStorage.removeItem('oreum:key:v1'); } catch { /* 저장이 막힌 브라우저 */ } },
};
