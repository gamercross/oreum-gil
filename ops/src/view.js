// 상황판 화면과 CSV. 받는 것은 board.js의 읽을것()이다.
//   차례: 지금 상태 → 배포 기록 → 통계. 줄을 누르면 자세히(details)라서 스크립트가 없다.
//   모양은 <style> 하나, 막대의 길이와 상태 그림은 SVG 속성으로 준다. 들머리(worker.js)의 CSP가 style 속성 · 스크립트 · 바깥 파일을 막는다.
//   상태는 글 · 모양 · 색 셋으로 같이 말한다(색이 없어도 읽힌다). 글꼴과 그림을 바깥에서 받지 않는다.
import { 오류범위, 최소부름, 견줄날, 모름, kst날, 날더하기 } from './stats.js';

const 문자 = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const 때글 = (ms) => (ms ? new Date(ms + 9 * 3600e3).toISOString().slice(5, 16).replace('-', '/').replace('T', ' ') : '모름');
const 때 = (ms) => `<time datetime="${new Date(ms).toISOString()}">${때글(ms)}</time>`;
const 초 = (ms) => (ms === null || ms === undefined ? '없음' : (ms / 1000).toFixed(ms < 10000 ? 2 : 1) + '초');
const 퍼센트 = (x) => (x * 100).toFixed(1) + '%';
const 오류글 = (s) => (!s.n ? '부름 없음' : s.오류 ? `오류 ${s.오류}번 (${퍼센트(s.범위.낮)} ~ ${퍼센트(s.범위.높)})` : `오류 0번 (${퍼센트(s.범위.높)} 아래)`);
const 묶음글 = (s) => `요청 ${s.n}번 · ${오류글(s)} · 가운데값 ${초(s.가운데)} · 느린 10% ${초(s.느린10)} · 가장 느린 것 ${초(s.가장느린)}${s.앎 ? '' : ` · ${최소부름}번이 안 돼 아직 모름`}`;
export const 까닭글 = (k) => ({ deployment: '올림', upload: '올림', secret: '비밀 값 바꿈', rollback: '되돌림' })[k] ?? k ?? '';

