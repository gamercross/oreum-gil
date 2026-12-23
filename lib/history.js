// 내 강화 기록(넥슨 Open API history)에서 횟수를 세고 메소를 셈한다. DOM도 fetch도 쓰지 않는다.
//   넥슨 기록에는 메소가 없어서 공개된 비용식으로 셈한 추정치다. MVP · PC방 할인은 기록에 없어 빠진다.

export const 출처 = [
  { 말: '스타포스 비용식(커뮤니티 위키)', 주소: 'https://maplestorywiki.net/w/Star_Force_Enhancement' },
  { 말: '잠재 재설정 비용표(커뮤니티 위키)', 주소: 'https://maplestorywiki.net/w/Potential' },
];

// KMS 0★~9★는 /36, 10★부터는 (별+1)^2.7을 아래 수로 나눈다. 22★ 위는 200
const 나눔 = { 10: 571, 11: 314, 12: 214, 13: 157, 14: 107, 15: 200, 16: 200, 17: 150, 18: 70, 19: 45, 20: 200, 21: 125 };
export function 스타포스값(레벨, 별, 슈페리얼 = false) {
  const v = 슈페리얼 ? 레벨 ** 3.56 : 별 < 10 ? (레벨 ** 3 * (별 + 1)) / 36 : (레벨 ** 3 * (별 + 1) ** 2.7) / (나눔[별] ?? 200);
  return Math.round((1000 + v) / 100) * 100;
}

// [이 레벨부터, 잠재 [레어 · 에픽 · 유니크 · 레전드리], 에디셔널 [같은 차례]]
const 재설정표 = [
  [0, [4000000, 16000000, 34000000, 40000000], [9750000, 27300000, 66300000, 78000000]],
  [160, [4250000, 17000000, 36125000, 42500000], [10375000, 29050000, 70550000, 83000000]],
  [200, [4500000, 18000000, 38250000, 45000000], [11000000, 30800000, 74800000, 88000000]],
  [250, [5000000, 20000000, 42500000, 50000000], [12250000, 34300000, 83300000, 98000000]],
];
const 등급 = ['레어', '에픽', '유니크', '레전드리'];
export function 재설정값(레벨, 등급말, 에디) {
  const i = 등급.indexOf(등급말);
  if (i < 0 || !(레벨 > 0)) return null;
  return 재설정표.findLast(([부터]) => 레벨 >= 부터)[에디 ? 2 : 1][i];
}

const 글 = (v) => (typeof v === 'string' ? v.trim() : '');
// 진짜 응답의 꺼짐 글: 「파괴 방지 미적용」 「슈페리얼 장비 미해당」 「찬스타임 미적용」 · 주문서는 빈 글
const 안씀 = (v) => !글(v) || /미적용|미해당|미사용|사용 안|아님|없음|^(false|0|-)$/i.test(글(v));
const 슈페리얼인가 = (v) => !안씀(v) && /슈페리얼|^(true|1|적용)$/i.test(글(v)); // 「슈페리얼 장비 미해당」은 아니다

function 할인율(행, 별) {
  let 가장 = 0;
  for (const e of 행.starforce_event_list || []) {
    const 범위 = 글(e.starforce_event_range);
    if (/^[\d,\s]+$/.test(범위) && !범위.split(',').map(Number).includes(별)) continue;
    const r = Number(e.cost_discount_rate);
    if (r > 가장 && r <= 100) 가장 = r;
  }
  return 가장 / 100;
}

// 한 번 누른 값. 파괴 방지는 15~17★에서 할인 없는 원래 값의 200%가 더 붙는다
export function 스타포스한번(행, 레벨) {
  const 별 = Number(행.before_starforce_count), 슈 = 슈페리얼인가(행.superior_item_flag);
  if (!(레벨 > 0) || !Number.isInteger(별) || 별 < 0) return null;
  const 원 = 스타포스값(레벨, 별, 슈);
  if (슈) return 원;
  const 방지 = 별 >= 15 && 별 <= 17 && !안씀(행.destroy_defence) ? 원 * 2 : 0;
  return Math.round(원 * (1 - 할인율(행, 별))) + 방지;
}

