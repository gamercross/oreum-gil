// 계산판: 능력치(불러오거나 직접) → 환산 추정 · 무엇을 올리면. 하이퍼 추천 · 재화. 적은 값은 서버로 보내지 않는다.
import { 환산, 올리면, 크확, 하이퍼추천 } from '/lib/spec.js';
import { 환산주의, 환산풀이 } from '/lib/guide.js';
import { 이름_더하기, 이름말, 시험이름 } from '/lib/share.js';
import * as 셈 from '/lib/next.js';
import { 시험 } from '/nav.js';
import { 받기, 깬보스 } from '/climb-data.js';
import { $, h, 수, 링크, 그대로, 접기, 세줄, 저장, 음수글, 채움, 늦게그림 } from '/view.js';
import * as 묶음 from '/sections.js';
import { 풀이달기 } from '/words.js';

const 칸들 = ['STR', 'DEX', 'INT', 'LUK', '공격력', '마력', '데미지', '보스 몬스터 데미지', '크리티컬 데미지', '방어율 무시', '최종 데미지', '크리티컬 확률'];
const 폼 = $('#stats');
폼.append(...칸들.map((k, i) => h('span', { class: 'field' }, h('label', { for: 's' + i, text: k }), h('input', { id: 's' + i, type: 'number', min: 0, step: 'any', inputmode: 'decimal', 'data-k': k }))));
let 답 = null;

// 빈 칸과 0보다 작은 수는 안 적은 것으로 본다
const 읽은능력치 = () => ({ final_stat: [...폼.querySelectorAll('input')].filter((i) => i.value !== '' && Number(i.value) >= 0).map((i) => ({ stat_name: i.dataset.k, stat_value: Number(i.value) })) });
function 셈하기() {
  const st = 읽은능력치(), 값 = st.final_stat.length >= 4 ? 환산(st, 3) : null;
  const 음수 = [...폼.querySelectorAll('input')].some((i) => Number(i.value) < 0) && h('p', { class: 'muted', text: 음수글 });
  if (!값 || !(값.환산 > 0)) { 채움($('#result'), [음수, h('p', { text: '주스탯 · 공격력 · 데미지 · 방어율 무시를 적으면 추정이 나와요.' })]); return; }
  const 올 = 올리면(st, 3), 확 = st.final_stat.find((x) => x.stat_name === '크리티컬 확률');
  채움($('#result'), [
    음수,
    h('p', { class: 'big', role: 'status', text: `추정 환산 ${수(Math.round(값.환산))}` }),
    h('p', { class: 'muted', text: 환산주의 }),
    접기('c what', [h('span', { class: 'what', text: '환산이 뭐예요?' })], [h('p', { text: 환산풀이 })]),
    접기('c up', 세줄('무엇을 올리면 세지나', `1위 ${올[0].이름} · 약 +${올[0].오름퍼.toFixed(1)}%`, '보스 방어율 300% · 추정'), [h('ol', { class: 'steps' }, ...올.map((x) => h('li', { text: `${x.이름} +${x.오름퍼.toFixed(2)}% — ${x.비고}` })))], true),
    확 ? h('p', { text: 확.stat_value >= 100 ? '크리티컬 확률 100% 이상이에요.' : `크리티컬 확률이 ${100 - 확.stat_value}% 모자라요. 첫 주 끝 계획값은 ${크확({ 직업: '히어로', 주: 1 }).합}%예요.` }) : null,
  ]);
  풀이달기($('#result'), 'result', $('#h-stat').textContent);
}
function 하이퍼() {
  const lv = Number($('#lv').value);
  if (!Number.isInteger(lv) || lv < 260 || lv > 350) { 채움($('#hyper'), [h('p', { text: '레벨은 260부터 350까지 적어 주세요.' })]); return; }
  const r = 하이퍼추천(lv, 0, $('#use').value);
  const 줄 = Object.entries(r.조합).filter(([, v]) => v > 0);
  채움($('#hyper'), [
    h('p', { class: 'big', text: `${lv}레벨 · 포인트 ${수(r.총포인트)}` }),
    lv > 300 ? h('p', {}, '하이퍼 스탯 포인트는 300레벨까지만 받아요. ', 링크({ 말: '공식 818', 주소: 'https://maplestory.nexon.com/News/Update/818' })) : null,
    h('ul', { class: 'pairs' }, ...줄.map(([k, v]) => h('li', {}, h('span', { text: k }), h('strong', { text: `${v}레벨` })))),
    h('p', { class: 'muted', text: '히어로의 어림 능력치로 셈한 추정이에요. 내 장비에 따라 달라져요.' }),
  ]);
  풀이달기($('#hyper'), 'hyper', $('#h-hyper').textContent);
}
function 재화() {
  그대로(() => {
    묶음.목표단추($('#goals'), 재화);
    const 이름 = 답?.이름 ?? '', s = 셈.상태(답, 이름 ? 깬보스(이름) : []);
    // 받아 온 코어 레벨이 있으면 거기서부터, 없으면(챌린저스가 아니거나 6차 전, 못 받음) 처음부터 센다
    const 받은헥사 = 답?.헥사?.length ? { 직업: 답.직업, 헥사: 답.헥사, 헥사스탯: 답.헥사스탯 ?? null } : {};
    채움($('#goods'), 묶음.재화칸({ 이름, s, 목표id: 저장.목표(), 다시: 재화, 시험: !!(시험 || 답?.가짜), ...받은헥사 }));
    풀이달기($('#goods'), 'goods', $('#h-goods').textContent);
  });
}
폼.addEventListener('input', 셈하기);
폼.addEventListener('submit', (e) => e.preventDefault());
$('#lv').addEventListener('change', 하이퍼);
// 마지막에 부른 것의 답만 쓴다. 그 답을 기다리는 동안 사람이 고친 칸은 늦게 온 값으로 덮지 않는다
let 차례 = 0;
const 고친 = new Set(), 채운 = new Set(); // 채운 = 받아 온 값이 그대로 남아 있는 칸
for (const i of [...폼.querySelectorAll('input'), $('#lv')]) i.addEventListener('input', () => { 고친.add(i); 채운.delete(i); });
$('#use').addEventListener('change', 하이퍼);
if (시험) $('#name').value = 시험이름;
$('#load').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { 이름들, 까닭 } = 이름_더하기([], $('#name').value);
  const 칸 = $('#name');
  칸.removeAttribute('aria-invalid');
  if (까닭) { $('#say').textContent = 이름말($('#name').value); 칸.setAttribute('aria-invalid', 'true'); 칸.focus(); return; }
  $('#say').textContent = '받아 오는 중이에요.';
  const 이번 = ++차례, 넣기 = (i, v) => { if (고친.has(i)) return; i.value = v; if (v === '') 채운.delete(i); else 채운.add(i); };
  고친.clear();
  const r = await 받기(이름들[0], '헥사');
  if (이번 !== 차례) return;
  if (!r.답) { $('#say').textContent = r.오류 + (답 && 채운.size ? ` 칸은 ${답.이름}의 값이에요.` : ''); return; }
  답 = r.답;
  for (const i of 폼.querySelectorAll('input')) 넣기(i, 답.능력치?.final_stat.find((x) => x.stat_name === i.dataset.k)?.stat_value ?? '');
  $('#say').textContent = 답.능력치 ? `${답.이름}의 능력치를 채웠어요.` : '능력치를 받지 못했어요. 직접 적어 주세요.';
  if (답.레벨 >= 260) 넣기($('#lv'), 답.레벨);
  셈하기(); 하이퍼(); 늦게그림(재화);
});
셈하기(); 하이퍼(); 재화();
