// 「제네시스 해방」 칸: 최단 해방 주차 한 줄, 누르면 주차표, 내 보스로 셈하기. 고른 것은 이 브라우저에만 남는다.
import { h, 수, 월일, 링크, 출처줄, 접기, 세줄, 저장, 알림, 적은값, 음수말, 나간뒤 } from '/view.js';
import { 근거 } from '/lib/routes.js';
import { 흔적값, 흔적출처, 월간, 필요, 끝주, 해방셈, 챌길, 장부길, 기본보기, 결과말, 빈주예, 주날 } from '/lib/genesis.js';
import { 주차, 날열쇠, 주열쇠 } from '/lib/next.js';
import { 잡음 } from '/lib/boss.js';
import { 날수 } from '/lib/climb.js';

export const 해방카드 = (루트들) => (루트들 || []).find((c) => c.흔적표) ?? null;

// 접힌 머리의 한 줄
function 한줄(루트들) {
  const c = 해방카드(루트들);
  if (!c) return '최단 해방 주차';
  const [영상, 다] = 기본보기(c.흔적표);
  return `보스를 다 깨면 ${다.해방주}주차 · 영상 최소컷 ${영상.해방주}주차`;
}

function 주차표(r, 이름) {
  return h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': `${이름} 주차표` }, h('table', { class: 'fit' },
    h('thead', {}, h('tr', {}, ...['주차', '얻음', `누적/${수(필요)}`, '다음'].map((말) => h('th', { scope: 'col', text: 말 })))),
    h('tbody', {}, ...r.줄.map((x) => h('tr', {},
      h('th', { scope: 'row', text: `${x.주}주 ${월일(x.날)}` }),
      h('td', { text: x.빈 ? '비움' : 수(x.얻음) }),
      h('td', { text: 수(x.누적) }),
      h('td', { text: x.다음 ?? '해방' }))))));
}

const 설명 = {
  video: (c) => ['영상이 말한 주차별 누적 그대로예요. 첫 주는 0으로 세요.', 링크(근거(c, '16:07'))],
  all: () => ['챌린저 길의 보스를 그 주차부터 혼자 깨고 매주 돈다고 셈했어요. 검은 마법사는 넣지 않았어요.'],
  blank: () => [`같은 보스로 ${빈주예}주차를 통째로 비운 때예요.`],
};

