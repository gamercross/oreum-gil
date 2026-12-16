// 계산판(web/calc.js)을 ?demo=1로 띄웠을 때. 바깥 패키지 없이, 화면 모듈이 쓰는 만큼만 흉내 낸 DOM으로 돌린다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// 화면이 쓰는 「/lib/…」 「/view.js」 주소를 저장소 파일로 잇는다
registerHooks({
  resolve(말, 곳, 다음) {
    if (!말.startsWith('/') || !곳.parentURL || !/\/(web|lib)\//.test(곳.parentURL)) return 다음(말, 곳);
    return 다음(new URL(말.startsWith('/lib/') ? '..' + 말 : '../web' + 말, import.meta.url).href, 곳);
  },
});

class 칸 {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.on = {}; this.글 = ''; this.value = ''; this.classList = { add() {}, toggle() {} }; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'value') this.value = String(v); if (k === 'checked') this.checked = true; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  set textContent(v) { this.글 = String(v); this.kids = []; }
  get textContent() { return this.글 + this.kids.map((c) => (typeof c === 'string' ? c : c.textContent)).join(' '); }
  append(...a) { this.kids.push(...a.map((c) => (c instanceof 칸 ? c : String(c)))); }
  replaceChildren(...a) { this.kids = []; this.글 = ''; this.append(...a); }
  addEventListener(이름, f) { this.on[이름] = f; }
  focus() {}
  모두(고름) { return [this, ...this.kids.filter((c) => c instanceof 칸).flatMap((c) => c.모두(() => true))].filter(고름); }
  querySelectorAll(q) { return q === 'input' ? this.모두((e) => e.tag === 'input') : []; }
}
const 자리 = new Map(); // HTML에 있는 칸: 고르는 말마다 하나
const 곳 = (q) => { if (!자리.has(q)) 자리.set(q, new 칸('div')); return 자리.get(q); };
const 창고 = new Map();
globalThis.localStorage = { getItem: (k) => 창고.get(k) ?? null, setItem: (k, v) => 창고.set(k, String(v)), removeItem: (k) => 창고.delete(k) };
globalThis.location = { search: '?demo=1', origin: 'https://x.test', hash: '', pathname: '/calc' };
globalThis.addEventListener = () => {};
globalThis.document = { documentElement: new 칸('html'), title: '계산판', createElement: (t) => new 칸(t), createElementNS: (_, t) => new 칸(t), getElementById: () => null, querySelector: (q) => (q === '.menu-btn' ? null : 곳(q)), querySelectorAll: () => [] };

test('계산판 ?demo=1: 강화 기록은 키 없이 지어낸 기록으로 답하고 아무 데도 부르지 않는다', async () => {
  const 원래 = globalThis.fetch, 부른 = [];
  globalThis.fetch = async (주소) => { 부른.push(String(주소)); throw new Error('바깥을 불렀다'); };
  try {
    await import('../web/calc.js');
    const 찾기 = (k, v) => 곳('#goods').모두((e) => e.attrs[k] === v)[0];
    찾기('data-f', 'nx-7').on.click();
    for (let i = 0; i < 100 && !/최근 7일 ·|키를 넣어/.test(찾기('id', 'nx-say').textContent); i += 1) await new Promise((r) => setImmediate(r));
    assert.match(찾기('id', 'nx-say').textContent, /최근 7일 · 강화 6번/);
    assert.match(곳('#goods').textContent, /지어낸 기록/);
    assert.deepEqual(부른, []);
  } finally { globalThis.fetch = 원래; }
});
