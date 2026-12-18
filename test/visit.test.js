// 방문 통계: 있어야 할 쪽과 없어야 할 쪽, 이름이 실릴 수 있는 길에서는 켜지 않는 것.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { 셀까, 비컨, 통계설정 } from '../web/visit.js';
import { 화면머리 } from '../server/headers.js';
import { 캐릭터주소 } from '../lib/share.js';

const 읽기 = (f) => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8');
const 집 = 'oreum-gil.oreum-gil.workers.dev';
const 쪽 = (pathname, 더 = {}) => ({ hostname: 집, pathname, hash: '', ...더 });
const 이름쪽 = `https://${집}${캐릭터주소('가짜눈사람')}`;

test('방문 통계: 여섯 쪽만 싣고, 캐릭터 쪽과 없는 주소 쪽에는 싣지 않는다', () => {
  const 싣는쪽 = fs.readdirSync(new URL('../web/', import.meta.url)).filter((f) => f.endsWith('.html') && 읽기(f).includes('src="/visit.js"')).sort();
  assert.deepEqual(싣는쪽, ['about.html', 'calc.html', 'index.html', 'privacy.html', 'road.html', 'terms.html']);
  // 비컨 주소는 visit.js 한 곳에만 있다
  for (const f of fs.readdirSync(new URL('../web/', import.meta.url))) {
    if (f !== 'visit.js' && /\.(html|js)$/.test(f)) assert.doesNotMatch(읽기(f), /beacon\.min\.js/, f);
  }
});

test('방문 통계: 길이나 앞 주소에 캐릭터 이름이 들 수 있으면 켜지 않는다', () => {
  for (const p of ['/', '/road', '/calc', '/about', '/privacy', '/terms', '/privacy.html', '/index.html']) assert.equal(셀까(쪽(p)), true, p);
  for (const p of [캐릭터주소('가짜눈사람'), '/c/a/b', '/character', '/character.html', '/없는주소', '/about/x']) assert.equal(셀까(쪽(p)), false, p);
  assert.equal(셀까(쪽('/about'), 이름쪽), false);
  assert.equal(셀까(쪽('/road'), `https://${집}/character`), false);
  for (const p of ['/C/새는이름', '/새는이름', '//c/새는이름', '/%63/새는이름']) assert.equal(셀까(쪽('/'), `https://${집}${p}`), false, p);
  assert.equal(셀까(쪽('/'), `https://${집}/road`), true);
  assert.equal(셀까(쪽('/'), '', ), true);
  assert.equal(셀까(쪽('/', { hash: '#%EA%B0%80' })), false); // 옛 주소 /#이름
  assert.equal(셀까(쪽('/road', { hash: '#routes' })), true);
  assert.equal(셀까(쪽('/about'), `https://${집}/`), true);
  assert.equal(셀까(쪽('/about'), 'https://example.com/c/x'), true);
  assert.equal(셀까({ hostname: '127.0.0.1', pathname: '/', hash: '' }), false);
});

test('방문 통계: 캐릭터 쪽은 앞 주소로 사이트 주소만 보내고, 그 쪽의 바깥 링크는 앞 주소를 보내지 않는다', () => {
  const html = 읽기('character.html');
  assert.match(html, /<meta charset="utf-8">\s*(<!--[^>]*-->\s*)?<meta name="referrer" content="origin">/); // 어떤 파일을 부르기 전에
  for (const [a] of html.matchAll(/<a\b[^>]*href="https?:[^>]*>/g)) assert.match(a, /noreferrer/);
});

test('방문 통계: 없는 주소 쪽도 앞 주소로 사이트 주소만 보낸다', () => {
  assert.match(읽기('404.html'), /<meta charset="utf-8">\s*(<!--[^>]*-->\s*)?<meta name="referrer" content="origin">/);
});

test('방문 통계: 보안 머리글은 두 주소만 더 열고, 쪽을 옮겨 가는 것은 세지 않는다', () => {
  const csp = 화면머리['content-security-policy'];
  assert.match(csp, /script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
  assert.match(csp, /connect-src 'self' https:\/\/open\.api\.nexon\.com https:\/\/cloudflareinsights\.com;/);
  assert.deepEqual(csp.match(/https:\/\/[^ ;]+/g).sort(), ['https://cloudflareinsights.com', 'https://open.api.nexon.com', 'https://static.cloudflareinsights.com']);
  assert.equal(new URL(비컨).origin, 'https://static.cloudflareinsights.com');
  assert.equal(통계설정.spa, false);
});

test('방문 통계: 방침(한 · 영)이 「없어요」라고 말하지 않고, 무엇을 · 어디로 · 끄는 법을 적는다', () => {
  const [한, 영] = 읽기('privacy.html').split('<section id="en"');
  assert.doesNotMatch(한, /방문 분석, 추적 스크립트도 없어요/);
  assert.doesNotMatch(영, /analytics or tracking scripts/);
  for (const 글 of [한, 영]) assert.ok(글.includes('Cloudflare Web Analytics') && 글.includes('static.cloudflareinsights.com'));
  assert.match(한, /7일 안에 답해요/);
  assert.match(영, /within 7 days/);
});

test('방문 통계: 넥슨 키를 기억해 둔 브라우저에서는 바깥 스크립트를 켜지 않는다', () => {
  assert.equal(셀까(쪽('/about'), '', true), false);
  // 키를 두는 칸 이름이 화면 코드와 같아야 한다
  const 칸 = 읽기('view.js').match(/키쓰기: .*?setItem\('([^']+)'/)[1];
  assert.ok(읽기('visit.js').includes(`getItem('${칸}')`));
});