// 내 보스로: 이번 주부터 매주 도는 보스와 비는 주
function 내셈(ctx) {
  const 오늘 = ctx.때 === undefined ? ctx.s.지금.slice(0, 10) : 날열쇠(ctx.때), 이번 = 주차(오늘), 이주 = 주날(이번), 이달 = 오늘.slice(0, 7);
  const 있던 = 저장.해방(ctx.이름);
  // 보스를 직접 고른 적이 없으면 보스 장부를 따른다(장부도 비었으면 챌린저 길). 직접 고른 뒤에는 그 고름만 쓴다
  const 장부 = 있던?.보스 ? [] : 장부길(ctx.s.깬);
  const 값 = { 보스: Object.fromEntries((장부.length ? 장부 : 챌길(이번)).map((b) => [b.이름, b.난이도])), 빈주: [], 가진: '', 패스: true, ...있던 };
  if (Number(값.가진) < 0) 값.가진 = ''; // 0보다 작은 수는 안 적은 것으로 본다
  // 가진 흔적을 적었으면, 이번 주(검은 마법사는 이번 달)에 벌써 잡은 보스의 몫은 그 안에 들어 있다. 보스 장부의 체크와 아래 두 칸으로 안다
  //   가진 흔적을 적은 뒤에 체크한 보스는 그 안에 없으니 더한다. 둘 가운데 하나라도 때가 없으면(옛 저장값) 들어 있다고 본다
  const 적힌 = 저장.잡은(ctx.이름), 뒤에잡음 = (x) => 적힌[x.키][2] > 값.가진때;
  const 잡은것 = ctx.때 === undefined ? [] : 잡음(ctx.때, 적힌).filter((x) => x.흔적);
  const 장부잡은 = 잡은것.filter((x) => !뒤에잡음(x)).map((x) => x.이름);
  const 셈하기 = (값) => 해방셈({
    보스: Object.entries(값.보스).filter(([, d]) => d).map(([이름, 난이도]) => ({ 이름, 난이도 })), 시작주: 이번, 오늘, 빈주: 값.빈주, 가진: 값.가진, 패스: 값.패스,
    이미: !(Number(값.가진) > 0) ? [] : [...장부잡은, ...(값.돈주 === 이주 ? Object.keys(흔적값).filter((이름) => 이름 !== 월간) : []), ...(값.돈달 === 이달 ? [월간] : [])],
  });
  const 그리기 = () => { ctx.다시(); 알림(document.getElementById('gn-result')?.textContent ?? ''); };
  // 가진 흔적을 적고 다시 그리기 전에 다른 칸을 누를 수 있어, 그린 때의 값이 아니라 지금 저장된 값에 더한다
  const 적어두기 = (바꿈) => 저장.해방쓰기(ctx.이름, { ...저장.해방(ctx.이름), ...바꿈 });
  const 쓰기 = (바꿈) => { 적어두기(바꿈); 그리기(); };
  const r = 셈하기(값);
  const 보스칸 = Object.entries(흔적값).map(([이름, 난이도들]) => {
    const id = 'gn-' + 이름.replaceAll(' ', '');
    const s = h('select', { id, 'data-f': id }, h('option', { value: '', text: '안 함' }),
      ...Object.entries(난이도들).map(([d, v]) => h('option', { value: d, selected: 값.보스[이름] === d, text: `${d} ${v}` })));
    s.addEventListener('change', () => 쓰기({ 보스: { ...값.보스, [이름]: s.value } }));
    return h('p', { class: 'field' }, h('label', { for: id, text: 이름 === 월간 ? `${이름}(달마다)` : 이름 }), s);
  });
  const 주칸 = Array.from({ length: 끝주 - 이번 + 1 }, (_, i) => 이번 + i).map((w) => {
    const c = h('input', { type: 'checkbox', id: 'gn-w' + w, 'data-f': 'gn-w' + w, checked: 값.빈주.includes(w) });
    c.addEventListener('change', () => 쓰기({ 빈주: c.checked ? [...값.빈주, w] : 값.빈주.filter((x) => x !== w) }));
    return h('label', { class: 'keep' }, c, h('span', { text: `${w}주 ${월일(주날(w))}~` }));
  });
  const 가진 = h('input', { type: 'number', min: 0, max: 필요, inputmode: 'numeric', placeholder: '0', id: 'gn-have', 'data-f': 'gn-have', value: 값.가진 });
  const 가진쓰기 = () => { 가진.적던 = false; 적어두기({ 가진: 적은값(`${ctx.이름} gn-have`, 가진.value), 가진때: Date.now() }); 나간뒤(그리기); };
  가진.addEventListener('change', 가진쓰기);
  // 같은 수를 다시 적으면 change가 없다. 적은 때를 새로 남기려고 칸을 나갈 때 따로 적는다
  가진.addEventListener('input', () => { 가진.적던 = true; });
  가진.addEventListener('blur', () => { if (가진.적던 && 가진.value === 가진.getAttribute('value')) 가진쓰기(); });
  // 돈주 · 돈달 = 체크한 주의 목요일 · 체크한 달. 주나 달이 바뀌면 저절로 풀린다
  const 돈칸 = (키, 열쇠, 말) => {
    const c = h('input', { type: 'checkbox', id: 'gn-' + 키, 'data-f': 'gn-' + 키, checked: 값[키] === 열쇠 });
    c.addEventListener('change', () => 쓰기({ [키]: c.checked ? 열쇠 : null }));
    return h('p', {}, h('label', { class: 'keep' }, c, h('span', { text: 말 })));
  };
  const 적음 = Number(값.가진) > 0, 뺀 = 적음 ? 장부잡은.filter((이름) => 값.보스[이름]) : [];
  // 가진을 적은 뒤에 체크해서 더한 보스. 「돌았어요」 · 「잡았어요」를 누른 것은 더하지 않았으니 뺀다
  const 주말 = '이번 주 보스는 돌았어요', 달말 = `이번 달 ${월간}는 잡았어요`;
  const 더한 = 적음 ? 잡은것.filter((x) => 뒤에잡음(x) && 값.보스[x.이름] && (x.이름 === 월간 ? 값.돈달 !== 이달 : 값.돈주 !== 이주)).map((x) => x.이름) : [];
  const 누를 = [더한.some((이름) => 이름 !== 월간) && `「${주말}」`, 더한.includes(월간) && `「${달말}」`].filter(Boolean).join(' · ');
  const 지난 = 적음 && 값.가진때 ? (날수(주열쇠(Date.now())) - 날수(주열쇠(값.가진때))) / 7 : 0; // 가진을 적은 주에서 몇 주 지났나
  const 패스 = h('input', { type: 'checkbox', id: 'gn-pass', 'data-f': 'gn-pass', checked: 값.패스 });
  패스.addEventListener('change', () => 쓰기({ 패스: 패스.checked }));
  return [
    h('h3', { text: '내 보스로 셈하기' }),
    h('p', { class: 'muted', text: `${이번}주차부터 매주 혼자 깨는 보스를 골라요(숫자는 패스 전 흔적). 고른 보스를 13주까지 그대로 돈다고 쳐요. 더 센 보스를 깨게 되면 다시 고르세요. 이 브라우저에만 남아요.` }),
    장부.length ? h('p', { class: 'muted', id: 'gn-from', text: '보스 장부 · 「했어요」에서 잡았다고 누른 보스를 먼저 골라 뒀어요.' }) : null,
    h('div', { class: 'fields' }, ...보스칸, h('p', { class: 'field' }, h('label', { for: 'gn-have', text: '지금 가진 흔적(처음부터 모은 누적)' }), 가진)),
    음수말(`${ctx.이름} gn-have`),
    뺀.length ? h('p', { class: 'muted', id: 'gn-already', text: `보스 장부에 잡았다고 누른 ${뺀.join(' · ')}: 가진 흔적에 든 것으로 보고 다시 더하지 않았어요. 가진 흔적은 지금 값으로 적어 주세요.` }) : null,
    더한.length ? h('p', { class: 'muted', id: 'gn-added', text: `가진 흔적을 적은 뒤에 체크한 ${더한.join(' · ')}: 이번 몫을 더했어요. 이미 가진 흔적에 들었으면 ${누를}를 누르세요. 일부만 들었으면 지금 흔적을 다시 적으세요.` }) : null,
    지난 > 0 ? h('p', { class: 'muted', id: 'gn-old', text: `가진 흔적은 ${지난 === 1 ? '지난주' : `${지난}주 전`}에 적은 값이에요. 지금 값으로 다시 적어 주세요.` }) : null,
    적음 ? 돈칸('돈주', 이주, 주말) : null,
    적음 && 값.보스[월간] ? 돈칸('돈달', 이달, 달말) : null,
    h('p', {}, h('label', { class: 'keep' }, 패스, h('span', { text: '제네시스 패스(흔적 3배)' }))),
    h('fieldset', { class: 'weeks' }, h('legend', { text: '보스를 못 도는 주' }), ...주칸),
    h('p', { class: 'big', id: 'gn-result', text: 결과말(r) }),
    r.줄.length ? 접기('gen mine', [h('span', { class: 'what', text: '내 주차표' })], [주차표(r, '내 보스')]) : null,
  ];
}

