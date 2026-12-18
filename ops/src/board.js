// 상황판의 속: 5분마다 확인하고, 배포와 통계를 쌓고, 화면이 읽을 한 덩이를 만든다.
//   저장하는 것은 때 · 상태 번호 · 걸린 시간 · 배포의 id · 커밋 · 제목 · 수뿐이다. 캐릭터 이름 · 넥슨 식별자 · IP · 메일은 담지 않는다.
//   함 = { get(k), put(k, v), list(앞글자) → [[k, v]] }. 지우는 일은 없다(무료 저장 5GB, 한 해에 몇 MB).
import { createCloud, 토큰있음, 토큰막힘, 가리기, 개인값가리기, 통계줄상한 } from './cloud.js';
import { 화면, 확인CSV, 배포CSV, 날CSV } from './view.js';
import { kst날, 날시작, 날더하기, 합치기, 묶음, 평소와, 판견주기, 표본만들기, 바닥, 견줄날, 모름 } from './stats.js';

const 분 = 60e3, 시간 = 60 * 분, 하루 = 24 * 시간;
export const 끊김 = 16 * 분; // 이보다 오래 확인이 없으면 「모름」
export const 느림문턱 = 3000; // 확인 부름 하나가 이보다 오래 걸리면 「느림」(어림 기준. 20초를 넘기면 답 없음이다)
const 통계틈 = 14 * 분;
export const 통계끊김 = 46 * 분; // 통계는 15분마다 받는다. 세 번을 놓치면 「멈춤」(그 사이의 값은 지금 값이 아니다)
const 다받음 = (q) => q.받은때 >= 날시작(q.날) + 하루 + 30 * 분; // 그날이 끝나고 반 시간 뒤에 받은 것이 마지막 값. 그 전에 받은 것은 하루의 일부다
const 되돌아볼날 = 30;
const 한번에날 = 4; // 한 번에 다시 받는 지난 날
const 한번에배포 = 2; // 한 번에 커밋 · 검사를 채우는 배포(부름 수 상한 50 안에 있게)
const 채우기상한 = 48;
const 표본상한 = 20000;

