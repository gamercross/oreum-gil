// 얼굴 셋(가 · 나 · 다)이 같이 쓰는 것: 서버에 묻기 · 주소의 # 뒤 이름 · 산길 셈 · 그림 도우미.
//   얼굴마다 다른 것은 그리기뿐이다. 서버에서 온 글은 모두 textContent로 넣는다.
import { 표 } from '/lib/table.js';
import { 오름셈, 레벨점수, 날수, 날글 } from '/lib/climb.js';
import { 이름들_읽기, 이름들_쓰기, 이름_더하기, 이름_빼기 } from '/lib/share.js';

export { 표 };
export const 티어들 = 표.티어.filter((t) => t.이름 !== '슈퍼챌린저'); // 열 개
const 문턱 = [0, ...티어들.map((t) => t.점수)];
export const 수 = (n) => (n === null || n === undefined ? '모름' : Number(n).toLocaleString('ko-KR'));
export const 월일 = (날) => `${Number(날.slice(5, 7))}/${Number(날.slice(8, 10))}`;

// 점수 → 산길 위 자리(0 = 들머리, 1 = 브론즈 … 10 = 챌린저). 티어 사이는 점수만큼 나눈다
export function 자리(점수) {
  if (점수 === null || 점수 === undefined) return 0;
  for (let i = 0; i < 티어들.length; i++) if (점수 < 문턱[i + 1]) return i + (점수 - 문턱[i]) / (문턱[i + 1] - 문턱[i]);
  return 티어들.length;
}

// ── 그림 도우미 ──
const NS = 'http://www.w3.org/2000/svg';
const 채우기 = (e, 속, 아이들) => {
  for (const [k, v] of Object.entries(속)) { if (k === 'text') e.textContent = v; else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); }
  e.append(...아이들.filter((c) => c !== null && c !== undefined && c !== false));
  return e;
};
export const s = (tag, 속 = {}, ...아이들) => 채우기(document.createElementNS(NS, tag), 속, 아이들);
export const h = (tag, 속 = {}, ...아이들) => 채우기(document.createElement(tag), 속, 아이들);
export const n1 = (v) => Math.round(v * 10) / 10;
export const 꺾 = (ps) => 'M' + ps.map((p) => n1(p[0]) + ' ' + n1(p[1])).join('L');
// 꺾은선의 처음에서 f(0 ~ 1)만큼 간 점과 그때까지의 선
export function 따라(ps, f) {
  const L = []; let 모두 = 0;
  for (let i = 1; i < ps.length; i++) { L.push(Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1])); 모두 += L[i - 1]; }
  let 남 = 모두 * Math.min(1, Math.max(0, f)); const 간 = [ps[0]];
  for (let i = 0; i < L.length; i++) {
    if (남 <= L[i]) { const r = L[i] ? 남 / L[i] : 0, p = [ps[i][0] + (ps[i + 1][0] - ps[i][0]) * r, ps[i][1] + (ps[i + 1][1] - ps[i][1]) * r]; 간.push(p); return { 점: p, 간 }; }
    남 -= L[i]; 간.push(ps[i + 1]);
  }
  return { 점: ps[ps.length - 1], 간 };
}

// ── 보스 체크: 이 브라우저에만(읽기만 한다. 누르는 곳은 첫 화면 아래에 둘 자리) ──
const 보스키 = (b) => b.난이도 + ' ' + b.이름;
function 보스읽기(이름) {
  let j = {};
  try { j = JSON.parse(localStorage.getItem('oreum:boss:v1') || '{}') || {}; } catch { j = {}; }
  const a = Object.hasOwn(j, 이름) && Array.isArray(j[이름]) ? j[이름] : [];
  return 표.점수표.보스.filter((b) => a.includes(보스키(b)));
}