export function 해방칸(ctx) {
  const c = 해방카드(ctx.루트들);
  if (!c) return [h('p', { text: '해방 루트 카드를 받지 못했어요. 새로 고쳐 주세요.' })];
  const 보기 = 기본보기(c.흔적표);
  return [
    h('p', { class: 'big', id: 'gn-best', text: `가장 빠르면 ${보기[1].해방주}주차 해방(보스를 다 깨고 한 주도 안 비울 때)` }),
    h('ul', { class: 'items' }, ...(c.경고 || []).map((w) => h('li', {}, h('p', { class: 'wins' }, h('strong', { text: w.말 + ' ' }), 링크(근거(c, w.시각)), w.공식 ? ' · ' : null, w.공식 ? 링크({ 말: '공식', 주소: w.공식 }) : null)))),
    h('ul', { class: 'items', id: 'gn-views' }, ...보기.map((v) => h('li', {}, 접기('gen ' + v.id, 세줄(v.이름, 결과말(v), ''), [
      h('p', {}, ...설명[v.id](c)),
      v.영상 ? h('p', { text: `영상 최소컷도 ${빈주예}주차가 비면 ${결과말(v.영상)}이에요.` }) : null,
      주차표(v, v.이름),
    ])))),
    ...내셈(ctx),
    출처줄([흔적출처, { 말: `영상 · ${c.유튜버}`, 주소: c.주소 }], '흔적은 혼자 깰 때 값이에요. 해방 퀘스트 전투는 모이는 대로 깬다고 쳤어요'),
  ];
}
해방칸.한줄 = 한줄;
