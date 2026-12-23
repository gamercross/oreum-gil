// 화면 모듈이 쓰는 만큼만 흉내 낸 DOM. 바깥 패키지 없이 화면 파일을 그대로 불러 본다.
import { registerHooks } from 'node:module';

export class 칸 {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.on = {}; this.글 = ''; this.value = ''; this.hidden = false; this.style = {}; this.반 = new Set(); const 반 = this.반; this.classList = { add: (c) => 반.add(c), toggle: (c, 켬) => (켬 ? 반.add(c) : 반.delete(c)) }; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'value') this.value = String(v); if (k === 'checked') this.checked = true; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  get dataset() { return Object.fromEntries(Object.entries(this.attrs).filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5), v])); }
  set textContent(v) { this.글 = String(v); this.kids = []; }
  get textContent() { return this.글 + this.kids.map((c) => (typeof c === 'string' ? c : c.textContent)).join(' '); }
  append(...a) { this.kids.push(...a.map((c) => (c instanceof 칸 ? c : String(c)))); }
  replaceChildren(...a) { this.kids = []; this.글 = ''; this.append(...a); }
  addEventListener(이름, f) { this.on[이름] = f; }
  focus() {}
  contains(e) { return this.모두((x) => x === e).length > 0; }
  matches() { return (this.tag === 'input' && this.attrs.type !== 'checkbox') || this.tag === 'select'; } // 화면이 묻는 말은 「쓰는 칸인가」 하나뿐이다
  모두(고름) { return [this, ...this.kids.filter((c) => c instanceof 칸).flatMap((c) => c.모두(() => true))].filter(고름); }
  querySelectorAll(q) { return q === 'input' ? this.모두((e) => e.tag === 'input') : []; }
  querySelector() { return null; }
}
export const 화면 = (것) => { const e = new 칸('div'); e.append(...것.flat().filter(Boolean)); return e; };
export const 찾기 = (뿌리, k, v) => 뿌리.모두((e) => e.attrs[k] === v)[0];

// 화면이 쓰는 「/lib/…」 「/view.js」 주소를 저장소 파일로 잇고, 브라우저 자리를 채운다. 곳(고르는 말) = HTML에 있는 칸
export function 켜기({ pathname = '/', search = '' } = {}) {
  registerHooks({
    resolve(말, 부른곳, 다음) {
      if (!말.startsWith('/') || !부른곳.parentURL || !/\/(web|lib)\//.test(부른곳.parentURL)) return 다음(말, 부른곳);
      return 다음(new URL(말.startsWith('/lib/') ? '../..' + 말 : '../../web' + 말, import.meta.url).href, 부른곳);
    },
  });
  const 자리 = new Map(), 창고 = new Map(), 문서일 = {};
  const 곳 = (q) => { if (!자리.has(q)) 자리.set(q, new 칸('div')); return 자리.get(q); };
  globalThis.localStorage = { getItem: (k) => 창고.get(k) ?? null, setItem: (k, v) => 창고.set(k, String(v)), removeItem: (k) => 창고.delete(k) };
  globalThis.location = { search, origin: 'https://x.test', hash: '', pathname };
  globalThis.addEventListener = () => {};
  globalThis.CSS = { escape: (s) => s };
  globalThis.document = { documentElement: new 칸('html'), body: new 칸('body'), title: '', createElement: (t) => new 칸(t), createElementNS: (_, t) => new 칸(t), getElementById: () => null, querySelector: 곳, querySelectorAll: () => [], addEventListener: (이름, f) => { 문서일[이름] = f; } };
  return { 곳, 창고, 문서일 };
}
