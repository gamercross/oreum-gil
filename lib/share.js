// 같이 오르기. 같이 볼 이름들은 주소의 # 뒤에 둔다.
//   # 뒤는 브라우저가 서버로 보내지 않는다 → 화면 주소를 주고받아도 서버 기록에 이름 묶음이 남지 않는다.
export const 최대인원 = 6;
const 이름꼴 = /^[가-힣A-Za-z0-9]{1,12}$/; // 서버(server/worker.js)와 같은 꼴
const 다듬기 = (s) => String(s).normalize('NFC').trim();

export function 이름들_읽기(hash) {
  const out = [];
  for (const 칸 of String(hash || '').replace(/^#/, '').split(',')) {
    let s;
    try { s = 다듬기(decodeURIComponent(칸)); } catch { continue; }
    if (이름꼴.test(s) && !out.includes(s) && out.length < 최대인원) out.push(s);
  }
  return out;
}
export function 이름들_쓰기(이름들) { return 이름들.length ? '#' + 이름들.map(encodeURIComponent).join(',') : ''; }
// 까닭: null(더함) | '꼴' | '있음' | '꽉참'
export function 이름_더하기(이름들, 이름) {
  const s = 다듬기(이름);
  if (!이름꼴.test(s)) return { 이름들, 까닭: '꼴' };
  if (이름들.includes(s)) return { 이름들, 까닭: '있음' };
  if (이름들.length >= 최대인원) return { 이름들, 까닭: '꽉참' };
  return { 이름들: [...이름들, s], 까닭: null };
}
export function 이름_빼기(이름들, 이름) { return 이름들.filter((n) => n !== 이름); }
