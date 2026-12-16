// 「가진 재화」 칸의 강화 기록: 내 넥슨 키를 넣으면 스타포스 · 잠재 · 큐브 기록을 받아 횟수와 메소를 센다.
//   키는 이 브라우저에서 넥슨으로 바로 간다. 「기억하기」를 켠 때만 이 브라우저에 남는다.
import { h, 수, 출처줄, 링크, 단추, 저장 } from '/view.js';
import { 세기, 메소말, 출처 } from '/lib/history.js';
import { 기록받기, 키꼴, 함치우기 } from '/history-data.js';
import { 시험부름 } from '/history-demo.js';

const 만든 = new Map(); // 이름 → 칸. 화면을 다시 그려도 적던 것과 받은 결과가 그대로 있게 한 번만 만든다

// 받은 기록. 내 키의 것이라 캐릭터 칸이 달라도 같이 쓴다. 「기억하기」를 켠 때만 브라우저에 남고, 끄면 이 쪽을 닫을 때 사라진다
export const 기록키 = 'oreum:history:v1';
let 함 = null;
const 함읽기 = () => { try { return 함치우기(JSON.parse(localStorage.getItem(기록키) || '{}') ?? {}, Date.now()); } catch { return {}; } };
const 함쓰기 = () => { try { localStorage.setItem(기록키, JSON.stringify(함)); } catch { /* 막혔거나 꽉 찬 브라우저: 이 쪽에만 남는다 */ } };
const 함지우기 = () => { try { localStorage.removeItem(기록키); } catch { /* 저장이 막힌 브라우저 */ } };
export function 기록비우기() { 함 = {}; 함지우기(); }

export function 강화기록칸(이름, 시험) {
  const 열쇠 = `${시험 ? 'demo ' : ''}${이름}`;
  if (!만든.has(열쇠)) 만든.set(열쇠, 만들기(이름, 시험));
  return 만든.get(열쇠);
}

export function 만들기(이름, 시험, 받는값 = {}) {
  const 칸 = h('input', { type: 'password', id: 'nx-key', 'data-f': 'nx-key', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'nx-key-help nx-say' });
  const 기억 = h('input', { type: 'checkbox', id: 'nx-keep', 'data-f': 'nx-keep' });
  const 상태 = h('p', { id: 'nx-say', role: 'status' });
  const 결과 = h('div', {});
  칸.value = 저장.키();
  기억.checked = !!칸.value;
  let 도는중 = false, 차례 = 0; // 「키 지우기」를 누르면 받던 것은 버린다

  async function 세어(일수) {
    if (도는중) return;
    const 키 = String(칸.value || '').trim();
    if (!시험 && !키꼴(키)) { 상태.textContent = '넥슨 API 키를 넣어 주세요. 영문 · 숫자 · _ 로 된 긴 글자예요.'; 칸.setAttribute('aria-invalid', 'true'); 칸.focus(); return; }
    칸.setAttribute('aria-invalid', 'false');
    if (기억.checked && 키) 저장.키쓰기(키); else { 저장.키지우기(); 함지우기(); }
    함 ??= 함읽기();
    const 쓰던함 = 시험 ? {} : 함;
    지우개.hidden = !저장.키();
    const 이번 = ++차례;
    도는중 = true;
    결과.replaceChildren();
    결과.setAttribute('aria-busy', 'true');
    let 답;
    try {
      // 시험 화면은 적은 키를 쓰지 않고 지어낸 기록으로 답한다. 넥슨에 닿지 않는다
      답 = await 기록받기(시험 ? 'demo' : 키, 일수, { ...(시험 ? { fetchImpl: 시험부름(이름), 기다림: async () => {} } : {}), ...받는값, 함: 쓰던함, 알림: (말) => { if (이번 === 차례) 상태.textContent = 말; } });
    } catch { 답 = { 오류: '기록을 읽다가 멈췄어요. 다시 눌러 주세요.' }; }
    // 중간에 막혀도 받은 날까지는 남긴다. 그 사이 지웠거나 「기억하기」를 끄고 다시 눌렀으면 남기지 않는다
    if (!시험 && 쓰던함 === 함 && 저장.키()) 함쓰기();
    if (이번 !== 차례) return;
    도는중 = false;
    결과.setAttribute('aria-busy', 'false');
    if (답.오류) { 상태.textContent = 답.오류; return; }
    const 셈 = 세기(답, 답.레벨들, 이름);
    const 번 = 셈.스타포스.번 + 셈.잠재.번 + 셈.에디.번 + 셈.큐브.번;
    const 모름 = !셈.메소 && 셈.스타포스.못센 + 셈.잠재.못센 + 셈.에디.못센 > 0; // 하나도 못 셌으면 「0만」이라고 하지 않는다
    상태.textContent = 번 ? `최근 ${일수}일 · 강화 ${수(번)}번 · ${모름 ? '메소는 못 셌어요' : `메소 약 ${메소말(셈.메소)}`}` : `최근 ${일수}일에는 강화 기록이 없어요. 넥슨 기록은 30분까지 늦게 들어와요.`;
    결과.replaceChildren(...(번 ? 그리기(셈, 답, 이름, 시험) : []));
  }

  const 지우개 = 단추('키 지우기', () => {
    차례 += 1; 도는중 = false;
    저장.키지우기();
    기록비우기();
    칸.value = ''; 기억.checked = false; 지우개.hidden = true;
    결과.replaceChildren();
    상태.textContent = '이 브라우저에서 키와 받아 둔 기록을 지웠어요.';
    칸.focus();
  }, { 'data-f': 'nx-del' });
  지우개.hidden = !저장.키();

  const 틀 = h('form', { class: 'history', novalidate: true },
    h('h3', { text: '강화에 쓴 메소와 횟수' }),
    h('p', { class: 'field' }, h('label', { for: 'nx-key', text: '내 넥슨 API 키' }), 칸),
    h('p', { class: 'muted', id: 'nx-key-help' },
      h('span', { text: '내 스타포스 · 잠재 · 큐브 기록을 받아 메소와 횟수를 세는 데만 써요. 키는 이 브라우저에서 넥슨으로 바로 가고 오름길 서버에는 가지 않아요. 「기억하기」를 켜면 받은 기록도 이 브라우저에 남아 다시 부르지 않아요. ' }),
      링크({ 말: '키 받는 곳', 주소: 'https://openapi.nexon.com' })),
    시험 ? h('p', { class: 'muted', text: '시험 화면이라 키 없이 눌러도 지어낸 기록이 나와요.' }) : null,
    h('p', {}, h('label', { class: 'keep' }, 기억, h('span', { text: '이 브라우저에 키 기억하기' }))),
    h('p', {}, 단추('최근 7일 세기', () => 세어(7), { 'data-f': 'nx-7' }), h('span', { text: '  ' }), 단추('최근 30일 세기', () => 세어(30), { 'data-f': 'nx-30' }), h('span', { text: '  ' }), 지우개),
    상태, 결과);
  틀.addEventListener('submit', (e) => { e.preventDefault(); 세어(7); });
  return 틀;
}