// 누르기 전 등급. 첫 줄 옵션 등급이 장비 등급이다. 없으면 적힌 등급에서 오른 만큼 내린다
function 누르기전(행, 에디) {
  const 첫 = (에디 ? 행.before_additional_potential_option : 행.before_potential_option)?.[0]?.grade;
  if (등급.includes(첫)) return 첫;
  const 뒤 = 등급.indexOf(에디 ? 행.additional_potential_option_grade : 행.potential_option_grade);
  return 등급[뒤 - (글(행.item_upgrade_result).startsWith('성공') && 뒤 > 0 ? 1 : 0)];
}

// 장비 이름 → 레벨. 잠재 · 큐브 기록에는 장비 레벨이 있다
export function 레벨모음(행들, 것 = new Map()) {
  for (const r of 행들) if (r.target_item && Number(r.item_level) > 0) 것.set(r.target_item, Number(r.item_level));
  return 것;
}
// 캐릭터 장착 장비 응답에서 이름 → 레벨(프리셋까지)
export function 장비레벨(답, 것 = new Map()) {
  for (const k of ['item_equipment', 'item_equipment_preset_1', 'item_equipment_preset_2', 'item_equipment_preset_3']) {
    for (const t of 답?.[k] || []) {
      const lv = Number(t?.item_base_option?.base_equipment_level);
      if (t?.item_name && lv > 0 && !것.has(t.item_name)) 것.set(t.item_name, lv);
    }
  }
  return 것;
}

const 빈칸 = () => ({ 번: 0, 메소: 0, 못센: 0 });
export function 세기({ 스타포스 = [], 잠재 = [], 큐브 = [] }, 레벨들, 이름) {
  const 셈 = { 스타포스: { ...빈칸(), 성공: 0, 파괴: 0, 주문서: 0 }, 잠재: 빈칸(), 에디: 빈칸(), 큐브: { 번: 0, 종류: {} }, 이캐릭터: { 번: 0, 메소: 0 }, 메소: 0 };
  const 더하기 = (칸, 행, 값) => {
    칸.번 += 1;
    if (값 === null) 칸.못센 += 1; else { 칸.메소 += 값; 셈.메소 += 값; }
    if (행.character_name === 이름) { 셈.이캐릭터.번 += 1; 셈.이캐릭터.메소 += 값 ?? 0; }
  };
  for (const r of 스타포스) {
    const 결과 = 글(r.item_upgrade_result), 주문서 = !안씀(r.upgrade_item);
    if (결과.startsWith('성공')) 셈.스타포스.성공 += 1;
    if (결과.startsWith('파괴')) 셈.스타포스.파괴 += 1;
    if (주문서) 셈.스타포스.주문서 += 1;
    더하기(셈.스타포스, r, 주문서 ? 0 : 스타포스한번(r, 레벨들.get(r.target_item)));
  }
  for (const r of 잠재) {
    const 에디 = 글(r.potential_type).startsWith('에디셔널');
    더하기(에디 ? 셈.에디 : 셈.잠재, r, 재설정값(Number(r.item_level), 누르기전(r, 에디), 에디));
  }
  for (const r of 큐브) {
    const 종류 = 글(r.cube_type) || '기타';
    셈.큐브.번 += 1;
    셈.큐브.종류[종류] = (셈.큐브.종류[종류] || 0) + 1;
    if (r.character_name === 이름) 셈.이캐릭터.번 += 1;
  }
  return 셈;
}

// 만으로 반올림해 1만 만이 되는 것(99,995,000부터)도 억으로 적는다
export const 메소말 = (n) => (n >= 99995000 ? `${(n / 1e8).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}억` : `${Math.round(n / 1e4).toLocaleString('ko-KR')}만`);
