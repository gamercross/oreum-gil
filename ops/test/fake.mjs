// 상황판 시험과 local.mjs가 같이 쓰는 가짜 바깥: 오름길 · Cloudflare · GitHub. 인터넷에 나가지 않는다. 모두 지어낸 값.
export const 분 = 60e3, 하루 = 86400e3;
export const 처음 = Date.parse('2026-12-18T02:00:00Z');

export function 메모함() {
  const m = new Map();
  return {
    get: async (k) => structuredClone(m.get(k)),
    put: async (k, v) => { m.set(k, structuredClone(v)); },
    list: async (앞) => [...m].filter(([k]) => k.startsWith(앞)).sort(([a], [b]) => (a < b ? -1 : 1)),
    전부: () => [...m],
  };
}

const 배포줄 = (id, 때, 판, 말) => ({
  id, created_on: 때, source: 'wrangler', author_email: 'someone@example.com', versions: [{ version_id: 판, percentage: 100 }],
  annotations: { 'workers/triggered_by': 'deployment', ...(말 ? { 'workers/message': 말 } : {}) },
});
const 커밋 = (글자, 제목, 때) => ({ sha: 글자.repeat(40), commit: { message: 제목 + '\n\n긴 설명', committer: { date: 때 }, author: { email: 'someone@example.com' } } });

export function 가짜세상({ 시계 } = {}) {
  const 세상 = {
    때: 처음,
    env: { TARGET_URL: 'https://site.test', TARGET_SCRIPT: 'oreum-gil', GITHUB_REPO: 'o/r', CF_API_TOKEN: 'read-token', CF_ACCOUNT_ID: 'acct-id' },
    부른: [], 서버코드: 400, 걸림: 140, 깃막힘: false, 토큰끝: false, 통계탈: null, 통계부름: 0, 어긋남: 0, 부름들: [],
    // 통계에 실릴 손님 부름 하나
    손님(t, 판, ms) { 세상.부름들.push({ t, 판, ms }); },
    배포목록: [
      배포줄('d1', '2026-12-15T01:00:00Z', 'ver-1', '처음 올림'),
      배포줄('d2', '2026-12-16T05:00:00Z', 'ver-2', null),
      배포줄('d3', '2026-12-18T01:30:00Z', 'ver-3', '통계 화면 고침 (#28)'),
    ],
    커밋들: [
      커밋('c', '통계 화면 고침 (#28)', '2026-12-18T01:29:00Z'),
      커밋('b', '보스 장부 (#21)', '2026-12-16T04:00:00Z'),
      커밋('a', '처음', '2026-12-14T00:00:00Z'),
    ],
  };
  const 지금 = () => (시계 ? 시계() : 세상.때);
  const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
  세상.fetch = async (url, init = {}) => {
    세상.부른.push({ url, headers: init.headers ?? {} });
    const u = new URL(url);
    if (u.host === 'site.test') {
      const api = u.pathname === '/api/climb', t = 세상.때;
      세상.때 += api ? 세상.걸림 : 210; // 두 부름이 겹쳐 돌아도 걸린 시간이 정해지게
      if (api && 세상.서버코드 === 0) throw new Error('timeout');
      if (api) { 세상.때 = t + 세상.걸림; 세상.손님(t + 100, 'ver-3', 8); return new Response('{}', { status: 세상.서버코드 }); }
      세상.때 = t + 210;
      return new Response('첫 화면');
    }
    // 끝난 토큰: Cloudflare는 목록 · 판 · 통계 어느 길이든 401로 답한다(답의 글은 지어낸 것)
    if (u.host === 'api.cloudflare.com' && 세상.토큰끝) return json({ success: false, errors: [{ code: 1000, message: 'Invalid API Token' }] }, 401);
    if (u.host === 'api.cloudflare.com' && u.pathname.endsWith('/graphql')) {
      세상.통계부름++;
      if (세상.통계탈) return json({ data: null, errors: [{ message: 세상.통계탈 }] });
      const { variables: v } = JSON.parse(init.body), from = Date.parse(v.from), to = Date.parse(v.to);
      const 줄 = 세상.부름들.map((x) => ({ ...x, t: x.t + 세상.어긋남 })).filter((x) => x.t >= from && x.t < to).map((x) => ({
        dimensions: { datetime: new Date(Math.floor(x.t / 1000) * 1000).toISOString(), scriptVersion: x.판 },
        sum: { requests: 1, errors: 0 }, quantiles: { wallTimeP50: x.ms * 1000, wallTimeP99: x.ms * 1000 },
      }));
      return json({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: 줄 }] } }, errors: null });
    }
    if (u.host === 'api.cloudflare.com') {
      if (u.pathname.endsWith('/deployments')) return json({ success: true, result: { deployments: 세상.배포목록 } });
      const 판 = u.pathname.split('/').at(-1);
      const 묶음 = 판 === 'ver-1' ? [{ type: 'assets', name: 'ASSETS' }] : [{ type: 'secret_text', name: 'NEXON_API_KEY' }, { type: 'plain_text', name: 'X', text: '가짜눈사람 198.51.100.7' }];
      return json({ success: true, result: { id: 판, resources: { bindings: 묶음 } } });
    }
    if (u.host === 'api.github.com') {
      if (세상.깃막힘) return json({ message: 'API rate limit exceeded for 198.51.100.9' }, 403);
      if (u.pathname.endsWith('/check-runs')) {
        const 실패 = u.pathname.includes('b'.repeat(40));
        return json({ check_runs: [{ name: 'test', status: 'completed', conclusion: 실패 ? 'failure' : 'success' }] });
      }
      return json(세상.커밋들);
    }
    throw new Error('모르는 부름 ' + 지금());
  };
  return 세상;
}