// 색은 파스텔 바탕 + 남색 글씨. 글자 대비는 가장 낮은 짝(링크 · 바탕)이 4.6:1이다. 색 있는 면 위의 글씨는 남색만 쓴다(test/view.test.js가 지킨다).
export const 모양 = `
:root{--desk:#E9EEF6;--paper:#F2F5FA;--snow:#E2E9F4;--ice:#D3E0F3;--ink:#2B3463;--mute:#5B6491;--sea:#4D66B5;--mint:#A9E2C4;--gold:#EFE3C0;--blush:#EFC3CB}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;background:var(--desk);color:var(--ink);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;word-break:keep-all;overflow-wrap:anywhere;accent-color:var(--sea)}
::selection{background:var(--ice);color:var(--ink)}
.w{max-width:720px;margin:0 auto;padding:16px 16px 48px}
.top{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:0 12px}
h1,h2,h3{text-wrap:balance}
p,li{text-wrap:pretty}
h1{margin:0;font-size:20px;line-height:1.4}
.top p{margin:0;font-size:14px;color:var(--mute)}
a{display:inline-block;padding:10px 0;color:var(--sea);text-underline-offset:3px}
a:hover{color:var(--ink)}
:focus-visible{outline:2px solid var(--ink);outline-offset:2px;border-radius:6px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.i{flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.i .f{fill:currentColor}
.i .x{stroke:var(--blush)}
.now{margin-top:8px;border-radius:16px;padding:16px;background:var(--mint);container-type:inline-size}
.now.주의{background:var(--gold)}
.now.멈춤{background:var(--blush)}
.now.모름{background:var(--snow)}
.now h2{margin:0;display:flex;align-items:center;gap:10px;font-size:24px;line-height:1.3}
.now p{margin:6px 0 0}
.figs{margin:12px 0 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
@container (min-width:640px){.box{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:24px;align-items:center}.box .figs{margin:0}}
.figs div{display:flex;flex-direction:column-reverse;justify-content:flex-end}
.figs dt{font-size:14px}
.figs dd{margin:0;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
h2{margin:28px 0 0;font-size:18px;line-height:1.4}
h3{margin:20px 0 0;font-size:16px}
.hint{margin:2px 0 0;font-size:14px;color:var(--mute)}
.list{container-type:inline-size}
details{margin-top:8px;border-radius:12px;background:var(--paper)}
summary{display:block;position:relative;list-style:none;cursor:pointer;min-height:44px;padding:11px 42px 11px 14px;border-radius:12px}
summary::-webkit-details-marker{display:none}
summary::after{content:"";position:absolute;right:16px;top:17px;width:9px;height:9px;border-right:2px solid var(--mute);border-bottom:2px solid var(--mute);transform:rotate(45deg);transition:transform .16s ease-out}
details[open]>summary::after{transform:translateY(4px) rotate(225deg)}
summary:hover{background:var(--ice)}
.r{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center}
.r .t,.r .n,.r .j{grid-column:1/-1}
.t{font-size:14px;color:var(--mute);font-variant-numeric:tabular-nums}
.t b{color:var(--ink)}
.b{display:block;height:14px;border-radius:0 4px 4px 0;background:var(--sea);transform-origin:left center;animation:g .5s ease-out}
.b.e{background:none;border:1.5px dashed var(--mute)}
.b.k{display:inline-block;animation:none;vertical-align:-2px;margin-right:4px}
span.b{background:none}
.v{text-align:right;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.j{display:flex;align-items:flex-start;gap:6px;font-size:14px}
.j .i{margin-top:2px}
.in{padding:0 14px 12px}
.in ul{margin:0;padding:0;list-style:none;font-size:14px}
.in li{padding:3px 0}
.in p{margin:0;font-size:14px}
code{font:14px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
.note{display:flex;align-items:flex-start;gap:8px;margin:8px 0 0;padding:11px 14px;border-radius:12px;background:var(--gold)}
.note .i{margin-top:2px}
.empty{margin-top:8px;padding:14px;border-radius:12px;background:var(--snow)}
.empty p{margin:0}
.empty ol{margin:8px 0;padding-left:22px}
.rest>summary{color:var(--ink)}
.rest>.list{padding:0 8px 8px}
.rest details{background:var(--desk)}
.two{display:grid;gap:0 8px;container-type:inline-size}
.two summary b{display:block;font-size:18px;line-height:1.4}
.two summary span{font-size:14px}
.read{margin-top:28px}
.end{margin:12px 0 0;font-size:14px}
@container (min-width:520px){
.r{grid-template-columns:104px minmax(0,1fr) minmax(72px,30%) minmax(68px,max-content)}
.r .t,.r .n{grid-column:auto}
.r .j{grid-column:2/-1}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:0 8px;align-items:start}
}
@media (min-width:1080px){
.w{max-width:1160px;padding:24px 32px 56px}
.cols{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:0 40px;align-items:start}
}
@keyframes g{from{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.b{animation:none}summary::after{transition:none}}
@media (forced-colors:active){.b{forced-color-adjust:none;background:CanvasText}.b.e{background:none;border-color:CanvasText}.now,details,.note,.empty{border:1px solid CanvasText}}
`;

// 상태 넷은 모양이 서로 다르다: 동그라미 · 세모 · 채운 네모 · 점선 동그라미
const 그림 = {
  정상: '<circle cx="12" cy="12" r="10"/><path d="m7.5 12.4 3.1 3.1 5.9-6.8"/>',
  주의: '<path d="M12 3.2 22 20.5H2Z"/><path d="M12 10v4.6"/><path d="M12 17.5v.1"/>',
  멈춤: '<rect class="f" x="2.5" y="2.5" width="19" height="19" rx="4"/><path class="x" d="m8.4 8.4 7.2 7.2m0-7.2-7.2 7.2"/>',
  모름: '<circle cx="12" cy="12" r="10" stroke-dasharray="3.3 3"/><path d="M9.4 9.6a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 1.9"/><path d="M12 17.3v.1"/>',
};
const 아이콘 = (k, 크기 = 28) => `<svg class="i" viewBox="0 0 24 24" width="${크기}" height="${크기}" aria-hidden="true">${그림[k]}</svg>`;
const 이름길이 = 80, 알림길이 = 160;
const 알림 = (글) => `<p class="note">${아이콘('주의', 20)}<span>${문자(글.length > 알림길이 ? 글.slice(0, 알림길이) + '…' : 글)}</span></p>`;

