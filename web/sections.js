// 캐릭터 쪽 · 길 쪽 · 계산판이 같이 쓰는 묶음들. 모두 「짧게 → 자세히」: 줄은 짧고, 누르면 그 자리에서 펼친다.
//   ctx = { 이름, s(상태), 목표id, 읽기만, 다시(), 시험(지어낸 화면인가) }
import { 표 } from '/lib/table.js';
import * as 셈 from '/lib/next.js';
import { 주소, 공식, 목표, 목표들, 사람들, 다른곳, 낄템, 메소차례, 환산풀이, 환산주의 } from '/lib/guide.js';
import { 환산, 올리면 } from '/lib/spec.js';
import { 근거, 때말, 루트할것, 루트진도, 루트비교, 같이할일, 드문길, 표시있나, 최소유튜버 } from '/lib/routes.js';
import { 낀템비교, 다음강화, 새소식, 비용출처 } from '/lib/mine.js';
import { 헥사 } from '/lib/hexa-table.js';
import { 루트주레벨 } from '/lib/stats.js';
import { 영상셈, 결과말 } from '/lib/genesis.js';
import { 메소말 } from '/lib/history.js';
import { 장부, 뜻, 잡음, 체크, 결정석합, 다음보스, 주간한도, 컷출처, 초기화출처, 한도출처, 결정석출처, 흔적출처 } from '/lib/boss.js';
import { 깼나, 일차 } from '/lib/climb.js';
import { 앞뒤 } from '/lib/pace.js';
import { 가름, 갈래들 } from '/lib/start.js';
import { 맞춤추천, 까닭, 안내끝, 한계말, 차례말 } from '/lib/recommend.js';
import { 강화기록칸 } from '/history.js';
import { 해방카드, 해방칸 } from '/genesis.js';
import { h, s as 그림, 수, 월일, 링크, 출처줄, 단추, 접기, 세줄, 저장, 알림, 음수글, 적은값, 음수말 } from '/view.js';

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

// ── 오늘 할 것: 셋. 루트를 골랐으면 그 길의 차례 ──
export const 할목록 = (ctx) => (ctx.루트 ? 루트할것(ctx.루트, ctx.s, 저장.했음(ctx.이름)) : 셈.다음할것(ctx.s, 저장.했음(ctx.이름)));
export function 할일(ctx) {
  const 모두 = 할목록(ctx), 앞 = 모두.slice(0, 3), 뒤 = 모두.slice(3, 8);
  const 줄 = (x) => h('li', {},
    접기('todo ' + x.id, 세줄(x.말, x.왜, 출처말(x.출처)), [
      x.얼마 && h('p', { text: `드는 시간 · ${x.얼마}` }),
      x.날 && h('p', { text: `계획에서는 ${x.날}일차` }),
      출처줄(x.출처, x.출처.some((c) => c.확인) ? '공식에서 확인' : '공식 확인 전'),
    ]),
    !ctx.읽기만 && 단추('했어요', () => { 방금 = x; 표시(ctx, x, true); ctx.다시(); 알림(`했어요로 표시했어요: ${x.말}`); document.querySelector('[data-f="undo"]')?.focus({ preventScroll: true }); }, { class: 'link done', 'data-f': 'done ' + x.id, 'aria-label': `${x.말} 했어요` }));
  return [
    ctx.루트 ? h('div', { class: 'following' },
      h('p', { class: 'what', text: `「${ctx.루트.이름}」 길을 따르는 중` }),
      h('p', { id: 'route-gap', text: 루트진도(ctx.루트, ctx.s, 저장.했음(ctx.이름)).줄 }),
      ctx.루트.매일.length ? h('p', { class: 'basis', text: `날마다 · ${ctx.루트.매일.map((x) => x.말).join(' / ')}` }) : null,
      !ctx.읽기만 && 단추('원래 계획으로', () => 루트고름(ctx, null), { 'data-f': 'route-off' })) : null,
    ...앞뒤칸(ctx),
    모두.length ? h('ol', { class: 'todo' }, ...앞.map(줄)) : h('p', { text: ctx.루트 ? '이 길의 할 것을 다 했어요.' : '지금 차례인 것이 없어요.' }),
    방금 && 단추(`되돌리기: ${방금.말}`, () => { const x = 방금; 표시(ctx, x, false); 방금 = null; ctx.다시(); 알림(`되돌렸어요: ${x.말}`); document.querySelector(`[data-f="done ${CSS.escape(x.id)}"]`)?.focus({ preventScroll: true }); }, { 'data-f': 'undo' }),
    더('todo more', `다음 ${뒤.length}개`, [h('ol', { class: 'todo', start: 4 }, ...뒤.map(줄)), 모두.length > 8 && h('p', { class: 'muted', text: `나머지 ${모두.length - 8}개는 차례가 오면 보여요.` })]),
    ...되풀이칸(ctx),
    ...보스칸(ctx),
    ...강화칸(ctx),
    ...소식칸(ctx),
  ];
}

// 계획보다 며칠 앞 / 뒤인지와 그래서 이번 주에 할 것. 루트를 골랐으면 그 길과, 아니면 13주 계획과 견준다
function 앞뒤칸(ctx) {
  if (ctx.읽기만) return [];
  const r = 앞뒤(ctx.s, ctx.목표id, ctx.루트, 저장.했음(ctx.이름));
  if (!r) return [];
  return [h('p', { id: 'pace', text: r.말 }), h('p', { id: 'pace-todo', text: r.할것 }), h('p', { class: 'muted', text: r.근거 })];
}

