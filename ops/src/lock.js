// 잠금. 설정이 없거나 확인이 안 되면 아무것도 내보내지 않는다(이것이 기본).
//   첫째: Cloudflare Access. Access가 붙여 주는 서명된 표(Cf-Access-Jwt-Assertion)를 여기서 한 번 더 확인한다.
//         Access를 끄거나 잘못 걸어도 표가 없으면 잠긴다. ACCESS_EMAIL 한 사람, 자동화는 ACCESS_SERVICE_ID(상태 길만).
//   둘째: ACCESS_* 를 하나도 안 넣었을 때만, 20자 넘는 BOARD_PASSWORD(브라우저의 이름 · 비밀번호 창. 이름은 아무거나).
const 틀 = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const 잠김 = (status = 403, 덧 = {}) => ({ ok: false, 답: new Response('잠겨 있어요.', { status, headers: { ...틀, ...덧 } }) });

const 바이트 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const 글 = (s) => JSON.parse(new TextDecoder().decode(바이트(s)));

export function createLock({ fetchImpl = (...a) => fetch(...a), now = Date.now } = {}) {
  let 열쇠들 = null; // { 팀, 때, keys }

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
      const 다시 = () => 잠김(401, { 'www-authenticate': 'Basic realm="oreum-gil-board", charset="UTF-8"' });
      const 온것 = request.headers.get('authorization') ?? '';
      if (!온것.startsWith('Basic ')) return 다시();
      const 풀림 = new TextDecoder().decode(바이트(온것.slice(6)));
      return (await 같음(풀림.slice(풀림.indexOf(':') + 1), 비번)) ? { ok: true, 누구: '주인' } : 다시();
    } catch {
      return 잠김(); // 표를 못 읽거나 열쇠를 못 받으면 잠긴 채다
    }
  };
}
