// 낱말 옆 「?」. 그려 놓은 칸의 글에서 낱말(lib/words.js)을 찾아 그 옆에 붙이고, 누르면 그 자리에서 한 줄 풀이가 나온다.
//   한 펼침 칸(details)마다 낱말 하나에 한 번만. 누를 수 있는 것(summary · label · a) 안에는 넣지 않고 그 뒤(summary는 펼친 안)에 붙인다.
//   칸 속을 새로 그린 다음에 부른다. 이미 훑은 마디는 다시 건드리지 않는다.
import { 낱말찾기 } from '/lib/words.js';
import { h, 링크, 두는곳 } from '/view.js';

const 펼친 = new Set();
const 지난 = new WeakSet(); // 이미 훑은 마디. 다시 그려도 그대로 남는 칸(강화 기록)에 「?」가 겹치지 않게
const 건너뜀 = new Set(['H1', 'SVG', 'BUTTON', 'SELECT', 'OPTION', 'INPUT', 'SCRIPT']);
const 뒤로 = new Set(['LABEL', 'A']);
const 글자 = (n) => n.nodeType === 3;
const 이름 = (e) => String(e.tagName || '').toUpperCase();
const 붙인것 = (e) => /(^| )(q|뜻|words)( |$)/.test(e.getAttribute?.('class') || '');

function 물음(w, 키) {
  const 열림 = 펼친.has(키);
  const 속 = h('span', { class: '뜻' }, `${w.뜻} · 근거 `, w.근거?.주소 ? 링크(w.근거) : w.근거 ? w.근거.말 : '없음');
  const 단 = h('button', { type: 'button', class: 'q', text: '?', 'aria-expanded': String(열림), 'aria-label': `${w.말} 뜻`, 'data-f': 'q ' + 키 });
  속.hidden = !열림;
  단.addEventListener('click', () => {
    속.hidden = !속.hidden;
    if (속.hidden) 펼친.delete(키); else 펼친.add(키);
    단.setAttribute('aria-expanded', String(!속.hidden));
  });
  return [단, 속];
}
// 「낱말 ?」을 나란히 적는 줄. 글 옆에 못 붙이는 곳(접힌 줄의 머리, 누르는 글)에 쓴다
const 낱줄 = (찾음, 키) => h('span', { class: 'words' }, ...찾음.flatMap(({ w }) => [h('span', { text: w.말 }), ...물음(w, `${키} ${w.말}`)]));

// 칸 맨 위에 따로 서는 줄
function 머리줄(찾음, 키) {
  const 줄 = 낱줄(찾음, 키);
  줄.setAttribute('class', 'words head');
  return 줄;
}

function 걷기(el, 본, 키) {
  for (const c of [...el.childNodes]) {
    if (글자(c)) {
      const 글 = c.nodeValue, 찾음 = 낱말찾기(글, 본);
      if (!찾음.length) continue;
      let 앞 = 0;
      for (const { w, 시작, 끝 } of 찾음) {
        el.insertBefore(document.createTextNode(글.slice(앞, 끝)), c);
        for (const n of 물음(w, `${키} ${w.말}`)) el.insertBefore(n, c);
        앞 = 끝;
      }
      c.nodeValue = 글.slice(앞);
      continue;
    }
    const tag = 이름(c);
    if (건너뜀.has(tag) || 붙인것(c) || 지난.has(c)) continue;
    지난.add(c);
    if (tag === 'DETAILS') { 펼침칸(c, 키); continue; }
    // 적는 칸(.field · .fields)은 줄이 늘지 않게 낱말을 칸 앞의 한 줄에 모은다
    if (/(^| )fields?( |$)/.test(c.getAttribute?.('class') || '')) {
      const 찾음 = 낱말찾기(c.textContent, 본);
      if (찾음.length) el.insertBefore(머리줄(찾음, 키), c);
      continue;
    }
    if (뒤로.has(tag)) {
      const 찾음 = 낱말찾기(c.textContent, 본);
      if (찾음.length) el.insertBefore(낱줄(찾음, 키), c.nextSibling);
      continue;
    }
    걷기(c, 본, 키);
  }
}
function 펼침칸(d, 키) {
  const 아이 = [...d.childNodes].filter((c) => !글자(c));
  const 머리 = 아이.find((c) => 이름(c) === 'SUMMARY'), 속 = 아이.filter((c) => c !== 머리);
  if (!속.length) return;
  const 본 = new Set(), 곳 = `${키} ${머리?.textContent ?? ''}`, 찾음 = 낱말찾기(머리?.textContent ?? '', 본);
  for (const c of 속) 걷기(c, 본, 곳);
  if (찾음.length) 속[0].insertBefore(머리줄(찾음, 곳), 속[0].firstChild);
}

// 뿌리 = 새로 그린 칸. 키 = 그 칸의 이름(펼쳐 둔 풀이를 다시 그려도 기억). 머리 = 칸 밖 제목의 글(그 낱말은 칸 맨 위 줄에)
export function 풀이달기(뿌리, 키, 머리 = '') {
  if (!뿌리?.childNodes || 두는곳(뿌리)) return; // 시험의 흉내 화면에는 글 마디가 없다. 새로 그리지 않은 묶음에는 이미 붙어 있다
  const 본 = new Set(), 찾음 = 낱말찾기(머리, 본);
  걷기(뿌리, 본, 키);
  if (찾음.length) 뿌리.insertBefore(머리줄(찾음, 키), 뿌리.firstChild);
}