// 처음 온 사람 · 돌아온 사람: 지금 받은 레벨로 고르고, 누르면 바꾼다(이 브라우저에만). 갈래마다 첫 주 할 일 다섯
export function 갈래칸(ctx) {
  const 자동 = 가름(ctx.s.레벨 === null ? null : { 레벨: ctx.s.레벨 }), 고른 = 저장.갈래(ctx.이름) ?? 자동.갈래, 갈 = 갈래들[고른];
  const 고름 = (id) => 단추(갈래들[id].이름, () => { 저장.갈래쓰기(ctx.이름, id); ctx.다시(); 알림(`첫 주 할 일을 「${갈래들[id].이름}」 것으로 바꿨어요.`); }, { class: 'link pickroute', 'data-f': 'start ' + id, 'aria-pressed': String(id === 고른) });
  return [
    h('h3', { text: '첫 주 할 일' }),
    h('p', { class: 'pairpick' }, ...Object.keys(갈래들).map(고름)),
    h('p', { class: 'muted', id: 'start-why', text: `${저장.갈래(ctx.이름) ? '직접 고른 갈래예요.' : 자동.까닭} 가르는 선(260레벨)은 근거 없음 · 아니면 눌러 바꿔요.` }),
    h('p', { class: 'basis', text: 갈.덧말 }),
    h('ol', { class: 'steps', id: 'start-list' }, ...갈.할것.map((x) => h('li', {},
      h('span', { text: x.말 + (x.됨레벨 && ctx.s.레벨 >= x.됨레벨 ? ' · 됨' : '') }),
      h('span', { class: 'why-line', text: ` — ${x.까닭} ` }),
      ...x.출처.flatMap((c) => [링크(c), ' '])))),
  ];
}

// 오늘 · 이번 주 남은 것. 체크는 이 브라우저에만 두고 0시 · 목요일 0시(한국 시각)에 저절로 비어 보인다. 새로 부르는 것은 없다.
//   ctx.때 = 지금(ms). 시험용 화면은 지어낸 「오늘」을 넘긴다
const 주간출처 = { 말: '공식 774', 주소: 'https://maplestory.nexon.com/News/Update/774' };
function 되풀이칸(ctx) {
  if (ctx.읽기만 || ctx.때 === undefined) return [];
  const r = 셈.되풀이(ctx.때, 저장.되풀이(ctx.이름));
  if (!r) return [];
  const 줄 = (x) => {
    const id = 'repeat ' + x.id, 칸 = h('input', { type: 'checkbox', id, 'data-f': id, checked: x.됨 });
    칸.addEventListener('change', () => {
      const v = 저장.되풀이(ctx.이름);
      if (칸.checked) v[x.id] = x.열쇠; else delete v[x.id];
      저장.되풀이쓰기(ctx.이름, v);
      ctx.다시();
    });
    return h('li', { class: x.됨 ? 'got' : '' }, 칸, h('p', {}, h('label', { for: id, text: x.말 + (x.확인 ? '' : ' · 초기화 시각 확인 필요') })));
  };
  const 묶음 = (제목, 줄들) => [h('h3', { text: `${제목} ${줄들.filter((x) => !x.됨).length} / ${줄들.length}` }), h('ul', { class: 'checks' }, ...줄들.map(줄))];
  return [
    ...묶음('오늘 남은 것', r.오늘),
    h('p', { class: 'muted', text: '0시(한국 시각)에 다시 비워요.' }),
    ...묶음('이번 주 남은 것', r.주),
    h('p', { class: 'muted', text: '목요일 0시(한국 시각)에 다시 비워요.' }),
    출처줄([주간출처]),
  ];
}

