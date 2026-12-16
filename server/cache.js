// 저장(캐시). get/put/delete만 있는 작은 상자라서 나중에 Cloudflare KV로 바꿔 끼울 수 있다.
//   값마다 받은 때를 같이 적는다(넥슨 규칙: 저장한 자료는 30일 안에 다시 받는다).
//   저장 이름에는 식별자도 캐릭터 이름도 그대로 넣지 않는다. 이름은 nameKey로 바꿔서 쓴다.
export function createMemoryStore({ now = Date.now, max = 20000 } = {}) {
  const 칸 = new Map(); // 이름 → {값, 받은때, 끝}
  // 기한이 지난 것은 아무도 다시 찾지 않아도 지운다. 부름이 있을 때 한 시간에 한 번 — 29일 + 한 시간이라 30일을 넘지 않는다
  let 치운때 = now();
  const 치우기 = () => {
    const t = now();
    if (t - 치운때 < 3600000) return;
    치운때 = t;
    for (const [k, e] of 칸) if (t >= e.끝) 칸.delete(k);
  };
  return {
    async get(k) {
      치우기();
      const e = 칸.get(k);
      if (!e) return null;
      if (now() >= e.끝) { 칸.delete(k); return null; }
      return { 값: e.값, 받은때: e.받은때 };
    },
    async put(k, 값, 초) {
      치우기();
      const t = now();
      칸.delete(k);
      칸.set(k, { 값, 받은때: t, 끝: t + 초 * 1000 });
      while (칸.size > max) 칸.delete(칸.keys().next().value); // 가장 먼저 넣은 것부터 버린다
    },
    async delete(k) { 칸.delete(k); },
    size: () => 칸.size,
    keys: () => [...칸.keys()],
  };
}

// 캐릭터 이름 → 저장 이름에 쓸 글(SHA-256). 숨기려는 것이 아니라, 저장 이름과 기록에 이름이 그대로 남지 않게 하려는 것이다.
export async function nameKey(name) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name.normalize('NFC')));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
}
