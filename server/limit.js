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

// 손님 1분 몫. 달력의 분으로 끊어 세지 않고 「지난 60초」를 본다.
//   달력의 분으로 세면 59초에 스무 번, 00초에 또 스무 번을 받게 된다(경계에서 두 배).
const 일분 = 60000;
export function createClientLimit({ perMin, now, max = 10000 }) {
  const 받은때 = new Map(); // 손님 → 지난 60초 안에 받아 준 때들(오래된 것부터). 막은 것은 적지 않는다
  const 자리내기 = (t) => { // 표가 끝없이 커지지 않게. 다 지난 손님을 먼저 지우고, 그래도 차 있으면 가장 먼저 온 손님부터
    for (const [k, a] of 받은때) if (!a.length || t - a[a.length - 1] >= 일분) 받은때.delete(k);
    while (받은때.size >= max) 받은때.delete(받은때.keys().next().value);
  };
  return {
    size: () => 받은때.size,
    // 0이면 받는다. 아니면 몇 초 뒤에 다시 되는지
    hit(손님) {
      const t = now();
      let a = 받은때.get(손님);
      if (!a) {
        if (받은때.size >= max) 자리내기(t);
        a = [];
        받은때.set(손님, a);
      }
      while (a.length && t - a[0] >= 일분) a.shift();
      if (a.length >= perMin) return Math.max(1, Math.ceil((a[0] + 일분 - t) / 1000));
      a.push(t);
      return 0;
    },
  };
}

// 손님 하루 몫: 한 손님 때문에 넥슨을 부른 수를 하루 perDay건까지만. 한 사람이 모두의 하루 몫을 태우지 못하게 한다.
//   하루는 한국 날짜로 끊는다(모두의 하루 몫과 같은 때에 다시 찬다).
export function createClientBudget({ perDay, now, max = 10000 }) {
  let 날 = null;
  const 쓴 = new Map();
  return {
    size: () => 쓴.size,
    take(손님) {
      const d = kstDate(now());
      if (d !== 날) { 날 = d; 쓴.clear(); }
      if (!쓴.has(손님)) while (쓴.size >= max) 쓴.delete(쓴.keys().next().value); // 표가 차면 가장 먼저 온 손님부터 자리를 내준다(모두를 지우지 않는다)
      const n = 쓴.get(손님) || 0;
      if (n >= perDay) throw new LimitError('하루몫');
      쓴.set(손님, n + 1);
    },
  };
}