// 보스 장부: 이번 주(일 · 달)에 잡은 것을 누르면 결정석 합과 다음 보스가 나온다. 체크는 이 브라우저에만 두고 새로 부르는 것은 없다.
//   넥슨 공개 API에는 보스 처치가 없어 사람이 누른다. 「처음 깸」 점수도 같이 들어간다
const 주기말 = [['주', '주간 · 목요일 0시에 다시'], ['달', '월간 · 매월 1일 0시에 다시'], ['일', '일간 · 0시에 다시']];
function 보스칸(ctx) {
  if (ctx.읽기만 || ctx.때 === undefined) return [];
  const 잡은 = 잡음(ctx.때, 저장.잡은(ctx.이름)), 켜짐 = new Set(잡은.map((x) => x.키)), 합 = 결정석합(잡은), 레벨 = ctx.s.레벨;
  const 다음 = 다음보스(ctx.s, 저장.재화(ctx.이름).환산);
  const 줄 = (x) => {
    const id = 'boss ' + x.키, 칸 = h('input', { type: 'checkbox', id, 'data-f': id, checked: 켜짐.has(x.키) });
    칸.addEventListener('change', () => {
      const r = 체크({ 키: x.키, 켬: 칸.checked, 때: ctx.때, 적힌: 저장.잡은(ctx.이름), 깬: 저장.보스(ctx.이름) });
      저장.잡은쓰기(ctx.이름, r.적힌);
      저장.보스쓰기(ctx.이름, r.깬);
      ctx.다시();
      알림(`이번 주 결정석 ${메소말(결정석합(잡음(ctx.때, r.적힌)).주)} 메소`);
    });
    const 값 = x.결정석 ? `결정석 ${메소말(x.결정석)}` : x.시즌 ? '결정석 값 없음(시즌 보스)' : '결정석 값 확인 필요';
    return h('li', { class: 켜짐.has(x.키) ? 'got' : '' }, 칸, h('p', {},
      h('label', { for: id, text: `${x.키} · ${x.레벨 === null ? '입장 레벨 확인 필요' : `${x.레벨}레벨부터`} · ${값}` }),
      h('span', { class: 'from', text: ` — ${뜻(x)}${x.점수 && 깼나(표, ctx.s.깬, x) ? ' · 점수 받음' : ''}${x.퀘스트 ? ` · 선행 ${x.퀘스트}` : ''} ` }),
      링크(x.근거)));
  };
  const 차례 = (a) => [...a].sort((p, q) => (p.레벨 ?? 999) - (q.레벨 ?? 999) || (p.결정석 ?? 0) - (q.결정석 ?? 0));
  const 들어감 = (x) => 켜짐.has(x.키) || 레벨 === null || x.레벨 === null || 레벨 >= x.레벨;
  const 묶음 = ([주기, 제목]) => {
    const 모두 = 차례(장부.filter((x) => x.주기 === 주기)), 됨 = 모두.filter(들어감), 안됨 = 모두.filter((x) => !들어감(x));
    return [h('h3', { text: 제목 }), h('ul', { class: 'checks' }, ...됨.map(줄)),
      안됨.length ? 접기('boss locked ' + 주기, [`아직 못 들어가는 것 ${안됨.length}`], [h('ul', { class: 'checks' }, ...안됨.map(줄))], false, 'fold') : null].filter(Boolean);
  };
  return [
    h('h3', { text: '보스 장부' }),
    h('p', { class: 'what', id: 'boss-sum', text: `이번 주 결정석 ${메소말(합.주)} 메소 · 주간 보스 ${합.주간} / ${주간한도}${합.달 ? ` · 이번 달 검은 마법사 ${메소말(합.달)} 메소` : ''}${합.넘침 ? ` · ${주간한도}마리를 넘긴 ${합.넘침}마리는 합에서 뺌` : ''}` }),
    h('p', { id: 'boss-next', text: 다음.말 }),
    다음.키 ? 출처줄([컷출처]) : null,
    접기('boss ledger', [`잡은 보스 누르기 · ${장부.length}가지`], [
      h('p', { class: 'muted', text: '넥슨 API에는 보스 처치가 없어 직접 눌러요. 이 브라우저에만 남아요. 결정석은 혼자 잡았을 때의 커뮤니티 값이고 파티면 나눠 가져요.' }),
      ...주기말.flatMap(묶음),
      출처줄([초기화출처, 한도출처, 결정석출처, 흔적출처], '근거를 확인한 날은 2026-12-17(결정석 값은 12-13)'),
    ], false, 'fold'),
  ].filter(Boolean);
}

// 다음 강화: 받아 온 HEXA · 심볼에서 하나씩, 드는 재료와 같이
function 강화칸(ctx) {
  const 목록 = 다음강화(ctx);
  if (!목록.length) return [];
  return [h('h3', { text: '다음 강화' }), h('ul', { class: 'items', id: 'upgrades' }, ...목록.map((x) => h('li', {},
    h('p', { class: 'what', text: x.말 }), h('p', { class: 'why-line', text: x.재료 }), x.출처.length ? 출처줄(x.출처, '공식 비용표 아님') : null)))];
}

// 새 이벤트 · 패치 · 공지(이레 안). 「봤어요」는 이 브라우저에만 남는다
function 소식칸(ctx) {
  const 목록 = ctx.소식 ? 새소식(ctx.소식, ctx.오늘, 저장.했음(ctx.이름)) : [];
  if (!목록.length) return [];
  return [h('h3', { text: '새 이벤트 · 패치' }), h('ul', { class: 'items', id: 'news' }, ...목록.map((x) => h('li', {},
    h('p', { class: 'what' }, 링크({ 말: x.제목, 주소: x.주소 })),
    h('p', { class: 'why-line', text: `${x.종류} · ${월일(x.시작 ?? x.날)}${x.끝 ? ` ~ ${월일(x.끝)}까지` : ' 올림'}` }),
    !ctx.읽기만 && 단추('봤어요', () => { 표시(ctx, x, true); ctx.다시(); 알림(`봤어요로 감췄어요: ${x.제목}`); document.querySelector('#news button')?.focus({ preventScroll: true }); }, { class: 'link done', 'data-f': x.id, 'aria-label': `${x.제목} 봤어요` }))))];
}

