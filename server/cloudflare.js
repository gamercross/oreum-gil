// Cloudflare Workers에 올릴 때의 들머리. 키는 env.NEXON_API_KEY(비밀 칸)에만 있다.
//   바깥에서 열리는 길은 GET /api/climb · /api/stats 둘과 화면 파일뿐이다. 손님이 넥슨의 길이나 값을 고를 수 없다.
//   Workers는 여러 벌이 따로 돌아서, 한도와 저장을 한곳(Durable Object 한 개 = 책상)에 모은다.
//   저장은 기억에만 있어서, 한동안 아무도 안 오면 비고 하루 몫 셈도 새로 시작한다(넥슨 쪽 한도는 그대로 막는다).
//   랭킹 통계(수만 있고 이름이 없다)와 그 부른 수만 책상의 저장 장치에 둔다. 다시 켜져도 같은 날 다시 모으지 않게 하려는 것이다.
//   틀린 부름은 여기서 거른다. 책상 부름에도 하루 무료 몫이 있다.
//   오류는 Cloudflare의 오류 쪽이 아니라 우리 JSON({ 오류, 말 })으로 답한다.
//   기록에 손님 주소와 캐릭터 이름을 남기지 않는다. Workers 기록 줄에는 그 부름의 주소와 머리글이 통째로 따라붙고 본문은 남지 않는다.
//     ① 들머리는 손님의 부름을 그대로 받는 곳이라 아무 줄도 적지 않는다.
//     ② 책상에는 이름 없는 주소로, 머리글 없이, 필요한 칸만 본문에 담아 보낸다. 줄은 책상(worker.js)만 적는다.
import { createApp, 못함, 우리화면, 이름읽기, 손님분당, 쪽요청 } from './worker.js';
import { createClientLimit } from './limit.js';

// 책상 부름의 주소는 늘 이것이다. 손님이 부른 주소(이름이 실린다)는 본문에 담는다
const 책상주소 = 'https://desk/api/climb';
// 책상이 보는 머리글은 이것뿐이다: 우리 화면인지 보는 셋과, 손님 한도를 세는 주소
const 넘길머리 = ['sec-fetch-site', 'origin', 'referer', 'cf-connecting-ip'];

// 저장 장치를 get/put 상자로. 기한이 지난 것은 읽을 때와 알람 때 지운다
export function 영구함(storage, now = Date.now) {
  const 알람 = async (끝) => { const 지금것 = await storage.getAlarm(); if (!지금것 || 끝 < 지금것) await storage.setAlarm(끝); };
  return {
    async get(k) {
      const e = await storage.get(k);
      if (!e) return null;
      if (now() >= e.끝) { await storage.delete(k); return null; }
      return { 값: e.값, 받은때: e.받은때 };
    },
    async put(k, 값, 초) {
      const t = now(), 끝 = t + 초 * 1000;
      await storage.put(k, { 값, 받은때: t, 끝 });
      await 알람(끝);
    },
    async 치우기() {
      let 다음 = null;
      for (const [k, e] of await storage.list()) {
        if (now() >= e.끝) await storage.delete(k); else 다음 = Math.min(다음 ?? e.끝, e.끝);
      }
      if (다음) await storage.setAlarm(다음);
    },
  };
}

export class OreumDesk {
  constructor(state, env) {
    this.env = env;
    this.함 = state?.storage ? 영구함(state.storage) : null;
    this.app = createApp(this.함 ? { 통계함: this.함 } : {});
  }
  async alarm() { await this.함?.치우기(); }
  async fetch(request) {
    // POST가 아닌 것은 올리는 순간에 잠깐 남아 있는 옛 들머리가 보낸 부름이다
    if (request.method !== 'POST') return this.app.fetch(request, this.env);
    const { url, headers } = await request.json();
    return this.app.fetch(new Request(url, { headers }), this.env);
  }
}

// 문 앞의 손님 한도는 벌마다 따로 세는 느슨한 것이다. 정확한 셈은 책상이 한다.
let 문앞손님 = null;

// 책상에 보내기 전에 거른다. 걸리면 답, 아니면 null
function 문앞(request, url, env) {
  const 통계길 = url.pathname === '/api/stats';
  if (url.pathname !== '/api/climb' && !통계길) return 못함('없는길');
  if (request.method !== 'GET') return 못함('방법', { allow: 'GET' });
  if (!우리화면(request, url)) return 못함('우리화면아님');
  문앞손님 ??= createClientLimit({ perMin: 손님분당(env), now: Date.now });
  const 누구 = request.headers.get('cf-connecting-ip') || '모름';
  const 기다릴초 = 문앞손님.hit(통계길 ? 'stats ' + 누구 : 누구);
  if (기다릴초) return 못함('너무많이', { 'retry-after': String(기다릴초) });
  // 이름이 빈 부름과, 키가 없을 때의 부름은 책상까지 보낸다(지켜보기가 이 길로 책상과 키를 본다. 키 없음 기록도 책상이 남긴다)
  const 이름 = url.searchParams.get('name');
  if (이름 && env.NEXON_API_KEY && !이름읽기(이름)) return 못함('이름꼴');
  return null;
}

function 책상으로(request, env) {
  const headers = {};
  for (const 이름 of 넘길머리) if (request.headers.has(이름)) headers[이름] = request.headers.get(이름);
  return env.DESK.get(env.DESK.idFromName('one')).fetch(책상주소, { method: 'POST', body: JSON.stringify({ url: request.url, headers }) });
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (!url.pathname.startsWith('/api/')) {
        const 화면 = await env.ASSETS.fetch(쪽요청(request, url));
        if (화면.status !== 404) return 화면;
        // 사람이 주소를 잘못 연 것이면 맞춤 404 쪽, 그 밖(프로그램 · 그림 따위)은 우리 말 JSON
        if (!request.headers.get('accept')?.includes('text/html')) return 못함('없는길');
        const 쪽 = await env.ASSETS.fetch(new Request(new URL('/404', url))); // 올린 곳은 /404.html을 /404로 내준다
        return 쪽.ok ? new Response(쪽.body, { status: 404, headers: 쪽.headers }) : 못함('없는길');
      }
      return 문앞(request, url, env) ?? await 책상으로(request, env);
    } catch {
      return 못함('고장'); // 여기서는 적지 않는다(적으면 손님 주소가 따라붙는다). 책상이 안 되면 지켜보기가 502로 알아챈다
    }
  },
};
