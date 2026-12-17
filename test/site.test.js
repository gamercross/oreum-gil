// 자주 묻는 것 · 구조화 데이터 · 탐색 경로 · 예시 캐릭터 링크. 구조화 데이터는 화면에 보이는 글과 같아야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 시험이름, 캐릭터주소 } from '../lib/share.js';
import { 기한 } from '../server/worker.js';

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

test('문의 줄: GitHub 이슈로 받는다고 적고, 날짜 수는 지어내지 않는다', () => {
  const 줄 = 글만(읽기('about.html').match(/<p>문의는 .*?<\/p>/)[0]);
  assert.match(줄, /^문의는 GitHub 이슈로 받고, 보통 (\[운영자가 정할 수\]|\d+)일 안에 봐요\.$/);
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