// ── 루트 카드 ──
// 고른 루트는 이 브라우저에만 남는다. 티어 목표가 있는 길이면 목표 버튼도 그 티어로 맞춘다
export function 루트고름(ctx, 카드) {
  저장.루트쓰기(ctx.이름, 카드 ? 카드.id : null);
  const g = 카드 && 목표들.find((x) => x.티어 === 카드.목표.티어);
  if (g) 저장.목표쓰기(g.id);
  방금 = null;
  ctx.다시();
  알림(카드 ? `「${카드.이름}」 길로 오늘 할 것을 바꿨어요.${g ? ` 목표도 ${g.이름}로 맞췄어요.` : ''}` : '원래 계획으로 돌아왔어요.');
  document.querySelector(카드 ? `[data-f="route ${카드.id}"]` : '[data-f="route-off"]')?.focus({ preventScroll: true });
}
// ── 내게 맞는 길: 하루 사냥 시간(분) · 쓸 수 있는 메소(억) 두 칸으로 영상 루트 하나를 권한다(lib/recommend.js) ──
//   적은 것은 이 브라우저에만 남고 새로 부르는 것은 없다. 메소는 「가진 재화」의 메소 칸과 같은 값이다.
//   견줄 수 있는 영상이 몇 편뿐인지는 접지 않고 늘 적는다. 맞는 길이 없으면 없다고 하고 억지로 권하지 않는다
export function 맞춤칸(ctx) {
  if (ctx.읽기만 || !ctx.루트들?.length) return [];
  const 이름 = ctx.이름, r = 맞춤추천(ctx.루트들, { 분: 저장.하루(이름), 억: 저장.재화(이름).메소 });
  const 오늘 = Math.max(1, 일차(ctx.s.지금.slice(0, 10), 표.시즌.시작));
  const 칸 = (id, 말, 값, 쓰기, 속) => {
    const i = h('input', { type: 'number', min: 0, id, 'data-f': id, value: 값 ?? '', ...속 });
    i.addEventListener('change', () => { 쓰기(i.value); ctx.다시(); 알림([...document.querySelectorAll('#fit-say, #fit-others li > p')].map((e) => e.textContent).join('. ')); });
    return h('p', { class: 'field' }, h('label', { for: id, text: 말 }), i);
  };
  const 줄 = (x) => h('li', {}, h('span', { text: x.말 + ' ' }), x.출처 ? 링크(x.출처) : null, x.덧 ? h('span', { class: 'from', text: ` · ${x.덧}` }) : null);
  const 고르기 = (c, f) => (c.id === ctx.루트?.id
    ? h('p', { class: 'muted', text: '지금 이 길을 따르는 중이에요.' })
    : 단추('이 루트로 해 볼래요', () => 루트고름(ctx, c), { class: 'link pickroute', 'data-f': f, 'aria-label': `「${c.이름}」 이 루트로 해 볼래요` }));
  const 권 = r.권함?.카드, 끝 = 권 ? 안내끝(권) : null;
  const 다른 = [
    ...r.다른맞음.map((x) => h('li', {}, h('p', { text: `${x.카드.이름}: 이 길도 맞아요(영상 ${수(x.분)}분 · ${수(x.억)}억)` }), 고르기(x.카드, 'fit-go ' + x.카드.id))),
    ...r.모자람.map((x) => h('li', {}, h('p', { text: x.말 }))),
  ];
  return [
    h('h3', { text: '내게 맞는 길' }),
    h('p', { id: 'fit-limit', text: 한계말(r) }),
    h('div', { class: 'fields' },
      칸('fit-min', '하루에 사냥할 수 있는 시간(분)', 저장.하루(이름), (v) => 저장.하루쓰기(이름, v), { max: 1440, step: 1, inputmode: 'numeric' }),
      칸('fit-meso', '지금 쓸 수 있는 메소(억)', 저장.재화(이름).메소, (v) => 저장.재화쓰기(이름, { ...저장.재화(이름), 메소: v }), { step: 'any', inputmode: 'decimal' })),
    h('p', { class: 'muted', text: '적은 것은 이 브라우저에만 남고 서버로 보내지 않아요. 메소는 「가진 재화」의 메소 칸과 같은 값이에요.' }),
    r.상태 === '안적음' ? h('p', { id: 'fit-say', text: 저장.하루(이름).trim() ? '하루 시간은 숫자(분)로 적어 주세요.' : '하루 시간을 적으면 골라 드려요.' }) : null,
    r.분 !== null && r.분 > 0 && r.분 < 24 ? h('p', { class: 'muted', id: 'fit-unit', text: `시간이 아니라 분으로 적어요. ${수(r.분)}시간이면 ${수(r.분 * 60)}이에요.` }) : null,
    r.상태 === '없음' ? h('p', { class: 'big', id: 'fit-say', text: '맞는 길이 아직 없어요' }) : null,
    r.상태 === '없음' ? h('p', { class: 'muted', text: '억지로 권하지 않아요. 모자란 만큼은 아래에 있어요.' }) : null,
    권 ? h('p', { class: 'big', id: 'fit-say', text: `「${권.이름}」 길을 권해요` }) : null,
    권 ? h('ul', { class: 'steps', id: 'fit-why' }, ...까닭(r).map(줄)) : null,
    권 ? 경고줄(권, { id: 'fit-warn' }) : null,
    권 ? h('p', { class: 'muted', id: 'fit-note', text: `영상의 말을 줄인 것이고 확인한 사실이 아니에요.${끝 ? ` 이 영상은 시즌 ${끝}일차까지의 안내이고, 오늘은 시즌 ${오늘}일차예요.` : ''}` }) : null,
    권 ? 고르기(권, 'fit-go') : null,
    다른.length ? h('p', { class: 'what', text: '다른 길' }) : null,
    다른.length ? h('ul', { class: 'items', id: 'fit-others' }, ...다른) : null,
    r.다른맞음.length ? h('p', { class: 'muted', text: 차례말 }) : null,
    r.같이볼.length ? h('p', { class: 'muted', id: 'fit-rest', text: `${r.같이볼.map((c) => c.이름).join(', ')}: 영상이 하루 시간이나 메소를 숫자로 말하지 않아 견주지 못했어요. 아래 「영상 루트」에서 볼 수 있어요.` }) : null,
  ];
}

