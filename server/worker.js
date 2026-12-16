// 오름길 서버. 표준 fetch(request, env) 꼴이라 Cloudflare Workers에 그대로 올라간다. 바깥 패키지 없음.
//   길은 GET /api/climb?name= 하나. 이름 → 레벨 · 전투력 · 시즌 시작부터의 레벨 길을 화면에 줄 값만 골라 준다.
//   &more=1이면(캐릭터 쪽의 주인공만) 장착 장비 · 심볼 · HEXA와 공지 · 패치 · 이벤트도 같이 준다.
//   GET /api/stats는 랭킹 통계(server/stats.js). 수만 나가고 남의 이름은 없다.
//   넥슨은 server/nexon.js만 부른다. 키는 env에서만 읽는다.
//   우리 화면이 아닌 곳에서 온 부름에는 답하지 않는다(받은 자료를 API로 다시 나눠 주지 않는다 — 넥슨 약관 5조 5항).
import { 표 } from '../lib/table.js';
import { 레벨점수, 날수, 날글, 일차 } from '../lib/climb.js';
import { 시험인가 } from '../lib/share.js';
import { createNexon, NexonError } from './nexon.js';
import { 시험넥슨, 시험때, 시험env } from './demo.js';
import { createGate, createClientLimit, createClientBudget, LimitError } from './limit.js';
import { createMemoryStore, nameKey } from './cache.js';
import { 랭킹통계, 통계몫, 하루상한 } from './stats.js';
import { kstDate, kstHour } from './time.js';

const 분 = 60, 시간 = 3600, 하루 = 86400;
// 저장 기한(초). 넥슨 규칙이 「30일 안에 다시 받기」라서 길어도 29일
export const 기한 = {
  오늘값_새것: 15 * 분, // 이 안에는 넥슨을 다시 부르지 않는다(넥슨 자료가 평균 15분 늦게 바뀐다)
  오늘값_보관: 29 * 하루, // 낡은 뒤에도 넥슨이 막혔을 때 보여 주려고 들고 있는 기한
  지난날: 29 * 하루, // 지난 날짜의 값은 바뀌지 않는다
  식별자: 24 * 시간, // 식별자는 바뀔 수 있어 오래 두지 않는다
  소식_새것: 1 * 시간, // 공지 · 패치 · 이벤트는 모두가 같이 쓴다
  못찾음: 10 * 분, // 없는 이름을 되풀이해 묻지 않게
  준비중: 15 * 분,
};
// 넥슨 개발 단계 한도는 초 5건 · 하루 1,000건. 조금씩 남겨 둔다.
//   CLIENT_PER_MIN = 한 손님이 1분에 누를 수 있는 수, CLIENT_DAILY_CALLS = 한 손님 때문에 하루에 넥슨을 부를 수 있는 수
const 기본 = { NEXON_PER_SEC: 4, DAILY_BUDGET: 950, CLIENT_PER_MIN: 20, CLIENT_DAILY_CALLS: 150, NEXON_TIMEOUT_MS: 8000 };
const 출처 = 'Data based on NEXON Open API';

