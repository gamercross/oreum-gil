#!/usr/bin/env node
// UI 초안을 그릴 종이 만들기: 쪽마다 A4 가로 한 장(PNG) + 모두 묶은 PDF.
//   node docs/ui-sheets/make.mjs [--copy=<폴더>]
// 이 컴퓨터의 시험 서버(?demo=1)를 켜고, 깔려 있는 크롬을 창 없이(headless) 불러 찍는다. 바깥 패키지 없음, 키를 읽지 않음.
// 크롬 자리가 다르면 CHROME=<실행 파일>.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startLocal } from '../../server/local.mjs';
import { 쪽들, 묶음쪽 } from './pages.mjs';

const 여기 = path.dirname(fileURLToPath(import.meta.url));
const 결과 = path.join(여기, 'out');
const 복사곳 = process.argv.find((a) => a.startsWith('--copy='))?.slice(7);
const 왼폭 = 360;
const 크롬 = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const 잠깐 = (ms) => new Promise((r) => setTimeout(r, ms));
const 안전 = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── 크롬과 말하기 (DevTools Protocol, Node의 WebSocket) ──
async function 크롬켜기(임시) {
  const p = spawn(크롬, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${path.join(임시, 'profile')}`, '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
  const 적힌곳 = path.join(임시, 'profile', 'DevToolsActivePort');
  for (let i = 0; i < 200 && !(fs.existsSync(적힌곳) && fs.readFileSync(적힌곳, 'utf8').includes('\n')); i++) await 잠깐(100);
  const [port, 길] = fs.readFileSync(적힌곳, 'utf8').trim().split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${길}`);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let 번 = 0;
  const 기다림 = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data), w = 기다림.get(m.id);
    if (!w) return;
    기다림.delete(m.id);
    if (m.error) w.no(new Error(`${w.method}: ${m.error.message}`)); else w.ok(m.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    const id = ++번;
    기다림.set(id, { ok, no, method });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  async function 새탭() {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (method, params) => send(method, params, sessionId);
    await s('Page.enable');
    await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const 값 = async (expression) => {
      const r = await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const 될때까지 = async (expression, 말) => {
      for (let i = 0; i < 150; i++) { if (await 값(`!!(${expression})`).catch(() => false)) return; await 잠깐(100); }
      throw new Error('화면이 다 그려지지 않았다: ' + 말);
    };
    const 창 = (width, height, scale = 1, mobile = false) => s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
    const 열기 = async (url) => {
      await s('Page.navigate', { url });
      await 잠깐(150);
      await 될때까지(`location.href !== 'about:blank' && document.readyState === 'complete'`, url);
    };
    const 찍기 = async (clip) => Buffer.from((await s('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, ...(clip ? { clip } : {}) })).data, 'base64');
    return { s, 값, 될때까지, 창, 열기, 찍기, 닫기: () => send('Target.closeTarget', { targetId }) };
  }
  const 끄기 = async () => {
    await send('Browser.close').catch(() => {});
    ws.close();
    if (p.exitCode === null) await new Promise((ok) => { p.once('exit', ok); setTimeout(() => { p.kill('SIGKILL'); ok(); }, 3000); });
  };
  return { 새탭, 끄기 };
}

// ── 화면 그림과 번호 자리 ──
const 자리식 = (목록) => `(${JSON.stringify(목록.map(([q, , , 덧 = {}]) => ({ q, 때: !!덧.때, 자리: 덧.자리 || null })))}).map(({ q, 때, 자리 }) => {
  const 보임 = (e) => { if (!e) return null; let r = e.getBoundingClientRect(); if (!(e instanceof SVGElement) && e.textContent.trim()) { const 글 = document.createRange(); 글.selectNodeContents(e); const t = 글.getBoundingClientRect(); if (t.width > 0 && t.height > 0 && r.width > 0) r = t; } return r.width > 0 && r.height > 0 && e.checkVisibility({ checkVisibilityCSS: true }) ? { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } : null; };
  const 찾기 = (q) => q ? [...document.querySelectorAll(q)].map(보임).find(Boolean) || null : null;
  const 있음 = 찾기(q);
  return 있음 ? { ...있음, 빈: false } : 때 ? (찾기(자리) && { ...찾기(자리), 빈: true }) : null;
})`;

async function 화면찍기(탭, 바탕주소, 쪽, 목록, 폭, 높이, scale, mobile, 임시, 파일) {
  await 탭.창(폭, 높이, scale, mobile);
  await 탭.열기(바탕주소 + 쪽.열기);
  if (쪽.먼저) { await 잠깐(300); await 탭.값(쪽.먼저); }
  await 탭.될때까지(쪽.다됨, `${쪽.열기} ${폭}`);
  await 잠깐(700);
  await 탭.값('document.activeElement?.blur(); scrollTo(0, 0)');
  const 전체 = await 탭.값('Math.ceil(document.documentElement.scrollHeight)');
  // 긴 쪽은 창 높이를 그대로 두고 바깥까지 찍는다(높이에 맞춰 늘어나는 칸이 없게). 폰은 첫 화면만
  const 찍은높이 = mobile ? 높이 : 전체;
  const 자리 = await 탭.값(자리식(목록));
  fs.writeFileSync(path.join(임시, 파일), await 탭.찍기({ x: 0, y: 0, width: 폭, height: 찍은높이, scale: 1 }));
  return { 파일, w: 폭, h: 찍은높이, 전체, 자리 };
}

// 그림 한 장을 주어진 칸에 맞춰 놓고 번호를 얹는다
function 그림칸(shot, 번호, 최대w, 최대h) {
  const k = Math.min(최대w / shot.w, 최대h / shot.h), w = shot.w * k, hh = shot.h * k, 놓인 = [], 지름 = 13;
  const 점 = shot.자리.map((r, i) => {
    if (!r || r.y >= shot.h) return '';
    let x = Math.min(w - 지름, Math.max(0, r.x * k - 지름 * 0.85)), y = Math.min(hh - 지름, Math.max(0, r.y * k - 지름 * 0.65));
    // 겹치면 옆으로, 끝에 닿으면 아래로 비킨다
    while (놓인.some((p) => Math.abs(p.x - x) < 지름 && Math.abs(p.y - y) < 지름)) { x += 지름; if (x > w - 지름) { x = Math.max(0, r.x * k - 지름 * 0.85); y += 지름; } }
    놓인.push({ x, y });
    return `<b class="pin${r.빈 ? ' hollow' : ''}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${번호[i]}</b>`;
  }).join('');
  return `<div class="shot" style="width:${w.toFixed(1)}px;height:${hh.toFixed(1)}px"><img src="${shot.파일}" alt="">${점}</div>`;
}

const 목록줄 = (n, 이름, 속, 빈) => `<li><b class="num${빈 ? ' hollow' : ''}">${n}</b><p><strong>${안전(이름)}</strong>${속 ? ` <span>${안전(속)}</span>` : ''}</p></li>`;
const 체크 = (ns) => `<div class="check"><strong>꼭 넣을 번호 체크</strong><div>${ns.map((n) => `<span>□${n}</span>`).join('')}</div></div>`;
const 장 = (이름, 주소, 목적, 왼, 가운데, 번호들, 꼬리표) => `
<section class="sheet${번호들.length > 30 ? ' many' : ''}">
  <header><h1>${안전(이름)}</h1><code>${안전(주소)}</code><span class="no">오름길 UI 초안 종이 · ${꼬리표}</span><p>${안전(목적)}</p></header>
  <div class="cols">
    <div class="left">${왼}</div>
    <div class="mid"><h2>이 쪽에 꼭 있는 것</h2>${가운데}</div>
    <div class="right"><div class="draw"><span>여기에 그려 주세요</span></div>${체크(번호들)}</div>
  </div>
</section>`;

const 바탕꼴 = `
@page { size: 297mm 210mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #fff; color: #111; font-family: "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; word-break: keep-all; overflow-wrap: anywhere; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sheet { width: 297mm; height: 210mm; padding: 7mm 8mm; display: flex; flex-direction: column; overflow: hidden; background: #fff; break-after: page; }
.sheet:last-child { break-after: auto; }
.sheet > header { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 10px; border-bottom: 1.5px solid #14214a; padding-bottom: 5px; margin-bottom: 8px; color: #14214a; }
h1 { font-size: 20px; }
code { font: 12px Menlo, monospace; }
.no { margin-left: auto; font-size: 10px; }
.sheet > header p { width: 100%; font-size: 11.5px; color: #111; margin-top: 2px; }
.cols { flex: 1; min-height: 0; display: flex; gap: 12px; }
.left { width: ${왼폭}px; flex: none; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 4px 8px; }
.mid { width: 286px; flex: none; min-height: 0; }
.many .left { width: ${왼폭 - 20}px; }
.many .mid { width: 320px; }
.right { flex: 1; display: flex; flex-direction: column; min-width: 0; }
h2 { font-size: 11px; color: #14214a; margin-bottom: 4px; }
figure figcaption { font-size: 8.5px; color: #14214a; margin-bottom: 3px; }
.shot { position: relative; border: 1px solid #8b93a7; }
.shot img { display: block; width: 100%; height: 100%; }
.pin, .num { display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; background: #14214a; color: #fff; font-style: normal; font-weight: 700; border: 1px solid #14214a; font-variant-numeric: tabular-nums; }
.pin { position: absolute; width: 13px; height: 13px; font-size: 7.5px; box-shadow: 0 0 0 1px #fff; }
.num { flex: none; width: 15px; height: 13px; font-size: 8px; margin-top: 1px; }
.pin.hollow, .num.hollow { background: #fff; color: #14214a; }
ul { list-style: none; font-size: var(--fs, 10px); line-height: 1.26; }
li { display: flex; gap: 4px; margin-bottom: 2px; }
li strong { font-weight: 700; }
li span { color: #333; }
li.head { display: block; font-weight: 700; color: #14214a; border-bottom: 1px solid #14214a; margin: 4px 0 3px; }
.legend { font-size: 8.5px; color: #14214a; margin-top: 4px; }
.draw { flex: 1; border: 1px solid #14214a; background-image: radial-gradient(circle, #b9bfd0 0.8px, transparent 1px); background-size: 14px 14px; position: relative; }
.draw span { position: absolute; left: 6px; top: 4px; font-size: 9px; color: #5a6380; background: #fff; padding: 0 3px; }
.check { margin-top: 6px; font-size: 11px; color: #14214a; }
.check div { display: flex; flex-wrap: wrap; gap: 2px 7px; margin-top: 2px; font-size: 11px; color: #111; }
.how { font-size: 16px; line-height: 1.6; max-width: 800px; margin: 24px auto 0; }
.how h3 { font-size: 16px; color: #14214a; margin: 20px 0 4px; }
.how ol, .how .names { padding-left: 22px; }
.how .names { columns: 2; }
.how code { font-size: 14px; }
`;
const 문서 = (몸) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>오름길 UI 초안 종이</title><style>${바탕꼴}</style></head><body>${몸}
<script>
  // 목록이 칸을 넘으면 글씨를 조금씩 줄인다
  for (const m of document.querySelectorAll('.mid')) {
    let fs = 10;
    const 넘침 = () => [...m.children].at(-1).getBoundingClientRect().bottom > m.getBoundingClientRect().bottom + 0.5;
    while (넘침() && fs > 7.6) { fs -= 0.2; m.querySelector('ul').style.setProperty('--fs', fs + 'px'); }
    m.dataset.fs = fs.toFixed(1);
    m.dataset.over = String(넘침());
  }
</script></body></html>`;

const 범례 = '<p class="legend">● 지금 화면에 있음 · ○ 때에 따라 나옴(나올 자리에 표시)</p>';

async function main() {
  const 임시 = fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-sheets-'));
  const 서버 = await startLocal({ port: 0, log: () => {} });
  const 바탕주소 = `http://127.0.0.1:${서버.port}`;
  const 크 = await 크롬켜기(임시);
  const 장들 = [], 빠진 = [], 표 = [];
  const 전부 = 쪽들.length + 2;
  try {
    for (const [i, 쪽] of 쪽들.entries()) {
      // 쪽마다 새 탭 = 같은 처음 상태. (저장된 것은 아무것도 누르지 않아 비어 있다)
      const 탭 = await 크.새탭();
      const 큰 = await 화면찍기(탭, 바탕주소, 쪽, 쪽.목록, 1440, 900, 1, false, 임시, `${i}_desk.png`);
      const 폰 = await 화면찍기(탭, 바탕주소, 쪽, 쪽.목록, 390, 844, 2, true, 임시, `${i}_phone.png`);
      await 탭.닫기();
      const 번호 = 쪽.목록.map((_, n) => n + 1);
      쪽.목록.forEach(([, 이름, , 덧 = {}], n) => { if (!큰.자리[n] && !덧.때) 빠진.push(`${쪽.파일} ${n + 1} ${이름}`); });
      // 짧은 쪽은 컴퓨터 그림을 칸 폭에 다 채우고 폰을 아래에, 긴 쪽은 나란히
      const 큰높이 = 왼폭 * 큰.h / 큰.w, 아래로 = 큰높이 <= 380;
      const 왼 = `<figure><figcaption>지금 화면 · 1440 폭 · 전체${쪽.그림말 ? ' · ' + 안전(쪽.그림말) : ''}</figcaption>${그림칸(큰, 번호, 아래로 ? 왼폭 : 번호.length > 30 ? 242 : 262, 640)}</figure>`
        + `<figure><figcaption>폰 390 · 첫 화면</figcaption>${아래로 ? 그림칸(폰, 번호, 왼폭, Math.min(390, 620 - 큰높이)) : 그림칸(폰, 번호, 90, 640)}</figure>`;
      const 가운데 = `<ul>${쪽.목록.map(([, 이름, 속, 덧 = {}], n) => 목록줄(n + 1, 이름, 속, !큰.자리[n] || 큰.자리[n].빈)).join('')}</ul>${범례}`;
      장들.push({ 파일: 쪽.파일, html: 장(쪽.이름, 쪽.주소, 쪽.목적, 왼, 가운데, 번호, `${i + 1} / ${전부}`) });
      표.push({ 파일: 쪽.파일, 번호: 번호.length, 높이: 큰.h });
    }

    // 묶음 한 장: 그림마다 번호가 이어진다
    let 다음 = 1;
    const 그림 = [], 줄 = [], 번호들 = [];
    for (const [j, 것] of 묶음쪽.그림들.entries()) {
      const 탭 = await 크.새탭();
      const 큰 = await 화면찍기(탭, 바탕주소, 것, 것.목록, 1440, 900, 1, false, 임시, `b${j}_desk.png`);
      const 폰 = j === 0 ? await 화면찍기(탭, 바탕주소, 것, 것.목록, 390, 844, 2, true, 임시, `b${j}_phone.png`) : null;
      await 탭.닫기();
      const 번호 = 것.목록.map(() => 다음++);
      번호들.push(...번호);
      것.목록.forEach(([, 이름], n) => { if (!큰.자리[n]) 빠진.push(`${묶음쪽.파일} ${번호[n]} ${이름}`); });
      그림.push({ 것, 큰, 폰, 번호 });
      줄.push(`<li class="head">${안전(것.이름)}</li>`, ...것.목록.map(([, 이름, 속], n) => 목록줄(번호[n], 이름, 속, false)));
    }
    for (const [이름, 속] of [묶음쪽.그림없음, 묶음쪽.꼬리]) {
      줄.push(목록줄(다음, 이름, 속, true));
      번호들.push(다음++);
    }
    표.push({ 파일: 묶음쪽.파일, 번호: 번호들.length });
    const [방침, 약관, 없음] = 그림;
    const 칸 = (말, shot, 번호, w, h) => `<figure><figcaption>${말}</figcaption>${그림칸(shot, 번호, w, h)}</figure>`;
    const 왼 = 칸('방침 · 전체', 방침.큰, 방침.번호, 140, 500) + 칸('약관 · 전체', 약관.큰, 약관.번호, 140, 500) + 칸('폰 390', 방침.폰, 방침.번호, 62, 500)
      + 칸('404', 없음.큰, 없음.번호, 190, 130);
    장들.push({ 파일: 묶음쪽.파일, html: 장(묶음쪽.이름, 묶음쪽.주소, 묶음쪽.목적, 왼, `<ul>${줄.join('')}</ul><p class="legend">○ 그림에 없는 것</p>`, 번호들, `${전부 - 1} / ${전부}`) });

    // 보내는 법
    const 이름들 = [...쪽들.map((p) => p.이름), 묶음쪽.이름];
    장들.push({ 파일: '07_보내는법', html: `
<section class="sheet">
  <header><h1>그려서 보내는 법</h1><span class="no">오름길 UI 초안 종이 · ${전부} / ${전부}</span><p>잘 그릴 필요 없어요. 무엇을 어디에 둘지만 보이면 됩니다.</p></header>
  <div class="how">
    <h3>1. 그리기 — 아무거나 됩니다</h3>
    <ol><li>종이에 펜으로 그리고 폰으로 사진</li><li>아이패드에 그리기</li><li>그림판 · 메모 앱 · 발표 도구 등 아무 그림</li></ol>
    <h3>2. 페이지 이름만 써 주세요</h3>
    <p>그림 한쪽에 아래 이름 중 하나를 적으면 끝이에요.</p>
    <ul class="names" style="--fs:16px">${이름들.map((n) => `<li>· ${안전(n)}</li>`).join('')}</ul>
    <h3>3. 있으면 좋은 것 (없어도 됨)</h3>
    <ol><li>넣을 것은 왼쪽 그림 · 목록의 번호만 적어도 돼요. 예: 네모 하나에 「7」</li><li>뺄 것은 「□번호 체크」에서 빼고, 새로 넣고 싶은 것은 말로 써 주세요</li><li>컴퓨터 화면인지 폰 화면인지 한 글자(컴 / 폰). 안 쓰면 컴퓨터로 봐요</li></ol>
    <h3>4. 보내기</h3>
    <p>사진이나 그림 파일을 그대로 채팅에 붙여 보내 주세요. 한 장씩 보내도 됩니다.</p>
  </div>
</section>` });

    fs.rmSync(결과, { recursive: true, force: true });
    fs.mkdirSync(결과, { recursive: true });
    const 탭 = await 크.새탭();
    const 띄우기 = async (몸) => {
      const 파일 = path.join(임시, 'sheet.html');
      fs.writeFileSync(파일, 문서(몸));
      await 탭.창(1123, 794, 2.5);
      await 탭.열기(pathToFileURL(파일).href);
      await 탭.될때까지('[...document.images].every((i) => i.complete && i.naturalWidth)', '종이 그림');
      await 탭.값('document.fonts.ready.then(() => true)');
    };
    for (const [n, s] of 장들.entries()) {
      await 띄우기(s.html);
      const 칸 = await 탭.값(`[...document.querySelectorAll('.mid')].map((m) => ({ fs: m.dataset.fs, over: m.dataset.over }))[0] || null`);
      if (칸?.over === 'true') 빠진.push(`${s.파일}: 목록이 칸을 넘침`);
      if (표[n]) 표[n].글씨 = 칸?.fs;
      fs.writeFileSync(path.join(결과, s.파일 + '.png'), await 탭.찍기({ x: 0, y: 0, width: 1123, height: 794, scale: 1 }));
    }
    await 띄우기(장들.map((s) => s.html).join('\n'));
    const pdf = await 탭.s('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false });
    fs.writeFileSync(path.join(결과, '전체.pdf'), Buffer.from(pdf.data, 'base64'));
  } finally {
    await 크.끄기();
    await 서버.close();
    fs.rmSync(임시, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }

  console.table(표);
  if (복사곳) {
    fs.mkdirSync(복사곳, { recursive: true });
    for (const f of fs.readdirSync(결과)) fs.copyFileSync(path.join(결과, f), path.join(복사곳, f));
  }
  console.log(`만든 곳: ${결과}${복사곳 ? ' · 복사: ' + 복사곳 : ''}`);
  if (빠진.length) { console.error('화면에서 못 찾았거나 넘친 것:\n  ' + 빠진.join('\n  ')); process.exitCode = 1; }
}

await main();