const 제목 = (n) => ({ 정상: '지금 잘 돌아가요', 주의: n.느림 ? '답은 오는데 느려요' : '방금 한 번 안 됐어요', 멈춤: '지금 멈춰 있어요', 모름: '아직 몰라요' })[n.상태];
// 무엇이 안 됐는지: 첫 화면은 200, 이름 없는 조회는 400이 와야 한다
function 안된것(n) {
  const 화면 = n.화면.code === 200 ? '' : n.화면.code ? `첫 화면이 다른 답을 했어요(${n.화면.code}).` : '첫 화면이 답하지 않아요.';
  const 서버 = n.서버.code === 400 ? '' : !n.서버.code ? '서버가 답하지 않아요.' : n.서버.code === 500 ? '서버가 넥슨 키가 없다고 답해요(500).' : n.서버.code === 502 ? '서버의 책상(저장 · 한도)이 안 돼요(502).' : `서버가 다른 답을 했어요(${n.서버.code}).`;
  return [화면, 서버].filter(Boolean).join(' ');
}
function 까닭줄(n) {
  if (n.상태 === '모름') return n.때 ? `${n.말} 아래는 ${때글(n.때)}에 마지막으로 본 값이에요.` : n.말;
  if (n.상태 === '멈춤') return `${안된것(n)} ${n.멈춤부터 ? `${때글(n.멈춤부터)}부터 안 돼요.` : ''}`.trim();
  if (n.상태 === '주의') return n.느림 ? '확인 부름이 3초 넘게 걸렸어요.' : `${안된것(n)} 한 번 더 안 되면 「멈춤」이 돼요.`.trim();
  return '';
}

// 막대: 길이는 같은 목록에서 가장 큰 값을 100으로. 판단할 수 없는 줄(30번이 안 됨 · 확인 부름을 못 뺌)은 속이 빈 점선 막대
function 막대(값, 가장큰, 점선) {
  if (값 === null || 값 === undefined || !가장큰) return '<span class="b"></span>';
  const 폭 = Math.min(100, Math.max(점선 ? 8 : 2, Math.round((값 / 가장큰) * 100)));
  return `<svg class="b${점선 ? ' e' : ''}" width="${폭}%" height="14" aria-hidden="true"></svg>`; // 길이는 속성으로(style 속성은 CSP가 막는다), 모양은 위 모양 글이
}
const 값칸 = (s, 점선) => (s?.n ? `<span class="v"><span class="sr">느린 10% </span>${초(s.느린10)}${점선 ? '<span class="sr"> 아직 모름</span>' : ''}</span>` : '<span class="v">없음</span>');
const 한줄 = (머리, 속) => `<details><summary><span class="r">${머리}</span></summary><div class="in">${속}</div></details>`;
const 줄들 = (a) => `<ul>${a.filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul>`;
// 셋까지 보이고 나머지는 접는다
const 접기 = (줄, 보일, 말) => `<div class="list">${줄.slice(0, 보일).join('')}</div>${줄.length > 보일 ? `<details class="rest"><summary>${말(줄.length - 보일)}</summary><div class="list">${줄.slice(보일).join('')}</div></details>` : ''}`;