// 영상이 한 경고(카드의 「경고」): 권한 길의 까닭 아래와 루트 카드 속이 같은 줄을 쓴다. 경고가 없는 카드에는 아무것도 안 나온다
const 경고줄 = (c, 속 = {}) => (c.경고?.length ? h('ul', { class: 'items', ...속 }, ...c.경고.map((w) => h('li', {}, h('p', { class: 'wins' }, h('strong', { text: w.말 + ' ' }), 링크(근거(c, w.시각)))))) : null);
const 시각줄 = (카드, 말, 시각) => h('li', {}, h('span', { text: 말 + ' ' }), 시각 ? 링크(근거(카드, 시각)) : null);
const 카드속 = (c) => [
  h('p', { class: 'basis', text: `${c.유튜버} · 「${c.제목}」 · ${c.올린날} 올림` }),
  경고줄(c),
  h('ul', { class: 'items' }, ...[['하루 시간', c.전제.하루시간], ['메소', c.전제.메소], ['돈 · 패스', c.전제.돈]].map(([k, v]) => 시각줄(c, `${k} · ${v.말}`, v.시각))),
  c.매일.length ? h('h3', { text: '날마다' }) : null, c.매일.length ? h('ul', { class: 'steps' }, ...c.매일.map((x) => 시각줄(c, x.말, x.시각))) : null,
  h('h3', { text: '할 것 차례' }), h('ol', { class: 'steps' }, ...c.할것.map((x, i) => 시각줄(c, x.때 ? `${때말(x.때, i)} · ${x.말}` : x.말, x.시각))),
  c.이벤트차례.length ? h('h3', { text: '이벤트 차례' }) : null, c.이벤트차례.length ? h('ol', { class: 'steps' }, ...c.이벤트차례.map((x) => 시각줄(c, x.말, x.시각))) : null,
  c.다른곳.length ? h('h3', { text: '공식과 다른 곳' }) : null,
  c.다른곳.length ? h('ul', { class: 'items' }, ...c.다른곳.map((d) => h('li', {},
    h('p', {}, h('span', { text: `영상 「${d.영상말}」 → ${d.따름} ` }), 링크(근거(c, d.시각))),
    d.이김 ? h('p', { class: 'wins' }, h('strong', { text: '공식이 이김' }), ' ', 링크({ 말: '공식 ' + d.공식.split('/').at(-1), 주소: d.공식 })) : null))) : null,
  h('p', { class: 'muted', text: c.주의 }),
];
const 짧은말 = (c) => (c.흔적표 ? `최소컷 ${결과말(영상셈(c.흔적표))} · 보스는 혼자가 기본` : c.목표.첫주레벨 === null ? `세팅 차례 ${c.할것.length}가지 · 환산 ${수(c.목표.환산)}` : `첫 주 ${c.목표.첫주레벨}레벨 · ${c.목표.첫주티어}, 하루 ${c.전제.하루시간.말}`);
export function 루트카드들(ctx) {
  const 고른 = ctx.루트?.id ?? null;
  if (!ctx.루트들.length) return [h('p', { text: '루트 카드를 받지 못했어요. 새로 고쳐 주세요.' })];
  return [h('ul', { class: 'items' }, ...ctx.루트들.map((c) => h('li', {},
    접기('card ' + c.id, 세줄(c.이름, 짧은말(c), `영상 · ${c.올린날}`), 카드속(c)),
    !ctx.읽기만 && 단추(c.id === 고른 ? '따르는 중 — 그만하기' : '이 루트로 해 볼래요', () => 루트고름(ctx, c.id === 고른 ? null : c), { class: 'link pickroute', 'data-f': 'route ' + c.id, 'aria-pressed': String(c.id === 고른), 'aria-label': c.id === 고른 ? `${c.이름} 따르는 중, 그만하기` : `${c.이름} 이 루트로 해 볼래요` }))))];
}
export function 비교표(카드들) {
  if (카드들.length < 2) return [h('p', { text: '루트 카드를 받지 못했어요. 새로 고쳐 주세요.' })];
  return [h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': '루트 비교표' }, h('table', {},
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: '견줄 것' }), ...카드들.map((c) => h('th', { scope: 'col', text: c.이름 })))),
    h('tbody', {}, ...루트비교(카드들).map((r) => h('tr', {}, h('th', { scope: 'row' }, h('span', { text: r.항목 }), h('span', { class: 'muted', text: r.같음 ? ' 같음' : ' 다름' })), ...r.값.map((v) => h('td', { text: v })))))))];
}

// ── 뭘 하면 되나: 첫 줄은 무엇을 · 언제쯤, 몇 편 · 몇 명과 영상은 그 아래. 이른 것 셋 먼저, 나머지는 한 줄로 접는다 ──
export function 할일칸(카드들, 몇 = 최소유튜버) {
  if (카드들.length < 2) return [h('p', { text: '루트 카드를 받지 못했어요. 새로 고쳐 주세요.' })];
  const 센 = 카드들.filter(표시있나), 안센 = 카드들.filter((c) => !표시있나(c)), 모두 = 같이할일(카드들, 몇), 뒤 = 모두.slice(3);
  const 줄 = (x) => h('li', {}, 접기('same ' + x.열쇠, 세줄(`${x.말} · ${x.언제}`, `근거 · 영상 ${센.length}편 가운데 ${x.편}편 · 유튜버 ${x.명}명${x.때근거 ? ` · ${x.때근거}` : ''}${x.혼자말 ? ` · ${x.혼자말}` : ''}`, '영상 · ' + [...new Set(x.줄.map((z) => z.카드.유튜버))].join(' · ')),
    [h('ul', { class: 'items' }, ...x.줄.map((z) => 시각줄(z.카드, [z.카드.이름, z.언제 ?? '때는 안 나와요', z.근거].join(' · '), z.시각)))]));
  return [
    안센.length ? h('p', { class: 'muted', text: `할 일 표시가 없어서 세지 않은 영상 ${안센.length}편: ${안센.map((c) => c.이름).join(', ')}` }) : null,
    모두.length ? h('p', { text: ['내 목표와 같은 길의 때를 보세요. 1일차는 시즌 첫날이에요.', ...드문길(카드들, 모두)].join(' ') }) : null,
    모두.length ? h('p', { class: 'muted', text: `영상 ${센.length}편(유튜버 ${new Set(센.map((c) => c.유튜버)).size}명)에서 유튜버 ${몇}명 이상이 같이 하라고 한 일이에요. 이른 때부터 놓았어요. 영상의 말이라 확인한 사실이 아니에요.` }) : h('p', { text: `유튜버 ${몇}명 이상이 같이 하라고 한 일이 아직 없어요.` }),
    센.some((c) => c.표시.확인 !== '사람이 확인함') ? h('p', { class: 'muted', text: '어느 영상이 무엇을 하라고 했는지 적은 표시는 초안이고, 아직 사람이 확인하지 않았어요.' }) : null,
    모두.length ? h('ul', { class: 'items' }, ...모두.slice(0, 3).map(줄)) : null,
    더('same more', `다음 할 일 ${뒤.length}가지 더`, 뒤.length ? [h('ul', { class: 'items' }, ...뒤.map(줄))] : []),
  ];
}

