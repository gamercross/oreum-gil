// 「다음 할 것」 · 1주차 · 가진 재화 셈. 서버와 화면이 같은 파일을 쓸 수 있게 파일 · 인터넷 · 화면을 건드리지 않는다.
//   모르는 값(부캐 레벨 · 장비 · HEXA)은 「했다」고 치지 않는다. 사람이 「했어요」를 누른다.
import { 표 } from './table.js';
import { 첫주, 계획, 도전자 } from './plan.js';
import { 헥사 } from './hexa-table.js';
import { 코어레벨 } from './mine.js';
import { 주소, 공식, 날출처, 주들, 목표 } from './guide.js';
import { 날수, 날글, 일차, 레벨점수, 보스점수, 깼나, 티어 } from './climb.js';

const 점 = (n) => Number(n).toLocaleString('ko-KR');
export const 보스키 = (b) => b.난이도 + ' ' + b.이름;
const 보스들 = (a) => a.map((b) => (Array.isArray(b) ? { 이름: b[0], 난이도: b[1] } : b));
export const 한국때 = (iso) => new Date(Date.parse(iso) + 9 * 3600000).toISOString().slice(0, 16);
export const 시즌첫때 = 표.시즌.시작 + 'T00:00';

// 서버의 답 + 이 브라우저의 보스 체크 → 셈에 쓰는 상태. 챌린저스 캐릭터가 아니면 1일차 전의 빈 상태
//   이제 = 지금(ms). 넘기면 답을 받은 때가 아니라 지금으로 날과 주차를 센다(쪽을 열어 둔 채 날이 바뀐 때)
export function 상태(답, 깬 = [], 이제 = null) {
  const 있음 = !!(답 && 답.챌린저스);
  const 받은 = 답 && 답.받은때 && 답.시즌 ? (답.시즌.때 !== '전' ? 한국때(답.받은때) : 시즌첫때) : null;
  const 이제글 = 받은 && 이제 !== null ? 한국때(new Date(이제).toISOString()) : 받은;
  const 지금 = 이제글 > 시즌첫때 ? 이제글 : 시즌첫때;
  const 레벨 = 있음 ? 답.레벨 : null;
  const 점수 = 레벨 === null ? 0 : 레벨점수(표, 레벨, 답.경험치) + 보스점수(표, 깬);
  return { 레벨, 경험치: 있음 ? 답.경험치 : null, 깬, 점수, 지금, 직업: 답 ? 답.직업 : null };
}

// 이번 시즌의 몇 주차 (1 ~ 13, 시즌 앞이면 1)
export function 주차(날) { return Math.min(13, Math.max(1, Math.ceil(일차(날, 표.시즌.시작) / 7))); }

// 조건을 값으로 알 수 있는 것만 「됨」
function 조건됨(c, s) {
  if (!c || s.레벨 === null) return false;
  if (c.본캐) return true;
  if (c.레벨) return c.헥사 ? s.레벨 > c.레벨 : s.레벨 >= c.레벨;
  return false;
}

const 공식출처 = { 말: '공식 211', 주소: 주소.공식211, 확인: true };
const 영상출처 = (일) => ({ ...날출처[Math.min(7, Math.max(1, 일)) - 1], 확인: false });
const 그린출처 = { 말: '공식 808', 주소: 'https://maplestory.nexon.com/News/Update/808', 확인: true }; // Green · Yellow의 뜻
const 보도출처 = { 말: '금강일보 보도(12/14)', 주소: 'https://www.ggilbo.com/news/articleView.html?idxno=1199351', 확인: false }; // 쇼케이스 선물. 공식 원문은 못 찾았다
function 할것출처(t) {
  if (t.id === '그린') return [그린출처, 공식출처];
  if (t.id === '쇼케이스') return [보도출처];
  if (t.보스) return [공식출처, ...(t.날 <= 7 ? [영상출처(t.날)] : [])];
  if (t.날 <= 7 && !/^(200지정|260|지정)$/.test(t.id)) return [영상출처(t.날 || 1)];
  return [공식출처];
}

