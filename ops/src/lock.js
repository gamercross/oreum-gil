// 잠금. 설정이 없거나 확인이 안 되면 아무것도 내보내지 않는다(이것이 기본).
//   고른 길(2026-12-22): 긴 비밀번호. 20자 넘는 BOARD_PASSWORD를 브라우저의 이름 · 비밀번호 창으로 받는다(이름은 아무거나).
//         https가 아니면 묻지도 않고 잠근다(비밀번호가 암호 없이 지나가지 않게).
//         한 주소에서 10분에 열 번 틀리면 그 10분이 끝날 때까지 맞는 비밀번호도 받지 않는다. 세는 것은 Worker의 기억에만 있어
//         Worker가 새로 뜨면 다시 센다: 어림으로 늦추는 것이고, 막는 힘은 비밀번호의 길이에서 나온다.
//   다른 길: Cloudflare Access. ACCESS_* 를 하나라도 넣으면 이 길만 쓰고 비밀번호로는 안 열린다.
//         Access가 붙여 주는 서명된 표(Cf-Access-Jwt-Assertion)를 여기서 한 번 더 확인한다. ACCESS_EMAIL 한 사람, 자동화는 ACCESS_SERVICE_ID(상태 길만).
export const 지킴 = { 'strict-transport-security': 'max-age=31536000' }; // 한 번 https로 온 브라우저는 한 해 동안 https로만 온다
const 틀 = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...지킴 };
const 틀린창 = 10 * 60e3, 틀린번 = 10, 주소많아야 = 500;
const 잠김 = (status = 403, 덧 = {}) => ({ ok: false, 답: new Response('잠겨 있어요.', { status, headers: { ...틀, ...덧 } }) });

const 바이트 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const 글 = (s) => JSON.parse(new TextDecoder().decode(바이트(s)));

// 평문도: 이 컴퓨터(127.0.0.1)에서 볼 때만 켠다(ops/local.mjs --잠금). 올린 곳에서는 늘 https만 받는다
export function createLock({ fetchImpl = (...a) => fetch(...a), now = Date.now, 평문도 = false } = {}) {
  let 열쇠들 = null; // { 팀, 때, keys }
  const 틀린 = new Map(); // 접속 주소 → { 처음, n }. 기억에만 둔다(저장하지 않는다)
  const 막힘 = (누구) => { const t = 틀린.get(누구); if (t && now() - t.처음 >= 틀린창) { 틀린.delete(누구); return false; } return !!t && t.n >= 틀린번; };
  function 틀림(누구) {
    const t = 틀린.get(누구);
    if (t) { t.n++; return; }
    if (틀린.size >= 주소많아야) { for (const [k, v] of 틀린) if (now() - v.처음 >= 틀린창) 틀린.delete(k); }
    if (틀린.size >= 주소많아야) 틀린.delete(틀린.keys().next().value); // 그래도 꽉 찼으면 가장 오래된 주소부터 잊는다
    틀린.set(누구, { 처음: now(), n: 1 });
  }

  async function 열쇠(팀, kid) {
    const 낡음 = !열쇠들 || 열쇠들.팀 !== 팀 || now() - 열쇠들.때 > 3600e3;
    // 모르는 kid가 오면 다시 받되 1분에 한 번만(아무 표나 던져 부름을 늘리지 못하게)
    if (낡음 || (!열쇠들.keys.some((k) => k.kid === kid) && now() - 열쇠들.때 > 60e3)) {
      const res = await fetchImpl(팀 + '/cdn-cgi/access/certs');
      if (!res.ok) return null;
      열쇠들 = { 팀, 때: now(), keys: (await res.json()).keys ?? [] };
    }
    const jwk = 열쇠들.keys.find((k) => k.kid === kid);
    return jwk ? crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']) : null;
  }

  async function 표(token, env) {
    const 팀 = String(env.ACCESS_TEAM_DOMAIN).replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(팀)) return null;
    const [h, p, s, 더] = token.split('.');
    if (!s || 더 !== undefined) return null;
    const 머리 = 글(h);
    if (머리.alg !== 'RS256') return null;
    const key = await 열쇠(팀, 머리.kid);
    if (!key || !(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, 바이트(s), new TextEncoder().encode(h + '.' + p)))) return null;
    const c = 글(p), 지금 = now() / 1000;
    const 대상 = Array.isArray(c.aud) ? c.aud : [c.aud];
    if (c.iss !== 팀 || !대상.includes(env.ACCESS_AUD) || !(c.exp > 지금) || (c.nbf && c.nbf > 지금 + 60)) return null;
    return c;
  }

  async function 같음(a, b) {
    const 지문 = async (x) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x)));
    const [x, y] = await Promise.all([지문(a), 지문(b)]);
    return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
  }

  return async function 잠금(request, env) {
    try {
      if (env.ACCESS_TEAM_DOMAIN || env.ACCESS_AUD || env.ACCESS_EMAIL || env.ACCESS_SERVICE_ID) {
        if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ACCESS_EMAIL) return 잠김();
        const token = request.headers.get('cf-access-jwt-assertion');
        const c = token ? await 표(token, env) : null;
        if (!c) return 잠김();
        if (typeof c.email === 'string' && c.email.toLowerCase() === String(env.ACCESS_EMAIL).toLowerCase()) return { ok: true, 누구: '주인' };
        if (!c.email && env.ACCESS_SERVICE_ID && c.common_name === env.ACCESS_SERVICE_ID) return { ok: true, 누구: '자동화' };
        return 잠김();
      }
      const 비번 = env.BOARD_PASSWORD;
      if (typeof 비번 !== 'string' || 비번.length < 20) return 잠김();
      if (!평문도 && new URL(request.url).protocol !== 'https:') return 잠김(); // 비밀번호를 묻지 않는다
      const 누구 = request.headers.get('cf-connecting-ip') ?? '?';
      if (막힘(누구)) return 잠김(429);
      const 다시 = () => 잠김(401, { 'www-authenticate': 'Basic realm="oreum-gil-board", charset="UTF-8"' });
      const 온것 = request.headers.get('authorization') ?? '';
      if (!온것.startsWith('Basic ')) return 다시();
      let 풀림;
      try { 풀림 = new TextDecoder().decode(바이트(온것.slice(6))); } catch { 틀림(누구); return 다시(); }
      if (await 같음(풀림.slice(풀림.indexOf(':') + 1), 비번)) return { ok: true, 누구: '주인' };
      틀림(누구);
      return 다시();
    } catch {
      return 잠김(); // 표를 못 읽거나 열쇠를 못 받으면 잠긴 채다
    }
  };
}