function 배포줄(r, 가장큰, 마지막) {
  const s = r.통계, 점선 = !!s && (!s.앎 || s.못뺌);
  const 긴이름 = (r.이름 ?? '').length > 이름길이;
  const 이름 = `${문자(긴이름 ? r.이름.slice(0, 이름길이) + '…' : r.이름 ?? '이름 없음')}${r.pr && !String(r.이름 ?? '').includes(`#${r.pr}`) ? ` (#${r.pr}${r.커밋짐작 ? ' 짐작' : ''})` : ''}${r.까닭 && 까닭글(r.까닭) !== '올림' ? ` · ${문자(까닭글(r.까닭))}` : ''}`;
  const 나쁨 = [r.견줌.속도 === '느려짐' && '앞 판보다 느려짐', r.견줌.오류 === '늘었음' && '오류 늘었음', r.검사 === '실패' && '검사 실패'].filter(Boolean);
  const 판정 = 나쁨.length ? 나쁨.join(' · ')
    : !s?.n ? '이 판의 부름이 아직 없어요'
    : !s.앎 ? `요청 ${s.n}번 · ${최소부름}번이 안 돼 아직 모름`
    : r.견줌.속도 === 모름 ? `요청 ${s.n}번 · 앞 판과는 아직 못 견줘요`
    : `요청 ${s.n}번 · 속도는 앞 판${r.견줌.속도 === '빨라짐' ? '보다 빨라짐' : '과 비슷'} · 오류 ${문자(r.견줌.오류)}`;
  const 머리 = `<span class="t">${마지막 ? `<b>${마지막}</b> ` : ''}${때(r.때)}</span><span class="n">${이름}</span>${막대(s?.느린10, 가장큰, 점선)}${값칸(s, 점선)}`
    + (마지막 || 나쁨.length ? `<span class="j">${나쁨.length ? 아이콘('주의', 16) : ''}<span>${판정}</span></span>` : '');
  return 한줄(머리, 줄들([
    긴이름 && `배포 말: ${문자(r.이름)}`,
    s ? 문자(묶음글(s)) : '이 판의 통계 없음',
    s?.못뺌 && '확인 부름을 다 못 빼서 속도를 믿기 어려워요',
    `앞 판과 견줌: 오류 ${문자(r.견줌.오류)} · 속도 ${문자(r.견줌.속도)}`,
    r.커밋 ? `커밋 <code>${문자(r.커밋.slice(0, 7))}</code>${r.커밋짐작 ? ` (올린 때로 짐작: ${문자(r.커밋제목)})` : ''} · 검사 ${문자(r.검사 ?? '아직 모름')}${r.pr ? ` · PR #${r.pr}` : ''}` : `커밋 ${r.채우는중 ? '찾는 중' : '못 찾음'}`,
    `판 <code>${문자(r.판)}</code>`,
    r.되돌릴판 ? `되돌릴 판 <code>${문자(r.되돌릴판)}</code> (${r.되돌릴판키 === true ? '키 있음' : r.되돌릴판키 === false ? '키 없음, 여기로 되돌리지 않기' : '키 있는지 모름'})` : '되돌릴 판 없음',
  ]));
}

const 평소이름 = { 요청: '요청 수', 오류율: '오류율', 가운데: '가운데값', 느린10: '느린 10%' };
const 다른것 = (x) => Object.entries(평소이름).filter(([k]) => /^평소보다/.test(x.평소[k])).map(([k, 이름]) => `${이름} ${x.평소[k].replace('평소보다 ', '')}`);

