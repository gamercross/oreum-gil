// 글만 있는 빈 꼴(모양은 다음 걸음)과 CSV. 받는 것은 board.js의 읽을것()이다.
const 문자 = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const 때글 = (ms) => (ms ? new Date(ms + 9 * 3600e3).toISOString().slice(5, 16).replace('-', '/').replace('T', ' ') : '모름');
const 초 = (ms) => (ms === null || ms === undefined ? '없음' : (ms / 1000).toFixed(ms < 10000 ? 2 : 1) + '초');
const 퍼센트 = (x) => (x * 100).toFixed(1) + '%';
const 오류글 = (s) => (!s.n ? '부름 없음' : s.오류 ? `오류 ${s.오류}번 (${퍼센트(s.범위.낮)} ~ ${퍼센트(s.범위.높)})` : `오류 0번 (${퍼센트(s.범위.높)} 아래)`);
const 묶음글 = (s) => `요청 ${s.n}번 · ${오류글(s)} · 가운데값 ${초(s.가운데)} · 느린 10% ${초(s.느린10)}${s.앎 ? '' : ' · 30번이 안 돼 아직 모름'}`;
const 표시 = { 정상: '✓', 주의: '!', 멈춤: '✕', 모름: '?' };
export const 까닭글 = (k) => ({ deployment: '올림', upload: '올림', secret: '비밀 값 바꿈', rollback: '되돌림' })[k] ?? k ?? '';

function 배포글(r) {
  const 줄 = [
    `<b>${문자(때글(r.때))}</b> ${문자(r.이름 ?? '이름 없음')}${r.pr ? ` · PR #${r.pr}${r.커밋짐작 ? '(짐작)' : ''}` : ''}${r.까닭 ? ` · ${문자(까닭글(r.까닭))}` : ''}`,
    r.커밋 ? `커밋 ${문자(r.커밋.slice(0, 7))}${r.커밋짐작 ? `(올린 때로 짐작: ${문자(r.커밋제목)})` : ''} · 검사 ${문자(r.검사 ?? '아직 모름')}` : `커밋 ${r.채우는중 ? '찾는 중' : '못 찾음'}`,
    `판 ${문자(r.판)}`,
    r.되돌릴판 ? `되돌릴 판 ${문자(r.되돌릴판)} (${r.되돌릴판키 === true ? '키 있음' : r.되돌릴판키 === false ? '키 없음, 여기로 되돌리지 않기' : '키 있는지 모름'})` : '되돌릴 판 없음',
    r.통계 ? 묶음글(r.통계) : '이 판의 통계 없음',
    `앞 판과 견줌: 오류 ${문자(r.견줌.오류)} · 속도 ${문자(r.견줌.속도)}`,
  ];
  return 줄.join('<br>');
}

export function 화면(d) {
  const n = d.지금, 첫 = d.배포[0];
  const 지금줄 = n.때
    ? `<p>첫 화면 ${n.화면.code || '답 없음'} · ${초(n.화면.ms)}<br>서버 답 ${n.서버.code || '답 없음'} · ${초(n.서버.ms)}<br>확인한 때 ${때글(n.때)}${n.멈춤부터 ? `<br>안 된 것은 ${때글(n.멈춤부터)}부터` : ''}</p>`
    : '';
  const 없음 = !d.토큰 ? '<p><b>토큰 없음</b>: 배포 기록과 통계는 멈춰 있어요. 확인은 돌아요.</p>' : '';
  const 탈 = [d.배포오류 && `배포 기록을 못 읽었어요: ${d.배포오류}`, d.통계오류 && `통계를 못 읽었어요: ${d.통계오류}`].filter(Boolean).map((x) => `<p><b>! ${문자(x)}</b></p>`).join('');
  return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>오름길 상황판</title>
<h1>오름길 상황판</h1>
<h2>${표시[n.상태]} ${n.상태}</h2><p>${문자(n.말)}</p>${지금줄}
<h2>마지막 배포</h2><p>${첫 ? 배포글(첫) : d.토큰 ? '아직 쌓인 배포가 없어요.' : '토큰이 없어 모름'}</p>${없음}${탈}
<h2>배포 기록</h2><ol>${d.배포.slice(1).map((r) => `<li>${배포글(r)}</li>`).join('')}</ol>
<h2>날마다</h2><ul>${d.날.slice(0, 14).map((x) => `<li><b>${x.날}</b> ${묶음글(x)}<br>평소와: 요청 ${x.평소.요청} · 오류율 ${x.평소.오류율} · 가운데값 ${x.평소.가운데} · 느린 10% ${x.평소.느린10}${x.못뺌 ? '<br>! 확인 부름을 다 못 빼서 속도를 믿기 어려워요' : ''}${x.잘림 ? '<br>! 줄이 넘쳐 덜 셌어요' : ''}</li>`).join('')}</ul>
<h2>읽는 법</h2><ul>
<li>요청 수는 /api/ 부름만이에요(화면 파일은 Worker를 거치지 않아요). 상황판의 확인 부름은 뺐어요.</li>
<li>오류는 Worker가 터진 것(예외 · 시간 넘김)이에요. 서버가 우리 말로 답한 502 · 503은 여기 안 세요.</li>
<li>30번이 안 되거나, 앞선 이레가 다 차지 않으면 「아직 모름」이에요.</li>
</ul>
<p><a href="/csv/checks.csv">확인 CSV</a> · <a href="/csv/deploys.csv">배포 CSV</a> · <a href="/csv/days.csv">날마다 CSV</a></p>
</html>`;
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
export const 날CSV = (d) => csv(['date_kst', ...통계머리, 'own_checks_removed', 'own_checks_sent'], d.날.map((x) => [x.날, ...통계칸(x), x.뺀확인, x.확인수]));
