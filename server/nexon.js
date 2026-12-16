// 넥슨 Open API를 부르는 곳은 이 파일 하나뿐이다. 읽기(GET)만 한다.
//   키는 env.NEXON_API_KEY에서만 읽고, 어디에도 찍지 않는다.
//   식별자(ocid)는 이 서버 안에서만 쓴다. 끝 32자가 키 끝과 같아서 화면 · 기록 · 주소 · 저장 이름에 내보내면 안 된다.
//   넥슨이 준 오류 글은 밖으로 내보내지 않고 종류(kind)로만 바꿔 올린다.
//   공식 안내: https://openapi.nexon.com/ko/guide/ai-agent/
const API = 'https://open.api.nexon.com';

export class NexonError extends Error {
  constructor(kind, code = null) { super(kind); this.kind = kind; this.code = code; }
}

// 공식 오류 코드 → 우리가 쓰는 종류
const 종류 = {
  OPENAPI00001: '고장', // 넥슨 안쪽 오류(500). 한 번만 다시
  OPENAPI00002: '설정', // 권한 없음
  OPENAPI00003: '식별자', // 맞지 않는 식별자. 다시 불러도 같다
  OPENAPI00004: '요청', // 빠졌거나 틀린 값, 또는 없는 대상. 다시 불러도 같다
  OPENAPI00005: '설정', // 틀린 키
  OPENAPI00006: '설정', // 이 키에 없는 게임이거나 틀린 길
  OPENAPI00007: '붐빔', // 한도 넘음(429). 쉬었다가 다시
  OPENAPI00009: '준비중', // 자료 준비 중
  OPENAPI00010: '점검', // 게임 점검
  OPENAPI00011: '점검', // API 점검
};
// 환산 어림에 쓰는 능력치 줄만 고른다
const 환산줄 = ['STR', 'DEX', 'INT', 'LUK', '공격력', '마력', '데미지', '보스 몬스터 데미지', '일반 몬스터 데미지', '크리티컬 확률', '크리티컬 데미지', '방어율 무시', '최종 데미지'];

const 다시_붐빔 = 2, 다시_고장 = 1;
// 쉬는 시간은 두 배씩 늘리고 흩뜨린다(같은 간격이면 한꺼번에 다시 몰린다)
const 쉴시간 = (몇번째, random) => 600 * 2 ** 몇번째 * (0.5 + random());