// 덜받음 = 받다가 멈춘 날이라고 적을지(오늘은 늘 덜 받은 날이라, 통계가 멈췄을 때만 적는다)
function 날줄(x, 가장큰, 오늘, 덜받음) {
  const 점선 = !x.앎 || x.못뺌, 다름 = 다른것(x), 탈 = [다름.length && `평소보다 ${다름.join(' · ')}`, 덜받음 && `${때글(x.받은때)}까지만 받음`, x.못뺌 && '속도를 믿기 어려움', x.잘림 && '덜 셌음'].filter(Boolean);
  const 머리 = `<span class="t"><time datetime="${x.날}">${x.날.slice(5).replace('-', '/')}</time>${x.날 === 오늘 ? ' 오늘' : ''}</span><span class="n">요청 ${x.n}번</span>${막대(x.느린10, 가장큰, 점선)}${값칸(x, 점선)}`
    + (탈.length ? `<span class="j">${아이콘('주의', 16)}<span>${문자(탈.join(' · '))}</span></span>` : '');
  return 한줄(머리, 줄들([
    문자(묶음글(x)),
    `평소와 견줌: ${Object.entries(평소이름).map(([k, 이름]) => `${이름} ${문자(x.평소[k])}`).join(' · ')}`,
    덜받음 && `이 날은 ${때글(x.받은때)}까지만 받았어요. 하루의 일부라서 요청 수는 견주지 않아요`,
    x.못뺌 && '확인 부름을 다 못 빼서 속도를 믿기 어려워요',
    x.잘림 && '줄이 넘쳐 덜 셌어요',
  ]));
}

const 날짜 = (날) => 날.slice(5).replace('-', '/');
// 이레 = 그날까지의 7일. 통계가 멈췄으면 「오늘」이 아니라 마지막으로 받은 날까지로 센다(안 그러면 날이 갈수록 수가 조용히 줄어든다)
const 이레묶음 = (d, 끝날) => {
  const 날 = d.날.filter((x) => x.날 > 날더하기(끝날, -견줄날) && x.날 <= 끝날);
  return { 수: 날.length, n: 날.reduce((a, x) => a + x.n, 0), k: 날.reduce((a, x) => a + x.오류, 0) };
};

// 평소와 견준 한 줄. 오늘을 아직 못 견주면(요청 30번 전) 어제를 보여 주고, 둘 다 안 되면 진짜 까닭을 적는다
function 평소칸(d, 오늘) {
  const 찾기 = (날) => d.날.find((x) => x.날 === 날), 안것 = (x) => (x ? Object.keys(평소이름).filter((k) => x.평소[k] !== 모름) : []);
  const 오늘것 = 찾기(오늘), 어제것 = 찾기(날더하기(오늘, -1));
  const 오늘은 = !오늘것 ? '오늘 통계는 아직 없어요' : 오늘것.n < 최소부름 ? `오늘은 요청 ${오늘것.n}번, ${최소부름}번부터 견줘요` : '오늘은 아직 못 견줘요';
  const 줄 = (x) => { const 다름 = 다른것(x); return [다름.length, `${날짜(x.날)} · ${다름.length ? 다름.join(' · ') : 안것(x).map((k) => 평소이름[k]).join(' · ')}`]; };
  if (안것(오늘것).length) { const [다름, 글] = 줄(오늘것); return [다름 ? '평소와 달라요' : '평소와 같아요', 글]; }
  if (안것(어제것).length) { const [다름, 글] = 줄(어제것); return [다름 ? '어제는 평소와 달랐어요' : '어제는 평소와 같았어요', `${글} · ${오늘은}`]; }
  return ['평소와 견주기는 아직 몰라요', d.날.length <= 견줄날 ? `쌓인 날 ${d.날.length}일 · 앞선 이레가 다 차야 해요`
    : 오늘것 && 오늘것.n < 최소부름 ? `${오늘은} · 어제도 아직 못 견줘요`
    : `앞선 이레에 견줄 수 없는 날이 있어요(요청 ${최소부름}번이 안 됐거나 덜 받은 날)`];
}

