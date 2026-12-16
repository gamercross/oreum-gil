// 캐릭터 쪽 · 길 쪽 · 계산판이 같이 쓰는 묶음들. 모두 「짧게 → 자세히」: 줄은 짧고, 누르면 그 자리에서 펼친다.
//   ctx = { 이름, s(상태), 목표id, 읽기만, 다시() }
import { 표 } from '/lib/table.js';
import * as 셈 from '/lib/next.js';
import { 주소, 공식, 목표, 사람들, 다른곳, 낄템, 메소차례, 환산풀이, 환산주의 } from '/lib/guide.js';
import { 환산, 올리면 } from '/lib/spec.js';
import { h, s as 그림, 수, 월일, 링크, 출처줄, 단추, 접기, 세줄, 저장, 알림 } from '/view.js';

const 출처말 = (a) => a.map((x) => x.말).join(' · ');
const 더 = (키, 머리말, 줄들) => (줄들.length ? 접기(키, [머리말], 줄들, false, 'fold') : null);

// ── 했어요: 보스가 든 것은 산의 점수에도 들어간다 ──
let 방금 = null;
function 표시(ctx, x, 됨) {
  const 했음 = 저장.했음(ctx.이름), 보 = (x.보스 || []).map(셈.보스키), 있던 = 저장.보스(ctx.이름);
  if (됨) 했음[x.id] = true; else delete 했음[x.id];
  저장.했음쓰기(ctx.이름, 했음);
  if (보.length) 저장.보스쓰기(ctx.이름, 됨 ? [...new Set([...있던, ...보])] : 있던.filter((k) => !보.includes(k)));
}

// ── 오늘 할 것: 셋 ──
export function 할일(ctx) {
  const 모두 = 셈.다음할것(ctx.s, 저장.했음(ctx.이름)), 앞 = 모두.slice(0, 3), 뒤 = 모두.slice(3, 8);
  const 줄 = (x) => h('li', {},
    접기('todo ' + x.id, 세줄(x.말, x.왜, 출처말(x.출처)), [
      x.얼마 && h('p', { text: `드는 시간 · ${x.얼마}` }),
      x.날 && h('p', { text: `계획에서는 ${x.날}일차` }),
      출처줄(x.출처, x.출처.some((c) => c.확인) ? '공식에서 확인' : '공식 확인 전'),
    ]),
    !ctx.읽기만 && 단추('했어요', () => { 방금 = x; 표시(ctx, x, true); ctx.다시(); 알림(`했어요로 표시했어요: ${x.말}`); document.querySelector('[data-f="undo"]')?.focus({ preventScroll: true }); }, { class: 'link done', 'data-f': 'done ' + x.id, 'aria-label': `${x.말} 했어요` }));
  return [
    모두.length ? h('ol', { class: 'todo' }, ...앞.map(줄)) : h('p', { text: '지금 차례인 것이 없어요.' }),
    방금 && 단추(`되돌리기: ${방금.말}`, () => { const x = 방금; 표시(ctx, x, false); 방금 = null; ctx.다시(); 알림(`되돌렸어요: ${x.말}`); document.querySelector(`[data-f="done ${CSS.escape(x.id)}"]`)?.focus({ preventScroll: true }); }, { 'data-f': 'undo' }),
    더('todo more', `다음 ${뒤.length}개`, [h('ol', { class: 'todo', start: 4 }, ...뒤.map(줄)), 모두.length > 8 && h('p', { class: 'muted', text: `나머지 ${모두.length - 8}개는 차례가 오면 보여요.` })]),
  ];
}

