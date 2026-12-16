// 시험용 데이터(?demo=1). 챌린저스 월드가 열리기 전에도, 키가 없어도 화면을 끝까지 볼 수 있게 한다.
//   넥슨 Open API와 같은 주소 · 같은 필드 이름으로 답하는 지어낸 캐릭터 하나. 여기서는 어디에도 부르러 나가지 않는다.
//   서버(worker.js)가 fetch 자리에 이것을 끼우므로, 받은 값을 읽는 길(nexon.js)부터 화면까지는 진짜 조회와 같다.
import { 시험이름 } from '../lib/share.js';

export const 시험때 = Date.parse('2026-12-21T12:00:00+09:00'); // 「오늘」은 늘 시즌 5일차 낮
export const 시험env = { NEXON_API_KEY: 'demo', FAKE: '1', NEXON_PER_SEC: '500' }; // 키가 아니라 빈자리를 채우는 글

const 직업 = '히어로', 만든날 = '2026-12-17', 식별자 = 'demo';
// 날짜 → [레벨, 경험치 %]. 1주차에 브론즈를 넘고 실버를 바라보는 길(첫 화면의 「예시」와 점수가 달라야 눌렀을 때 바뀐 것이 보인다)
const 길 = { '2026-12-17': [260, 12.5], '2026-12-18': [263, 40.2], '2026-12-19': [266, 8.75], '2026-12-20': [269, 61.3], '2026-12-21': [272, 4.1] };
// 지어낸 능력치(1주차 끝 무렵 히어로쯤). 환산 추정과 「무엇을 올리면」이 이 값으로 셈된다
const 능력치 = [['전투력', '12340000'], ['STR', '18500'], ['DEX', '1900'], ['INT', '600'], ['LUK', '700'], ['공격력', '1850'], ['마력', '900'], ['데미지', '52.00'], ['보스 몬스터 데미지', '148.00'], ['일반 몬스터 데미지', '90.00'], ['크리티컬 확률', '90'], ['크리티컬 데미지', '62.00'], ['방어율 무시', '86.00'], ['최종 데미지', '95.00']];

const 답 = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const 오류 = (code) => 답({ error: { name: code, message: 'demo' } }, 400);

// 지어낸 장비: [칸, 이름, 별, 잠재 등급, 특수 반지 레벨, 잠재 첫 줄]
const 장비 = [['모자', '도전자 워리어헬름', 17, '유니크', 0, 'STR : +9%'], ['상의', '도전자 워리어아머', 17], ['하의', '도전자 워리어팬츠', 17], ['신발', '지어낸 가죽신', 12], ['장갑', '도전자 워리어글러브', 17], ['망토', '지어낸 천 망토', 12], ['어깨장식', '도전자 워리어숄더', 17],
  ['무기', '지어낸 두손검', 17, '유니크'], ['보조무기', '지어낸 메달', 0, '에픽'], ['엠블렘', '지어낸 엠블렘', 0, '에픽'], ['기계 심장', '지어낸 하트', 0], ['반지1', '리스트레인트 링', 0, null, 4], ['반지2', '지어낸 반지', 0],
  ['펜던트', '지어낸 목걸이', 12], ['얼굴장식', '지어낸 얼굴 장식', 12], ['눈장식', '지어낸 안경', 12], ['귀고리', '지어낸 귀고리', 12], ['벨트', '지어낸 벨트', 12]];
// [이름, 레벨, 모인 성장치, 필요한 성장치]
const 심볼 = [['아케인심볼 : 소멸의 여로', 13, 30, 180], ['아케인심볼 : 츄츄 아일랜드', 11, 132, 132], ['아케인심볼 : 레헬른', 9, 40, 92], ['아케인심볼 : 아르카나', 9, 10, 92], ['아케인심볼 : 모라스', 8, 3, 75], ['아케인심볼 : 에스페라', 8, 21, 75]];
const 헥사 = [['레이징 블로우 VI', 1], ['오라 블레이드 VI', 1], ['레이지 업라이징 VI', 1], ['스피릿 칼리버', 1]];
// 지어낸 HEXA 스탯 코어: Ⅰ만 열어 7레벨(3 + 2 + 2). Ⅱ · Ⅲ은 아직 안 열었다
const 스탯코어 = [{ slot_id: '0', main_stat_name: '크리티컬 데미지 증가', sub_stat_name_1: '보스 데미지 증가', sub_stat_name_2: '방어율 무시 증가', main_stat_level: 3, sub_stat_level_1: 2, sub_stat_level_2: 2, stat_grade: 7 }];
const 소식글 =(제목, 번호, 날, 덧 = {}) => ({ title: 제목, url: 'https://maplestory.nexon.com/', notice_id: 번호, date: 날 + 'T00:00+09:00', ...덧 });
const 소식 = {
  '/maplestory/v1/notice': { notice: [소식글('[시험용] 게임 이용 안내', 1, '2026-12-18')] },
  '/maplestory/v1/notice-update': { update_notice: [소식글('[시험용] 12/17 클라이언트 패치 안내', 2, '2026-12-17')] },
  '/maplestory/v1/notice-event': { event_notice: [소식글('[시험용] 겨울 출석 이벤트', 3, '2026-12-17', { date_event_start: '2026-12-17T00:00+09:00', date_event_end: '2027-01-06T23:59+09:00' })] },
};