export function createNexon(env, { fetchImpl, gate, sleep, random, log, timeoutMs }) {
  const key = env.NEXON_API_KEY;

  async function call(path, params) {
    if (typeof key !== 'string' || !key) throw new NexonError('설정');
    const url = new URL(API + path);
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) url.searchParams.set(k, v);
    const 무엇 = path.split('/').pop();
    for (let 몇번째 = 0; ; 몇번째++) {
      await gate.take(); // 초 · 하루 한도. 다시 부르는 것도 한 건으로 센다
      let res;
      try {
        res = await fetchImpl(url.href, { headers: { 'x-nxopen-api-key': key, accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) });
      } catch (e) {
        const kind = e?.name === 'TimeoutError' || e?.name === 'AbortError' ? '느림' : '고장';
        log(`넥슨 ${무엇} ${kind}`);
        throw new NexonError(kind);
      }
      let body = null;
      try { body = await res.json(); } catch { /* 본문이 JSON이 아닐 수 있다 */ }
      if (res.ok) return body;
      const 온코드 = body?.error?.name, code = typeof 온코드 === 'string' && /^OPENAPI\d{5}$/.test(온코드) ? 온코드 : null;
      const kind = 종류[code] ?? (res.status === 429 ? '붐빔' : '고장');
      const 다시 = (kind === '붐빔' && 몇번째 < 다시_붐빔) || (kind === '고장' && res.status >= 500 && 몇번째 < 다시_고장);
      if (!다시) {
        log(`넥슨 ${무엇} ${code ?? res.status}`);
        throw new NexonError(kind, code);
      }
      await sleep(쉴시간(몇번째, random));
    }
  }

  const 수 = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
  const 글 = (v) => (typeof v === 'string' && v ? v : null);
  // 공지 · 패치 · 이벤트 목록. 링크는 메이플 공식 주소만 남긴다(화면에서 누를 수 있는 링크가 되므로)
  async function 소식목록(path, 칸) {
    const b = await call(path, {});
    if (!Array.isArray(b?.[칸])) return null;
    return b[칸].filter((x) => 글(x?.title) && 글(x.url)?.startsWith('https://maplestory.nexon.com/') && 수(x.notice_id) !== null).slice(0, 20).map((x) => ({
      번호: 수(x.notice_id), 제목: x.title, 주소: x.url, 날: 글(x.date)?.slice(0, 10) ?? null,
      ...(x.date_event_start !== undefined ? { 시작: 글(x.date_event_start)?.slice(0, 10) ?? null, 끝: 글(x.date_event_end)?.slice(0, 10) ?? null } : {}),
    }));
  }

  return {
    // 이름 → 식별자. 없는 이름이면 '없는이름'
    async id(name) {
      let body;
      try { body = await call('/maplestory/v1/id', { character_name: name }); } catch (e) {
        if (e instanceof NexonError && (e.kind === '식별자' || e.kind === '요청')) throw new NexonError('없는이름', e.code);
        throw e;
      }
      if (typeof body?.ocid !== 'string' || !body.ocid) throw new NexonError('없는이름');
      return body.ocid;
    },
    // 기본 정보. date를 빼면 지금 값(평균 15분 늦음), 넣으면 그날 값. 200인데 값이 비었으면 null
    async basic(ocid, date) {
      const b = await call('/maplestory/v1/character/basic', { ocid, date });
      const 레벨 = 수(b?.character_level);
      if (레벨 === null) return null;
      return { 이름: typeof b.character_name === 'string' ? b.character_name : null, 월드: b.world_name ?? null, 직업: b.character_class ?? null, 레벨, 경험치: 수(b.character_exp_rate) };
    },
    // 종합 능력치에서 전투력과, 환산 추정에 쓰는 몇 줄만
    async stat(ocid) {
      const s = await call('/maplestory/v1/character/stat', { ocid });
      const 줄 = Array.isArray(s?.final_stat) ? s.final_stat.find((x) => x?.stat_name === '전투력') : null;
      const 골라 = (Array.isArray(s?.final_stat) ? s.final_stat : []).filter((x) => 환산줄.includes(x?.stat_name) && 수(x.stat_value) !== null).map((x) => ({ stat_name: x.stat_name, stat_value: 수(x.stat_value) }));
      return { 전투력: 줄 ? 수(줄.stat_value) : null, 능력치: 골라.length ? { final_stat: 골라 } : null };
    },
    // 장착 장비. 낄 템과 견주는 데 쓰는 칸만. 목록이 아니면 null
    async 장비(ocid) {
      const b = await call('/maplestory/v1/character/item-equipment', { ocid });
      if (!Array.isArray(b?.item_equipment)) return null;
      return b.item_equipment.filter((x) => 글(x?.item_equipment_slot) && 글(x.item_name)).map((x) => ({
        칸: x.item_equipment_slot, 이름: x.item_name, 별: 수(x.starforce) ?? 0, 잠재: 글(x.potential_option_grade), 특수: 수(x.special_ring_level) ?? 0,
        재감: [x.potential_option_1, x.potential_option_2, x.potential_option_3].some((o) => 글(o)?.includes('재사용 대기시간')),
      }));
    },
    // 심볼: 레벨 · 모인 성장치 · 다음 레벨에 필요한 성장치
    async 심볼(ocid) {
      const b = await call('/maplestory/v1/character/symbol-equipment', { ocid });
      if (!Array.isArray(b?.symbol)) return null;
      return b.symbol.filter((x) => 글(x?.symbol_name) && 수(x.symbol_level) !== null).map((x) => ({ 이름: x.symbol_name, 레벨: 수(x.symbol_level), 모인: 수(x.symbol_growth_count), 필요: 수(x.symbol_require_growth_count) }));
    },
    // HEXA 코어: 이름 · 레벨 · 이벤트 레벨
    async 헥사(ocid) {
      const b = await call('/maplestory/v1/character/hexamatrix', { ocid });
      if (!Array.isArray(b?.character_hexa_core_equipment)) return null;
      return b.character_hexa_core_equipment.filter((x) => 글(x?.hexa_core_name) && 수(x.hexa_core_level) !== null).map((x) => ({ 이름: x.hexa_core_name, 레벨: 수(x.hexa_core_level), 이벤트: 수(x.hexa_core_event_level) ?? 0 }));
    },
    // HEXA 스탯 코어 Ⅰ ~ Ⅳ: 연 것은 코어 레벨(stat_grade), 안 연 것은 false, 응답에 그 칸이 없어 모르는 것은 null.
    //   공식 명세에는 Ⅰ ~ Ⅲ 칸만 있다. Ⅳ는 Ⅲ이 20레벨이어야 열리므로(테스트월드 210) 그 전이면 안 연 것이 맞다
    async 헥사스탯(ocid) {
      const b = await call('/maplestory/v1/character/hexamatrix-stat', { ocid });
      if (!b) return null;
      const 코어 = ['', '_2', '_3', '_4'].map((k) => {
        const 지금 = b['character_hexa_stat_core' + k], 프리셋 = b['preset_hexa_stat_core' + k];
        if (!Array.isArray(지금) && !Array.isArray(프리셋)) return null;
        const x = [...(지금 || []), ...(프리셋 || [])].find((c) => 글(c?.main_stat_name));
        return x ? 수(x.stat_grade) ?? 0 : false;
      });
      if (코어[3] === null && 코어[2] !== null && !(코어[2] >= 20)) 코어[3] = false;
      return 코어;
    },
    // 종합 랭킹 첫 쪽(200명). 이름은 server/stats.js 안에서 식별자를 받는 데만 쓴다
    async 랭킹(date, world, cls) {
      const b = await call('/maplestory/v1/ranking/overall', { date, world_name: world, class: cls });
      if (!Array.isArray(b?.ranking)) return null;
      return b.ranking.filter((x) => 글(x?.character_name) && 수(x.character_level) !== null).map((x) => ({ 이름: x.character_name, 레벨: 수(x.character_level), 경험치: 수(x.character_exp) ?? 0 }));
    },
    공지: () => 소식목록('/maplestory/v1/notice', 'notice'),
    패치: () => 소식목록('/maplestory/v1/notice-update', 'update_notice'),
    이벤트: () => 소식목록('/maplestory/v1/notice-event', 'event_notice'),
  };
}