// ── 서버의 답 → 그릴 값 ──
function 언제글(r, 챌린저스, 시즌) {
  if (!챌린저스) return '';
  if (시즌.때 !== '중') return 시즌.때 === '전' ? `${월일(시즌.시작)}에 열려요` : '시즌이 끝났어요';
  const w = r.언제;
  if (w.앎) return `이 속도면 ${w.티어} ${월일(w.날)}쯤` + (w.시즌안 ? '' : ' (시즌 뒤)');
  if (w.까닭 === '날모자람') return '사흘 뒤부터 날짜가 나와요';
  if (w.까닭 === '멈춤') return `${w.잰날}일째 그대로예요`;
  return w.말;
}
export function 풀기(답, 예시 = false) {
  const r = 답.챌린저스 ? 오름셈(표, { 길: 답.길, 깬: 예시 ? [] : 보스읽기(답.이름) }) : null;
  const 점수 = r ? r.점수 : null, 보스 = r ? r.보스점수 : 0;
  return {
    이름: 답.이름, 예시, 상태: '됨', 가짜: !!답.가짜, 챌린저스: !!답.챌린저스, 시즌: 답.시즌,
    점수, 티어: r ? r.티어 : null, 다음: r ? r.다음 : null, 자리: 자리(점수),
    언제: r && r.언제.앎 ? { 날: r.언제.날, 일차: 날수(r.언제.날) - 날수(표.시즌.시작) + 1, 티어: r.언제.티어, 자리: 티어들.findIndex((t) => t.이름 === r.언제.티어) + 1 } : null,
    길: 답.길.map((p, i, a) => ({ 일차: p.일차, 자리: 자리(p.레벨점수 + (i === a.length - 1 ? 보스 : 0)) })),
    한줄: !답.챌린저스 ? '챌린저스 월드 캐릭터가 아니에요' : 점수 === null ? '아직 길이 없어요' : `${r.티어 ?? '티어 전'} · ${수(점수)}점`,
    언제글: 언제글(r, 답.챌린저스, 답.시즌),
    언제짧게: r && 답.시즌.때 === '중' && r.언제.앎 ? `${r.언제.티어} ${월일(r.언제.날)}쯤` : 언제글(r, 답.챌린저스, 답.시즌),
  };
}

// 처음 온 사람에게 보여 줄 예시 한 명. 지어낸 길이고 서버를 부르지 않는다
const 예시길 = [[260, 10], [261, 60], [262, 80], [264, 5], [265, 20], [266, 40], [267, 30], [268, 10], [268, 90], [269, 70], [270, 40]];
export const 예시사람 = 풀기({
  이름: '예시', 챌린저스: true, 가짜: false,
  시즌: { 시작: 표.시즌.시작, 끝: 표.시즌.끝, 일차: 예시길.length, 때: '중' },
  길: 예시길.map(([레벨, 경험치], i) => ({ 날: 날글(날수(표.시즌.시작) + i), 일차: i + 1, 레벨, 경험치, 레벨점수: 레벨점수(표, 레벨, 경험치) })),
}, true);

async function 받기(이름) {
  try {
    const res = await fetch('/api/climb?name=' + encodeURIComponent(이름));
    const j = await res.json();
    return res.ok ? { 답: j } : { 오류: typeof j.말 === 'string' ? j.말 : '받아 오지 못했어요.' };
  } catch { return { 오류: '서버에 닿지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.' }; }
}

// ── 켜기: 이름 칸 · 주소의 # 뒤 · 서버를 잇고, 바뀔 때마다 그리기(판)를 부른다 ──
//   판 = { 사람들: [...], 예시만: 참이면 아직 이름이 없다, 가짜: 지어낸 자료가 섞였나 }
const 까닭말 = { 꼴: '이름은 한글 · 영문 · 숫자로 12자까지예요.', 있음: '이미 보고 있는 이름이에요.', 꽉참: '여섯 명까지 같이 볼 수 있어요.' };
export function 켜기({ 그리기 }) {
  const 받은 = new Map(), 폼 = document.querySelector('#ask'), 칸 = document.querySelector('#name'), 말 = document.querySelector('#say');
  const 내보내기 = () => {
    const 사람들 = 이름들_읽기(location.hash).map((n) => 받은.get(n)).filter(Boolean);
    document.documentElement.dataset.fake = 사람들.some((p) => p.가짜) ? '1' : '0';
    그리기({ 사람들: 사람들.length ? 사람들 : [예시사람], 예시만: !사람들.length });
  };
  const 다시 = () => {
    const 이름들 = 이름들_읽기(location.hash);
    for (const k of [...받은.keys()]) if (!이름들.includes(k)) 받은.delete(k);
    for (const 이름 of 이름들) {
      if (받은.has(이름)) continue;
      받은.set(이름, { 이름, 상태: '받는중', 자리: 0, 길: [], 한줄: '받아 오는 중이에요', 언제글: '' });
      받기(이름).then(({ 답, 오류 }) => {
        if (!받은.has(이름)) return;
        받은.set(이름, 답 ? 풀기(답) : { 이름, 상태: '오류', 자리: 0, 길: [], 한줄: 오류, 언제글: '' });
        내보내기();
      });
    }
    내보내기();
  };
  폼.addEventListener('submit', (e) => {
    e.preventDefault();
    const { 이름들, 까닭 } = 이름_더하기(이름들_읽기(location.hash), 칸.value);
    말.textContent = 까닭 ? 까닭말[까닭] : '';
    if (까닭) return;
    칸.value = '';
    location.hash = 이름들_쓰기(이름들);
  });
  addEventListener('hashchange', 다시);
  let 기다림 = 0;
  addEventListener('resize', () => { clearTimeout(기다림); 기다림 = setTimeout(내보내기, 120); });
  다시();
  return { 빼기: (이름) => { location.hash = 이름들_쓰기(이름_빼기(이름들_읽기(location.hash), 이름)); }, 다시그리기: 내보내기 };
}
