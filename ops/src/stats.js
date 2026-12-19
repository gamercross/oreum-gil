// 상황판의 셈. 파일 · 인터넷 · 저장을 건드리지 않는다.
export const 최소부름 = 30; // 이보다 적으면 판단하지 않는다
export const 견줄날 = 7; // 평소 = 바로 앞 이레
// 벌어짐(MAD)이 0이거나 아주 작을 때 사소한 차이를 「평소와 다름」이라 하지 않게 두는 최소 차이
export const 바닥 = { 요청: 10, 오류율: 0.02, 가운데: 200, 느린10: 1000 };
export const 모름 = '아직 모름';

export const kst날 = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
export const 날시작 = (날) => Date.parse(날 + 'T00:00:00+09:00');
export const 날더하기 = (날, n) => kst날(날시작(날) + n * 86400e3);

// 이웃한 두 값 사이를 곧게 잇는 백분위. p = 0.5가 가운데값
export function 백분위(수들, p) {
  if (!수들.length) return null;
  const a = [...수들].sort((x, y) => x - y), i = (a.length - 1) * p, 아래 = Math.floor(i);
  return a[아래] + (a[Math.ceil(i)] - a[아래]) * (i - 아래);
}

// 95% 범위. 오류 0번이면 위 끝은 3/n, 아니면 Wilson
export function 오류범위(n, k) {
  if (!n) return null;
  if (!k) return { 낮: 0, 높: Math.min(1, 3 / n) };
  const z = 1.96, z2 = z * z, p = Math.min(1, k / n), 나눌 = 1 + z2 / n, 가운데 = p + z2 / (2 * n);
  const 반 = z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
  return { 낮: Math.max(0, (가운데 - 반) / 나눌), 높: Math.min(1, (가운데 + 반) / 나눌) };
}

// 표본 { n, 오류, ms: [걸린 밀리초] } 여럿 → 하나
export const 합치기 = (목록) => 목록.reduce((a, s) => ({ n: a.n + s.n, 오류: a.오류 + s.오류, ms: a.ms.concat(s.ms) }), { n: 0, 오류: 0, ms: [] });

export function 묶음({ n, 오류, ms }) {
  return {
    n, 오류, 오류율: n ? 오류 / n : null, 범위: 오류범위(n, 오류),
    가운데: 백분위(ms, 0.5), 느린10: 백분위(ms, 0.9), 가장느린: ms.length ? Math.max(...ms) : null,
    앎: n >= 최소부름,
  };
}

// 지난 날들의 가운데값에서 3 × 1.4826 × MAD(바닥보다 작으면 바닥) 넘게 벗어나면 평소와 다르다
export function 평소와(값, 지난, 바닥값) {
  if (값 === null || 값 === undefined || 지난.length < 견줄날 || 지난.some((x) => x === null || x === undefined)) return 모름;
  const m = 백분위(지난, 0.5), mad = 백분위(지난.map((x) => Math.abs(x - m)), 0.5);
  const 문턱 = Math.max(3 * 1.4826 * mad, 바닥값);
  return 값 - m > 문턱 ? '평소보다 높음' : m - 값 > 문턱 ? '평소보다 낮음' : '평소';
}

// 배포 앞 판과 뒤 판. 둘 다 30번이 넘어야 말한다. 속도는 1.5배와 0.2초를 함께 넘어야 달라졌다고 한다(어림 기준)
export function 판견주기(앞, 뒤) {
  if (!앞?.앎 || !뒤?.앎) return { 오류: 모름, 속도: 모름 };
  const 오류 = 뒤.범위.낮 > 앞.범위.높 ? '늘었음' : 뒤.범위.높 < 앞.범위.낮 ? '줄었음' : '차이를 말할 수 없음';
  const 달라짐 = (작은, 큰) => 큰 - 작은 >= 200 && 큰 >= 작은 * 1.5;
  const 속도 = 달라짐(앞.느린10, 뒤.느린10) ? '느려짐' : 달라짐(뒤.느린10, 앞.느린10) ? '빨라짐' : '비슷';
  return { 오류, 속도 };
}

// Cloudflare 통계 줄(초 · 판마다 하나) → 판마다의 표본. 상황판 자신의 확인 부름은 뺀다.
//   확인창 = 확인 부름을 보낸 때의 [처음, 끝] 밀리초. 창 하나는 부름 하나만 뺀다. 오류가 난 줄은 빼지 않는다.
//   한 줄에 부름이 여럿이면 하나는 느린 쪽(P99), 나머지는 가운데값으로 놓는다(그 초 안의 낱값은 안 준다).
export function 표본만들기(줄들, 확인창 = []) {
  const 판 = {}, 쓴창 = new Set();
  let 뺀확인 = 0;
  for (const 줄 of 줄들) {
    const t = Date.parse(줄.dimensions.datetime), v = 줄.dimensions.scriptVersion || '모름';
    let n = 줄.sum.requests;
    const 오류 = 줄.sum.errors || 0, 전 = n;
    if (!오류) {
      for (let i = 0; i < 확인창.length && n > 0; i++) {
        if (!쓴창.has(i) && t >= 확인창[i][0] && t <= 확인창[i][1]) { 쓴창.add(i); n--; 뺀확인++; }
      }
    }
    if (n <= 0) continue;
    const 가운데 = Math.round(줄.quantiles.wallTimeP50 / 1000), 느림 = Math.round(줄.quantiles.wallTimeP99 / 1000); // 마이크로초 → 밀리초
    const s = (판[v] ??= { n: 0, 오류: 0, ms: [] });
    s.n += n;
    s.오류 += Math.min(오류, n);
    // 확인 부름과 같은 초에 섞인 줄은 남은 것이 느린 쪽이다(확인은 금방 끝난다)
    if (n === 1) s.ms.push(전 > 1 ? 느림 : 가운데);
    else s.ms.push(...Array(n - 1).fill(가운데), 느림);
  }
  return { 판, 뺀확인 };
}