// 차례대로, 된 것을 뺀 모두. 했음 = { id: true }
export function 다음할것(s, 했음 = {}) {
  const 날 = s.지금.slice(0, 10), out = [];
  if (날 > 표.시즌.끝) return out;
  for (const t of 계획.할것) {
    if (했음[t.id]) continue;
    if (t.끝 && s.지금 > t.끝) continue;
    if (t.메카닉부터) continue; // 부캐 레벨은 모른다
    if (t.레벨부터 && !(s.레벨 >= t.레벨부터)) continue;
    const x = { id: t.id, 말: t.말, 왜: t.왜 || '', 얼마: t.얼마 || null, 날: t.날 || null, 보스: null, 출처: 할것출처(t) };
    if (t.보스) {
      const 남 = t.보스.filter((b) => !깼나(표, s.깬, b));
      if (!남.length) continue;
      x.보스 = 남;
      x.말 = 남.map(보스키).join(' · ');
      x.왜 = `처음 깨면 ${점(보스점수(표, s.깬.concat(남)) - 보스점수(표, s.깬))}점` + (t.덤 ? '. ' + t.덤 : '');
    } else if (조건됨(t.됨, s)) continue;
    out.push(x);
  }
  // 주마다 할 것: 2주차부터, 일 ~ 수
  const 지남 = 날수(날) - 날수(표.시즌.시작), 주첫날 = 날글(날수(표.시즌.시작) + Math.floor(지남 / 7) * 7), id = '주 ' + 주첫날;
  if (s.레벨 !== null && 지남 >= 0 && 지남 % 7 >= 4 && !했음[id]) {
    out.splice(Math.min(1, out.length), 0, { id, 말: 계획.주마다.말, 왜: 계획.주마다.왜, 얼마: 계획.주마다.얼마, 날: null, 보스: null, 출처: [공식출처] });
  }
  return out;
}

// 날마다 할 것에서 이벤트가 끝난 것을 뺀다(끝 = 하는 마지막 날)
export const 날마다것 = (날) => 첫주.날마다.filter((x) => !x.끝 || 날 <= x.끝);

// 1주차 일곱 날. 됨 = 값으로 알거나(저절로) 눌렀거나
export function 첫주표(s, 했음 = {}) {
  const 첫 = 날수(표.시즌.시작), 오늘 = 일차(s.지금.slice(0, 10), 표.시즌.시작);
  let 쌓임 = [];
  const 날들 = 첫주.날.map((d) => {
    const 앞 = 쌓임.slice();
    const 할 = d.할것.map((x) => {
      let 보 = x.보스 ? 보스들(x.보스) : null;
      if (x.남은보스) 보 = 앞.filter((b) => !깼나(표, s.깬, b));
      if (x.보스) 쌓임 = 쌓임.concat(보스들(x.보스));
      const 저절로 = x.남은보스 ? 앞.length > 0 && !보.length : 보 ? 보.every((b) => 깼나(표, s.깬, b)) : 조건됨(x.됨, s);
      return { id: x.id, 말: x.말, 어디: x.어디 || null, 왜: x.왜 || null, 얼마: x.얼마 || null, 누구: x.누구 || null, 길: x.길 || null, 보스: x.남은보스 ? null : 보, 저절로, 됨: 저절로 || !!했음[x.id] };
    });
    const 점수 = 레벨점수(표, d.레벨, 0) + 보스점수(표, 쌓임), t = 티어(표, 점수, 쌓임);
    return { 일차: d.일차, 날: 날글(첫 + d.일차 - 1), 레벨: d.레벨, 점수, 티어: t ? t.이름 : null, 시간: d.시간, 한줄: d.한줄, 끝말: d.끝말 || null, 할것: 할, 남은: 할.filter((x) => !x.됨).length };
  });
  return { 오늘, 날: 날들, 날마다: 날마다것(s.지금.slice(0, 10)), 멈춤: 첫주.멈춤, 주몫: 첫주.주몫, 쓸때: 첫주.쓸때 };
}

// ── 오늘 · 이번 주 남은 것 ──
//   체크에는 「다시 차기 전까지 같은 날짜 글」(한국 시각)을 적어 둔다. 날마다 = 그날, 주마다 = 그 주의 목요일.
//   날이 바뀌면 적어 둔 글이 달라져 저절로 비어 보인다. 1970-01-01이 목요일이라 날 수를 7로 나눈 나머지가 목요일부터 센 날이다
export const 날열쇠 = (때) => new Date(때 + 9 * 3600000).toISOString().slice(0, 10);
export const 주열쇠 = (때) => { const d = 날수(날열쇠(때)); return 날글(d - (d % 7)); };
// 때 = 지금(ms), 적힌 = { id: 날짜 글 }. 시즌 밖이면 null. 날마다 것은 첫 주 계획이 시작하라는 날부터
export function 되풀이(때, 적힌 = {}) {
  const 날 = 날열쇠(때), 주 = 주열쇠(때);
  if (날 < 표.시즌.시작 || 날 > 표.시즌.끝) return null;
  const 일 = 일차(날, 표.시즌.시작), 줄 = (id, 말, 열쇠, 확인) => ({ id, 말, 열쇠, 확인, 됨: 적힌[id] === 열쇠 });
  return {
    오늘: 날마다것(날).filter((x) => 일 >= x.부터).map((x) => 줄('날 ' + x.id, x.말, 날, !!x.영시확인)),
    주: 첫주.주몫.할것.map(([말, 몫]) => 줄('주 ' + 말, `${말} ${몫}`, 주, true)),
  };
}

