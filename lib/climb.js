// 산길 셈. 서버와 화면이 같은 파일을 쓴다. 파일 · 인터넷 · 화면을 건드리지 않는다.
//   점수 = 레벨 점수 + 보스 점수. 티어는 점수와 힐데 격파로 정해진다.
//   모르는 값은 null이고 0으로 바꾸지 않는다. 날이 모자라면 날짜를 지어내지 않는다.
const DAY = 86400000;
const 있음 = (v) => v !== null && v !== undefined && !(typeof v === 'number' && Number.isNaN(v));

// 날짜 글(YYYY-MM-DD) ↔ 날 수 (시간대와 상관없이)
export function 날수(s) { const p = String(s).slice(0, 10).split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]) / DAY; }
export function 날글(n) { return new Date(n * DAY).toISOString().slice(0, 10); }
export function 일차(날, 시작) { return 날수(날) - 날수(시작) + 1; }

// ── 점수 · 티어 ──
export function 레벨점수(표, 레벨, 경험치) {
  if (!있음(레벨)) return null;
  return 표.점수표.레벨.reduce((t, r) => t + (레벨 > r.레벨 || (레벨 === r.레벨 && (경험치 || 0) >= r.경험치) ? r.점수 : 0), 0);
}
const 난이도순 = ['이지', '노멀', '하드', '카오스', '익스트림'];
const 키 = (b) => b.난이도 + ' ' + b.이름;
// 깬 보스 목록 → 인정되는 줄(낮은 난이도까지). 표보다 위 난이도를 깼으면 표의 가장 위 줄까지
export function 인정(표, 깬) {
  const out = {};
  for (const b of 깬) {
    const 줄 = 표.점수표.보스.filter((x) => x.이름 === b.이름);
    let i = 줄.findIndex((x) => x.난이도 === b.난이도);
    if (i < 0) i = 난이도순.indexOf(b.난이도) > 난이도순.indexOf(줄.length ? 줄[줄.length - 1].난이도 : '익스트림') ? 줄.length - 1 : -1;
    for (let k = 0; k <= i; k++) out[키(줄[k])] = 줄[k];
  }
  return out;
}
export function 보스점수(표, 깬) { return Object.values(인정(표, 깬)).reduce((t, r) => t + r.점수, 0); }
export function 깼나(표, 깬, b) { return !!인정(표, 깬)[키(b)]; }
// 얻은 티어. 없으면 null. 슈퍼챌린저는 선착순이라 셈으로 주지 않는다
export function 티어(표, 점수, 깬) {
  if (!있음(점수)) return null;
  let got = null;
  for (const t of 표.티어) {
    if (t.이름 === '슈퍼챌린저') continue;
    if (점수 >= t.점수 && (!t.힐데 || 깼나(표, 깬, { 이름: '힐데', 난이도: t.힐데 }))) got = t;
  }
  return got;
}
export function 다음티어(표, 점수, 깬) {
  const 지금 = 티어(표, 점수, 깬), t = 표.티어[지금 ? 표.티어.indexOf(지금) + 1 : 0];
  if (!t || t.이름 === '슈퍼챌린저') return null;
  return { 티어: t, 모자란점수: Math.max(0, t.점수 - (점수 || 0)), 힐데남음: t.힐데 && !깼나(표, 깬, { 이름: '힐데', 난이도: t.힐데 }) ? t.힐데 : null };
}

// ── 이 속도면 언제 ──
//   속도는 마지막 이레 동안 오른 레벨 점수로 잰다. 보스는 지금 깬 것만 더하고 앞날의 보스는 넣지 않는다.
//   잰 날이 사흘이 안 되면 날짜를 내지 않는다.
export const 속도_보는날 = 7;
export const 속도_필요한날 = 3;
const 잰길 = (길) => (길 || []).filter((p) => 있음(p.레벨)).slice().sort((a, b) => (a.날 < b.날 ? -1 : a.날 > b.날 ? 1 : 0));

export function 언제(표, { 길, 깬 = [] }) {
  const 점 = 잰길(길), 끝 = 점[점.length - 1];
  const 점수 = 끝 ? 레벨점수(표, 끝.레벨, 끝.경험치) + 보스점수(표, 깬) : null;
  const 다음 = 다음티어(표, 점수, 깬);
  if (!다음) return { 앎: false, 까닭: '끝', 말: '가장 높은 티어예요' };
  if (끝 && 다음.모자란점수 === 0 && 다음.힐데남음) return { 앎: false, 까닭: '힐데', 말: `점수는 됐어요. ${다음.힐데남음} 힐데를 깨면 ${다음.티어.이름}이에요`, 티어: 다음.티어.이름, 힐데남음: 다음.힐데남음 };
  const 창 = 끝 ? 점.filter((p) => 날수(p.날) >= 날수(끝.날) - 속도_보는날) : [], 첫 = 창[0];
  const 잰날 = 끝 ? 날수(끝.날) - 날수(첫.날) : 0;
  if (잰날 < 속도_필요한날) return { 앎: false, 까닭: '날모자람', 말: '아직 몰라요', 잰날, 필요한날: 속도_필요한날 };
  const 하루점수 = (레벨점수(표, 끝.레벨, 끝.경험치) - 레벨점수(표, 첫.레벨, 첫.경험치)) / 잰날;
  if (!(하루점수 > 0)) return { 앎: false, 까닭: '멈춤', 말: `${잰날}일 동안 점수가 그대로예요`, 잰날 };
  const 며칠 = Math.ceil(다음.모자란점수 / 하루점수), 날 = 날글(날수(끝.날) + 며칠);
  return { 앎: true, 날, 며칠, 시즌안: 날 <= 표.시즌.끝, 티어: 다음.티어.이름, 힐데남음: 다음.힐데남음, 하루점수, 잰날 };
}

// 화면에 줄 한 묶음: 지금 점수 · 티어 · 다음 티어까지 · 언제
export function 오름셈(표, { 길, 깬 = [] }) {
  const 점 = 잰길(길), 끝 = 점[점.length - 1] || null;
  const 레 = 끝 ? 레벨점수(표, 끝.레벨, 끝.경험치) : null, 보 = 보스점수(표, 깬), 점수 = 레 === null ? null : 레 + 보;
  const t = 티어(표, 점수, 깬), n = 다음티어(표, 점수, 깬);
  return { 레벨점수: 레, 보스점수: 보, 점수, 티어: t ? t.이름 : null, 다음: n ? { 이름: n.티어.이름, 모자란점수: n.모자란점수, 힐데남음: n.힐데남음 } : null, 언제: 언제(표, { 길, 깬 }) };
}

// 언제()의 답을 화면 글로. 날짜는 셈이 낸 것만 말한다
export function 언제말(표, r) {
  if (r.앎) return `이 속도면 ${r.티어}까지 ${r.며칠}일 — ${r.날}쯤이에요.` + (r.시즌안 ? '' : ` 시즌이 ${표.시즌.끝}에 끝나서 지금 속도로는 닿기 어려워요.`) + (r.힐데남음 ? ` ${r.힐데남음} 힐데도 깨야 해요.` : '');
  if (r.까닭 === '날모자람') return `${r.말}. ${r.필요한날}일은 지켜봐야 속도를 잴 수 있어요(지금 ${r.잰날}일).`;
  if (r.까닭 === '멈춤') return `${r.말}. 다시 오르면 날짜를 알려 드릴게요.`;
  return `${r.말}.`;
}
