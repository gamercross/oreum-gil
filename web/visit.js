// 방문 통계(Cloudflare Web Analytics, 쿠키 없음). 어느 쪽을 몇 번 봤는지만 센다.
//   캐릭터 쪽(/c/이름)에서는 부르지 않는다: character.html은 이 파일을 싣지 않고, 아래 「셀까」가 한 번 더 막는다.
//   「셀까」는 우리 주소라면 지금 길도 앞 주소의 길도 「셀 쪽」 목록에 있을 때만 켠다. 잘못 친 주소(/C/이름 따위)에도 이름이 들 수 있다.
//   비컨은 쪽 주소와 앞 주소에서 ? 와 # 뒤는 지우지만 길(path)은 그대로 보내므로, 길에 이름이 들 수 있으면 아예 켜지 않는다.
//   바깥 스크립트는 같은 주소의 localStorage를 읽을 수 있고 확인값(SRI)을 못 붙인다. 넥슨 키를 기억해 둔 브라우저에서는 켜지 않는다.
//   토큰은 화면에 그대로 드러나는 공개 값이다(비밀 아님).
export const 비컨 = 'https://static.cloudflareinsights.com/beacon.min.js';
export const 통계설정 = { token: 'fc780806357746d0a3e97d162c810652', spa: false };
const 올린곳 = 'oreum-gil.oreum-gil.workers.dev'; // 이 컴퓨터에서 켠 것은 세지 않는다
const 셀쪽 = ['/', '/road', '/calc', '/about', '/privacy', '/terms'];
const 셀길 = (길) => 셀쪽.includes(길.replace(/(index)?\.html$/, ''));

export function 셀까({ hostname, pathname, hash = '' }, referrer = '', 키있음 = false) {
  if (키있음) return false;
  if (hostname !== 올린곳) return false;
  if (!셀길(pathname)) return false;
  if (pathname === '/' && hash) return false; // 옛 주소 /#이름 은 캐릭터 쪽으로 넘어간다
  if (!referrer) return true;
  try {
    const u = new URL(referrer);
    return u.hostname !== 올린곳 || 셀길(u.pathname);
  } catch { return false; }
}

const 키있음 = () => { try { return localStorage.getItem('oreum:key:v1') !== null; } catch { return false; } };

if (typeof document !== 'undefined' && 셀까(location, document.referrer, 키있음())) {
  const s = document.createElement('script');
  s.defer = true;
  s.src = 비컨;
  s.setAttribute('data-cf-beacon', JSON.stringify(통계설정));
  document.body.append(s);
}
