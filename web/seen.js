// 이 브라우저에 받아 둔 조회 답(localStorage). 같은 것이 아직 새로우면 서버에 묻지 않는다. 쿠키는 쓰지 않는다.
//   지금 값: 서버가 알려 준 「새것까지」까지(넥슨 게임 자료는 평균 15분 뒤에 바뀐다).
//   지난 날: 바뀌지 않는다. 다시 물을 때 have=날,날로 알려 서버가 넥슨에 새로 묻지 않게 한다.
//   랭킹 통계: 하루에 한 번.
//   넥슨 규칙이 「30일 안에 다시 받기」라서 받은 지 29일이 넘은 것은 버린다.
import { 표 } from '/lib/table.js';
import { 일차, 레벨점수 } from '/lib/climb.js';

export const 보관키 = 'oreum:seen:v1';
const 기한 = 29 * 86400000, 새것상한 = 15 * 60000, 사람상한 = 30;
const 한국날 = (때) => new Date(때 + 9 * 3600000).toISOString().slice(0, 10);

// 기한이 지난 것을 버리고, 캐릭터가 많으면 오래전에 본 것부터 버린다
function 치우기(j, t) {
  const 사람 = [];
  for (const [이름, 것] of Object.entries(j.사람 ?? {})) {
    const 날 = Object.fromEntries(Object.entries(것.날 ?? {}).filter(([, v]) => t - v[0] < 기한));
    const 남길 = t - 것.때 < 기한;
    if (남길 || Object.keys(날).length) 사람.push([이름, { ...것, 날, ...(남길 ? {} : { 답: null }) }]);
  }
  사람.sort((a, b) => b[1].때 - a[1].때);
  return { 사람: Object.fromEntries(사람.slice(0, 사람상한)), 통계: j.통계 && t - j.통계.때 < 기한 ? j.통계 : null };
}

// 서버 답의 길에, 이 브라우저만 가진 지난 날을 끼워 넣는다
function 합치기(답, 날들) {
  if (!답.챌린저스) return 답.길;
  const 길 = new Map(답.길.map((p) => [p.날, p]));
  for (const [날, [, 레벨, 경험치]] of Object.entries(날들)) {
    if (레벨 === undefined || 날 < 답.시즌.시작 || 날 > 답.시즌.끝) continue; // 값이 없던 날이거나 지난 시즌
    if (!길.has(날) || 길.get(날).지금) 길.set(날, { 날, 일차: 일차(날, 답.시즌.시작), 레벨, 경험치, 레벨점수: 레벨점수(표, 레벨, 경험치) });
  }
  return [...길.values()].sort((a, b) => (a.날 < b.날 ? -1 : 1));
}

export function 만든보관({ 저장소 = () => localStorage, fetchImpl = (...a) => fetch(...a), now = Date.now, 덧 = '' } = {}) {
  // 저장이 막혔거나 꽉 찬 브라우저에서는 남기지 않고 늘 서버에 묻는다
  const 읽기 = (t) => { try { return 치우기(JSON.parse(저장소().getItem(보관키) || '{}') ?? {}, t); } catch { return { 사람: {}, 통계: null }; } };
  const 쓰기 = (j) => { try { 저장소().setItem(보관키, JSON.stringify(j)); } catch { /* 남기지 않는다 */ } };
  const 내것 = (j, 이름) => (Object.hasOwn(j.사람, 이름) ? j.사람[이름] : null);

  async function 묻기(이름, 더, 가진) {
    try {
      const res = await fetchImpl('/api/climb?name=' + encodeURIComponent(이름) + (더 === '헥사' ? '&hexa=1' : 더 ? '&more=1' : '') + (가진.length ? '&have=' + 가진.join(',') : '') + 덧);
      const j = await res.json();
      return res.ok ? { 답: j } : { 오류: typeof j.말 === 'string' ? j.말 : '받아 오지 못했어요.', 종류: j.오류, 상태: res.status };
    } catch { return { 오류: '서버에 닿지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', 종류: '못닿음', 상태: 0 }; }
  }

  return {
    // { 답 } 또는 { 오류: 말, 종류, 상태 }. 더 = true면 장비 · 심볼 · HEXA · 소식까지, '헥사'면 HEXA만 더
    async 받기(이름, 더 = false) {
      const t = now(), 것 = 내것(읽기(t), 이름);
      if (것?.답 && (!더 || 것.더 === true || 것.더 === 더) && t >= 것.때 && t < 것.새것까지 && 한국날(t) === 한국날(것.때)) return { 답: 것.답 };

      let 날 = 것?.날 ?? {};
      const 가진 = Object.keys(날).filter((d) => d < 한국날(t)).sort();
      let r = await 묻기(이름, 더, 가진);
      // 같은 이름이 다른 캐릭터가 됐으면 가진 지난 날은 버리고 처음부터 다시 받는다
      if (r.답 && 가진.length && 것.누구 !== `${r.답.월드} ${r.답.직업}`) { 날 = {}; r = await 묻기(이름, 더, []); }

      const j = 읽기(now()); // 기다리는 동안 다른 이름이 적혔을 수 있어 다시 읽는다
      if (!r.답) {
        if (r.상태 === 404 && 내것(j, 이름)) { delete j.사람[이름]; 쓰기(j); } // 없는 · 뺀 캐릭터는 남기지 않는다
        return r;
      }
      const { 본날 = [], 새것까지, ...받은 } = r.답, 때 = now();
      const 모은 = { ...날 };
      for (const [d, 받은때] of 본날) {
        const p = 받은.길.find((q) => q.날 === d && !q.지금);
        모은[d] = p ? [받은때, p.레벨, p.경험치] : [받은때];
      }
      const 답 = { ...받은, 길: 합치기(받은, 모은) };
      const 받을것 = !더 || !답.챌린저스 ? [] : 더 === '헥사' ? [답.헥사, 답.헥사스탯] : [답.장비, 답.심볼, 답.헥사, 답.헥사스탯];
      const 온전 = !답.묵은 && !답.빠진날 && !받을것.some((v) => v === null || v === undefined);
      j.사람[이름] = { 때, 새것까지: 온전 ? Math.min(Date.parse(새것까지) || 0, 때 + 새것상한) : 0, 더, 누구: `${답.월드} ${답.직업}`, 답, 날: 모은 };
      쓰기(치우기(j, 때));
      return { 답 };
    },

    // 랭킹 통계(수만 있다). 오늘 다 받은 것이 있으면 서버에 묻지 않는다. 못 받으면 null
    async 통계() {
      const t = now(), 것 = 읽기(t).통계;
      if (것 && 것.답.주?.length && 한국날(것.때) === 한국날(t)) return 것.답;
      try {
        const res = await fetchImpl('/api/stats' + (덧 ? '?' + 덧.slice(1) : ''));
        if (!res.ok) return null;
        const 답 = await res.json();
        if (!답.덜 && 답.주?.length) { const j = 읽기(now()); j.통계 = { 때: now(), 답 }; 쓰기(j); }
        return 답;
      } catch { return null; }
    },

    비우기() { try { 저장소().removeItem(보관키); } catch { /* 저장이 막힌 브라우저 */ } },
  };
}