const 말 = {
  이름꼴: '캐릭터 이름을 다시 확인해 주세요. 한글 · 영문 · 숫자로 12자까지예요.',
  우리화면아님: '이 주소는 우리 화면에서만 쓸 수 있어요.',
  없는이름: '그 이름의 캐릭터를 찾지 못했어요. 글자를 다시 확인해 주세요. 방금 만든 캐릭터는 조금 뒤에 보여요.',
  자료없음: '캐릭터는 있는데 아직 보여 줄 자료가 없어요. 게임에 접속하고 조금 뒤에 다시 봐 주세요.',
  못받음: '이름은 찾았는데 넥슨이 이 캐릭터의 정보를 내주지 않아요. 게임에 한 번 접속하고 내일 다시 찾으면 나올 수 있어요.',
  없는길: '없는 주소예요.',
  뺀이름: '요청이 있어 여기서는 보여 주지 않는 캐릭터예요.',
  방법: '이 주소는 읽기만 돼요.',
  너무많이: '잠깐 사이에 너무 많이 눌렀어요. 조금 뒤에 다시 눌러 주세요.',
  설정: '서버 설정에 문제가 있어요. 고치고 있어요.',
  고장: '알 수 없는 문제로 받아 오지 못했어요. 잠시 뒤 다시 눌러 주세요.',
  점검: '지금 메이플스토리나 넥슨 Open API가 점검 중이에요. 점검이 끝나면 다시 볼 수 있어요.',
  하루몫: '오늘 새로 받아 올 수 있는 몫을 다 썼어요. 내일 다시 와 주세요.',
  붐빔: '지금 부름이 몰려서 받아 오지 못했어요. 1분쯤 뒤에 다시 눌러 주세요.',
  느림: '넥슨 쪽 답이 늦어서 기다리다 멈췄어요. 잠시 뒤 다시 눌러 주세요.',
};
const 상태 = { 이름꼴: 400, 우리화면아님: 403, 없는이름: 404, 자료없음: 404, 못받음: 404, 없는길: 404, 뺀이름: 404, 방법: 405, 너무많이: 429, 설정: 500, 고장: 502, 점검: 503, 하루몫: 503, 붐빔: 503, 느림: 504 };
const 머리 = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin', 'referrer-policy': 'same-origin' };

const 답 = (body, status = 200, 덧머리 = {}) => new Response(JSON.stringify(body), { status, headers: { ...머리, ...덧머리 } });
export const 못함 = (kind, 덧머리 = {}) => 답({ 오류: kind, 말: 말[kind] }, 상태[kind], kind === '붐빔' ? { 'retry-after': '60', ...덧머리 } : 덧머리);
class 못봄 extends Error {
  constructor(kind) { super(kind); this.kind = kind; }
}
// 서버 안에서만 쓰는 종류는 밖으로 「고장」으로 내보낸다. 「식별자」만은 따로다:
//   OPENAPI00003(유효하지 않은 식별자)이 방금 이름으로 받은 식별자에도 오면, 그 캐릭터는 넥슨이 정보를 주지 않는 것이다 → 「못받음」
const 바깥종류 = (kind) => (kind === '식별자' ? '못받음' : kind in 상태 ? kind : '고장');
const 한도오류 = (e) => e instanceof NexonError || e instanceof LimitError;

const 수 = (v, 기본값, 최소, 최대) => { const n = Number(v); return v !== undefined && v !== null && v !== '' && Number.isFinite(n) ? Math.min(최대, Math.max(최소, Math.floor(n))) : 기본값; };

// /c/<이름>은 캐릭터 쪽 한 장을 내준다(이름은 화면이 주소에서 읽는다). 여기서는 아무 줄도 적지 않는다.
export function 쪽요청(request, url) {
  return /^\/c\/[^/]+\/?$/.test(url.pathname) ? new Request(new URL('/character', url), request) : request;
}

export const 손님분당 = (env) => 수(env.CLIENT_PER_MIN, 기본.CLIENT_PER_MIN, 1, 100000);

// 이름: 한글 · 영문 · 숫자 12자까지. 맥이 풀어 쓴 한글(NFD)은 모아 쓴 꼴(NFC)로 바꾼다. 아니면 null
export function 이름읽기(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.normalize('NFC').trim();
  return /^[가-힣A-Za-z0-9]{1,12}$/.test(s) ? s : null;
}

// 「내 캐릭터 빼 주세요」로 뺀 이름인가. 목록은 비밀 칸 REMOVED_NAMES(쉼표 · 빈칸 · 줄바꿈으로 가름)에만 둔다 — 저장소에 이름을 남기지 않는다.
//   영문 대소문자는 가리지 않는다(덜 가리는 것보다 더 가리는 쪽이 낫다).
//   비밀 값을 넣으면 새 판이 올라가면서 책상이 다시 켜지므로, 기억에 있던 그 캐릭터의 값도 함께 사라진다.
export function 뺀이름(env, 이름) {
  const 꼴 = (s) => s.normalize('NFC').toLowerCase(), 찾는것 = 꼴(이름);
  return String(env.REMOVED_NAMES || '').split(/[\s,]+/).some((s) => s && 꼴(s) === 찾는것);
}

