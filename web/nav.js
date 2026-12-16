// 모든 쪽의 머리말: 폰에서 접히는 메뉴, 주소 복사, 시험용 데이터(?demo=1) 표시를 링크에 이어 주기.
import { 시험인가 } from '/lib/share.js';

export const 시험 = 시험인가(location.search);
document.documentElement.classList.add('js');

const 단추 = document.querySelector('.menu-btn'), 메뉴 = document.getElementById('menu');
const 펴기 = (열) => { 단추.setAttribute('aria-expanded', String(열)); 메뉴.classList.toggle('is-open', 열); 단추.textContent = 열 ? '닫기' : '메뉴'; };
단추?.addEventListener('click', () => 펴기(단추.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && 단추?.getAttribute('aria-expanded') === 'true') { 펴기(false); 단추.focus(); } });

if (시험) {
  const 띠 = document.getElementById('demo');
  if (띠) 띠.hidden = false;
  document.title = '[시험용] ' + document.title;
  for (const a of document.querySelectorAll('header a[href^="/"], main a[href^="/"]')) {
    const u = new URL(a.getAttribute('href'), location.origin);
    u.searchParams.set('demo', '1');
    a.setAttribute('href', u.pathname + u.search + u.hash);
  }
}

const 복사 = document.getElementById('copy');
복사?.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); 복사.textContent = '복사했어요'; } catch { 복사.textContent = '주소창에서 복사해 주세요'; }
  setTimeout(() => { 복사.textContent = '주소 복사'; }, 1800);
});