// 목표까지 남은 것. 힐데 = 그 티어가 요구하는 격파
export function 남은것(s, 목표id) {
  const g = 목표(목표id), t = 표.티어.find((x) => x.이름 === g.티어);
  const 모자람 = Math.max(0, t.점수 - s.점수), 힐데남음 = !깼나(표, s.깬, { 이름: '힐데', 난이도: g.힐데 });
  return { 목표: g, 모자람, 힐데남음, 닿음: !모자람 && !힐데남음 };
}

// 맨 위 한 줄: 목표까지 남은 레벨(13주 계획의 레벨) · 점수 · 힐데, 그리고 환산.
//   내환산 = 사람이 환산 사이트에서 보고 적은 헥사 환산. 능력치로 낸 추정은 크기가 달라 컷에서 빼지 않는다
export function 한줄(s, 목표id, 했음, 내환산 = 0) {
  const r = 남은것(s, 목표id), 다음 = 다음할것(s, 했음)[0], g = r.목표, 내 = Number(내환산) || 0;
  const 레벨 = s.레벨 === null ? 0 : Math.max(0, g.레벨 - s.레벨);
  const 남 = [레벨 && `${레벨}레벨`, r.모자람 && `${점(r.모자람)}점`].filter(Boolean).join(' · ');
  const 환산말 = !내 ? `환산 컷 ${점(g.환산문턱)}` : 내 >= g.환산문턱 ? '환산 컷 넘음' : `환산 ${점(g.환산문턱 - 내)} 모자람`;
  const 앞 = r.닿음 ? `${g.이름}에 닿았어요` : `${g.이름}까지 ${남}${남 && r.힐데남음 ? ' + ' : ''}${r.힐데남음 ? g.힐데 + ' 힐데' : ''} · ${환산말}`;
  return { 앞, 뒤: 다음 ? `다음: ${다음.말}` : '' };
}

// 시간 줄: 목표에 맞춰 (그랜드마스터는 12주차부터 지키기)
export function 시간줄(목표id) { return 주들.map((w) => (목표id === 'gm' && w.gm ? { ...w, 점수: 주들[10].점수, 티어: '그랜드마스터', 환산: null, 보스: '새로 잡는 것 없음', 템: w.gm } : w)); }

// 가진 메소(억)로 차례의 앞에서부터. 값을 모르는 것은 셈에서 건너뛴다
export function 메소셈(차례, 메소) {
  let 남 = Math.max(0, Number(메소) || 0), 막힘 = false;
  return 차례.map((x) => {
    if (x.값 === null) return { ...x, 됨: null, 모자람: null };
    if (!막힘 && 남 + 1e-9 >= x.값) { 남 -= x.값; return { ...x, 됨: true, 모자람: 0 }; }
    const 모자람 = 막힘 ? x.값 : x.값 - 남; 막힘 = true;
    return { ...x, 됨: false, 모자람: Math.round(모자람 * 100) / 100 };
  });
}

// HEXA 스탯 코어 Ⅰ ~ Ⅳ가 지금 어떤가: false = 안 엶, 수 = 연 코어의 레벨, null = 모름.
//   코어를 받지 않은 셈(처음부터)에서는 넷 다 안 연 것이다
const 연스탯 = (코어들, 스탯들, i) => (코어들 ? 스탯들?.[i] ?? null : false);
export const 스탯이름 = (i) => `HEXA 스탯 ${'ⅠⅡⅢⅣ'[i]}`;

