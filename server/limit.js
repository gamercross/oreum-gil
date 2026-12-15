// 한도 둘.
//   줄(createGate): 넥슨으로 나가는 부름을 줄 세운다. 어느 1초에도 perSec건을 넘지 않고, 하루 perDay건을 넘지 않는다.
//   손님(createClientLimit): 한 사람이 1분에 perMin번 넘게 누르면 막는다.
// 둘 다 이 프로그램의 기억에만 센다. 프로그램이 여러 벌 돌면(Workers) 벌마다 따로 세므로, 올리기 전에 한곳에서 세게 바꿔야 한다.
import { kstDate } from './time.js';

export class LimitError extends Error {
  constructor(kind) { super(kind); this.kind = kind; }
}

export function createGate({ perSec, perDay, now, sleep }) {
  const 나간때 = []; // 지난 1초 안에 내보낸 때
  let 날 = null, 쓴 = 0, 꼬리 = Promise.resolve();
  const 날넘김 = () => { const d = kstDate(now()); if (d !== 날) { 날 = d; 쓴 = 0; } };
  return {
    used() { 날넘김(); return 쓴; },
    left() { 날넘김(); return Math.max(0, perDay - 쓴); },
    // 차례가 오면 끝난다. 하루 몫이 없으면 기다리지 않고 바로 '하루몫'으로 멈춘다.
    async take() {
      날넘김();
      if (쓴 >= perDay) throw new LimitError('하루몫');
      쓴++; // 줄에 설 때 몫을 먼저 잡는다(넘치게 세는 쪽이 안전)
      const 차례 = 꼬리.then(async () => {
        for (;;) {
          const t = now();
          while (나간때.length && t - 나간때[0] >= 1000) 나간때.shift();
          if (나간때.length < perSec) { 나간때.push(t); return; }
          await sleep(1000 - (t - 나간때[0]));
        }
      });
      꼬리 = 차례;
      return 차례;
    },
  };
}

export function createClientLimit({ perMin, now, max = 10000 }) {
  let 분 = null;
  const 센 = new Map(); // 손님 → 이 1분에 누른 수
  return {
    size: () => 센.size,
    // 0이면 받는다. 아니면 몇 초 뒤에 다시 되는지
    hit(손님) {
      const t = now(), m = Math.floor(t / 60000);
      if (m !== 분) { 분 = m; 센.clear(); }
      if (!센.has(손님) && 센.size >= max) 센.clear(); // 표가 끝없이 커지지 않게
      const n = (센.get(손님) || 0) + 1;
      센.set(손님, n);
      return n <= perMin ? 0 : Math.max(1, Math.ceil(((m + 1) * 60000 - t) / 1000));
    },
  };
}

// 손님 하루 몫: 한 손님 때문에 넥슨을 부른 수를 하루 perDay건까지만. 한 사람이 모두의 하루 몫을 태우지 못하게 한다.
export function createClientBudget({ perDay, now, max = 10000 }) {
  let 날 = null;
  const 쓴 = new Map();
  return {
    take(손님) {
      const d = kstDate(now());
      if (d !== 날) { 날 = d; 쓴.clear(); }
      if (!쓴.has(손님) && 쓴.size >= max) 쓴.clear();
      const n = 쓴.get(손님) || 0;
      if (n >= perDay) throw new LimitError('하루몫');
      쓴.set(손님, n + 1);
    },
  };
}
