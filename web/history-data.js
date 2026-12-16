// 내 강화 기록 받기. 이 브라우저가 넥슨으로 바로 부른다 — 사용자의 키는 오름길 서버에 가지 않는다.
//   키는 머리글에만 싣고, 주소 · 콘솔 · 오류 말에 넣지 않는다.
import { 레벨모음, 장비레벨 } from '/lib/history.js';

export const 넥슨 = 'https://open.api.nexon.com';
export const 키꼴 = (키) => /^[A-Za-z0-9_-]{20,200}$/.test(키);
const 사이 = 210; // 개발 단계 키는 1초에 5번까지
const 캐릭터상한 = 5; // 장비 레벨을 알아보려고 장착 장비를 받는 캐릭터 수
const 쪽상한 = 20; // 하루 1,000건씩 이만큼까지
const 말 = {
  OPENAPI00002: '이 키로는 강화 기록을 볼 수 없어요.',
  OPENAPI00005: '키가 맞지 않아요. openapi.nexon.com에서 받은 내 키인지 확인해 주세요.',
  OPENAPI00006: '이 키로는 강화 기록을 부를 수 없어요.',
  OPENAPI00007: '이 키의 넥슨 호출 한도를 다 썼어요. 잠시 뒤나 내일 다시 눌러 주세요.',
  OPENAPI00010: '넥슨 게임이 점검 중이에요.',
  OPENAPI00011: '넥슨 API가 점검 중이에요.',
};

export const 한국날 = (때, 뺄날 = 0) => new Date(때 + 9 * 3600000 - 뺄날 * 86400000).toISOString().slice(0, 10);

class 그만 extends Error { constructor(까닭) { super(까닭); this.말 = 까닭; } }

// { 스타포스, 잠재, 큐브, 레벨들, 빠진날, 부터, 까지 } 또는 { 오류 }
export async function 기록받기(키, 일수, { fetchImpl = (...a) => fetch(...a), 기다림 = (ms) => new Promise((r) => setTimeout(r, ms)), 때 = Date.now(), 알림 = () => {} } = {}) {
  let 처음 = true;
  async function 부름(길, 물음) {
    for (let 번 = 0; ; 번 += 1) {
      if (!처음) await 기다림(번 ? 1000 * 번 : 사이);
      처음 = false;
      let res, 몸;
      try {
        res = await fetchImpl(`${넥슨}${길}?${new URLSearchParams(물음)}`, { headers: { 'x-nxopen-api-key': 키 }, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
        몸 = await res.json();
      } catch { throw new 그만('넥슨에 닿지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); }
      if (res.ok) return 몸;
      const 번호 = 몸?.error?.name;
      if (번호 === 'OPENAPI00007' && 번 < 3) continue;
      // 그날 자료를 넥슨이 아직 준비 중(오늘 날짜를 안 받는 때도 그날만 뺀다)
      if (번호 === 'OPENAPI00009' || (번호 === 'OPENAPI00004' && 물음.date === 까지)) return null;
      throw new 그만(말[번호] || '넥슨에서 받아 오지 못했어요.');
    }
  }

  const 까지 = 한국날(때), 부터 = 한국날(때, 일수 - 1);
  const 모음 = { 스타포스: new Map(), 잠재: new Map(), 큐브: new Map() };
  const 길들 = [['스타포스', 'starforce'], ['잠재', 'potential'], ['큐브', 'cube']];
  let 빠진날 = 0;
  try {
    for (let i = 0; i < 일수; i += 1) {
      알림(`넥슨에서 받는 중 · ${i + 1}/${일수}일`);
      const 날 = 한국날(때, i);
      let 빠짐 = false;
      for (const [칸, 길] of 길들) {
        let 물음 = { count: 1000, date: 날 };
        for (let 쪽 = 0; 물음 && 쪽 < 쪽상한; 쪽 += 1) {
          const 몸 = await 부름('/maplestory/v1/history/' + 길, 물음);
          if (!몸) { 빠짐 = true; break; }
          // 같은 줄이 두 번 와도 id로 한 번만 센다. 기간 밖의 줄은 버린다
          for (const r of 몸[길 + '_history'] || []) {
            const 일 = String(r.date_create || '').slice(0, 10);
            if (!일 || (일 >= 부터 && 일 <= 까지)) 모음[칸].set(r.id ?? JSON.stringify(r), r);
          }
          물음 = 몸.next_cursor ? { count: 1000, cursor: 몸.next_cursor } : null;
        }
      }
      if (빠짐) 빠진날 += 1;
    }
  } catch (e) {
    if (e instanceof 그만) return { 오류: e.말 };
    throw e;
  }
  const 행 = { 스타포스: [...모음.스타포스.values()], 잠재: [...모음.잠재.values()], 큐브: [...모음.큐브.values()] };

  // 스타포스 기록에는 장비 레벨이 없다. 잠재 · 큐브 기록에 없으면 그 캐릭터가 낀 장비에서 찾는다
  const 레벨들 = 레벨모음([...행.잠재, ...행.큐브]);
  const 모름 = new Map();
  for (const r of 행.스타포스) if (!레벨들.has(r.target_item) && r.character_name) 모름.set(r.character_name, (모름.get(r.character_name) || 0) + 1);
  const 볼 = [...모름].sort((a, b) => b[1] - a[1]).slice(0, 캐릭터상한);
  if (볼.length) 알림('장비 레벨을 알아보는 중');
  for (const [캐릭터] of 볼) {
    try {
      const id = await 부름('/maplestory/v1/id', { character_name: 캐릭터 });
      if (id?.ocid) 장비레벨(await 부름('/maplestory/v1/character/item-equipment', { ocid: id.ocid }), 레벨들);
    } catch (e) { if (!(e instanceof 그만)) throw e; } // 못 알아봐도 횟수는 남는다
  }
  return { ...행, 레벨들, 빠진날, 부터, 까지 };
}
