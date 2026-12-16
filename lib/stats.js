// 랭킹 통계 셈. 받는 것은 레벨과 장비뿐이고 내놓는 것은 수뿐이다(이름은 여기까지 오지 않는다).
//   파일 · 인터넷 · 화면을 건드리지 않는다.
import { 낀템비교 } from './mine.js';

export const 최소사람 = 5; // 이보다 적으면 내지 않는다(한두 사람의 값이 드러난다)
export const 최소같은 = 3; // 장비 이름은 이만큼 같이 낀 것만 센다

export function 중앙값(수들) {
  const a = [...수들].sort((x, y) => x - y), 반 = Math.floor(a.length / 2);
  return !a.length ? null : a.length % 2 ? a[반] : (a[반 - 1] + a[반]) / 2;
}
// 레벨들 → { 사람, 중앙, 최저, 최고 }
export function 레벨묶음(레벨들) {
  if (레벨들.length < 최소사람) return null;
  return { 사람: 레벨들.length, 중앙: Math.floor(중앙값(레벨들)), 최저: Math.min(...레벨들), 최고: Math.max(...레벨들) };
}
// 사람마다의 장착 장비 → 낄 템 부위마다 맞춘 사람 수, 칸마다 많이 낀 것
export function 장비묶음(장비들) {
  if (장비들.length < 최소사람) return null;
  const 부위 = {};
  for (const 목표id of ['gm', 'ch']) {
    부위[목표id] = {};
    for (const 장비 of 장비들) {
      for (const x of 낀템비교(목표id, 장비).줄) if (x.됨 !== null) 부위[목표id][x.부위] = (부위[목표id][x.부위] || 0) + (x.됨 ? 1 : 0);
    }
  }
  const 칸 = {};
  for (const 이름칸 of ['무기', '보조무기', '엠블렘', '모자', '기계 심장']) {
    const 수 = new Map();
    for (const 장비 of 장비들) { const x = 장비.find((y) => y.칸 === 이름칸); if (x) 수.set(x.이름, (수.get(x.이름) || 0) + 1); }
    const 많은 = [...수].filter(([, n]) => n >= 최소같은).sort((a, b) => b[1] - a[1]).slice(0, 2);
    if (많은.length) 칸[이름칸] = 많은;
  }
  return { 사람: 장비들.length, 부위, 칸 };
}

// 루트 카드가 w주차(1부터)에 말한 레벨. 그 주에 말한 것이 없으면 null
export function 루트주레벨(카드, w) {
  const 값 = [
    ...카드.레벨기준.filter((x) => Math.ceil(x.일차 / 7) === w).map((x) => x.레벨),
    ...카드.할것.filter((x) => x.됨레벨 && (x.때?.주차 ?? Math.ceil((x.때?.일차 ?? 0) / 7)) === w).map((x) => x.됨레벨),
  ];
  return 값.length ? Math.max(...값) : null;
}
