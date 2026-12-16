// 내 강화 기록 받기. 이 브라우저가 넥슨으로 바로 부른다 — 사용자의 키는 오름길 서버에 가지 않는다.
//   키는 머리글에만 싣고, 주소 · 콘솔 · 오류 말에 넣지 않는다.
//   이미 받은 날 · 알아본 장비 레벨은 「함」에 두고 다시 부르지 않는다. 함에는 키를 넣지 않고 지문(SHA-256 앞 16자)으로만 가른다.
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

// 넥슨 기록이 늦게 들어오는 시간(공식 안내): 스타포스 5분, 잠재 · 큐브 30분. 오늘 것은 이만큼만 다시 쓴다
const 새것 = { 스타포스: 5 * 60000, 잠재: 30 * 60000, 큐브: 30 * 60000 };
const 기한 = 29 * 86400000; // 받은 지 30일 안에 다시 받기
// 다 지나간 날(다음 날 새벽 1시 뒤에 받은 것)은 바뀌지 않는다
const 굳음 = (날, 받은때) => 받은때 >= Date.parse(날 + 'T00:00:00+09:00') + 25 * 3600000;
const 고름 = (o, 키들) => Object.fromEntries(키들.filter((k) => o[k] !== undefined && o[k] !== null).map((k) => [k, o[k]]));
// 세는 데 쓰는 칸만 남긴다(저장 자리를 아낀다)
function 추림(r) {
  const 것 = 고름(r, ['id', 'character_name', 'date_create', 'target_item', 'item_level', 'item_upgrade_result', 'before_starforce_count', 'destroy_defence', 'superior_item_flag', 'upgrade_item', 'potential_type', 'potential_option_grade', 'additional_potential_option_grade', 'cube_type']);
  if (r.starforce_event_list) 것.starforce_event_list = r.starforce_event_list.map((e) => 고름(e, ['cost_discount_rate', 'starforce_event_range']));
  for (const k of ['before_potential_option', 'before_additional_potential_option']) if (r[k]?.[0]) 것[k] = [{ grade: r[k][0].grade }];
  return 것;
}
async function 지문(키) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(키));
  return Array.from(new Uint8Array(d).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}
// 함 = { 지문: { 날: { '칸 날': [받은때, 줄들] }, 레벨: { 장비: [받은때, 레벨] }, 본: { 캐릭터: [받은때, 장비들] } } }
export function 함치우기(함, t) {
  for (const [누구, 내함] of Object.entries(함)) {
    for (const 칸 of [내함.날, 내함.레벨, 내함.본]) for (const [k, v] of Object.entries(칸 ?? {})) if (!(t - v[0] < 기한)) delete 칸[k];
    if (![내함.날, 내함.레벨, 내함.본].some((칸) => Object.keys(칸 ?? {}).length)) delete 함[누구];
  }
  return 함;
}

class 그만 extends Error { constructor(까닭) { super(까닭); this.말 = 까닭; } }

// { 스타포스, 잠재, 큐브, 레벨들, 빠진날, 부터, 까지 } 또는 { 오류 }. 함에 받은 것을 적어 둔다(부르는 쪽이 넘긴 것을 고친다)
export async function 기록받기(키, 일수, { fetchImpl = (...a) => fetch(...a), 기다림 = (ms) => new Promise((r) => setTimeout(r, ms)), 때 = Date.now(), 알림 = () => {}, 함 = {} } = {}) {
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
  const 누구 = await 지문(키);
  함치우기(함, 때);
  const 내함 = 함[누구] ?? { 날: {}, 레벨: {}, 본: {} };
  const 남기기 = () => { 함[누구] = 내함; }; // 넥슨이 받아 준 키만 적는다(잘못 친 키는 남지 않는다)
  let 빠진날 = 0;
  try {
    for (let i = 0; i < 일수; i += 1) {
      알림(`넥슨에서 받는 중 · ${i + 1}/${일수}일`);
      const 날 = 한국날(때, i);
      let 빠짐 = false;
      for (const [칸, 길] of 길들) {
        const 적힌 = 내함.날[`${칸} ${날}`];
        if (적힌 && (굳음(날, 적힌[0]) || 때 - 적힌[0] < 새것[칸])) { for (const [k, r] of 적힌[1]) 모음[칸].set(k, r); continue; }
        let 물음 = { count: 1000, date: 날 }, 다 = true;
        const 줄들 = new Map();
        for (let 쪽 = 0; 물음 && 쪽 < 쪽상한; 쪽 += 1) {
          const 몸 = await 부름('/maplestory/v1/history/' + 길, 물음);
          if (!몸) { 빠짐 = true; 다 = false; break; }
          // 같은 줄이 두 번 와도 id로 한 번만 센다. 기간 밖의 줄은 버린다
          for (const r of 몸[길 + '_history'] || []) {
            const 일 = String(r.date_create || '').slice(0, 10);
            if (!일 || (일 >= 부터 && 일 <= 까지)) 줄들.set(r.id ?? JSON.stringify(r), 추림(r));
          }
          물음 = 몸.next_cursor ? { count: 1000, cursor: 몸.next_cursor } : null;
        }
        for (const [k, r] of 줄들) 모음[칸].set(k, r);
        if (다) { 내함.날[`${칸} ${날}`] = [때, [...줄들]]; 남기기(); }
      }
      if (빠짐) 빠진날 += 1;
    }
  } catch (e) {
    if (e instanceof 그만) return { 오류: e.말 };
    throw e;
  }
  const 행 = { 스타포스: [...모음.스타포스.values()], 잠재: [...모음.잠재.values()], 큐브: [...모음.큐브.values()] };

  // 스타포스 기록에는 장비 레벨이 없다. 잠재 · 큐브 기록에 없으면 그 캐릭터가 낀 장비에서 찾는다
  const 레벨들 = 레벨모음([...행.잠재, ...행.큐브], new Map(Object.entries(내함.레벨).map(([이름, v]) => [이름, v[1]])));
  const 모름 = new Map(); // 캐릭터 → 레벨을 모르는 장비들(강화 한 번마다 하나)
  for (const r of 행.스타포스) if (!레벨들.has(r.target_item) && r.character_name) 모름.set(r.character_name, [...(모름.get(r.character_name) ?? []), r.target_item]);
  // 이미 찾아봤는데 없던 장비만 남은 캐릭터는 다시 묻지 않는다
  const 볼 = [...모름].filter(([캐릭터, 것]) => 것.some((이름) => !내함.본[캐릭터]?.[1].includes(이름))).sort((a, b) => b[1].length - a[1].length).slice(0, 캐릭터상한);
  if (볼.length) 알림('장비 레벨을 알아보는 중');
  for (const [캐릭터, 것] of 볼) {
    try {
      const id = await 부름('/maplestory/v1/id', { character_name: 캐릭터 });
      if (!id?.ocid) continue;
      const 낀 = 장비레벨(await 부름('/maplestory/v1/character/item-equipment', { ocid: id.ocid }));
      for (const [이름, 레벨] of 낀) { if (!레벨들.has(이름)) 레벨들.set(이름, 레벨); 내함.레벨[이름] = [때, 레벨]; }
      내함.본[캐릭터] = [때, [...new Set(것)]];
      남기기();
    } catch (e) { if (!(e instanceof 그만)) throw e; } // 못 알아봐도 횟수는 남는다
  }
  return { ...행, 레벨들, 빠진날, 부터, 까지 };
}
