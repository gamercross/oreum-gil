// 챌린저스 월드 랭킹 통계: 레벨 랭킹 위쪽 히어로가 몇 주차에 몇 레벨이었고 지금 무엇을 꼈나.
//   랭킹에는 티어가 없다. 그래서 「그랜드마스터 · 챌린저 달성자」가 아니라 「랭킹 위쪽」이다.
//   남의 캐릭터 이름과 식별자는 이 파일 안에서만 잠깐 쓰고 버린다: 저장 · 기록 · 답에는 수만 남긴다.
//   부름 수: 하루 한 번 랭킹 4번(월드 넷) + 표본 20명 × 2번 = 44번. 지난 주가 비어 있으면 주마다 4번 더. 하루 상한 안에서만.
//   상한의 「하루」는 랭킹 날짜와 같이 아침 8시 30분에 바뀐다. 새벽에 전날 랭킹을 모은 것이 오늘 몫을 먹지 않게.
//   덜 받은 날 다시 모을 때는 그날 이미 받은 주 · 장비는 다시 부르지 않는다.
import { 표 } from '../lib/table.js';
import { 날수, 날글, 일차 } from '../lib/climb.js';
import { 레벨묶음, 장비묶음, 최소사람 } from '../lib/stats.js';
import { nameKey } from './cache.js';
import { NexonError } from './nexon.js';
import { LimitError } from './limit.js';
import { kstDate } from './time.js';

export const 월드들 = ['챌린저스', '챌린저스2', '챌린저스3', '챌린저스4'];
export const 직업 = '전사-히어로'; // 계획 · 낄 템 · 루트가 모두 히어로 기준이다
export const 표본 = 20;
export const 하루상한 = 100; // 덜 받은 뒤 처음부터 한 번 더 모을 수 있게(44번 × 2 + 다시 부르는 몫)
const 보관 = 29 * 86400; // 넥슨 자료를 30일 넘게 두지 않는다
const 첫다시틈 = 10 * 60 * 1000; // 그날 처음 덜 받았으면 10분 뒤에 한 번 더
const 다시틈 = 3600 * 1000; // 그래도 덜 받으면 한 시간 뒤에 다시
const 빈날틈 = 3 * 다시틈; // 랭킹이 비어 있는 날은 더 드물게 묻는다(한 번에 4번씩 하루 상한이 준다)
const 랭킹나오는때 = 8.5 * 3600 * 1000; // 오늘 랭킹은 아침 8시 30분부터. 그 전에는 어제 것
const 멈출오류 = new Set(['하루몫', '붐빔', '점검', '설정']);
const 멈춤 = (e) => (e instanceof NexonError || e instanceof LimitError) && 멈출오류.has(e.kind);

// 하루 상한. 센 수를 함에 두어 서버가 다시 켜져도 이어 센다
export function 통계몫({ 함, 상한, now }) {
  let 읽음 = null, 쓴 = 0, 날 = null;
  return {
    async take() {
      const 오늘 = kstDate(now() - 랭킹나오는때);
      읽음 ??= 함.get('stats/calls').then((e) => { if (e) ({ 날, 쓴 } = e.값); });
      await 읽음;
      if (날 !== 오늘) { 날 = 오늘; 쓴 = 0; }
      if (쓴 >= 상한) throw new LimitError('하루몫');
      쓴++;
      await 함.put('stats/calls', { 날, 쓴 }, 2 * 86400);
    },
  };
}

