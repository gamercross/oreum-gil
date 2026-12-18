// 바깥에서 읽어 오는 것: Cloudflare(배포 목록 · 판 · 통계)와 GitHub(커밋 · 검사 결과). 모두 읽기뿐이다.
//   Cloudflare는 읽기만 되는 토큰(CF_API_TOKEN)을 쓴다. GitHub은 공개 저장소라 토큰 없이 읽는다.
const CF = 'https://api.cloudflare.com/client/v4';
export const 통계줄상한 = 10000;

export const 토큰있음 = (env) => !!(env.CF_API_TOKEN && env.CF_ACCOUNT_ID);

// 저장하기 전에 메일 · IP를 지운다. 오류 글에서는 계정 id 같은 긴 값도 지운다(배포 말의 커밋 id는 남겨야 한다)
export const 개인값가리기 = (글) => String(글)
  .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '···')
  .replace(/\b(\d{1,3}\.){3}\d{1,3}\b/g, '···')
  .slice(0, 160);
export const 가리기 = (글) => 개인값가리기(String(글).replace(/[A-Za-z0-9_-]{32,}/g, '···'));

async function json(fetchImpl, url, init, 누구) {
  const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(20000) });
  let body = null;
  try { body = await res.json(); } catch { /* 아래에서 상태로 말한다 */ }
  if (!res.ok || !body) throw Object.assign(new Error(가리기(`${누구} ${res.status} ${body?.errors?.[0]?.message ?? body?.message ?? ''}`)), { 누구, status: res.status });
  return body;
}

// Cloudflare가 토큰을 받아 주지 않았나(끝났거나 권한이 빠졌거나). 토큰이 「있는지」는 토큰있음이 보고, 「되는지」는 이것이 본다
export const 토큰막힘 = (e) => String(e?.누구 ?? '').startsWith('Cloudflare') && (e.status === 401 || e.status === 403 || e.권한 === true);

export function createCloud({ env, fetchImpl }) {
  const 열쇠 = () => ({ authorization: `Bearer ${env.CF_API_TOKEN}` });
  const 스크립트 = () => `${CF}/accounts/${env.CF_ACCOUNT_ID}/workers/scripts/${env.TARGET_SCRIPT}`;
  const 깃 = (길) => json(fetchImpl, `https://api.github.com/repos/${env.GITHUB_REPO}${길}`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'oreum-gil-board' } }, 'GitHub');

  return {
    async 배포목록() {
      const b = await json(fetchImpl, `${스크립트()}/deployments`, { headers: 열쇠() }, 'Cloudflare 배포 목록');
      return b.result?.deployments ?? [];
    },
    // 그 판에 넥슨 키가 있나(이름만 본다. 값은 API도 주지 않는다)
    async 키있나(판) {
      const b = await json(fetchImpl, `${스크립트()}/versions/${판}`, { headers: 열쇠() }, 'Cloudflare 판');
      const 묶음 = b.result?.resources?.bindings;
      return Array.isArray(묶음) ? 묶음.some((x) => x.name === 'NEXON_API_KEY') : null;
    },
    async 통계줄(from, to) {
      const query = `query($account: string!, $script: string!, $from: string!, $to: string!) {
  viewer { accounts(filter: {accountTag: $account}) {
    workersInvocationsAdaptive(limit: ${통계줄상한}, orderBy: [datetime_ASC], filter: {scriptName: $script, datetime_geq: $from, datetime_lt: $to}) {
      sum { requests errors }
      quantiles { wallTimeP50 wallTimeP99 }
      dimensions { datetime scriptVersion }
    }
  } }
}`;
      const variables = { account: env.CF_ACCOUNT_ID, script: env.TARGET_SCRIPT, from: new Date(from).toISOString(), to: new Date(to).toISOString() };
      const b = await json(fetchImpl, `${CF}/graphql`, { method: 'POST', headers: { ...열쇠(), 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) }, 'Cloudflare 통계');
      // GraphQL은 권한이 없어도 200으로 답하고 까닭을 errors에 적는 일이 있다
      if (b.errors?.length) throw Object.assign(new Error(가리기(`Cloudflare 통계 ${b.errors[0].message}`)), { 누구: 'Cloudflare 통계', 권한: /authenticat|not authorized|authz/i.test(`${b.errors[0].message} ${b.errors[0].extensions?.code ?? ''}`) });
      const 줄 = b.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive;
      if (!Array.isArray(줄)) throw new Error('Cloudflare 통계: 답의 꼴이 다르다');
      return 줄;
    },
    // main의 최근 커밋(새 것부터): { sha, 제목, 때 }
    async 커밋들() {
      const a = await 깃('/commits?sha=main&per_page=50');
      return a.map((c) => ({ sha: c.sha, 제목: c.commit.message.split('\n')[0], 때: Date.parse(c.commit.committer.date) }));
    },
    // '통과' · '실패' · '검사 없음'. 아직 도는 중이면 null
    async 검사(sha) {
      const { check_runs: 돌린 = [] } = await 깃(`/commits/${sha}/check-runs`);
      if (!돌린.length) return '검사 없음';
      if (돌린.some((r) => ['failure', 'timed_out', 'cancelled'].includes(r.conclusion))) return '실패';
      return 돌린.every((r) => r.status === 'completed') ? '통과' : null;
    },
  };
}