// 지어낸 랭커: 월드마다 8명. 레벨은 날이 지날수록 오른다
const 랭커 = (월드, n) => `시험랭커${월드}${n}`;
function 시험랭킹(date, world) {
  const d = Math.round((Date.parse(date) - Date.parse(만든날)) / 86400000) + 1, w = Number(world?.slice(4) || 1);
  if (d < 1) return { ranking: [] };
  return { ranking: Array.from({ length: 8 }, (_, i) => ({ date, ranking: i + 1, character_name: 랭커(w, i), world_name: world, class_name: '전사', sub_class_name: '히어로',
    character_level: Math.min(285, 262 + d * 3 - i - (w - 1)), character_exp: 1000 - i, character_popularity: 0, character_guildname: null })) };
}
// 랭커마다 조금씩 다른 장비: 몇 명은 방어구 · 무기 · 모자를 갖췄다
function 랭커장비(n) {
  return 장비.map(([칸, 이름, 별, 잠재 = null, 특수 = 0, 첫줄 = null]) => {
    if (n % 4 !== 0 && (칸 === '신발' || 칸 === '망토')) return [칸, '도전자 ' + 칸, 17, null, 0, null];
    if (n % 3 === 0 && 칸 === '무기') return [칸, '제네시스 두손검', 22, '레전드리', 0, null];
    if (n % 2 === 0 && 칸 === '모자') return [칸, 이름, 별, 잠재, 특수, '모든 스킬의 재사용 대기시간 : -2초'];
    return [칸, 이름, 별, 잠재, 특수, 첫줄];
  });
}

export async function 시험넥슨(input) {
  const url = new URL(String(input)), p = url.searchParams;
  if (소식[url.pathname]) return 답(소식[url.pathname]);
  if (url.pathname === '/maplestory/v1/ranking/overall') return 답(시험랭킹(p.get('date'), p.get('world_name')));
  if (url.pathname === '/maplestory/v1/id') {
    const 이름 = p.get('character_name'), m = 이름?.match(/^시험랭커(\d)(\d)$/);
    return 이름 === 시험이름 ? 답({ ocid: 식별자 }) : m ? 답({ ocid: `랭커 ${m[1]}${m[2]}` }) : 오류('OPENAPI00003');
  }
  const 랭 = p.get('ocid')?.match(/^랭커 (\d\d)$/);
  if (p.get('ocid') !== 식별자 && !(랭 && url.pathname.endsWith('/item-equipment'))) return 오류('OPENAPI00003');
  if (url.pathname === '/maplestory/v1/character/basic') {
    const date = p.get('date'), 날 = date ?? '2026-12-21';
    if (!길[날]) return 오류('OPENAPI00004');
    const [레벨, 경험치] = 길[날];
    return 답({
      date: date ? date + 'T00:00+09:00' : null, character_name: 시험이름, world_name: '챌린저스', character_gender: '남',
      character_class: 직업, character_class_level: '6', character_level: 레벨, character_exp: 0, character_exp_rate: 경험치.toFixed(3),
      character_guild_name: null, character_image: null, character_date_create: 만든날 + 'T00:00+09:00', access_flag: 'true', liberation_quest_clear: '0',
    });
  }
  if (url.pathname === '/maplestory/v1/character/stat') {
    return 답({ date: null, character_class: 직업, final_stat: 능력치.map(([stat_name, stat_value]) => ({ stat_name, stat_value })), remain_ap: 0 });
  }
  if (url.pathname === '/maplestory/v1/character/item-equipment') {
    return 답({ date: null, character_gender: '남', character_class: 직업, preset_no: 1, item_equipment: (랭 ? 랭커장비(Number(랭[1])) : 장비).map(([칸, 이름, 별, 잠재 = null, 특수 = 0, 첫줄 = null]) => ({
      item_equipment_part: 칸.replace(/\d$/, ''), item_equipment_slot: 칸, item_name: 이름, starforce: String(별), potential_option_grade: 잠재, potential_option_1: 첫줄, special_ring_level: 특수,
    })) });
  }
  if (url.pathname === '/maplestory/v1/character/symbol-equipment') {
    return 답({ date: null, character_class: 직업, symbol: 심볼.map(([symbol_name, symbol_level, symbol_growth_count, symbol_require_growth_count]) => ({ symbol_name, symbol_level, symbol_growth_count, symbol_require_growth_count })) });
  }
  if (url.pathname === '/maplestory/v1/character/hexamatrix') {
    return 답({ date: null, character_hexa_core_equipment: 헥사.map(([hexa_core_name, hexa_core_level]) => ({ hexa_core_name, hexa_core_level, hexa_core_event_level: 0 })) });
  }
  if (url.pathname === '/maplestory/v1/character/hexamatrix-stat') {
    return 답({ date: null, character_class: 직업, character_hexa_stat_core: 스탯코어, character_hexa_stat_core_2: [], character_hexa_stat_core_3: [], preset_hexa_stat_core: [], preset_hexa_stat_core_2: [], preset_hexa_stat_core_3: [] });
  }
  return 오류('OPENAPI00006');
}