// ── 사람마다 과정 ──
const 사람줄 = (p) => h('li', {}, 접기('who ' + p.누구, 세줄(p.누구, p.결과, p.출처.말), [
  h('p', { text: p.이해 }),
  h('ol', { class: 'steps' }, ...p.차례.map((t) => h('li', { text: t }))),
  출처줄([p.출처], '영상 말 · 확인한 사실 아님'),
]));
export function 길들(몇 = 사람들.length) {
  return [h('ul', { class: 'items' }, ...사람들.slice(0, Math.min(3, 몇)).map(사람줄)),
    몇 > 3 ? 더('who more', `다른 ${몇 - 3}명`, [h('ul', { class: 'items' }, ...사람들.slice(3, 몇).map(사람줄))]) : null];
}
export function 서로다름() {
  const 줄 = (d) => h('li', {}, h('p', { class: 'what', text: d.무엇 }), h('p', { text: `영상 「${d.영상말}」 → ${d.따름}` }), d.이김 && h('p', { class: 'wins' }, h('strong', { text: '공식이 이김' }), ' ', 링크(공식)));
  return [h('ul', { class: 'items differ' }, ...다른곳.slice(0, 3).map(줄)), 더('differ more', `${다른곳.length - 3}가지 더`, [h('ul', { class: 'items differ' }, ...다른곳.slice(3).map(줄))])];
}

// ── 1주차, 하루마다: 점선 길에 마디 일곱 ──
export function 일주일(ctx) {
  const w = 셈.첫주표(ctx.s, 저장.했음(ctx.이름)), g = 목표(ctx.목표id), 오늘 = ctx.s.레벨 === null ? 1 : w.오늘;
  const 할줄 = (x) => {
    const id = `week ${x.id}`, 말 = (x.누구 ? `[${x.누구}] ` : '') + x.말;
    const 칸 = !ctx.읽기만 && h('input', { type: 'checkbox', id, 'data-f': id, checked: x.됨, disabled: x.저절로, 'aria-label': `${말} 했어요` });
    if (칸) 칸.addEventListener('change', () => { 표시(ctx, x, 칸.checked); ctx.다시(); });
    const 속 = [x.왜 && h('p', { text: x.왜 }), x.어디 && h('p', { text: `어디 · ${x.어디}` }), x.얼마 && h('p', { text: `드는 시간 · ${x.얼마}` }),
      x.길 && h('ol', { class: 'steps' }, ...x.길.map(([곳, 레벨]) => h('li', { text: `${곳} → ${레벨}` }))),
      x.저절로 && h('p', { class: 'muted', text: '받아 온 값으로 확인했어요.' })].filter(Boolean);
    return h('li', { class: x.됨 ? 'got' : '' }, 칸, 속.length ? 접기('wd ' + x.id, [h('span', { text: 말 })], 속, false, 'how') : h('p', { text: 말 }));
  };
  return [
    h('p', { class: 'basis', text: `${g.이름} 길 · 첫 주 끝 ${g.첫주.레벨}레벨 · ${g.첫주.티어} (${g.첫주.말})` }),
    h('p', { class: 'basis' }, '하루 차례는 히어로 기준이에요. ', 링크(g.첫주.출처)),
    g.첫주더.length ? 접기('week extra', [h('span', { class: 'what', text: `${g.이름}로 가면 첫 주에 더할 것 ${g.첫주더.length}` })], [
      h('p', { class: 'muted', text: '이 영상의 날짜별 차례는 정리해 둔 것이 없어요. 아래 하루 차례에 이것을 더해요.' }),
      h('ul', { class: 'items' }, ...g.첫주더.map((x) => h('li', {}, h('p', { class: 'what', text: x.말 }), h('p', { text: x.왜 }), 출처줄([x.출처])))),
    ]) : null,
    h('ol', { class: 'route' }, ...w.날.map((d) => h('li', { class: (d.남은 ? '' : 'got ') + (d.일차 === 오늘 ? 'today' : '') },
      접기('day ' + d.일차, 세줄(`${d.일차}일차 ${월일(d.날)} · ${d.레벨}레벨`, d.한줄, `${d.티어 ?? '티어 전'} · ${수(d.점수)}점${d.일차 === 오늘 ? ' · 오늘' : ''}`), [
        h('ul', { class: 'checks' }, ...d.할것.map(할줄)),
        d.끝말 && h('p', { text: d.끝말 }),
      ], d.일차 === 오늘, 'day')))),
    접기('week rules', [h('span', { class: 'what', text: '날마다 하는 것 · 멈출 때' })], [
      h('ul', { class: 'items' }, ...w.날마다.map((x) => h('li', { text: `${x.말} — ${x.왜} (${x.얼마})` })), ...w.멈춤.map((t) => h('li', { text: t }))),
    ]),
  ];
}

