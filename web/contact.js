// 비공개 연락 길: 설정(web/config.js의 CONTACT_EMAIL)이 메일 주소 꼴일 때만 data-mail 줄을 보이고 mailto 링크를 채운다.
//   비어 있으면 아무것도 하지 않는다. 줄은 HTML에서 hidden이라 GitHub 이슈 길만 보인다.
export function 메일보이기(root, 주소) {
  const 값 = String(주소 ?? '').trim();
  if (!/^[^\s@<>"?&#]+@[^\s@<>"?&#]+\.[^\s@<>"?&#]+$/.test(값)) return;
  for (const 줄 of root.querySelectorAll('[data-mail]')) {
    const a = 줄.querySelector('a'); // 링크가 없는 줄(받는 것 설명)은 보이기만 한다
    if (a) { a.href = 'mailto:' + 값; a.textContent = 값; }
    줄.hidden = false;
  }
}
