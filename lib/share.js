// 같이 오르기. 같이 볼 이름들은 주소의 # 뒤에 둔다.
//   # 뒤는 브라우저가 서버로 보내지 않는다 → 화면 주소를 주고받아도 서버 기록에 이름 묶음이 남지 않는다.
export const 최대인원 = 6;
// 시험용 데이터: 주소에 ?demo=1이 있으면 넥슨 대신 지어낸 캐릭터 한 명으로 본다(server/demo.js).
//   게임의 캐릭터 이름은 한글 6자까지라서, 8자인 이 이름은 실제 캐릭터와 겹칠 수 없다.
export const 시험이름 = '오름길시험캐릭터';
export function 시험인가(search) { return new URLSearchParams(search).get('demo') === '1'; }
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
// 칸에 적은 이름: 전각 쉼표는 보통 쉼표로 보고, 끝에 붙은 쉼표와 빈칸은 뗀다
const 적은이름 = (s) => 다듬기(s).replaceAll('，', ',').replace(/[\s,]+$/, '');
// 까닭: null(더함) | '꼴' | '있음' | '꽉참'
export function 이름_더하기(이름들, 이름) {
  const s = 적은이름(이름);
  if (!이름꼴.test(s)) return { 이름들, 까닭: '꼴' };
  if (이름들.includes(s)) return { 이름들, 까닭: '있음' };
  if (이름들.length >= 최대인원) return { 이름들, 까닭: '꽉참' };
  return { 이름들: [...이름들, s], 까닭: null };
}
// 이름 꼴이 아닐 때 화면에 적을 말. 띄어 적은 것이 저마다 이름 꼴이면 한 사람인지 여럿인지 가른다.
//   게임의 이름은 한글 6자(영문 · 숫자 12자)까지라, 쉼표가 있거나 붙여서 그보다 길면 여럿이다. 못 가르면 둘 다 말한다
export function 이름말(글 = '') {
  const s = 적은이름(글), 칸들 = s.split(/[\s,]+/).filter(Boolean);
  if (칸들.length < 2 || !칸들.every((k) => 이름꼴.test(k))) return '이름은 한글 · 영문 · 숫자로 12자까지예요.';
  const 길이 = [...칸들.join('')].reduce((n, c) => n + (c > '~' ? 2 : 1), 0);
  return s.includes(',') || 길이 > 12 ? '한 번에 한 사람씩 적어 주세요.' : '이름에 빈칸이 있어요. 한 사람이면 붙여 적고, 둘이면 한 사람씩 적어 주세요.';
}
export function 이름_빼기(이름들, 이름) { return 이름들.filter((n) => n !== 이름); }

// ── 캐릭터 페이지의 주소: /c/<이름>. 같이 볼 이름들은 그 뒤 # 에 둔다 ──
export function 캐릭터주소(이름, 시험 = false, 같이 = []) { return '/c/' + encodeURIComponent(다듬기(이름)) + (시험 ? '?demo=1' : '') + 이름들_쓰기(같이); }
// /c/<이름> 의 이름. 캐릭터 주소가 아니거나 이름 꼴이 아니면 null
export function 주소이름(pathname) {
  const m = String(pathname).match(/^\/c\/([^/]+)\/?$/);
  if (!m) return null;
  let s;
  try { s = 다듬기(decodeURIComponent(m[1])); } catch { return null; }
  return 이름꼴.test(s) ? s : null;
}