// ── 시간 줄: 언제 어떤 템을 맞추나 ──
export function 시간줄(ctx) {
  const 모두 = 셈.시간줄(ctx.목표id), 이번 = 셈.주차(ctx.s.지금.slice(0, 10));
  const 줄 = (w) => h('li', { class: w.주 === 이번 ? 'today' : '' }, 접기('week-n ' + w.주,
    세줄(w.템, `${w.주}주차 ${월일(w.부터)}~ · ${w.레벨}레벨 · ${수(w.점수)}점`, w.주 === 이번 ? `${w.티어} · 이번 주` : w.티어), [
      h('p', { text: `새로 잡을 보스 · ${w.보스}` }),
      w.환산 && h('p', { text: `필요한 힘 · 헥사 환산 ${수(w.환산)}쯤 (어림)` }),
      출처줄([{ 말: '점수표(공식 211)', 주소: 주소.점수계산 }], '보스 · 템 차례는 계획 어림'),
    ], false, 'day'));
  const 앞 = 모두.slice(이번 - 1, 이번 + 4), 뒤 = 모두.slice(이번 + 4);
  return [h('ol', { class: 'route' }, ...앞.map(줄)), 더('timeline more', `남은 ${뒤.length}주`, [h('ol', { class: 'route' }, ...뒤.map(줄))])];
}

// ── 낄 템 ──
export function 템(ctx) {
  const a = 낄템[ctx.목표id];
  const 줄 = (x) => h('li', {}, 접기(`gear ${ctx.목표id} ${x.부위}`, 세줄(`${x.부위} · ${x.템}`, x.때, 출처말(x.출처)), [h('p', { text: x.까닭 }), 출처줄(x.출처)]));
  return [h('ul', { class: 'items' }, ...a.slice(0, 4).map(줄)), 더('gear more ' + ctx.목표id, `${a.length - 4}칸 더`, [h('ul', { class: 'items' }, ...a.slice(4).map(줄))])];
}

// ── 환산: 내 능력치로 낸 추정 · 무엇을 올리면 · 목표 컷 ──
export function 환산칸(ctx, 능력치) {
  const g = 목표(ctx.목표id), 재 = 저장.재화(ctx.이름), 내 = Number(재.환산) || 0;
  const 값 = 능력치 ? 환산(능력치, 3) : null, 올 = 능력치 ? 올리면(능력치, 3).slice(0, 5) : [];
  const 입력 = h('input', { type: 'number', min: 0, inputmode: 'numeric', id: 'hw', 'data-f': 'hw', value: 재.환산 ?? '' });
  입력.addEventListener('change', () => { 저장.재화쓰기(ctx.이름, { ...저장.재화(ctx.이름), 환산: 입력.value }); ctx.다시(); 알림(document.getElementById('hw-left')?.textContent ?? ''); });
  return [
    접기('hw what', [h('span', { class: 'what', text: '환산이 뭐예요?' })], [h('p', { text: 환산풀이 })]),
    값 ? h('p', { class: 'big', text: `지금 추정 환산 ${수(Math.round(값.환산))}` }) : h('p', { text: '능력치를 받아 오면 추정 환산이 나와요.' }),
    값 ? h('p', { class: 'muted', text: 환산주의 }) : null,
    올.length ? 접기('hw up', 세줄('무엇을 올리면 세지나', `1위 ${올[0].이름} · 약 +${올[0].오름퍼.toFixed(1)}%`, '보스 방어율 300% · 추정'), [
      h('ol', { class: 'steps' }, ...올.map((x) => h('li', { text: `${x.이름} +${x.오름퍼.toFixed(1)}%` }))),
    ]) : null,
    h('h3', { text: `${g.이름} 컷: 헥사 환산 ${수(g.환산문턱)}쯤` }),
    출처줄([g.환산출처], g.환산말),
    h('p', { class: 'field' }, h('label', { for: 'hw', text: '환산 사이트에서 본 내 헥사 환산' }), 입력, ' ', 링크({ 말: '환산 사이트 열기', 주소: 주소.환산사이트 })),
    h('p', { class: 'big', id: 'hw-left', text: !내 ? '내 값을 적으면 컷까지 남은 것이 나와요.' : 내 >= g.환산문턱 ? `컷을 ${수(내 - g.환산문턱)} 넘었어요.` : `컷까지 ${수(g.환산문턱 - 내)} 모자라요.` }),
  ];
}