// ── 랭킹 상위와 유튜버 루트를 나란히 ──
//   ctx = { 통계(받기 전 undefined, 못 받으면 null), 루트들, 내: { 주, 레벨 } | 없음 }
export function 랭킹칸(ctx) {
  const t = ctx.통계;
  if (t === undefined) return [h('p', { text: '랭킹 통계를 받는 중이에요. 그날 처음이면 10초쯤 걸려요.' })];
  if (!t) return [h('p', { text: '랭킹 통계를 받지 못했어요. 새로 고쳐 다시 봐 주세요.' })];
  if (t.없음 || !t.주.length) return [h('p', { text: t.말 ?? '아직 랭킹이 나오지 않았어요. 몇 시간 뒤에 다시 봐 주세요.' })];
  const 루트들 = (ctx.루트들 || []).filter((c) => t.주.some((w) => 루트주레벨(c, w.주) !== null));
  const 칸들 = t.장비 ? Object.entries(t.장비.칸) : [];
  return [
    h('p', { class: 'muted', text: `챌린저스 월드 레벨 랭킹 위쪽 ${t.직업} ${t.표본}명 · ${월일(t.기준일)} 랭킹. 랭킹에는 티어가 없어 그랜드마스터 · 챌린저 달성자를 가려낸 것은 아니에요.` }),
    h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': '주차별 레벨' }, h('table', { id: 'rank-weeks' },
      h('thead', {}, h('tr', {}, ...['주차', '랭킹 상위 중앙값', '범위', ...(ctx.내 ? ['나'] : []), ...루트들.map((c) => c.이름)].map((말) => h('th', { scope: 'col', text: 말 })))),
      h('tbody', {}, ...t.주.map((w) => h('tr', {}, h('th', { scope: 'row', text: `${w.주}주차` }),
        h('td', { text: `${w.중앙}레벨 (${w.사람}명)` }), h('td', { text: `${w.최저} ~ ${w.최고}` }),
        ctx.내 ? h('td', { text: ctx.내.주 === w.주 && ctx.내.레벨 ? `${ctx.내.레벨}레벨` : '—' }) : null,
        ...루트들.map((c) => { const v = 루트주레벨(c, w.주); return h('td', { text: v === null ? '—' : `${v}레벨` }); })))))),
    칸들.length ? h('h3', { text: `지금 많이 낀 것 (${t.장비.사람}명 가운데)` }) : null,
    칸들.length ? h('ul', { class: 'items', id: 'rank-items' }, ...칸들.map(([칸, 목록]) => h('li', {}, h('p', { class: 'what', text: 칸 }), h('p', { class: 'why-line', text: 목록.map(([이름, n]) => `${이름} ${n}명`).join(' · ') })))) : null,
    t.덜 ? h('p', { class: 'muted', text: '오늘 몫 안에서 다 받지 못해 일부만 보여요.' }) : null,
    h('p', { class: 'muted', text: '남의 캐릭터 이름은 보여 주지도 남기지도 않아요.' }),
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
  const w = 셈.첫주표(ctx.s, 저장.했음(ctx.이름)), g = 목표(ctx.목표id);
  // 「오늘」은 진짜 오늘에만 붙인다. 캐릭터가 없으면 1일차를 펼쳐 둔다
  const 오늘 = ctx.때 === undefined ? w.오늘 : 일차(셈.날열쇠(ctx.때), 표.시즌.시작), 펼칠 = ctx.s.레벨 === null ? 1 : Math.max(1, 오늘);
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
      ], d.일차 === 펼칠, 'day')))),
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
//   장비를 받아 왔으면 지금 낀 것과 목표를 나란히 놓고, 다음에 바꿀 부위 하나를 맨 위에 적는다
export function 템(ctx) {
  const 견 = 낀템비교(ctx.목표id, ctx.장비, ctx.심볼), a = 견 ? 견.줄 : 낄템[ctx.목표id];
  // 랭킹 위쪽에서 이 부위를 맞춘 사람 수
  const 랭 = ctx.통계?.장비, 랭줄 = (x) => (랭 && x.부위 in 랭.부위[ctx.목표id] ? h('span', { class: 'why-line rank', text: `랭킹 상위 ${랭.사람}명 가운데 ${랭.부위[ctx.목표id][x.부위]}명이 맞음` }) : null);
  const 줄 = (x) => h('li', {}, 접기(`gear ${ctx.목표id} ${x.부위}`, 견
    ? [h('span', { class: 'what', text: x.부위 + (x.됨 ? ' · 맞음' : '') }), h('span', { class: 'why-line now', text: `지금 · ${x.지금}` }), h('span', { class: 'why-line goal', text: `목표 · ${x.템}` }), 랭줄(x), h('span', { class: 'from', text: `${x.때} · ${출처말(x.출처)}` })]
    : [...세줄(`${x.부위} · ${x.템}`, x.때, 출처말(x.출처)), 랭줄(x)], [h('p', { text: x.까닭 }), 출처줄(x.출처)]));
  return [
    견 ? h('p', { class: 'big', id: 'gear-next', text: 견.다음 ? `다음에 바꿀 부위 · ${견.다음.부위} → ${견.다음.템}` : '값으로 볼 수 있는 부위는 다 맞췄어요.' }) : null,
    견 ? h('p', { class: 'muted', text: '장비 이름 · 별 · 잠재 등급으로 가린 것이라 틀릴 수 있어요.' }) : null,
    h('ul', { class: 'items' }, ...a.slice(0, 4).map(줄)), 더('gear more ' + ctx.목표id, `${a.length - 4}칸 더`, [h('ul', { class: 'items' }, ...a.slice(4).map(줄))])];
}

