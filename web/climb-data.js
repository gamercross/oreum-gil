// 서버에서 캐릭터 값을 받아 화면에 쓸 꼴로 푼다. 첫 쪽의 예시 한 명도 여기서 만든다(서버를 부르지 않는다).
import { 표 } from '/lib/table.js';
import { 오름셈, 레벨점수, 날수, 날글 } from '/lib/climb.js';
import { 시험 } from '/nav.js';
import { 자리 } from '/mountain.js';
import { 저장, 수, 월일 } from '/view.js';
import { 보스키 } from '/lib/next.js';
import { 루트번호 } from '/lib/routes.js';

export const 깬보스 = (이름) => { const a = 저장.보스(이름); return 표.점수표.보스.filter((b) => a.includes(보스키(b))); };

function 언제글(r, 시즌) {
  if (시즌.때 !== '중') return 시즌.때 === '전' ? `${월일(시즌.시작)}에 열려요` : '시즌이 끝났어요';
  const w = r.언제;
  if (w.앎) return `이 속도면 ${w.티어} ${월일(w.날)}쯤 (${w.시즌안 ? '추정' : '추정 · 시즌 뒤'})`;
  if (w.까닭 === '날모자람') return '사흘 뒤부터 날짜가 나와요';
  if (w.까닭 === '멈춤') return `${w.잰날}일째 그대로예요`;
  return w.말;
}
export function 풀기(답, 예시 = false) {
  const r = 답.챌린저스 ? 오름셈(표, { 길: 답.길, 깬: 예시 ? [] : 깬보스(답.이름) }) : null, 점수 = r ? r.점수 : null;
  return {
    이름: 답.이름, 예시, 가짜: !!답.가짜, 오름: 점수 !== null, 자리: 자리(점수),
    한줄: !r ? '챌린저스 월드 캐릭터가 아니에요' : 점수 === null ? '아직 길이 없어요' : `${r.티어 ?? '티어 전'} · ${수(점수)}점`,
    언제글: r ? 언제글(r, 답.시즌) : '',
  };
}
export const 못푼 = (이름, 한줄) => ({ 이름, 예시: false, 가짜: false, 오름: false, 자리: 0, 한줄, 언제글: '' });

// 처음 온 사람에게 보여 줄 예시 한 명. 지어낸 길이다
const 예시길 = [[260, 10], [261, 60], [262, 80], [264, 5], [265, 20], [266, 40], [267, 30], [268, 10], [268, 90], [269, 70], [270, 40]];
export const 예시사람 = () => 풀기({
  이름: '예시', 챌린저스: true, 가짜: false,
  시즌: { 시작: 표.시즌.시작, 끝: 표.시즌.끝, 일차: 예시길.length, 때: '중' },
  길: 예시길.map(([레벨, 경험치], i) => ({ 날: 날글(날수(표.시즌.시작) + i), 일차: i + 1, 레벨, 경험치, 레벨점수: 레벨점수(표, 레벨, 경험치) })),
}, true);

// { 답 } 또는 { 오류: 말, 종류, 상태 }
// 더 = 장비 · 심볼 · HEXA · 소식까지(캐릭터 쪽의 주인공만)
export async function 받기(이름, 더 = false) {
  try {
    const res = await fetch('/api/climb?name=' + encodeURIComponent(이름) + (더 ? '&more=1' : '') + (시험 ? '&demo=1' : ''));
    const j = await res.json();
    return res.ok ? { 답: j } : { 오류: typeof j.말 === 'string' ? j.말 : '받아 오지 못했어요.', 종류: j.오류, 상태: res.status };
  } catch { return { 오류: '서버에 닿지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', 종류: '못닿음', 상태: 0 }; }
}

// 랭킹 통계(수만 있다). 못 받으면 null
export const 통계받기 = () => fetch('/api/stats' + (시험 ? '?demo=1' : '')).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// 루트 카드. 못 받은 카드는 빼고 준다
export const 루트받기 = () => Promise.all(루트번호.map((id) => fetch(`/data/routes/${id}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null))).then((a) => a.filter(Boolean));
