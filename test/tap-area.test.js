// 누르는 곳이 서로 가리지 않나: 진짜 크롬으로 링크 글자의 맨 위 5%부터 맨 아래 95%까지 짚어 본다.
//   크롬이 있어야 하므로 자리를 알려 줄 때만 돈다. 예: CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node --test test/tap-area.test.js
//   가짜 자료로 이 컴퓨터 안에서만 열고, 바깥 주소는 모두 막는다.
//   컴퓨터가 붐비면 늦어질 뿐이라, 정한 시간만큼 쉬지 않고 일이 끝난 것을 보고 넘어간다. 「한도」는 멈춘 것을 끊는 데만 쓴다.
//   TAP_SLOW=20을 주면 크롬의 셈을 20배 느리게 해서 붐비는 컴퓨터를 흉내 낸다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startLocal } from '../server/local.mjs';

const 잠깐 = (ms) => new Promise((r) => setTimeout(r, ms)), 한도 = 180000, 느리게 = Number(process.env.TAP_SLOW) || 1;
// 됐나()가 참이 될 때까지 본다. 한도를 넘으면 무엇을 기다렸는지 말하며 떨어진다
async function 될때까지(무엇, 됐나) {
  for (const 끝 = Date.now() + 한도; ;) { const v = await 됐나(); if (v) return v; assert.ok(Date.now() < 끝, `${무엇}: ${한도 / 1000}초를 기다려도 안 됐다`); await 잠깐(100); }
}
async function 크롬(길) {
  const 방 = fs.mkdtempSync(path.join(os.tmpdir(), 'oreum-tap-'));
  const p = spawn(길, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${방}`, '--no-first-run', '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* 못 낮춰도 잰다 */ }
  const 문 = path.join(방, 'DevToolsActivePort');
  const 문글 = () => { try { return fs.readFileSync(문, 'utf8'); } catch { return ''; } }; // 아직 없거나 크롬이 쓰는 중
  let port, 길2;
  try { [port, 길2] = (await 될때까지('크롬이 켜지기', () => { assert.equal(p.exitCode, null, '크롬이 꺼졌다'); return /\n./.test(문글()) && 문글(); })).split('\n'); } catch (e) { p.kill(); throw e; }
  const ws = new WebSocket(`ws://127.0.0.1:${port}${길2.trim()}`), 기다림 = new Map();
  await new Promise((ok, 실패) => { ws.onopen = ok; ws.onerror = 실패; });
  let id = 0;
  // 탭마다 아직 안 끝난 부름. 늦게 온 값이 재는 동안 쪽을 다시 그리지 않게, 다 끝난 뒤에 잰다
  const 부름 = new Map(), 부름들 = (s) => { if (!부름.has(s)) 부름.set(s, new Set()); return 부름.get(s); };
  ws.onmessage = (m) => { const d = JSON.parse(m.data), w = 기다림.get(d.id); if (d.method === 'Network.requestWillBeSent') 부름들(d.sessionId).add(d.params.requestId); else if (d.method === 'Network.loadingFinished' || d.method === 'Network.loadingFailed') 부름들(d.sessionId).delete(d.params.requestId); if (w) { 기다림.delete(d.id); if (d.error) w[1](new Error(d.error.message)); else w[0](d.result); } };
  const 보냄 = (method, params = {}, sessionId = undefined) => new Promise((ok, 실패) => { id += 1; const n = id; 기다림.set(n, [ok, 실패]); setTimeout(() => { if (기다림.delete(n)) 실패(new Error('답 없음 ' + method)); }, 한도).unref(); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  return { 보냄, 남은부름: (s) => 부름들(s).size, 끔: async () => { const 끝 = new Promise((r) => p.once('exit', r)); await 보냄('Browser.close').catch(() => p.kill()); await Promise.race([끝, 잠깐(5000)]); try { fs.rmSync(방, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* 임시 폴더는 남아도 된다 */ } } };
}

// 쪽 안에서 도는 셈. 링크 글자의 줄마다 일곱 자리, 「?」는 가운데 한 자리
const 재기 = `(async () => {
  const 가림 = [], 열기 = (열) => document.querySelectorAll('button.q').forEach((q) => { if (q.checkVisibility() && (q.getAttribute('aria-expanded') === 'true') !== 열) q.click(); });
  const 짚기 = (e, 줄, 자리들, 풀이) => { scrollTo(0, scrollY + 줄().top - 300); const r = 줄(); for (const f of 자리들) { const 맞 = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * f); if (맞 && !e.contains(맞) && 맞.closest('a, button, summary, input')) 가림.push([풀이, Math.round(f * 100) + '%', (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24), '←', (맞.closest('a, button, summary, input').getAttribute('aria-label') || 맞.textContent).trim().slice(0, 24)].join(' ')); } };
  let 수 = 0;
  document.querySelectorAll('details').forEach((d) => { d.open = true; });
  for (const 열 of [false, true]) {
    // 풀이를 다 열고(닫고) 움직임까지 끝난 뒤에 잰다. 하나라도 덜 됐으면 셈하지 않고 말한다
    열기(열); for (let i = 0; i < 2; i += 1) { await new Promise((r) => setTimeout(r, 0)); await Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished)); }
    const 덜 = [...document.querySelectorAll('button.q')].filter((q) => q.checkVisibility() && (q.getAttribute('aria-expanded') === 'true') !== 열).length + document.querySelectorAll('details:not([open])').length;
    if (덜) throw new Error('다 펼치지 못했다: ' + 덜);
    for (const a of document.querySelectorAll('main a')) { if (!a.checkVisibility()) continue; const g = document.createRange(); g.selectNodeContents(a); const n = g.getClientRects().length; for (let i = 0; i < n; i += 1) { 수 += 1; 짚기(a, () => g.getClientRects()[i], [0.05, 0.1, 0.2, 0.5, 0.8, 0.9, 0.95], 열 ? '풀이 펼침' : '풀이 접음'); } }
    for (const q of document.querySelectorAll('main button.q')) if (q.checkVisibility()) { 수 += 1; 짚기(q, () => q.getBoundingClientRect(), [0.5], 열 ? '풀이 펼침' : '풀이 접음'); }
  }
  let 넘침 = 0; for (const e of document.querySelectorAll('main *')) { const r = e.getBoundingClientRect(); if (e.checkVisibility() && r.width && !e.closest('.scroll, .sr, svg') && (r.right > innerWidth + 1 || r.left < -1)) 넘침 += 1; }
  const 높 = [...document.querySelectorAll('.src a, .steps a, .items p a, .checks a, .뜻 a')].filter((e) => e.checkVisibility()).map((e) => e.getClientRects()[0].height);
  return { 수, 가림, 넘침, 낮은: 높.length ? Math.round(Math.min(...높)) : null, 길이: document.body.scrollHeight };
})()`;

test('누르는 곳: 링크와 「?」가 서로 가리지 않고 옆으로 넘치지 않는다(폭 390 · 768 · 1440)', { skip: process.env.CHROME ? false : 'CHROME에 크롬 자리를 적으면 돈다' }, async (t) => {
  const 서버 = await startLocal({ port: 0, 오늘: '2026-12-23', env: { NEXON_PER_SEC: '500', CLIENT_PER_MIN: '1000', DAILY_BUDGET: '100000', CLIENT_DAILY_CALLS: '100000' }, log() {} });
  const 브 = await 크롬(process.env.CHROME);
  try {
    for (const 길 of ['/road', '/calc', '/about', '/c/' + encodeURIComponent('가짜눈사람'), '/c/TestClimber']) for (const w of [390, 768, 1440]) {
      const { targetId } = await 브.보냄('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await 브.보냄('Target.attachToTarget', { targetId, flatten: true });
      const 셈 = async (expression) => { const r = await 브.보냄('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
      await 브.보냄('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 700 }, sessionId);
      await 브.보냄('Network.enable', {}, sessionId);
      if (느리게 > 1) await 브.보냄('Emulation.setCPUThrottlingRate', { rate: 느리게 }, sessionId);
      await 브.보냄('Page.navigate', { url: `http://127.0.0.1:${서버.port}${길}` }, sessionId);
      const 됨 = 길.startsWith('/c/') ? "document.querySelector('#ways ul.items') && !/받는 중|받아 오는/.test(document.body.innerText)" : 길 === '/road' ? "document.querySelector('#cards ul.items') && !/받는 중/.test(document.querySelector('#rank').innerText)" : "document.readyState === 'complete' && document.documentElement.classList.contains('js')";
      // 그려졌고, 남은 부름이 없고, 그 답을 쪽이 다 쓴 뒤(한 박자 지나도 글이 그대로)
      const 모습 = () => 셈(`(${됨}) && document.readyState === 'complete' ? document.body.innerHTML : ''`).catch(() => '');
      await 될때까지(`${길} ${w}: 다 그려지기`, async () => { if (브.남은부름(sessionId)) return false; const 앞 = await 모습(); if (!앞) return false; await 잠깐(100); return 앞 === await 모습() && !브.남은부름(sessionId); });
      const r = await 셈(재기);
      t.diagnostic(`${decodeURIComponent(길)} ${w}: 짚은 것 ${r.수} · 가림 ${r.가림.length} · 넘침 ${r.넘침} · 가장 낮은 링크 ${r.낮은}px · 길이 ${r.길이}`);
      assert.deepEqual([r.가림.slice(0, 5), r.가림.length, r.넘침], [[], 0, 0], `${길} ${w}`);
      await 브.보냄('Target.closeTarget', { targetId });
    }
  } finally { await 브.끔(); await 서버.close(); }
});