function 통계둘(d, 오늘) {
  const 멈춤 = d.통계멈춤, 본때 = d.통계본때, { n, k } = 이레묶음(d, 멈춤 && 본때 ? kst날(본때) : 오늘), 범위 = 오류범위(n, k);
  const 까지 = 본때 ? `${때글(본때)}까지 본 값` : '통계를 아직 한 번도 못 읽었어요';
  const 오류 = n < 최소부름
    ? ['오류율은 아직 몰라요', 멈춤 ? `${까지} · 이레 동안 요청 ${n}번` : `이레 동안 요청 ${n}번 · ${최소부름}번부터 말해요`]
    : [`${멈춤 ? '마지막으로 본 ' : ''}오류율은 ${k ? `${퍼센트(범위.낮)} ~ ${퍼센트(범위.높)}` : `${퍼센트(범위.높)} 아래`}`, `${멈춤 ? `${까지} · ` : ''}이레 동안 요청 ${n}번에 오류 ${k}번`];
  // 통계가 멈췄으면 「오늘이 평소와 같은지」는 모른다. 옛 날을 오늘처럼 견주지 않는다
  const 평소 = 멈춤 ? ['평소와 견주기는 지금 몰라요', 본때 ? `통계를 ${때글(본때)}까지만 봤어요` : 까지] : 평소칸(d, 오늘);
  const 칸 = ([큰, 작은], 속) => `<details><summary><b>${문자(큰)}</b><span>${문자(작은)}</span></summary><div class="in"><p>${속}</p></div></details>`;
  return `<div class="two"><div class="pair">${칸(오류, '0번이라고 0%라고 적지 않아요. 한 번도 안 났다면 진짜 오류율은 3 ÷ 요청 수보다 낮다고 보고, 났다면 Wilson 범위로 적어요(95%).')}${칸(평소, '앞선 이레의 가운데값에서 벌어짐(MAD)의 세 배 넘게 벗어나면 「평소와 다름」이에요. 덜 끝난 날(오늘, 받다가 멈춘 날)의 요청 수는 견주지 않아요.')}</div></div>`;
}

// 배포 · 통계를 못 읽고 있으면 지금 상태 바로 아래에 한 줄: 아래 값이 언제까지 본 것인지. 확인까지 멈춘 것은 위 칸(「모름」)이 이미 말한다
function 멈춤알림(d) {
  if (!d.토큰 || (!d.배포멈춤 && !d.통계멈춤)) return '';
  if (d.지금.상태 === '모름' && !d.토큰막힘 && !d.배포오류 && !d.통계오류) return '';
  const 까지 = (t) => (t ? `${때글(t)}까지 본 값이에요` : '아직 한 번도 못 읽었어요');
  const 둘 = d.배포멈춤 && d.통계멈춤;
  const 언제 = 둘 && d.배포본때 && 때글(d.배포본때) === 때글(d.통계본때) ? `아래 배포 기록과 통계는 ${때글(d.통계본때)}까지 본 값이에요.`
    : 둘 && d.배포본때 && d.통계본때 ? `아래 배포 기록은 ${때글(d.배포본때)}, 통계는 ${때글(d.통계본때)}까지 본 값이에요.`
    : 둘 ? `아래 배포 기록은 ${까지(d.배포본때)}. 통계는 ${까지(d.통계본때)}.`
    : d.배포멈춤 ? `아래 배포 기록은 ${까지(d.배포본때)}.` : `아래 통계는 ${까지(d.통계본때)}.`;
  const 무엇 = 둘 ? '배포 기록과 통계를' : d.배포멈춤 ? '배포 기록을' : '통계를';
  return 알림(d.토큰막힘 ? `Cloudflare 토큰이 끝났거나 권한이 없어요. ${언제} 새 토큰 넣기: ops/README.md 「토큰이 끝났을 때」` : `${무엇} 못 읽고 있어요. ${언제}`);
}