// 우리 화면에서 온 부름인가. 브라우저가 붙이는 Sec-Fetch-Site를 먼저 보고, 없는 옛 브라우저는 Referer로 본다.
//   브라우저가 아닌 프로그램은 이 머리글을 꾸밀 수 있다 — 그래서 손님 한도를 같이 둔다. CORS 허용 머리글은 주지 않는다.
export function 우리화면(request, url) {
  const h = request.headers, origin = h.get('origin');
  if (origin && origin !== url.origin) return false;
  const site = h.get('sec-fetch-site');
  if (site) return site === 'same-origin';
  const ref = h.get('referer');
  if (!ref) return false;
  try { return new URL(ref).origin === url.origin; } catch { return false; }
}

// 날짜를 넣어 물을 지난 날들(가까운 날부터). 규칙:
//   - 시즌 첫날부터 시즌 끝날까지만. 오늘과 앞날은 묻지 않는다(넥슨이 400을 준다).
//   - 어제 값은 새벽 2시부터 나온다. 그 전에는 그제까지.
//   - 다 묻지 않는다: 시즌 첫날부터 이레마다 하루 + 가장 가까운 이레. 91일차에도 19일.
export function 물을날들(시즌, nowMs) {
  const 끝 = Math.min(날수(kstDate(nowMs)) - (kstHour(nowMs) < 2 ? 2 : 1), 날수(시즌.끝)), 첫 = 날수(시즌.시작), out = new Set();
  for (let d = 첫; d <= 끝; d += 7) out.add(d);
  for (let d = Math.max(첫, 끝 - 6); d <= 끝; d++) out.add(d);
  return [...out].sort((a, b) => b - a).map(날글);
}

