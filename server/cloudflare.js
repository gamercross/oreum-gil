// Cloudflare Workers에 올릴 때의 들머리. 키는 env.NEXON_API_KEY(비밀 칸)에만 있다.
//   바깥에서 열리는 길은 GET /api/climb 하나와 화면 파일뿐이다. 손님이 넥슨의 길이나 값을 고를 수 없다.
//   Workers는 여러 벌이 따로 돌아서, 한도와 저장을 한곳(Durable Object 한 개 = 책상)에 모은다.
//   저장은 기억에만 있어서, 한동안 아무도 안 오면 비고 하루 몫 셈도 새로 시작한다(넥슨 쪽 한도는 그대로 막는다).
//   틀린 부름은 여기서 거른다. 책상 부름에도 하루 무료 몫이 있다.
//   오류는 Cloudflare의 오류 쪽이 아니라 우리 JSON({ 오류, 말 })으로 답한다.
import { createApp, 못함, 우리화면, 이름읽기, 손님분당 } from './worker.js';
import { createClientLimit } from './limit.js';

// 손님 주소를 책상에 넘길 때의 머리글 이름. Workers 기록은 이름에 key가 든 머리글의 값을 가린다
const 손님머리 = 'x-visitor-key';

export class OreumDesk {
  constructor(state, env) {
    this.env = env;
    this.app = createApp();
  }
  fetch(request) {
    const 받은 = new Request(request), 손님 = 받은.headers.get(손님머리);
    받은.headers.delete(손님머리);
    if (손님) 받은.headers.set('cf-connecting-ip', 손님);
    return this.app.fetch(받은, this.env);
  }
}

// 문 앞의 손님 한도는 벌마다 따로 세는 느슨한 것이다. 정확한 셈은 책상이 한다.
let 문앞손님 = null;

// 책상에 보내기 전에 거른다. 걸리면 답, 아니면 null
function 문앞(request, url, env) {
  if (url.pathname !== '/api/climb') return 못함('없는길');
  if (request.method !== 'GET') return 못함('방법', { allow: 'GET' });
  if (!우리화면(request, url)) return 못함('우리화면아님');
  문앞손님 ??= createClientLimit({ perMin: 손님분당(env), now: Date.now });
  const 기다릴초 = 문앞손님.hit(request.headers.get('cf-connecting-ip') || '모름');
  if (기다릴초) return 못함('너무많이', { 'retry-after': String(기다릴초) });
  // 이름이 빈 부름과, 키가 없을 때의 부름은 책상까지 보낸다(지켜보기가 이 길로 책상과 키를 본다. 키 없음 기록도 책상이 남긴다)
  const 이름 = url.searchParams.get('name');
  if (이름 && env.NEXON_API_KEY && !이름읽기(이름)) return 못함('이름꼴');
  return null;
}

function 책상으로(request, env) {
  const 넘김 = new Request(request), 손님 = 넘김.headers.get('cf-connecting-ip');
  넘김.headers.delete('cf-connecting-ip');
  넘김.headers.delete(손님머리); // 바깥에서 꾸며 보낸 것은 버린다
  if (손님) 넘김.headers.set(손님머리, 손님);
  return env.DESK.get(env.DESK.idFromName('one')).fetch(넘김);
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (!url.pathname.startsWith('/api/')) {
        const 화면 = await env.ASSETS.fetch(request);
        return 화면.status === 404 ? 못함('없는길') : 화면;
      }
      return 문앞(request, url, env) ?? await 책상으로(request, env);
    } catch (e) {
      console.error(`들머리 오류 ${e?.name ?? '모름'}`); // 오류 글에는 이름이나 주소가 섞일 수 있어 종류만 적는다
      return 못함('고장');
    }
  },
};
