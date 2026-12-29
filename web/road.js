// 시즌 길 쪽: 목표별 1주차 · 13주 · 낄 템 · 사람마다 과정 · 서로 다른 곳. 캐릭터 없이 읽는 쪽이다.
import * as 셈 from '/lib/next.js';
import { 시험 } from '/nav.js';
import { $, 그대로, 저장 } from '/view.js';
import * as 묶음 from '/sections.js';
import { 풀이달기 } from '/words.js';
import { 루트받기, 통계받기 } from '/climb-data.js';

const 이제 = () => (시험 ? Date.parse('2026-12-21T12:00:00+09:00') : Date.now());
let 통계; // 받기 전 undefined, 못 받으면 null
let 루트들 = [];
const 채움 = (e, 것) => e.replaceChildren(...것.flat().filter(Boolean));
// 때 = 진짜 지금(「오늘」을 붙이는 데만), s.지금 = 시즌 전이면 시즌 첫날(주차를 고르는 데)
function 맥락() {
  const 때 = 이제(), 지금 = 셈.한국때(new Date(때).toISOString());
  return { 이름: '', s: { ...셈.상태(null), 지금: 지금 < 셈.시즌첫때 ? 셈.시즌첫때 : 지금 }, 때, 목표id: 저장.목표(), 읽기만: true, 다시, 통계 };
}
function 다시() {
  그대로(() => {
    묶음.목표단추($('#goals'), 다시);
    const ctx = 맥락();
    채움($('#rank'), 묶음.랭킹칸({ 통계, 루트들 }));
    채움($('#sec-week .body'), 묶음.일주일(ctx));
    채움($('#sec-time .body'), 묶음.시간줄(ctx));
    채움($('#sec-gear .body'), 묶음.템(ctx));
    채움($('#sec-genesis .body'), 묶음.해방칸({ ...ctx, 루트들 }));
    $('#sec-genesis .sum').textContent = 묶음.해방칸.한줄(루트들);
    채움($('#people'), 묶음.길들());
    채움($('#differ'), 묶음.서로다름());
    풀이달기($('#rank'), 'rank');
    풀이달기($('#people'), 'people');
    풀이달기($('#differ'), 'differ');
    for (const d of document.querySelectorAll('.wide > .sec')) 풀이달기(d.querySelector('.body'), d.id, d.querySelector('summary').textContent);
  });
}
다시();
// 열어 둔 채 0시가 지나면 「오늘」을 옮긴다. 칸에 쓰던 중이면 적는 칸이 없는 두 곳만 먼저 그리고, 나머지는 칸을 나간 뒤에 그린다
let 본날 = 셈.날열쇠(이제()), 밀림 = false;
const 쓰는중 = () => !!document.activeElement?.matches?.('input:not([type="checkbox"]), select');
function 날바뀜() {
  const 날 = 셈.날열쇠(이제());
  if (날 === 본날 && !(밀림 && !쓰는중())) return;
  본날 = 날;
  밀림 = 쓰는중();
  if (!밀림) { 다시(); return; }
  const ctx = 맥락();
  채움($('#sec-week .body'), 묶음.일주일(ctx));
  채움($('#sec-time .body'), 묶음.시간줄(ctx));
  for (const id of ['sec-week', 'sec-time']) { const d = $('#' + id); 풀이달기($(`#${id} .body`), id, d.querySelector('summary')?.textContent ?? ''); }
}
document.addEventListener('visibilitychange', 날바뀜);
setInterval(날바뀜, 60000);
루트들 = await 루트받기();
채움($('#compare'), 묶음.비교표(루트들));
채움($('#same'), 묶음.겹침칸(루트들));
채움($('#cards'), 묶음.루트카드들({ 루트들, 루트: null, 읽기만: true }));
풀이달기($('#compare'), 'compare');
풀이달기($('#same'), 'same');
풀이달기($('#cards'), 'cards');
통계받기().then((t) => { 통계 = t; 다시(); });
다시();
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