// ── 가진 재화: 이 브라우저에만 둔다 ──
export function 재화칸(ctx) {
  const 재 = 저장.재화(ctx.이름);
  const 칸 = (키, 말) => {
    const i = h('input', { type: 'number', min: 0, step: 'any', inputmode: 'decimal', id: 'g-' + 키, 'data-f': 'g-' + 키, value: 재[키] ?? '' });
    i.addEventListener('change', () => { 저장.재화쓰기(ctx.이름, { ...저장.재화(ctx.이름), [키]: i.value }); ctx.다시(); 알림([...document.querySelectorAll('#goods-now .what')].map((e) => e.textContent).join('. ')); });
    return h('p', { class: 'field' }, h('label', { for: 'g-' + 키, text: 말 }), i);
  };
  const 메 = 셈.메소셈(메소차례[ctx.목표id], 재.메소), 다음 = 메.find((x) => x.됨 === false), 살 = 메.filter((x) => x.됨);
  const 헥 = 셈.헥사셈(재.에르다, 재.조각), 도 = 셈.도전자셈(ctx.s, 재.문장);
  const 적음 = ['메소', '에르다', '조각', '문장'].some((k) => 재[k] !== undefined && 재[k] !== '');
  const 도말 = 도 ? [도.모자람.레벨 && `레벨 ${도.모자람.레벨}`, 도.모자람.보스 && `${도.모자람.보스} 격파`, 도.모자람.문장 && `문장 ${수(도.모자람.문장)}개`].filter(Boolean).join(' · ') : '';
  return [
    h('p', { class: 'muted', text: '넥슨 API로 오지 않는 값이라 직접 적어요. 이 브라우저에만 남고 서버로 보내지 않아요.' }),
    h('div', { class: 'fields' }, 칸('메소', '메소 (억)'), 칸('에르다', '솔 에르다'), 칸('조각', '솔 에르다 조각'), 칸('문장', '도전자의 문장')),
    h('ul', { class: 'items', id: 'goods-now' },
      h('li', {}, 접기('goods meso', 세줄(다음 ? `다음에 살 것 · ${다음.이름}` : '값을 아는 것은 다 살 수 있어요', 다음 ? `${수(다음.모자람)}억 메소 모자라요` : '', 살.length ? `지금 살 수 있는 것 ${살.length}개` : 적음 ? '지금 살 수 있는 것 없음' : '메소를 적어 보세요'), [
        h('ol', { class: 'steps' }, ...메.map((x) => h('li', {}, h('span', { text: `${x.이름} · ${x.값 === null ? '값 모름' : 수(x.값) + '억'} · ${x.때}${x.됨 ? ' · 살 수 있음' : ''} ` }), 링크(x.출처)))),
        h('p', { class: 'muted', text: '값은 영상이 말한 것이라 실제 경매장과 달라요.' }),
      ])),
      h('li', {}, 접기('goods hexa', 세줄(헥.다음 ? `HEXA 다음 · ${헥.다음.이름}${헥.다음.뒤 ? ' ' + 헥.다음.뒤 : ''}` : 'HEXA 차례를 다 올릴 수 있어요', 헥.모자람 ? `솔 에르다 ${수(헥.모자람.에르다)} · 조각 ${수(헥.모자람.조각)} 모자라요` : '', `차례 앞에서 ${헥.수}걸음까지 됨`), [
        h('p', { text: '아직 아무것도 안 올렸다고 치고 히어로 차례 앞에서부터 센 것이에요.' }),
        h('ol', { class: 'steps', start: 헥.수 + 1 }, ...헥.걸음.slice(헥.수, 헥.수 + 5).map((x) => h('li', { text: `${x.이름}${x.뒤 ? ' ' + x.뒤 : ''} · 에르다 ${x.에르다} · 조각 ${x.조각}` }))),
        출처줄([{ 말: '비용(커뮤니티 위키)', 주소: 'https://maplestorywiki.net/w/HEXA_Matrix' }], '공식 비용표는 없어요'),
      ])),
      도 ? h('li', {}, 접기('goods emblem', 세줄(`도전자 장비 다음 · ${도.단계}단계`, ctx.s.레벨 === null ? '캐릭터를 조회하면 모자란 것이 나와요' : `모자란 것 · ${도말}`, '공식 211'), [
        h('ul', { class: 'steps' }, ...도.성장.map((t) => h('li', { text: t }))), 출처줄([공식]),
      ])) : null),
  ];
}