export function 화면(d) {
  const n = d.지금, 오늘 = kst날(d.만든때 ?? Date.now()), 까닭 = 까닭줄(n);
  const 이레 = 이레묶음(d, 오늘), 어제 = 날더하기(오늘, -1);
  const 느린 = (ms) => n.느림 && ms >= 3000;
  // 받다가 멈춘 날이라고 적을 때: 통계가 멈춰 있거나, 지난 날인데 아직 덜 받은 채일 때(자정 뒤 반 시간의 어제는 늘 그러니 적지 않는다)
  const 덜받음 = (x) => !!x.덜받음 && (!!d.통계멈춤 || (x.날 !== 오늘 && (!!d.통계오류 || x.날 < 어제)));
  const 숫자 = n.때 ? [
    [n.화면.code === 200 ? 초(n.화면.ms) : n.화면.code || '답 없음', `첫 화면${n.화면.code === 200 ? (느린(n.화면.ms) ? ' · 느림' : '') : ' · 안 됨'}`],
    [n.서버.code === 400 ? 초(n.서버.ms) : n.서버.code || '답 없음', `서버 답${n.서버.code === 400 ? (느린(n.서버.ms) ? ' · 느림' : '') : ' · 안 됨'}`],
    // 「터짐」 = Worker가 터진 것(통계 칸의 오류와 같다). 서버가 우리 말로 답한 502 · 503은 옆 칸(서버 답)이 말한다. 통계를 못 읽고 있으면 옛 수를 지금 값처럼 적지 않는다
    !d.토큰 ? ['모름', '터짐 · 토큰 없음'] : d.통계멈춤 ? ['모름', '터짐 · 통계 못 읽음'] : [이레.수 ? `${이레.k}번` : '모름', '이레 동안 터짐'],
  ] : [];
  const 배포들 = d.배포.slice(0, 30), 배포큰 = Math.max(0, ...배포들.map((r) => r.통계?.느린10 ?? 0));
  const 날들 = d.날.slice(0, 14), 날큰 = Math.max(0, ...날들.map((x) => x.느린10 ?? 0));
  const 점선열쇠 = '<svg class="b e k" width="22" height="12" aria-hidden="true"></svg>';

  const 배포칸 = !d.토큰 ? `<h2>배포 기록과 통계</h2><div class="empty"><p><b>토큰 없음</b> · 확인은 돌고 있어요. 읽기만 되는 토큰을 넣으면 배포 기록과 통계가 여기에 쌓여요.</p>
<ol><li>Cloudflare에서 읽기만 되는 토큰 만들기 (Workers Scripts: Read · Account Analytics: Read)</li><li><code>ops</code> 폴더에서 <code>wrangler secret put CF_API_TOKEN</code>, 이어서 <code>CF_ACCOUNT_ID</code></li><li>5분 뒤에 이 화면을 새로 읽기</li></ol>
<p>자세한 차례는 저장소 <code>ops/README.md</code>의 「처음 켜기」.</p></div>`
    : `<h2>배포 기록</h2><p class="hint">막대는 그 판에서 느린 10%가 걸린 시간 · ${점선열쇠}아직 모름(요청 ${최소부름}번이 안 됨)</p>
${배포들.length ? 접기(배포들.map((r, i) => 배포줄(r, 배포큰, i === 0 && (d.배포멈춤 ? '마지막으로 본 배포' : '마지막 배포'))), 4, (수) => `앞선 배포 ${수}개 더${d.배포.length > 30 ? ' (더 앞의 것은 배포 CSV에)' : ''}`) : '<div class="empty"><p>아직 쌓인 배포가 없어요. 깨어날 때마다(5분) 채워요.</p></div>'}${d.배포오류 ? 알림(`배포 기록을 못 읽었어요: ${d.배포오류}`) : ''}`;

  const 통계칸 = !d.토큰 ? '' : `<h2>통계로 보면</h2>${d.통계오류 ? 알림(`통계를 못 읽었어요: ${d.통계오류}`) : ''}${통계둘(d, 오늘)}
<h3>날마다</h3>${날들.length ? 접기(날들.map((x) => 날줄(x, 날큰, 오늘, 덜받음(x))), 3, (수) => `앞선 날 ${수}일 더`) : '<div class="empty"><p>아직 쌓인 날이 없어요.</p></div>'}`;

  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${문자(제목(n))} · 오름길 상황판</title><style>${모양}</style></head><body><div class="w">
<header class="top"><h1>오름길 상황판</h1><p>${n.때 ? `${때(n.때)} 확인` : '확인한 적 없음'} · <a href="/">새로 읽기</a></p></header>
<main>
<section class="now ${n.상태}" aria-labelledby="now"><div class="box"><div><h2 id="now">${아이콘(n.상태)}<span><span class="sr">지금 상태: </span>${문자(제목(n))}</span></h2>${까닭 ? `<p>${문자(까닭)}</p>` : ''}</div>
${숫자.length ? `<dl class="figs">${숫자.map(([값, 이름]) => `<div><dt>${문자(이름)}</dt><dd>${문자(값)}</dd></div>`).join('')}</dl>` : ''}</div></section>
${멈춤알림(d)}<div class="cols"><section>${배포칸}</section><section>${통계칸}</section></div>
<details class="read"><summary>읽는 법</summary><div class="in"><ul>
<li>확인은 5분마다 두 가지예요: 첫 화면이 열리는지(200), 이름 없는 조회를 서버가 거절하는지(400). 넥슨은 부르지 않아요.</li>
<li>두 번 이어서 안 되면 「멈춤」, 답은 맞는데 3초 넘게 걸리면 「느림」, 16분 넘게 확인이 없으면 「모름」이에요.</li>
<li>요청 수는 /api/ 부름만이에요(화면 파일은 Worker를 거치지 않아요). 상황판의 확인 부름은 뺐어요.</li>
<li>「터짐」과 오류율의 오류는 같은 것이에요: Worker가 터진 것(예외 · 시간 넘김). 서버가 우리 말로 답한 502 · 503은 여기 안 세고, 「서버 답」 칸에 나와요.</li>
<li>${최소부름}번이 안 되거나, 앞선 이레가 다 차지 않으면 「아직 모름」이에요.</li>
<li>배포 기록이나 통계를 못 읽고 있으면 지금 상태 아래에 「…까지 본 값」이라고 적어요. 통계가 그러면 터짐 수와 평소 견주기는 「모름」이에요.</li>
</ul></div></details>
<p class="end">꺼내기: <a href="/csv/checks.csv">확인 CSV</a> · <a href="/csv/deploys.csv">배포 CSV</a> · <a href="/csv/days.csv">날마다 CSV</a></p>
</main></div></body></html>`;
}

// 표 계산기가 셈 글로 읽지 않게 =, +, -, @ 로 시작하는 글 앞에 ' 를 붙인다
const 칸 = (v) => {
  let s = v === null || v === undefined ? '' : String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (머리, 줄들) => [머리, ...줄들].map((r) => r.map(칸).join(',')).join('\r\n') + '\r\n';
const 때전체 = (ms) => new Date(ms).toISOString();
const 통계머리 = ['requests', 'errors', 'error_low', 'error_high', 'p50_ms', 'p90_ms', 'max_ms'];
const 통계칸 = (s) => (s ? [s.n, s.오류, s.범위?.낮, s.범위?.높, s.가운데, s.느린10, s.가장느린] : Array(7).fill(null));

export const 확인CSV = (줄들) => csv(['time_utc', 'page_status', 'page_ms', 'api_status', 'api_ms'], 줄들.map(([t, ...x]) => [때전체(t), ...x]));
export const 배포CSV = (d) => csv(
  ['time_utc', 'deployment_id', 'version_id', 'rollback_version_id', 'trigger', 'message', 'pr', 'commit', 'commit_guessed', 'checks', ...통계머리],
  d.배포.map((r) => [때전체(r.때), r.id, r.판, r.되돌릴판, r.까닭, r.이름, r.pr, r.커밋, r.커밋 ? String(r.커밋짐작) : null, r.검사, ...통계칸(r.통계)]),
);
// complete = 그날이 끝난 뒤에 받은 값인가(false면 하루의 일부다)
export const 날CSV = (d) => csv(['date_kst', ...통계머리, 'own_checks_removed', 'own_checks_sent', 'received_utc', 'complete'], d.날.map((x) => [x.날, ...통계칸(x), x.뺀확인, x.확인수, x.받은때 ? 때전체(x.받은때) : null, String(!x.덜받음)]));