// HEXA 차례를 한 걸음씩 편 것. 받아 온 코어가 있으면 지금 레벨 다음부터, 없으면(null) 아무것도 안 올린 상태부터.
//   스탯 코어는 여는 값만 센다(올리는 조각은 확률이다). 이미 열었거나 열었는지 모르는 코어는 걸음에 넣지 않는다
//   레벨 = 캐릭터 레벨. 그 레벨에 아직 못 여는 스탯 코어도 뺀다(모르면 거르지 않는다)
export function 헥사걸음(코어들 = null, 스탯들 = null, 레벨 = null) {
  const 레 = Object.fromEntries(헥사.코어.map((c) => [c.id, 코어들 ? 코어레벨(c, 코어들) : c.처음 || 0]));
  let 스 = 0;
  const out = [];
  for (const [id, 뒤] of 헥사.차례) {
    if (id === '스탯') {
      for (; 스 < 뒤; 스++) { const v = 헥사.스탯해제[스]; if (연스탯(코어들, 스탯들, 스) === false && (레벨 === null || 레벨 >= v.레벨)) out.push({ 이름: `${스탯이름(스)} 열기`, 뒤: null, 에르다: v.sol_erda, 조각: v.fragments }); }
      continue;
    }
    const c = 헥사.코어.find((x) => x.id === id);
    for (; 레[id] < 뒤; 레[id]++) { const [에르다, 조각] = 헥사.비용[c.표][레[id]]; out.push({ 이름: c.이름, 뒤: 레[id] + 1, 에르다, 조각 }); }
  }
  return out;
}
// 가진 솔 에르다 · 조각으로 몇 걸음까지, 다음 걸음에 얼마나 모자라나
export function 헥사셈(에르다, 조각, 코어들 = null, 스탯들 = null, 레벨 = null) {
  const 걸음 = 헥사걸음(코어들, 스탯들, 레벨);
  let e = Math.max(0, Number(에르다) || 0), f = Math.max(0, Number(조각) || 0), n = 0;
  for (; n < 걸음.length && e >= 걸음[n].에르다 && f >= 걸음[n].조각; n++) { e -= 걸음[n].에르다; f -= 걸음[n].조각; }
  const 다음 = 걸음[n] || null;
  return { 걸음, 수: n, 다음, 모자람: 다음 ? { 에르다: Math.max(0, 다음.에르다 - e), 조각: Math.max(0, 다음.조각 - f) } : null };
}
// 코어마다 지금 레벨 · 다음 한 칸 · 만렙까지 남은 재료, 그리고 합계. 뺌 = 합계에 넣지 않는 코어(이벤트로 받는 솔 야누스)
//   스탯 코어는 여는 값만 합계에 넣는다. 열었는지 모르는(null) 코어는 남음 · 전체 어디에도 넣지 않는다
export function 헥사현황(코어들, 스탯들 = null) {
  const 합 = (줄) => 줄.reduce((a, [에르다, 조각]) => ({ 에르다: a.에르다 + 에르다, 조각: a.조각 + 조각 }), { 에르다: 0, 조각: 0 });
  const 코어 = 헥사.코어.map((c) => {
    const 값 = 헥사.비용[c.표], 지금 = 코어레벨(c, 코어들);
    return { id: c.id, 이름: c.이름, 지금, 끝: 값.length, 다음: 지금 < 값.length ? { 뒤: 지금 + 1, 에르다: 값[지금][0], 조각: 값[지금][1] } : null, 남음: 합(값.slice(지금)), 뺌: !!c.버닝뺌 };
  });
  const 셀 = 코어.filter((x) => !x.뺌);
  const 스탯 = 헥사.스탯해제.map((v, i) => ({ 이름: 스탯이름(i), 연: 연스탯(코어들, 스탯들, i), 열기: [v.sol_erda, v.fragments], 레벨: v.레벨 }));
  const 남음 = 합([...셀.map((x) => [x.남음.에르다, x.남음.조각]), ...스탯.filter((x) => x.연 === false).map((x) => x.열기)]);
  const 모두 = 합([...헥사.코어.filter((c) => !c.버닝뺌).flatMap((c) => 헥사.비용[c.표]), ...스탯.filter((x) => x.연 !== null).map((x) => x.열기)]);
  const 모름 = 코어들.filter((x) => !헥사.코어.some((c) => c.짝.some((n) => x.이름.includes(n)))).map((x) => x.이름);
  return { 코어, 스탯, 남음, 채움: Math.floor((1 - 남음.조각 / 모두.조각) * 100), 모름 };
}
// 올리는 차례를 쉬운 말 한 줄로. 근거는 hexa-table의 차례(메이플스캐너 히어로 글)라서 히어로에게만 쓴다
export const 차례한줄 = '히어로는 마스터리 코어부터 올려요. 강화 · 공용 코어는 1레벨만 먼저 열고, 오리진(스피릿 칼리버) 레벨은 한참 뒤에 올려요.';

// 도전자 장비: 다음 단계와 모자란 것
export function 도전자셈(s, 문장) {
  const 가진 = Math.max(0, Number(문장) || 0);
  for (const d of 도전자.단계) {
    const m = d.보스.match(/^(.+)\((.+)\) /), 보스 = m ? { 이름: m[1], 난이도: m[2] } : null;
    const 모자람 = { 레벨: s.레벨 === null || s.레벨 >= d.레벨 ? 0 : d.레벨 - s.레벨, 보스: 보스 && !깼나(표, s.깬, 보스) ? 보스키(보스) : null, 문장: Math.max(0, d.문장 - 가진) };
    if (s.레벨 === null || 모자람.레벨 || 모자람.보스 || 모자람.문장) return { 단계: d.단계, 레벨: d.레벨, 성장: d.성장, 모자람 };
  }
  return null;
}
export { 공식, 헥사 };