function 그리기(셈, 답, 이름, 시험) {
  const 별 = 셈.스타포스, 못 = 별.못센 + 셈.잠재.못센 + 셈.에디.못센;
  const 종류 = Object.entries(셈.큐브.종류).map(([k, n]) => `${k} ${수(n)}`).join(' · ');
  const 줄 = (말) => h('li', { text: 말 });
  const 값 = (칸) => (!칸.번 ? '' : 칸.못센 === 칸.번 ? ' · 메소 모름' : ` · 약 ${메소말(칸.메소)} 메소`);
  return [
    h('ul', { class: 'steps' },
      줄(`스타포스 ${수(별.번)}번 (성공 ${수(별.성공)} · 파괴 ${수(별.파괴)})${값(별)}`),
      줄(`잠재능력 재설정 ${수(셈.잠재.번)}번${값(셈.잠재)}`),
      줄(`에디셔널 재설정 ${수(셈.에디.번)}번${값(셈.에디)}`),
      줄(`큐브 · 특수 재화 ${수(셈.큐브.번)}개${종류 ? ` (${종류})` : ''}`),
      줄(`이 중 ${이름} ${수(셈.이캐릭터.번)}번${!셈.이캐릭터.번 ? '' : !셈.이캐릭터.메소 && 못 ? ' · 메소 모름' : ` · 약 ${메소말(셈.이캐릭터.메소)} 메소`}`)),
    못 ? h('p', { text: `장비 레벨이나 등급을 몰라 ${수(못)}번은 메소에 넣지 못했어요.` }) : null,
    별.주문서 ? h('p', { text: `주문서 · 강화권을 쓴 ${수(별.주문서)}번은 메소 0으로 셌어요.` }) : null,
    답.빠진날 ? h('p', { text: `넥슨이 아직 준비 중인 ${수(답.빠진날)}일은 빠졌어요.` }) : null,
    h('p', { class: 'muted', text: `${답.부터} ~ ${답.까지}${시험 ? ' · 지어낸 기록' : ''}. 넥슨 기록에는 메소가 없어 공개 비용표로 셈한 추정치예요. 이벤트 할인과 파괴 방지는 넣었고, MVP · PC방 할인과 흔적 복구값은 빠졌어요.` }),
    출처줄(출처),
  ].filter(Boolean);
}
