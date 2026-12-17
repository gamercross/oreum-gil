// 자주 묻는 것 · 구조화 데이터 · 탐색 경로 · 예시 캐릭터 링크. 구조화 데이터는 화면에 보이는 글과 같아야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 시험이름, 캐릭터주소 } from '../lib/share.js';
import { 기한 } from '../server/worker.js';
import { 메일보이기 } from '../web/contact.js';

const 읽기 = (f) => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8');
const 글만 = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const 구조 = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .flatMap((m) => { const j = JSON.parse(m[1]); return j['@graph'] ?? [j]; });
const 집 = 'https://oreum-gil.oreum-gil.workers.dev/';

test('구조화 데이터 WebSite: 첫 화면의 이름 · 주소 · 한 문장과 같다', () => {
  const html = 읽기('index.html');
  const [site, ...더] = 구조(html);
  assert.equal(더.length, 0);
  assert.equal(site['@type'], 'WebSite');
  assert.equal(site.name, html.match(/<h1 aria-label="([^"]+)"/)[1]);
  assert.equal(site.url, html.match(/<link rel="canonical" href="([^"]+)">/)[1]);
  assert.equal(site.description, 글만(html.match(/<p class="line">(.*?)<\/p>/)[1]));
});

test('자주 묻는 것: 다섯 문답이고, FAQPage의 질문 · 답이 화면 글과 글자까지 같다', () => {
  const html = 읽기('about.html');
  const 화면 = [...html.matchAll(/<summary><h3>(.*?)<\/h3><\/summary>\s*<div class="body"><p class="answer">(.*?)<\/p>/g)].map((m) => [글만(m[1]), 글만(m[2])]);
  const faq = 구조(html).find((x) => x['@type'] === 'FAQPage');
  assert.equal(화면.length, 5);
  assert.deepEqual(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), 화면);
  // 저장 기한은 서버의 값과 같아야 한다
  assert.ok(화면[3][1].includes(`길어도 ${기한.지난날 / 86400}일`));
});

test('문의 줄: GitHub 이슈로 받고 7일 안에 답한다(운영자가 2026-12-17에 정함)', () => {
  const 줄 = 글만(읽기('about.html').match(/<p>문의는 .*?<\/p>/)[0]);
  assert.equal(줄, '문의는 GitHub 이슈로 받고, 7일 안에 답해요.');
});

test('메일 문의 보관: 방침(한 · 영)과 자주 묻는 것이 「처리가 끝난 뒤 3개월」로 같고, 빈칸이 남지 않는다', () => {
  const [한, 영] = 읽기('privacy.html').split('<section id="en"');
  assert.match(글만(한), /메일로 온 문의: .*처리가 끝난 뒤 3개월 보관하고 지워요\./);
  assert.match(글만(영), /Email inquiries: .*kept for 3 months after the request has been handled, then deleted\./);
  assert.match(글만(읽기('about.html')), /메일로 온 문의는 처리가 끝난 뒤 3개월 보관하고 지워요\./);
  for (const f of ['about.html', 'privacy.html', 'terms.html']) assert.doesNotMatch(읽기(f), /운영자가 정할/, f);
});

test('탐색 경로: 쪽마다 보이는 경로가 있고, BreadcrumbList의 이름이 그것과 같다', () => {
  const 쪽 = { 'about.html': '소개', 'road.html': '시즌 길', 'calc.html': '계산판', 'character.html': '캐릭터', 'privacy.html': '개인정보처리방침', 'terms.html': '이용약관', '404.html': '없는 주소' };
  for (const [f, 이름] of Object.entries(쪽)) {
    const html = 읽기(f);
    const 보이는 = [...html.match(/<nav class="crumbs" aria-label="탐색 경로"><ol>(.*?)<\/ol><\/nav>/)[1].matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => 글만(m[1]));
    assert.deepEqual(보이는, ['첫 쪽', 이름], f);
    const 목록 = 구조(html).find((x) => x['@type'] === 'BreadcrumbList');
    if (f === '404.html') { assert.equal(목록, undefined); continue; } // 없는 주소는 검색에 알릴 경로가 아니다
    assert.deepEqual(목록.itemListElement.map((x) => [x.position, x.name]), [[1, '첫 쪽'], [2, 이름]], f);
    assert.equal(목록.itemListElement[0].item, 집, f);
  }
});

test('예시 캐릭터: 첫 화면에서 지어낸 자료라고 적고, 시험용 길(?demo=1)로만 간다', () => {
  const 줄 = 읽기('index.html').match(/<p class="try">(.*?)<\/p>/)[1];
  assert.equal(줄.match(/href="([^"]+)"/)[1], 캐릭터주소(시험이름, true));
  assert.match(글만(줄), /예시 캐릭터 보기 지어낸 자료/);
});

test('메일 줄: 설정이 비면 숨은 채로 두고, 주소가 있으면 mailto 링크와 함께 보인다', () => {
  const 차림 = () => {
    const 링크 = { href: '', textContent: '' };
    const 줄들 = [{ hidden: true, querySelector: () => 링크 }, { hidden: true, querySelector: () => null }];
    return { 링크, 줄들, root: { querySelectorAll: (q) => (q === '[data-mail]' ? 줄들 : []) } };
  };
  for (const 값 of ['', '   ', '메일 아님', 'a@b', 'a@example.com?cc=b@example.com']) {
    const { 링크, 줄들, root } = 차림();
    메일보이기(root, 값);
    assert.deepEqual([줄들.map((x) => x.hidden), 링크.href], [[true, true], ''], 값);
  }
  const { 링크, 줄들, root } = 차림();
  메일보이기(root, 'contact@example.com');
  assert.deepEqual(줄들.map((x) => x.hidden), [false, false]);
  assert.deepEqual(링크, { href: 'mailto:contact@example.com', textContent: 'contact@example.com' });
});

test('메일 줄: HTML에서는 숨어 있고 주소가 박혀 있지 않다. 방침 · 약관(한 · 영)과 소개에 있고, 그 쪽은 page.js를 부른다', () => {
  for (const [f, 몇] of [['privacy.html', 6], ['terms.html', 2], ['about.html', 2]]) {
    const html = 읽기(f);
    const 줄 = [...html.matchAll(/<(p|li) data-mail[^>]*>/g)];
    assert.equal(줄.length, 몇, f);
    for (const [태그] of 줄) assert.match(태그, / hidden>$/, f);
    assert.doesNotMatch(html, /mailto:/, f);
    assert.match(html, /<script type="module" src="\/page\.js"><\/script>/, f);
  }
  assert.match(읽기('page.js'), /메일보이기\(document, CONTACT_EMAIL\)/);
});
