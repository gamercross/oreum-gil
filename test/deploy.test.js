import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import entry, { OreumDesk } from '../server/cloudflare.js';
import { build } from '../server/build.mjs';

const 꾸민env = () => {
  const 간곳 = [];
  return {
    간곳,
    ASSETS: { fetch: async () => { 간곳.push('화면'); return new Response('', { status: 404 }); } },
    DESK: { idFromName: (n) => n, get: (id) => ({ fetch: async () => { 간곳.push('책상 ' + id); return new Response('{}'); } }) },
  };
};

test('올린 곳: /api/climb만 책상 하나로 가고, 넥슨 길처럼 생긴 주소는 화면 파일 쪽(없으면 404)', async () => {
  const env = 꾸민env();
  for (const p of ['/api/climb?name=a', '/api/climb', '/maplestory/v1/id?character_name=a', '/api/maplestory/v1/id', '/api/climb/x']) await entry.fetch(new Request('https://x.test' + p), env);
  assert.deepEqual(env.간곳, ['책상 one', '책상 one', '화면', '화면', '화면']);
});

test('올린 곳: 책상은 env의 비밀 값을 서버에 넘긴다(없으면 설정 문제)', async () => {
  const desk = new OreumDesk(null, {});
  const res = await desk.fetch(new Request('https://x.test/api/climb?name=abc', { headers: { 'sec-fetch-site': 'same-origin' } }));
  assert.equal((await res.json()).오류, '설정');
});

test('올릴 파일: web/ 바로 아래와 lib/*.js, 머리글 파일뿐이다', () => {
  const out = build(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-')), 'dist'));
  const 파일 = fs.readdirSync(out, { recursive: true }).map(String).sort();
  assert.deepEqual(파일, ['_headers', 'app.js', 'config.js', 'favicon.svg', 'icon.png', 'index.html', 'lib', 'lib/climb.js', 'lib/share.js', 'lib/table.js', 'og.png', 'style.css']);
  assert.match(fs.readFileSync(path.join(out, '_headers'), 'utf8'), /content-security-policy: default-src 'none'/);
});

test('올릴 파일: 첫 화면이 부르는 파일과 공유 그림이 모두 dist/에 있고, 시안(web/_시안)은 올라가지 않는다', () => {
  const out = build(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-')), 'dist'));
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const 속 = (이름) => html.match(new RegExp(`<meta (?:property|name)="${이름}" content="([^"]*)"`))?.[1];
  for (const 이름 of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) assert.ok(속(이름), 이름 + ' 없음');
  assert.equal(속('twitter:card'), 'summary_large_image');
  // 공유 그림은 다른 사이트가 가져가므로 온전한 https 주소여야 하고, 그 파일이 올릴 묶음에 있어야 한다
  for (const 이름 of ['og:image', 'twitter:image']) {
    const u = new URL(속(이름));
    assert.equal(u.protocol, 'https:');
    assert.ok(fs.existsSync(path.join(out, u.pathname)), u.pathname + ' 없음');
    assert.equal(u.origin + '/', 속('og:url'));
  }
  // 화면이 부르는 우리 파일(/로 시작)은 모두 묶음에 있다
  const 부름 = [...html.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1]);
  const js = ['app.js', 'config.js'].map((f) => fs.readFileSync(path.join(out, f), 'utf8')).join('\n');
  부름.push(...[...js.matchAll(/from '(\/[^']*)'/g)].map((m) => m[1]));
  assert.ok(부름.length >= 6);
  for (const p of 부름) assert.ok(fs.existsSync(path.join(out, p)), p + ' 없음');
  assert.ok(!fs.readdirSync(out).some((f) => f.startsWith('_시안')));
});

test('후원 칸은 주소가 비어 있는 동안 숨어 있고, 꼬리말에 자료 출처와 공식이 아니라는 말이 있다', async () => {
  const { 후원주소 } = await import('../web/config.js');
  assert.ok(후원주소 === '' || new URL(후원주소).protocol === 'https:');
  const html = fs.readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.match(html, /<p id="give" hidden><a rel="noopener noreferrer" target="_blank">후원하기<\/a><\/p>/);
  assert.match(html, /데이터 출처: 넥슨 Open API · 넥슨 공식 사이트가 아님/);
  assert.match(html, /Data based on NEXON Open API/);
});
