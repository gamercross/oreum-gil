// 가짜 넥슨. 진짜 Open API와 같은 주소 · 같은 꼴로 답하지만 인터넷에 나가지 않는다.
//   시험과 `node server/local.mjs`(키 없이 켜기)가 같이 쓴다. 자료는 characters.json의 지어낸 캐릭터.
//   진짜처럼 흉내 낸 것: 식별자 끝 32자가 키 끝 32자와 같다 · 오늘과 앞날 날짜는 400 · 만들기 전 날짜는 전 필드 null인 200.
import fs from 'node:fs';

export const FAKE_KEY = 'fake_' + '0123456789abcdef'.repeat(4); // 진짜 키가 아니다
export const NEXON_ORIGIN = 'https://open.api.nexon.com';
const DAY = 86400000;
const 날수 = (s) => { const p = s.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]) / DAY; };

export function loadCharacters() {
  return JSON.parse(fs.readFileSync(new URL('./characters.json', import.meta.url), 'utf8')).캐릭터;
}

// 넥슨 공개 스펙의 칸 이름으로 지어낸 응답(test/fixtures/)
export const fixture = (이름) => JSON.parse(fs.readFileSync(new URL(`../fixtures/${이름}.json`, import.meta.url), 'utf8'));
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
export const nexonError = (status, code) => json(status, { error: { name: code, message: 'Please input valid parameter' } });

// today = 한국 날짜 글(YYYY-MM-DD)을 주는 함수, now = 부른 때를 적을 시계(없어도 됨)
export function makeFakeNexon({ characters = loadCharacters(), key = FAKE_KEY, today, now = null }) {
  const hex = (s) => Array.from(new TextEncoder().encode(s), (b) => b.toString(16).padStart(2, '0')).join('');
  const ocidOf = (name) => hex(name).padEnd(32, '0').slice(0, 32) + key.slice(-32);
  const byOcid = new Map(Object.keys(characters).map((name) => [ocidOf(name), name]));
  const fake = {
    key,
    ocidOf,
    calls: [], // 부른 것 전부 {길, 이름, 날, 식별자, 때}
    가로채기: null, // 시험이 넣는 함수: (부름) => Response | null. 점검 · 429 · 느림을 꾸밀 때 쓴다
    async fetch(input, init = {}) {
      const url = new URL(String(input));
      if (url.origin !== NEXON_ORIGIN) throw new Error('가짜 넥슨: 모르는 주소');
      const p = Object.fromEntries(url.searchParams);
      const 부름 = { 길: url.pathname, 이름: p.character_name ?? null, 날: p.date ?? null, 식별자: p.ocid ?? null, 때: now ? now() : null };
      fake.calls.push(부름);
      if (new Headers(init.headers).get('x-nxopen-api-key') !== key) return nexonError(400, 'OPENAPI00005');
      const 끼어듦 = fake.가로채기 ? await fake.가로채기(부름, init) : null;
      if (끼어듦) return 끼어듦;

      // 공지 · 패치 · 이벤트는 캐릭터와 상관없다
      const 소식 = url.pathname.match(/^\/maplestory\/v1\/(notice|notice-update|notice-event)$/);
      if (소식) return json(200, fixture(소식[1]));
      // 랭킹: test/fixtures의 줄을 월드 이름을 붙여 준다. 랭커는 식별자와 장비만 있다
      if (url.pathname === '/maplestory/v1/ranking/overall') {
        return json(200, { ranking: fixture('ranking-overall').ranking.map((x) => ({ ...x, date: p.date, world_name: p.world_name, character_name: x.character_name + (p.world_name.slice(4) || '1') })) });
      }
      if (url.pathname === '/maplestory/v1/id' && p.character_name.startsWith('가짜랭커')) return json(200, { ocid: 'rank-' + p.character_name });
      if (url.pathname.endsWith('/item-equipment') && p.ocid?.startsWith('rank-')) return json(200, fixture('item-equipment'));
      if (url.pathname === '/maplestory/v1/id') {
        return characters[p.character_name] ? json(200, { ocid: ocidOf(p.character_name) }) : nexonError(400, 'OPENAPI00003');
      }
      const name = byOcid.get(p.ocid), c = characters[name];
      if (!c) return nexonError(400, 'OPENAPI00003');
      if (url.pathname === '/maplestory/v1/character/basic') {
        const 오늘 = today();
        if (p.date !== undefined && (!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || p.date >= 오늘)) return nexonError(400, 'OPENAPI00004');
        const 날 = p.date ?? 오늘, 칸 = 날수(날) - 날수(c.만든날);
        if (칸 < 0) {
          return json(200, { date: 날 + 'T00:00+09:00', character_name: null, world_name: null, character_gender: null, character_class: null, character_class_level: null,
            character_level: null, character_exp: null, character_exp_rate: null, character_guild_name: null, character_image: null, character_date_create: null, access_flag: null, liberation_quest_clear: null });
        }
        const [레벨, 경험치] = c.길[Math.min(칸, c.길.length - 1)];
        return json(200, { date: p.date ? p.date + 'T00:00+09:00' : null, character_name: name, world_name: c.월드, character_gender: '남', character_class: c.직업, character_class_level: '6',
          character_level: 레벨, character_exp: 0, character_exp_rate: 경험치.toFixed(3), character_guild_name: null, character_image: 'https://example.invalid/none.png',
          character_date_create: c.만든날 + 'T00:00+09:00', access_flag: 'true', liberation_quest_clear: '0' });
      }
      if (url.pathname === '/maplestory/v1/character/stat') {
        return json(200, { date: null, character_class: c.직업, final_stat: [{ stat_name: '전투력', stat_value: String(c.전투력) }, { stat_name: 'STR', stat_value: '12345' }], remain_ap: 0 });
      }
      const 더 = url.pathname.match(/^\/maplestory\/v1\/character\/(item-equipment|symbol-equipment|hexamatrix|hexamatrix-stat)$/);
      if (더) return json(200, fixture(더[1]));
      return nexonError(400, 'OPENAPI00006');
    },
  };
  return fake;
}