// ── 환산: 내 능력치로 낸 추정 · 무엇을 올리면 · 목표 컷 ──
export function 환산칸(ctx, 능력치) {
  const g = 목표(ctx.목표id), 재 = 저장.재화(ctx.이름), 내 = Number(재.환산) || 0;
  const 값 = 능력치 ? 환산(능력치, 3) : null, 올 = 능력치 ? 올리면(능력치, 3).slice(0, 5) : [];
  const 입력 = h('input', { type: 'number', min: 0, inputmode: 'numeric', id: 'hw', 'data-f': 'hw', value: 재.환산 ?? '' });
  입력.addEventListener('change', () => { 저장.재화쓰기(ctx.이름, { ...저장.재화(ctx.이름), 환산: 적은값(`${ctx.이름} hw`, 입력.value) }); ctx.다시(); 알림([Number(입력.value) < 0 ? 음수글 : '', document.getElementById('hw-left')?.textContent].filter(Boolean).join(' ')); });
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
    음수말(`${ctx.이름} hw`),
    h('p', { class: 'big', id: 'hw-left', text: !내 ? '내 값을 적으면 컷까지 남은 것이 나와요.' : 내 >= g.환산문턱 ? `컷을 ${수(내 - g.환산문턱)} 넘었어요.` : `컷까지 ${수(g.환산문턱 - 내)} 모자라요.` }),
  ];
}

// 가진 재화의 HEXA 줄. ctx.헥사: 목록 = 받아 온 코어, null · 빈 목록 = 헥사 없음, undefined = 받은 값 없이 처음부터(계산판)
//   ctx.헥사스탯: HEXA 스탯 코어(lib/next.js 「연스탯」). 못 받았으면 null
function 헥사줄(ctx, 재) {
  const 받는화면 = ctx.헥사 !== undefined;
  if (받는화면 && !ctx.헥사?.length) return 접기('goods hexa', 세줄('아직 헥사 없음', '6차 전직 전이거나 HEXA 값을 받지 못했어요', ''), [h('p', { text: '6차 전직을 하고 코어를 열면 그 레벨부터 세어 드려요.' })]);
  if (받는화면 && ctx.직업 !== '히어로') return 접기('goods hexa', 세줄('HEXA 차례 근거 아직 없음', '올리는 차례를 조사한 것이 히어로뿐이에요', ''), [h('p', { text: '다른 직업의 차례와 남은 재료는 아직 셈하지 않아요.' })]);
  const 헥 = 셈.헥사셈(재.에르다, 재.조각, ctx.헥사, ctx.헥사스탯), 현 = 받는화면 ? 셈.헥사현황(ctx.헥사, ctx.헥사스탯) : null;
  const 모르는스탯 = 현 ? 현.스탯.filter((x) => x.연 === null) : [];
  const 스탯말 = (x) => `${x.이름} · ${x.연 === null ? '지금 값을 몰라 합계에서 뺌' : x.연 === false ? `안 열었어요 · 여는 데 ${재료({ 에르다: x.열기[0], 조각: x.열기[1] })}` : `열었어요(${x.연}레벨)`}`;
  const 다음말 = 헥.다음 ? `HEXA 다음 · ${헥.다음.이름}${헥.다음.뒤 ? ` ${현 ? `${헥.다음.뒤 - 1} → ` : ''}${헥.다음.뒤}` : ''}` : 헥.걸음.length ? 'HEXA 차례를 다 올릴 수 있어요' : 'HEXA 차례표는 다 올렸어요';
  const 재료 = (x) => `솔 에르다 ${수(x.에르다)} · 조각 ${수(x.조각)}`;
  return 접기('goods hexa', 세줄(다음말, 헥.모자람 ? `${재료(헥.모자람)} 모자라요` : '', 현 ? `지금 레벨부터 ${헥.수}걸음까지 됨` : `차례 앞에서 ${헥.수}걸음까지 됨`), [
    h('p', { text: 셈.차례한줄 }),
    h('p', { class: 'muted', text: 현 ? '받아 온 지금 레벨부터 히어로 차례로 센 것이에요.' : '지금 레벨을 받은 값이 없어서, 아직 아무것도 안 올렸다고 치고 셌어요.' }),
    h('ol', { class: 'steps', start: 헥.수 + 1 }, ...헥.걸음.slice(헥.수, 헥.수 + 5).map((x) => h('li', { text: `${x.이름}${x.뒤 ? ' ' + x.뒤 : ''} · 에르다 ${x.에르다} · 조각 ${x.조각}` }))),
    현 && h('p', { text: `모두 만렙까지 · ${재료(현.남음)} 남음 (조각 ${현.채움}% 채움)` }),
    현 && h('ul', { class: 'steps' }, ...현.코어.map((x) => h('li', { text: `${x.이름} · ${x.다음 ? `${x.지금} → ${x.다음.뒤} (${재료(x.다음)}) · ${x.끝}까지 ${재료(x.남음)}` : `${x.지금} · 다 올렸어요`}${x.뺌 ? ' · 합계에서 뺌' : ''}` }))),
    현 && h('ul', { class: 'steps' }, ...현.스탯.map((x) => h('li', { text: 스탯말(x) }))),
    현 && h('p', { class: 'muted', text: `이벤트로 받는 솔 야누스는 합계에 넣지 않았어요. HEXA 스탯 코어는 여는 재료만 넣었어요(올리는 조각은 확률이에요).${모르는스탯.length ? ` 지금 값을 못 받은 ${모르는스탯.map((x) => x.이름).join(' · ')}는 뺐어요.` : ''}${현.모름.length ? ` 표에 없는 코어 ${현.모름.length}개도 뺐어요.` : ''}` }),
    출처줄([비용출처, { 말: '히어로 차례(메이플스캐너 · 2026-12-02 갱신)', 주소: 헥사.차례출처[1] }], '공식 비용표는 없어요'),
  ]);
}