// ── 성장판: 계획 레벨(점선)과 내가 온 길(실선), 13주 ──
export function 성장그림(ctx, 길 = []) {
  const W = 640, H = 260, x = (일) => 40 + (일 - 1) / 90 * (W - 56), y = (lv) => 16 + (286 - lv) / 26 * (H - 48);
  const 선 = [[1, 260], ...셈.첫주표(ctx.s).날.map((d) => [d.일차, d.레벨]), ...셈.시간줄(ctx.목표id).map((w) => [w.주 * 7, w.레벨])];
  const 점들 = 길.filter((p) => p.일차 >= 1 && p.레벨 >= 260).map((p) => [p.일차, p.레벨 + (p.경험치 || 0) / 100]);
  const 꺾 = (a) => a.map(([일, lv], i) => `${i ? 'L' : 'M'}${x(일).toFixed(1)} ${y(lv).toFixed(1)}`).join('');
  const 끝 = 점들[점들.length - 1];
  const 말 = 끝 ? `${끝[0]}일차에 ${Math.floor(끝[1])}레벨` : '아직 온 길이 없어요';
  return [
    h('p', { class: 'basis', text: `점선은 계획 레벨, 실선은 내 레벨. ${말}.` }),
    그림('svg', { class: 'grow', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `13주 레벨 그림. ${말}` },
      ...[260, 270, 280, 285].map((lv) => 그림('text', { x: 4, y: y(lv) + 5, text: lv })),
      ...[1, 5, 9, 13].map((w) => 그림('text', { x: x((w - 1) * 7 + 1), y: H - 6, text: `${w}주` })),
      그림('path', { class: 'plan', d: 꺾(선) }),
      점들.length ? 그림('path', { class: 'mine', d: 꺾(점들) }) : null,
      끝 ? 그림('circle', { class: 'me', cx: x(끝[0]), cy: y(끝[1]), r: 6 }) : null),
  ];
}

// ── 목표 버튼 ──
export function 목표단추(상자, 바뀌면) {
  for (const b of 상자.querySelectorAll('[data-goal]')) {
    b.setAttribute('aria-pressed', String(b.dataset.goal === 저장.목표()));
    b.onclick = () => { 저장.목표쓰기(b.dataset.goal); 바뀌면(); };
  }
}
export { 표 };
