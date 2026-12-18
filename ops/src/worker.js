// 상황판 Worker의 들머리. 모든 길이 잠금 뒤에 있다. 5분마다 깨어나 쌓는 곳(Board)에 확인을 시킨다.
//   GET /  화면 · /api/board  화면이 읽는 것 · /api/status  짧은 상태(자동화용) · /csv/{checks,deploys,days}.csv
//   여기서는 잠금만 보고, 셈과 그리기는 쌓는 곳이 한다.
import { createLock } from './lock.js';
import { 길들 } from './board.js';
export { Board } from './board.js';

export const 머리 = {
  'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", 'x-robots-tag': 'noindex',
};
const 답 = (body, status, type = 'text/plain; charset=utf-8') => new Response(body, { status, headers: { ...머리, 'content-type': type } });
const 쌓는곳 = (env) => env.BOARD.get(env.BOARD.idFromName('one'));

export function createWorker(잠금 = createLock()) {
  return {
    async fetch(request, env) {
      const 누구 = await 잠금(request, env);
      if (!누구.ok) return 누구.답;
      if (request.method !== 'GET' && request.method !== 'HEAD') return 답('읽기만 돼요.', 405);
      const { pathname } = new URL(request.url);
      if (누구.누구 === '자동화' && pathname !== '/api/status') return 답('잠겨 있어요.', 403);
      if (!Object.hasOwn(길들, pathname)) return 답('없는 주소예요.', 404); // 안쪽 길(/tick)은 여기서 끊긴다
      try {
        const res = await 쌓는곳(env).fetch('https://board' + pathname);
        if (!res.ok) throw new Error();
        return 답(res.body, 200, res.headers.get('content-type'));
      } catch {
        return 답('상황판이 고장이에요.', 502);
      }
    },
    async scheduled(_event, env, ctx) {
      ctx.waitUntil(쌓는곳(env).fetch('https://board/tick', { method: 'POST' }));
    },
  };
}

export default createWorker();
