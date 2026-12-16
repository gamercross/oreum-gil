// Cloudflare Workers에 올릴 때의 들머리. 키는 env.NEXON_API_KEY(비밀 칸)에만 있다.
//   바깥에서 열리는 길은 GET /api/climb 하나와 화면 파일뿐이다. 손님이 넥슨의 길이나 값을 고를 수 없다.
//   Workers는 여러 벌이 따로 돌아서, 한도와 저장을 한곳(Durable Object 한 개)에 모은다.
//   저장은 기억에만 있어서, 한동안 아무도 안 오면 비고 하루 몫 셈도 새로 시작한다(넥슨 쪽 한도는 그대로 막는다).
import { createApp } from './worker.js';

export class OreumDesk {
  constructor(state, env) {
    this.env = env;
    this.app = createApp();
  }
  fetch(request) { return this.app.fetch(request, this.env); }
}

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/climb') return env.ASSETS.fetch(request); // 그 밖의 주소는 화면 파일(없으면 404)
    return env.DESK.get(env.DESK.idFromName('one')).fetch(request);
  },
};