export function createBoard({ 함, env, fetchImpl = (...a) => fetch(...a), now = Date.now }) {
  const cloud = createCloud({ env, fetchImpl });
  const 읽기 = async (k, 기본) => (await 함.get(k)) ?? 기본;

  // ── ① 확인 ─────────────────────────────
  async function 한부름(길, 기대, 머리 = {}) {
    const t = now();
    try {
      const res = await fetchImpl(env.TARGET_URL + 길, { headers: { 'user-agent': 'oreum-gil-board', ...머리 }, redirect: 'manual', signal: AbortSignal.timeout(20000) });
      await res.body?.cancel();
      return { t, code: res.status, ms: now() - t, ok: res.status === 기대 };
    } catch {
      return { t, code: 0, ms: now() - t, ok: false };
    }
  }

  async function 확인() {
    // 지켜보기(.github/workflows/watch.yml)와 같은 두 부름. 이름 없는 조회라 넥슨은 부르지 않는다
    const [화면, 서버] = await Promise.all([한부름('/', 200), 한부름('/api/climb', 400, { 'sec-fetch-site': 'same-origin' })]);
    const 줄 = [서버.t, 화면.code, 화면.ms, 서버.code, 서버.ms], 키 = 'c/' + kst날(서버.t);
    await 함.put(키, [...(await 읽기(키, [])), 줄]);
    const 있던 = await 읽기('state', { 연속실패: 0, 멈춤부터: null, 처음실패: null });
    const 됨 = 화면.ok && 서버.ok, 연속실패 = 됨 ? 0 : 있던.연속실패 + 1;
    const 처음실패 = 됨 ? null : 있던.처음실패 ?? 서버.t;
    await 함.put('state', { 연속실패, 처음실패, 멈춤부터: 연속실패 >= 2 ? 처음실패 : null, 마지막: 줄 });
  }

  // ── ② 배포 기록 ───────────────────────
  function 새배포(d) {
    const 판 = [...(d.versions ?? [])].sort((a, b) => b.percentage - a.percentage)[0]?.version_id ?? null;
    const 말 = d.annotations?.['workers/message'];
    return {
      id: d.id, 때: Date.parse(d.created_on), 판, 까닭: d.annotations?.['workers/triggered_by'] ?? null,
      이름: 말 ? 개인값가리기(말) : null, 커밋: null, 커밋짐작: false, pr: null, 검사: null, 되돌릴판: null, 되돌릴판키: null, 할일: true, 시도: 0, 다음: 0,
    };
  }

  // 코드가 그대로인 배포는 앞의 것을 물려받는다: 같은 판을 다시 올린 것(되돌림), 비밀 값만 바꾼 것
  const 물려줄것 = (r, 앞들) => 앞들.findLast((x) => x.판 === r.판 && x.커밋) ?? (r.까닭 === 'secret' ? 앞들.at(-1) : null);

  // 짧은 제목(「처음」)이 긴 말의 앞머리와 우연히 맞지 않게, 앞머리 맞춤은 15자부터
  const 같은제목 = (a, b) => a === b || (Math.min(a.length, b.length) >= 15 && (a.startsWith(b) || b.startsWith(a)));

  function 커밋찾기(r, 커밋들) {
    if (r.까닭 === 'rollback') return null; // 되돌린 판의 커밋을 모르면 비워 둔다. 때로 짐작하면 틀린다
    if (r.이름) {
      const sha = r.이름.match(/\b[0-9a-f]{7,40}\b/)?.[0];
      const 맞음 = (sha && 커밋들.find((c) => c.sha.startsWith(sha))) || 커밋들.find((c) => 같은제목(c.제목, r.이름));
      if (맞음) return { c: 맞음, 짐작: false };
    }
    // 이름으로 못 찾으면: 올린 때 바로 앞의 main 커밋. 「짐작」이라고 함께 적는다
    const c = 커밋들.find((x) => x.때 <= r.때);
    return c ? { c, 짐작: true } : null;
  }

  async function 배포() {
    const 목록 = await cloud.배포목록();
    const 배포들 = await 읽기('deploys', []), 아는 = new Set(배포들.map((r) => r.id));
    let 바뀜 = false;
    for (const d of 목록) if (!아는.has(d.id)) { 배포들.push(새배포(d)); 바뀜 = true; }
    배포들.sort((a, b) => a.때 - b.때);
    // 되돌릴 판 = 바로 앞에 돌던, 지금과 다른 판
    배포들.forEach((r, i) => {
      if (r.되돌릴판) return;
      const 앞 = 배포들.slice(0, i).reverse().find((x) => x.판 !== r.판);
      if (앞) { r.되돌릴판 = 앞.판; r.할일 = true; 바뀜 = true; }
    });
    // 오래된 것부터 채운다(뒤의 것이 앞의 것을 물려받는다)
    const 할것 = 배포들.filter((r) => r.할일 && r.다음 <= now()).slice(0, 한번에배포);
    let 커밋들 = null, 깃오류 = null;
    for (const r of 할것) {
      바뀜 = true;
      try {
        if (r.되돌릴판 && r.되돌릴판키 === null) r.되돌릴판키 = await cloud.키있나(r.되돌릴판);
        const 앞 = 물려줄것(r, 배포들.slice(0, 배포들.indexOf(r)));
        if (앞?.커밋) {
          Object.assign(r, { 커밋: 앞.커밋, 커밋짐작: 앞.커밋짐작, 커밋제목: 앞.커밋제목, pr: 앞.pr, 검사: 앞.검사 });
          r.검사 ??= await cloud.검사(r.커밋);
        } else {
          커밋들 ??= await cloud.커밋들();
          const 찾은 = 커밋찾기(r, 커밋들);
          if (찾은) {
            r.커밋 = 찾은.c.sha;
            r.커밋짐작 = 찾은.짐작;
            const 번호 = (r.까닭 === 'rollback' ? null : r.이름?.match(/\(#(\d+)\)/)) ?? 찾은.c.제목.match(/\(#(\d+)\)/);
            r.pr = Number(번호?.[1]) || null; // 짐작한 커밋의 번호는 커밋짐작이 함께 말해 준다
            r.커밋제목 = 찾은.c.제목.slice(0, 160);
            r.검사 = await cloud.검사(r.커밋);
          }
        }
        r.할일 = !!r.커밋 && r.검사 === null;
      } catch (e) {
        깃오류 = 가리기(e.message);
      }
      if (r.할일) {
        r.시도++;
        r.다음 = now() + (r.시도 <= 3 ? 5 * 분 - 30e3 : 시간); // 올린 직후에는 검사가 아직 도는 일이 많다
        if (r.시도 >= 채우기상한) r.할일 = false;
      }
    }
    if (바뀜) await 함.put('deploys', 배포들.slice(-1000));
    return 깃오류;
  }

  // ── ③ 통계 ─────────────────────────────
  async function 확인창(날) {
    const 줄 = [...(await 읽기('c/' + 날더하기(날, -1), [])), ...(await 읽기('c/' + 날, []))];
    return 줄.filter(([, , , code]) => code !== 0).map(([t, , , , ms]) => [Math.floor((t - 2000) / 1000) * 1000, t + ms + 2000]);
  }

  async function 하루받기(날) {
    const from = 날시작(날), to = Math.min(from + 하루, now());
    const 줄 = await cloud.통계줄(from, to), 창 = await 확인창(날);
    const { 판, 뺀확인 } = 표본만들기(줄, 창);
    for (const s of Object.values(판)) if (s.ms.length > 표본상한) s.ms = s.ms.filter((_, i) => i % Math.ceil(s.ms.length / 표본상한) === 0);
    await 함.put('q/' + 날, { 날, 받은때: now(), 판, 뺀확인, 확인수: 창.filter(([a]) => a >= from && a < to).length, 잘림: 줄.length >= 통계줄상한 });
  }

  async function 통계() {
    const meta = await 읽기('meta', {});
    if (now() - (meta.통계때 ?? 0) < 통계틈) return null;
    const 오늘 = kst날(now()), 할 = [오늘];
    for (let i = 1; i <= 되돌아볼날 && 할.length <= 한번에날; i++) {
      const 날 = 날더하기(오늘, -i), 있던 = await 함.get('q/' + 날);
      if (!있던 || !다받음(있던)) 할.push(날);
    }
    let 오류 = null, 막힘 = false, 오늘됨 = false;
    for (const 날 of 할) {
      try { await 하루받기(날); 오늘됨 ||= 날 === 오늘; } catch (e) { 오류 = 가리기(e.message); 막힘 ||= 토큰막힘(e); }
    }
    // 통계본때 = 오늘 것을 마지막으로 받은 때. 통계때와 다르면 방금은 못 받은 것이다(화면이 「…까지 본 값」이라고 적는다)
    const 있던 = await 읽기('meta', {}), 때 = now();
    await 함.put('meta', { ...있던, 통계때: 때, 통계오류: 오류, 통계막힘: 막힘, 통계본때: 오늘됨 ? 때 : 있던.통계본때 ?? null });
    return 오류;
  }

  async function tick() {
    await 확인(); // 확인은 토큰이 없어도, 아래가 실패해도 먼저 남긴다
    if (!토큰있음(env)) return;
    // 배포본때 = Cloudflare의 배포 목록을 마지막으로 읽은 때(GitHub만 안 된 것은 목록을 읽은 것이다)
    let 고침;
    try { 고침 = { 배포오류: await 배포(), 배포막힘: false, 배포본때: now() }; } catch (e) { 고침 = { 배포오류: 가리기(e.message), 배포막힘: 토큰막힘(e) }; }
    await 함.put('meta', { ...(await 읽기('meta', {})), ...고침 });
    try { await 통계(); } catch (e) { await 함.put('meta', { ...(await 읽기('meta', {})), 통계오류: 가리기(e.message) }); }
  }

  // ── ⑤ 읽을 길 ──────────────────────────
  async function 상태() {
    const s = await 함.get('state');
    if (!s) return { 상태: '모름', 말: '아직 한 번도 확인하지 않았어요.', 때: null };
    const [t, pc, pm, ac, am] = s.마지막, 낡음 = now() - t > 끊김;
    const 까닭 = ac === 500 ? '넥슨 키가 없다고 답해요.' : ac === 502 ? '책상(저장 · 한도)이 안 돼요.' : pc !== 200 || ac !== 400 ? '기대한 답이 아니에요.' : '';
    const 느림 = !낡음 && s.연속실패 === 0 && Math.max(pm, am) >= 느림문턱; // 답은 맞게 왔는데 오래 걸렸다
    const [이름, 말] = 낡음 ? ['모름', '확인이 멈춰 있어요. 상황판의 깨우기를 보세요.']
      : s.연속실패 >= 2 ? ['멈춤', `두 번 넘게 이어서 안 됐어요. ${까닭}`]
      : s.연속실패 === 1 ? ['주의', `방금 한 번 안 됐어요. ${까닭}`]
      : 느림 ? ['주의', '답은 오지만 느려요.']
      : ['정상', '지금 잘 돌아가요.'];
    return { 상태: 이름, 말: 말.trim(), 까닭, 느림, 때: t, 연속실패: s.연속실패, 멈춤부터: s.멈춤부터, 화면: { code: pc, ms: pm }, 서버: { code: ac, ms: am } };
  }

  const 못뺌 = (q) => q.확인수 >= 12 && q.뺀확인 < q.확인수 / 2; // 확인 부름을 절반도 못 찾았으면 속도를 믿지 않는다

  async function 읽을것() {
    const 날들 = (await 함.list('q/')).map(([, v]) => v).sort((a, b) => (a.날 < b.날 ? -1 : 1));
    const 첫날 = 날들.find((q) => q.뺀확인 > 0 || Object.keys(q.판).length)?.날;
    const 날묶음 = new Map(날들.filter((q) => 첫날 && q.날 >= 첫날).map((q) => [q.날, { ...묶음(합치기(Object.values(q.판))), q }]));
    const 오늘 = kst날(now());
    const 날 = [...날묶음].reverse().map(([d, { q, ...x }]) => {
      const 지난 = [];
      for (let i = 1; i <= 견줄날; i++) { const p = 날묶음.get(날더하기(d, -i)); if (p) 지난.push(p); }
      const 값 = (p, k) => (p.앎 && !(못뺌(p.q) && (k === '가운데' || k === '느린10')) ? p[k] : null);
      // 요청 수는 다 받은 날끼리만 견준다. 오늘과, 받다가 멈춘 날(하루의 일부)은 견주지도, 평소에 넣지도 않는다
      const 평소 = {
        요청: 다받음(q) ? 평소와(x.n, 지난.map((p) => (다받음(p.q) ? p.n : null)), 바닥.요청) : 모름,
        ...Object.fromEntries(['오류율', '가운데', '느린10'].map((k) => [k, 평소와(값({ ...x, q }, k), 지난.map((p) => 값(p, k)), 바닥[k])])),
      };
      return { 날: d, ...x, 뺀확인: q.뺀확인, 확인수: q.확인수, 못뺌: 못뺌(q), 잘림: q.잘림, 받은때: q.받은때, 덜받음: !다받음(q), 평소 };
    });

    const 판표본 = new Map(), 판못뺌 = new Set();
    for (const q of 날들) for (const [v, s] of Object.entries(q.판)) { 판표본.set(v, [...(판표본.get(v) ?? []), s]); if (못뺌(q)) 판못뺌.add(v); }
    const 판 = new Map([...판표본].map(([v, a]) => [v, { ...묶음(합치기(a)), 못뺌: 판못뺌.has(v) }]));

    const 배포들 = (await 읽기('deploys', [])).map((r) => {
      const 뒤 = 판.get(r.판) ?? null, 앞 = 판.get(r.되돌릴판) ?? null, 견줌 = 판견주기(앞, 뒤);
      if (앞?.못뺌 || 뒤?.못뺌) 견줌.속도 = 모름;
      const { 할일, 시도, 다음, ...남김 } = r;
      return { ...남김, 채우는중: 할일, 통계: 뒤, 견줌 };
    }).reverse();

    // 멈춤 = 읽어 오기가 멈춰서 아래 값이 지금 값이 아니다. 확인이 멈춘 것(「모름」)과 같은 뜻을 배포 · 통계에도 둔다
    const meta = await 읽기('meta', {}), 토큰 = 토큰있음(env), 지남 = (t, 틈) => now() - t > 틈;
    const 배포본때 = meta.배포본때 ?? null, 통계본때 = meta.통계본때 ?? null;
    const 배포멈춤 = 토큰 && (배포본때 === null ? !!meta.배포오류 : 지남(배포본때, 끊김));
    const 통계멈춤 = 토큰 && !!meta.통계때 && (통계본때 !== meta.통계때 || 지남(통계본때, 통계끊김));
    return {
      만든때: now(), 지금: await 상태(), 토큰, 토큰막힘: 토큰 && !!(meta.배포막힘 || meta.통계막힘),
      배포오류: meta.배포오류 ?? null, 배포본때, 배포멈춤, 통계오류: meta.통계오류 ?? null, 통계때: meta.통계때 ?? null, 통계본때, 통계멈춤,
      배포: 배포들, 날,
    };
  }

  // 확인 줄 그대로(CSV용). 새 것부터 며칠
  async function 확인줄(며칠 = 35) {
    const 오늘 = kst날(now()), out = [];
    for (let i = 0; i < 며칠; i++) out.push(...[...(await 읽기('c/' + 날더하기(오늘, -i), []))].reverse());
    return out;
  }

  return { tick, 상태, 읽을것, 확인줄 };
}

export const 저장함 = (storage) => ({
  get: (k) => storage.get(k),
  put: (k, v) => storage.put(k, v),
  list: async (앞) => [...(await storage.list({ prefix: 앞 }))],
});

// 읽는 길. 그리기까지 여기서 한다(들머리는 무료 요금제에서 부름마다 CPU 10ms라서 잠금만 본다)
export const 길들 = {
  '/': async (b) => ['text/html', 화면(await b.읽을것())],
  '/api/board': async (b) => ['application/json', JSON.stringify(await b.읽을것())],
  '/api/status': async (b) => ['application/json', JSON.stringify(await b.상태())],
  '/csv/checks.csv': async (b) => ['text/csv', 확인CSV(await b.확인줄())],
  '/csv/deploys.csv': async (b) => ['text/csv', 배포CSV(await b.읽을것())],
  '/csv/days.csv': async (b) => ['text/csv', 날CSV(await b.읽을것())],
};

export async function 읽는답(board, pathname) {
  if (!Object.hasOwn(길들, pathname)) return new Response('없는 주소예요.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const [type, body] = await 길들[pathname](board);
  return new Response(body, { headers: { 'content-type': type + '; charset=utf-8' } });
}

// 쌓는 곳 하나(Durable Object). 바깥에서는 못 부르고 worker.js만 부른다
export class Board {
  constructor(state, env) { this.board = createBoard({ 함: 저장함(state.storage), env }); }
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === '/tick') { await this.board.tick(); return new Response('ok'); }
    return 읽는답(this.board, pathname);
  }
}