// ── 가진 재화: 이 브라우저에만 둔다 ──
export function 재화칸(ctx) {
  const 재 = 저장.재화(ctx.이름);
  const 칸 = (키, 말) => {
    const i = h('input', { type: 'number', min: 0, step: 'any', inputmode: 'decimal', id: 'g-' + 키, 'data-f': 'g-' + 키, value: 재[키] ?? '' });
    i.addEventListener('change', () => { 저장.재화쓰기(ctx.이름, { ...저장.재화(ctx.이름), [키]: 적은값(`${ctx.이름} g-${키}`, i.value) }); ctx.다시(); 알림([Number(i.value) < 0 ? 음수글 : '', ...[...document.querySelectorAll('#goods-now .what')].map((e) => e.textContent)].filter(Boolean).join(' ')); });
    return h('p', { class: 'field' }, h('label', { for: 'g-' + 키, text: 말 }), i);
  };
  const 메 = 셈.메소셈(메소차례[ctx.목표id], 재.메소), 다음 = 메.find((x) => x.됨 === false), 살 = 메.filter((x) => x.됨);
  const 도 = 셈.도전자셈(ctx.s, 재.문장);
  const 적음 = ['메소', '에르다', '조각', '문장'].some((k) => 재[k] !== undefined && 재[k] !== '');
  const 도말 = 도 ? [도.모자람.레벨 && `레벨 ${도.모자람.레벨}`, 도.모자람.보스 && `${도.모자람.보스} 격파`, 도.모자람.문장 && `문장 ${수(도.모자람.문장)}개`].filter(Boolean).join(' · ') : '';
  return [
    h('p', { class: 'muted', text: '넥슨 API로 오지 않는 값이라 직접 적어요. 이 브라우저에만 남고 서버로 보내지 않아요.' }),
    h('div', { class: 'fields' }, 칸('메소', '메소 (억)'), 칸('에르다', '솔 에르다'), 칸('조각', '솔 에르다 조각'), 칸('문장', '도전자의 문장')),
    음수말(...['메소', '에르다', '조각', '문장'].map((k) => `${ctx.이름} g-${k}`)),
    h('ul', { class: 'items', id: 'goods-now' },
      h('li', {}, 접기('goods meso', 세줄(다음 ? `다음에 살 것 · ${다음.이름}` : '값을 아는 것은 다 살 수 있어요', 다음 ? `${수(다음.모자람)}억 메소 모자라요` : '', 살.length ? `지금 살 수 있는 것 ${살.length}개` : 적음 ? '지금 살 수 있는 것 없음' : '메소를 적어 보세요'), [
        h('ol', { class: 'steps' }, ...메.map((x) => h('li', {}, h('span', { text: `${x.이름} · ${x.값 === null ? '값 모름' : 수(x.값) + '억'} · ${x.때}${x.됨 ? ' · 살 수 있음' : ''} ` }), 링크(x.출처)))),
        h('p', { class: 'muted', text: '값은 영상이 말한 것이라 실제 경매장과 달라요.' }),
      ])),
      h('li', {}, 헥사줄(ctx, 재)),
      도 ? h('li', {}, 접기('goods emblem', 세줄(`도전자 장비 다음 · ${도.단계}단계`, ctx.s.레벨 === null ? '캐릭터를 조회하면 모자란 것이 나와요' : `모자란 것 · ${도말}`, '공식 211'), [
        h('ul', { class: 'steps' }, ...도.성장.map((t) => h('li', { text: t }))), 출처줄([공식]),
      ])) : null),
    강화기록칸(ctx.이름, ctx.시험),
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

// 제네시스 해방 칸은 web/genesis.js. 해방 루트 카드가 없으면 비어 있다
export { 해방카드, 해방칸 };