export function createApp({
  fetchImpl = (...a) => fetch(...a),
  now = Date.now,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  random = Math.random,
  store = createMemoryStore({ now }),
  통계함 = store, // 랭킹 통계와 그 부른 수를 두는 곳. 올린 곳에서는 저장 장치(server/cloudflare.js)
  log = (...a) => console.warn(...a),
} = {}) {
  let 줄 = null, 손님 = null, 손님몫 = null, 통계손님 = null, 통계셈 = null, 통계중 = null, 한번에 = 기본.NEXON_PER_SEC;
  const 가는중 = new Map(); // 같은 이름이 동시에 오면 한 벌만 받는다

  function 차리기(env) {
    if (줄) return;
    한번에 = 수(env.NEXON_PER_SEC, 기본.NEXON_PER_SEC, 1, 500);
    줄 = createGate({ perSec: 한번에, perDay: 수(env.DAILY_BUDGET, 기본.DAILY_BUDGET, 0, 20000000), now, sleep });
    손님 = createClientLimit({ perMin: 손님분당(env), now });
    손님몫 = createClientBudget({ perDay: 수(env.CLIENT_DAILY_CALLS, 기본.CLIENT_DAILY_CALLS, 1, 20000000), now });
    통계손님 = createClientLimit({ perMin: 손님분당(env), now });
    통계셈 = 통계몫({ 함: 통계함, 상한: 수(env.STATS_DAILY_CALLS, 하루상한, 0, 20000000), now });
  }

  // 랭킹 통계는 손님의 하루 몫에서 덜지 않고 통계의 하루 상한과 모두의 줄만 거친다. 동시에 오면 한 벌만 모은다
  function 통계(env) {
    const gate = { take: async () => { await 통계셈.take(); return 줄.take(); } };
    const nexon = createNexon(env, { fetchImpl, gate, sleep, random, log, timeoutMs: 수(env.NEXON_TIMEOUT_MS, 기본.NEXON_TIMEOUT_MS, 1, 30000) });
    통계중 ??= 랭킹통계({ nexon, 함: 통계함, now, 뺀: (n) => 뺀이름(env, n), 뺀표지: String(env.REMOVED_NAMES || ''), log }).finally(() => { 통계중 = null; });
    return 통계중;
  }

  async function 오르기(이름, env, 누구, 더) {
    const nk = await nameKey(이름), 시작한때 = now();
    const 못찾음 = await store.get('x/' + nk);
    if (못찾음) throw new 못봄(못찾음.값);
    // 넥슨을 부를 때마다 이 손님의 하루 몫에서 먼저 덜고, 그다음 모두의 줄에 선다
    const gate = {
      take: async () => {
        손님몫.take(누구);
        try { return await 줄.take(); } catch (e) { log('하루 몫 끝: 오늘은 넥슨을 더 부르지 않는다'); throw e; }
      },
    };
    const nexon = createNexon(env, { fetchImpl, gate, sleep, random, log, timeoutMs: 수(env.NEXON_TIMEOUT_MS, 기본.NEXON_TIMEOUT_MS, 1, 30000) });

    // 식별자는 이 함수 안에서만 돈다
    let ocid = null, 방금받음 = false;
    const 식별자 = async () => {
      if (ocid) return ocid;
      const e = await store.get('i/' + nk);
      if (e) return (ocid = e.값);
      ocid = await nexon.id(이름);
      방금받음 = true;
      await store.put('i/' + nk, ocid, 기한.식별자);
      return ocid;
    };
    const 지금받기 = async () => {
      let b;
      try { b = await nexon.basic(await 식별자()); } catch (e) {
        if (!(e instanceof NexonError && e.kind === '식별자') || 방금받음) throw e;
        ocid = null; // 저장해 둔 식별자가 안 통한다 → 이름으로 다시 받는다
        await store.delete('i/' + nk);
        b = await nexon.basic(await 식별자());
      }
      if (!b) throw new NexonError('자료없음');
      return { ...b, ...(await nexon.stat(ocid)) };
    };

    // ① 지금 값: 15분 안에 받은 것이 있으면 그대로, 없으면 새로. 못 받았는데 낡은 것이 있으면 그것을 보여 준다
    let 지금 = await store.get('n/' + nk), 막힘 = null;
    if (!지금 || 시작한때 - 지금.받은때 >= 기한.오늘값_새것 * 1000) {
      try {
        await store.put('n/' + nk, await 지금받기(), 기한.오늘값_보관);
        지금 = await store.get('n/' + nk);
      } catch (e) {
        if (!한도오류(e)) throw e;
        if (e.kind === '없는이름' || e.kind === '자료없음' || (e.kind === '식별자' && !지금)) {
          const 종류 = 바깥종류(e.kind);
          await store.put('x/' + nk, 종류, 기한.못찾음);
          throw new 못봄(종류);
        }
        if (!지금) throw new 못봄(바깥종류(e.kind));
        막힘 = e.kind;
      }
    }

    // ② 지난 날: 저장된 날은 그대로 쓰고, 없는 날만 가까운 날부터 받는다. 막히면 받은 데까지만.
    //    시즌 점수는 챌린저스 월드에서만 쌓이므로 다른 월드 캐릭터는 묻지 않는다
    const 챌린저스 = typeof 지금.값.월드 === 'string' && 지금.값.월드.startsWith('챌린저스');
    const 날들 = 챌린저스 ? 물을날들(표.시즌, 시작한때) : [], 날값 = new Map(), 받을날 = [];
    for (const d of 날들) {
      const e = await store.get(`d/${nk}/${d}`);
      if (e) 날값.set(d, e.값); else 받을날.push(d);
    }
    let 멈춤 = 막힘;
    if (!멈춤 && 받을날.length) {
      let id = null;
      try { id = await 식별자(); } catch (e) { if (!한도오류(e)) throw e; 멈춤 = e.kind; }
      let i = 0;
      const 일꾼 = async () => {
        while (id && !멈춤 && i < 받을날.length) {
          const d = 받을날[i++];
          try {
            const b = await nexon.basic(id, d), 값 = b ? { 레벨: b.레벨, 경험치: b.경험치 } : { 없음: true };
            날값.set(d, 값);
            await store.put(`d/${nk}/${d}`, 값, 기한.지난날);
          } catch (e) {
            if (!한도오류(e)) throw e;
            if (e.kind === '준비중') { 날값.set(d, { 없음: true }); await store.put(`d/${nk}/${d}`, { 없음: true }, 기한.준비중); } else 멈춤 = 멈춤 || e.kind;
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(한번에, 받을날.length) }, 일꾼));
    }

    // ③ 더 달라고 하면: 장비 · 심볼 · HEXA(15분)와 소식(1시간). 못 받아도 산길은 그대로 나간다(낡은 것이 있으면 그것, 없으면 null)
    let 덧 = null;
    if (더) {
      const 하나 = async (키, 새것, 받는) => {
        const e = await store.get(키);
        if (e && 시작한때 - e.받은때 < 새것 * 1000) return e.값;
        if (멈춤) return e?.값 ?? null;
        try {
          const 값 = await 받는();
          if (값 === null) return e?.값 ?? null;
          await store.put(키, 값, 기한.오늘값_보관);
          return 값;
        } catch (err) {
          if (!한도오류(err)) throw err;
          return e?.값 ?? null;
        }
      };
      let id = null;
      if (챌린저스 && !멈춤) try { id = await 식별자(); } catch (e) { if (!한도오류(e)) throw e; }
      const 내것 = (앞, 받는) => (챌린저스 ? 하나(앞 + nk, 기한.오늘값_새것, async () => (id ? 받는(id) : null)) : null);
      const [장비, 심볼, 헥사, 공지, 패치, 이벤트] = await Promise.all([
        내것('g/', nexon.장비), 내것('s/', nexon.심볼), 내것('h/', nexon.헥사),
        하나('news/notice', 기한.소식_새것, nexon.공지), 하나('news/update', 기한.소식_새것, nexon.패치), 하나('news/event', 기한.소식_새것, nexon.이벤트),
      ]);
      덧 = { 장비, 심볼, 헥사, 소식: { 공지, 패치, 이벤트 } };
    }

    // ④ 화면에 줄 값만 고른다. 식별자는 여기에 넣지 않는다
    const v = 지금.값, 오늘 = kstDate(시작한때), 때 = 오늘 < 표.시즌.시작 ? '전' : 오늘 > 표.시즌.끝 ? '뒤' : '중';
    const 점 = (날, p) => ({ 날, 일차: 일차(날, 표.시즌.시작), 레벨: p.레벨, 경험치: p.경험치, 레벨점수: 레벨점수(표, p.레벨, p.경험치) });
    const 길 = [...날값].filter(([, p]) => !p.없음).map(([날, p]) => 점(날, p)).sort((a, b) => (a.날 < b.날 ? -1 : 1));
    const 받은날 = kstDate(지금.받은때); // 지금 값은 받은 날의 점으로 놓는다. 그날의 끝 값이 이미 있으면 그쪽이 맞다
    if (챌린저스 && 받은날 >= 표.시즌.시작 && 받은날 <= 표.시즌.끝 && !길.some((p) => p.날 === 받은날)) 길.push({ ...점(받은날, v), 지금: true });
    길.sort((a, b) => (a.날 < b.날 ? -1 : 1));
    const 빠진날 = 날들.filter((d) => !날값.has(d)).length, 알림 = [];
    if (막힘) 알림.push(`${말[바깥종류(막힘)]} 마지막으로 받은 값을 보여 드려요.`);
    if (빠진날) 알림.push(`지난 날 가운데 ${빠진날}일은 아직 못 받았어요.${막힘 ? '' : ' ' + 말[바깥종류(멈춤)]}`);
    return {
      이름: v.이름 ?? 이름, 월드: v.월드, 직업: v.직업, 챌린저스,
      레벨: v.레벨, 경험치: v.경험치, 전투력: v.전투력, 능력치: v.능력치 ?? null,
      받은때: new Date(지금.받은때).toISOString(), 묵은: !!막힘,
      시즌: { 이름: 표.시즌.이름, 시작: 표.시즌.시작, 끝: 표.시즌.끝, 일차: 일차(오늘, 표.시즌.시작), 때 },
      길, 빠진날, 알림, 출처,
      ...덧,
      ...(env.FAKE === '1' ? { 가짜: true } : {}),
    };
  }

  // ?demo=1: 같은 서버 길을 지어낸 자료(demo.js)로 돈다. 부름마다 새 벌이라 진짜 조회의 저장 · 하루 몫과 섞이지 않고,
  //   키(env)도 진짜 fetch도 넘기지 않으므로 넥슨에 나갈 길이 없다.
  function 시험답(url) {
    const 벌 = createApp({ fetchImpl: 시험넥슨, now: () => 시험때, sleep, log: () => {} });
    const 안 = new URL(url.pathname, url), 이름 = url.searchParams.get('name');
    if (이름 !== null) 안.searchParams.set('name', 이름);
    if (url.searchParams.get('more') === '1') 안.searchParams.set('more', '1');
    return 벌.fetch(new Request(안, { headers: { 'sec-fetch-site': 'same-origin' } }), 시험env);
  }

  return {
    async fetch(request, env = {}) {
      const url = new URL(request.url);
      if (!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(쪽요청(request, url)) : 못함('없는길'); // 화면 파일은 서버 밖이 준다
      const 통계길 = url.pathname === '/api/stats';
      if (url.pathname !== '/api/climb' && !통계길) return 못함('없는길');
      if (request.method !== 'GET') return 못함('방법', { allow: 'GET' });
      if (!우리화면(request, url)) return 못함('우리화면아님');
      차리기(env);
      const 누구 = request.headers.get('cf-connecting-ip') || '모름'; // Cloudflare가 붙이는 손님 주소. 기억에만 두고 적지 않는다
      const 기다릴초 = (통계길 ? 통계손님 : 손님).hit(누구);
      if (기다릴초) return 못함('너무많이', { 'retry-after': String(기다릴초) });
      if (시험인가(url.search)) return 시험답(url);
      if (typeof env.NEXON_API_KEY !== 'string' || !env.NEXON_API_KEY) {
        log('서버 설정: NEXON_API_KEY가 없다. 키를 넣기 전 판으로 되돌렸는지 본다');
        return 못함('설정');
      }
      if (통계길) {
        try { return 답(await 통계(env)); } catch (e) { log(`서버 오류 ${e?.name ?? '모름'}`); return 못함('고장'); }
      }
      const 이름 = 이름읽기(url.searchParams.get('name'));
      if (!이름) return 못함('이름꼴');
      if (뺀이름(env, 이름)) return 못함('뺀이름'); // 저장해 둔 것도 넥슨도 보지 않는다
      try {
        const 더 = url.searchParams.get('more') === '1', nk = await nameKey(이름), 줄이름 = nk + (더 ? '+' : '');
        let 일 = 가는중.get(줄이름);
        if (!일) {
          일 = 오르기(이름, env, 누구, 더).finally(() => 가는중.delete(줄이름));
          가는중.set(줄이름, 일);
        }
        return 답(await 일);
      } catch (e) {
        if (e instanceof 못봄) return 못함(e.kind);
        log(`서버 오류 ${e?.name ?? '모름'}`); // 오류 글에는 이름이나 주소가 섞일 수 있어 종류만 적는다
        return 못함('고장');
      }
    },
  };
}

const app = createApp();
export default { fetch: (request, env, ctx) => app.fetch(request, env, ctx) };
