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
  assert.deepEqual(파일, ['_headers', 'app.js', 'index.html', 'lib', 'lib/climb.js', 'lib/share.js', 'lib/table.js', 'style.css']);
  assert.match(fs.readFileSync(path.join(out, '_headers'), 'utf8'), /content-security-policy: default-src 'none'/);
});