// nexon = 통계몫을 거치는 부름. 뺀 = 「내 캐릭터 빼 주세요」의 이름인지 보는 함수
export async function 랭킹통계({ nexon, 함, now, 뺀, 뺀표지 = '', log }) {
  // 그날 랭킹은 그날 새벽까지의 모습이다. 그래서 시즌 첫날 랭킹(열리기 전)은 비어 있고, 둘째 날 것부터 본다
  const 기준 = 날글(Math.min(날수(kstDate(now() - 랭킹나오는때)), 날수(표.시즌.끝)));
  if (기준 <= 표.시즌.시작) return { 없음: true, 말: `시즌 첫 랭킹은 ${날글(날수(표.시즌.시작) + 1)}부터 볼 수 있어요. 아침 8시 30분쯤 나와요.` };
  const 표지 = await nameKey(뺀표지);
  const 있던 = (await 함.get('stats/day'))?.값, 같은 = 있던 && 있던.날 === 기준 && 있던.표지 === 표지;
  if (같은 && (있던.다됨 || now() - 있던.때 < (있던.틈 ?? 다시틈))) return 있던.답;

  let 막힘 = false, 준비중 = false;
  const 부름 = async (f) => {
    if (막힘) return null;
    try { return await f(); } catch (e) {
      if (!(e instanceof NexonError || e instanceof LimitError)) throw e;
      if (멈춤(e)) 막힘 = true;
      if (e.kind === '준비중') 준비중 = true;
      return null;
    }
  };
  // 그날의 월드 넷 랭킹을 합쳐 위에서 표본 명. 하나라도 못 받으면 null
  const 위쪽 = async (date) => {
    const 목록 = await Promise.all(월드들.map((w) => 부름(() => nexon.랭킹(date, w, 직업))));
    if (목록.some((a) => !a)) return null;
    return 목록.flat().filter((x) => !뺀(x.이름)).sort((a, b) => b.레벨 - a.레벨 || b.경험치 - a.경험치).slice(0, 표본);
  };

  const 전 = 같은 ? 있던 : null; // 같은 날 덜 받은 답
  const 전주 = new Map((전?.답.주 ?? []).map((z) => [z.날, z]));
  let 지금 = null;
  if (!전?.장비됨 || !전주.has(기준)) {
    지금 = await 위쪽(기준);
    if (!지금 || 지금.length < 최소사람) {
      // 못 받았거나 아직 비었으면 낡은 것을 보여 주고, 얼마 동안은 다시 묻지 않는다. 「아직 없음」과 「오류」는 말이 다르다
      const 아직 = !!지금 || 준비중;
      const 말 = 아직 ? '아직 랭킹이 나오지 않았어요. 몇 시간 뒤에 다시 봐 주세요.' : '랭킹을 받다가 문제가 생겼어요. 한 시간 뒤에 다시 봐 주세요.';
      const 답 = 있던 && 있던.표지 === 표지 && 있던.답.주?.length ? 있던.답 : { 없음: true, 말 };
      await 함.put('stats/day', { 날: 기준, 표지, 다됨: false, 장비됨: !!전?.장비됨, 때: now(), 틈: 지금 ? 빈날틈 : 다시틈, 답 }, 보관);
      return 답;
    }
  }

  // 지금 낀 장비: 표본마다 식별자 → 장비. 못 받는 사람은 건너뛴다
  // 첫 랭킹을 못 받은 날의 칸에는 어제 답이 담겨 있다. 그 장비는 오늘 것으로 내지 않는다
  let 장비 = 전?.답.기준일 === 기준 ? 전.답.장비 : null, 장비됨 = !!전?.장비됨;
  if (!장비됨) {
    const 장비들 = [];
    let 자리 = 0;
    const 일꾼 = async () => {
      while (!막힘 && 자리 < 지금.length) {
        const { 이름 } = 지금[자리++];
        const 낀 = await 부름(async () => nexon.장비(await nexon.id(이름)));
        if (낀?.length) 장비들.push(낀);
      }
    };
    await Promise.all(Array.from({ length: 4 }, 일꾼));
    const 새 = 장비묶음(장비들);
    if (새 && !(막힘 && 전?.답.기준일 === 기준 && 장비?.사람 > 새.사람)) 장비 = 새; // 같은 랭킹 날짜에 또 막혀 더 적게 받았으면 먼저 것을 둔다
    장비됨 = !막힘;
  }

  // 주마다 끝 날의 랭킹. 끝난 주는 한 번 받으면 함에 둔다
  const 주 = [], 이번주 = Math.ceil(일차(기준, 표.시즌.시작) / 7);
  let 빠짐 = 0;
  for (let w = 이번주; w >= 1; w--) {
    const 끝날 = 날글(날수(표.시즌.시작) + 7 * w - 1), date = 끝날 < 기준 ? 끝날 : 기준, 키 = `stats/week/${date}`;
    if (전주.has(date)) { 주.unshift(전주.get(date)); continue; }
    let 줄 = (await 함.get(키))?.값;
    if (!줄 || 줄.표지 !== 표지) {
      const a = date === 기준 ? 지금 : await 위쪽(date);
      if (!a) { 빠짐++; continue; }
      줄 = { 표지, 묶음: 레벨묶음(a.map((x) => x.레벨)) };
      if (date === 끝날) await 함.put(키, 줄, 보관);
    }
    if (줄.묶음) 주.unshift({ 주: w, 날: date, ...줄.묶음 });
  }

  const 다됨 = !막힘 && !빠짐;
  const 답 = { 기준일: 기준, 직업: '히어로', 표본, 주, 장비, 덜: !다됨, 출처: 'Data based on NEXON Open API' };
  const 또덜 = 전?.답.덜 && 전.답.기준일 === 기준;
  await 함.put('stats/day', { 날: 기준, 표지, 다됨, 장비됨, 때: now(), 틈: 또덜 ? 다시틈 : 첫다시틈, 답 }, 보관);
  if (!다됨) log('랭킹 통계: 다 받지 못했다');
  return 답;
}
