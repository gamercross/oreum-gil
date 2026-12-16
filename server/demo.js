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

export async function 시험넥슨(input) {
  const url = new URL(String(input)), p = url.searchParams;
  if (url.pathname === '/maplestory/v1/id') return p.get('character_name') === 시험이름 ? 답({ ocid: 식별자 }) : 오류('OPENAPI00003');
  if (p.get('ocid') !== 식별자) return 오류('OPENAPI00003');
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
  return 오류('OPENAPI00006');
}
