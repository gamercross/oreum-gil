// 버튼을 눌렀을 때 화면의 값이 바뀌는지 본다. 바깥 패키지 없이, 화면 모듈이 쓰는 만큼만 흉내 낸 DOM으로 돌린다.
//   자료는 ?demo=1의 지어낸 캐릭터(server/demo.js)를 서버 길 그대로 받아 쓴다. 넥슨은 부르지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import fs from 'node:fs';

// 화면이 쓰는 「/lib/…」 「/view.js」 주소를 저장소 파일로 잇는다
registerHooks({
  resolve(말, 곳, 다음) {
    if (!말.startsWith('/') || !곳.parentURL || !/\/(web|lib)\//.test(곳.parentURL)) return 다음(말, 곳);
    return 다음(new URL(말.startsWith('/lib/') ? '..' + 말 : '../web' + 말, import.meta.url).href, 곳);
  },
});

class 칸 {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.on = {}; this.글 = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'value') this.value = String(v); if (k === 'checked') this.checked = true; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  get dataset() { return Object.fromEntries(Object.entries(this.attrs).filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5), v])); }
  set textContent(v) { this.글 = String(v); this.kids = []; }
  get textContent() { return this.글 + this.kids.map((c) => (typeof c === 'string' ? c : c.textContent)).join(' '); }
  append(...a) { this.kids.push(...a.map((c) => (c instanceof 칸 ? c : String(c)))); }
  addEventListener(이름, f) { this.on[이름] = f; }
  누름() { (this.on.click || this.onclick)(); }
  바꿈() { this.on.change(); }
  focus() {}
  모두(고름) { return [this, ...this.kids.filter((c) => c instanceof 칸).flatMap((c) => c.모두(() => true))].filter(고름); }
}
const 창고 = new Map();
globalThis.localStorage = { getItem: (k) => 창고.get(k) ?? null, setItem: (k, v) => 창고.set(k, String(v)) };
globalThis.CSS = { escape: (s) => s };
globalThis.document = { createElement: (t) => new 칸(t), createElementNS: (_, t) => new 칸(t), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };

const { createApp } = await import('../server/worker.js');
const 묶음 = await import('../web/sections.js');
const { 저장 } = await import('../web/view.js');
const 셈 = await import('../lib/next.js');
const { 시험이름 } = await import('../lib/share.js');
const { 루트번호, 최소유튜버, 같이할일 } = await import('../lib/routes.js');
const 루트들 = 루트번호.map((id) => JSON.parse(fs.readFileSync(new URL(`../data/routes/${id}.json`, import.meta.url), 'utf8')));

const res = await createApp().fetch(new Request('https://x.test/api/climb?demo=1&name=' + encodeURIComponent(시험이름), { headers: { 'sec-fetch-site': 'same-origin' } }), {});
const 답 = await res.json();
const 맥락 = () => ({ 이름: 답.이름, s: 셈.상태(답), 목표id: 저장.목표(), 읽기만: false, 다시: () => {} });
const 화면 = (것) => { const e = new 칸('div'); e.append(...것.flat().filter(Boolean)); return e; };
const 찾기 = (뿌리, k, v) => 뿌리.모두((e) => e.attrs?.[k] === v)[0];

test('시험용 캐릭터를 받는다', () => { assert.equal(res.status, 200); assert.equal(답.이름, 시험이름); });

test('목표 버튼: 「챌린저」를 누르면 고른 것이 남고, 맨 위 한 줄 · 첫 주 끝 · 13주 · 낄 템 · 환산 컷이 그 값으로 바뀐다', () => {
  창고.clear();
  const 상자 = new 칸('div');
  for (const id of ['gm', 'ch']) { const b = new 칸('button'); b.setAttribute('data-goal', id); 상자.append(b); }
  상자.querySelectorAll = () => 상자.kids;
  const 보기 = () => {
    const c = 맥락();
    return {
      한줄: 셈.한줄(c.s, c.목표id, {}).앞, 첫주: 화면(묶음.일주일(c)).textContent.match(/첫 주 끝 \d+레벨 · \S+/)[0],
      주: 화면(묶음.시간줄(c)).textContent, 템: 화면(묶음.템(c)).textContent, 컷: 화면(묶음.환산칸(c, 답.능력치)).textContent.match(/컷: 헥사 환산 [\d,]+/)[0],
    };
  };
  묶음.목표단추(상자, () => {});
  const 그마 = 보기();
  상자.kids[1].누름();
  묶음.목표단추(상자, () => {});
  const 챌 = 보기();
  assert.equal(저장.목표(), 'ch');
  assert.deepEqual(상자.kids.map((b) => b.getAttribute('aria-pressed')), ['false', 'true']);
  assert.deepEqual([그마.한줄, 챌.한줄], ['그랜드마스터까지 13레벨 · 102,200점 + 하드 힐데 · 환산 컷 50,000', '챌린저까지 13레벨 · 142,200점 + 익스트림 힐데 · 환산 컷 63,000']);
  assert.deepEqual([그마.첫주, 챌.첫주], ['첫 주 끝 274레벨 · 플래티넘', '첫 주 끝 276레벨 · 에메랄드']);
  assert.deepEqual([그마.컷, 챌.컷], ['컷: 헥사 환산 50,000', '컷: 헥사 환산 63,000']);
  assert.notEqual(그마.템, 챌.템);
  상자.kids[0].누름();
  assert.equal(저장.목표(), 'gm');
});

test('「했어요」: 누르면 그 줄이 빠지고 다음 것이 올라온다. 「되돌리기」로 돌아온다', () => {
  창고.clear();
  const 첫 = () => 화면(묶음.할일(맥락())).모두((e) => e.attrs?.class === 'what')[0].textContent;
  const 처음 = 첫();
  화면(묶음.할일(맥락())).모두((e) => e.attrs?.class === 'link done')[0].누름();
  assert.notEqual(첫(), 처음);
  찾기(화면(묶음.할일(맥락())), 'data-f', 'undo').누름();
  assert.equal(첫(), 처음);
});

test('1주차 체크 칸: 누르면 브라우저에 남는다', () => {
  창고.clear();
  const 칸들 = () => 화면(묶음.일주일(맥락())).모두((e) => e.tag === 'input' && !('disabled' in e.attrs));
  const 하나 = 칸들()[0];
  assert.ok(!하나.checked);
  하나.checked = true; 하나.바꿈();
  assert.equal(저장.했음(답.이름)[하나.attrs.id.replace('week ', '')], true);
  assert.equal(칸들().find((e) => e.attrs.id === 하나.attrs.id).checked, true);
});

test('가진 재화: 메소 · 솔 에르다를 적으면 살 것 · 모자란 것이 바뀌고 남는다', () => {
  창고.clear();
  const 글 = () => 찾기(화면(묶음.재화칸(맥락())), 'id', 'goods-now').textContent;
  const 적기 = (키, 값) => { const i = 찾기(화면(묶음.재화칸(맥락())), 'id', 'g-' + 키); i.value = 값; i.바꿈(); };
  const 전 = 글();
  assert.match(전, /억 메소 모자라요/);
  적기('메소', '30');
  assert.notEqual(글(), 전);
  assert.match(글(), /지금 살 수 있는 것 \d+개/);
  적기('에르다', '10'); 적기('조각', '300');
  assert.match(글(), /차례 앞에서 [1-9]\d*걸음까지 됨/);
  assert.equal(저장.재화(답.이름).메소, '30');
});

test('환산: 내 값을 적으면 목표 컷까지 남은 것이 나온다. 능력치가 있으면 추정도 나온다', () => {
  창고.clear();
  const 칸글 = () => 화면(묶음.환산칸(맥락(), 답.능력치)).textContent;
  assert.match(칸글(), /지금 추정 환산 [\d,]+/);
  assert.match(칸글(), /내 값을 적으면/);
  const i = 찾기(화면(묶음.환산칸(맥락(), 답.능력치)), 'id', 'hw'); i.value = '42000'; i.바꿈();
  assert.match(칸글(), /컷까지 8,000 모자라요/);
});

test('「이 루트로 해 볼래요」: 누르면 오늘 할 것이 그 길 차례로 바뀌고, 진도 한 줄이 나오고, 브라우저에 남는다', () => {
  창고.clear();
  // 화면과 같이: 저장된 것을 읽어 맥락을 새로 만든다
  const 루트맥락 = () => ({ ...맥락(), 루트들, 루트: 루트들.find((c) => c.id === 저장.루트(답.이름)) ?? null });
  const 누름 = (이름표) => 찾기(화면(묶음.루트카드들({ ...루트맥락(), 다시: () => {} })), 'data-f', 이름표).누름();
  const 할일글 = () => 화면(묶음.할일(루트맥락())).textContent;
  const 첫 = () => 화면(묶음.할일(루트맥락())).모두((e) => e.attrs?.class === 'what' && e.tag === 'span')[0].textContent;
  const 처음 = 첫();

  누름('route jimyeong-gm');
  assert.equal(저장.루트(답.이름), 'jimyeong-gm');
  assert.match(할일글(), /「지명 · 그랜드마스터」 길을 따르는 중/);
  assert.match(할일글(), /5일차 270레벨보다 2레벨 앞서요/);
  assert.equal(첫(), '하이퍼 스탯 사냥 · 보스 프리셋, 어빌리티 맞추기');

  // 그 길의 「했어요」도 남고 다음 것이 올라온다
  화면(묶음.할일(루트맥락())).모두((e) => e.attrs?.class === 'link done')[0].누름();
  assert.equal(첫(), '이벤트 링 옵션 맞추고 핑크빛 성배 사기');

  // 다른 길로 바꾸면 그 길의 차례, 목표도 따라간다
  누름('route jimyeong-ch');
  assert.equal(저장.목표(), 'ch');
  assert.equal(첫(), '보조무기 · 엠블렘부터 갖추기');

  // 티어 목표가 없는 길은 목표를 그대로 둔다
  누름('route daejang-hero');
  assert.equal(저장.목표(), 'ch');
  assert.equal(첫(), '펫 버프를 셋에 둘씩 걸기');

  // 같은 버튼을 다시 누르면 원래 계획
  누름('route daejang-hero');
  assert.equal(저장.루트(답.이름), null);
  assert.equal(첫(), 처음);
  assert.doesNotMatch(할일글(), /따르는 중/);
});

test('루트 비교표: 길 셋이 나란히, 줄마다 같음 · 다름', () => {
  const 표 = 화면(묶음.비교표(루트들));
  assert.deepEqual(표.모두((e) => e.tag === 'th' && e.attrs.scope === 'col').map((e) => e.textContent), ['견줄 것', ...루트들.map((c) => c.이름)]);
  assert.match(표.textContent, /다름/);
});

test('루트 카드를 하나도 못 받으면 빈 칸 대신 말을 보여 준다', () => {
  assert.match(화면(묶음.루트카드들({ ...맥락(), 루트들: [], 루트: null })).textContent, /받지 못했어요/);
  assert.match(화면(묶음.비교표([])).textContent, /받지 못했어요/);
});

test('자세히: 줄은 <details>이고 짧은 쪽에 무엇 · 까닭 · 출처 이름, 펼친 안에 링크가 있다', () => {
  창고.clear();
  const 줄 = 화면(묶음.템(맥락())).모두((e) => e.tag === 'details')[0];
  const [머리, 속] = 줄.kids;
  assert.equal(머리.tag, 'summary');
  assert.deepEqual(머리.kids.map((e) => e.attrs.class), ['what', 'why-line', 'from']);
  assert.ok(속.모두((e) => e.tag === 'a' && /^https:\/\//.test(e.attrs.href)).length >= 1);
});

// ── 받아 온 장비 · HEXA · 심볼 · 소식 ──
const 더답 = await (await createApp().fetch(new Request('https://x.test/api/climb?demo=1&more=1&name=' + encodeURIComponent(시험이름), { headers: { 'sec-fetch-site': 'same-origin' } }), {})).json();
const 더맥락 = () => ({ ...맥락(), 직업: 더답.직업, 장비: 더답.장비, 심볼: 더답.심볼, 헥사: 더답.헥사, 소식: 더답.소식, 오늘: '2026-12-21' });

test('오늘 할 것에 다음 강화와 새 소식이 들어가고, 「봤어요」를 누르면 그 소식이 빠진다', () => {
  창고.clear();
  const 보기 = () => 화면(묶음.할일(더맥락()));
  assert.match(보기().textContent, /다음 강화/);
  assert.match(보기().textContent, /HEXA · .+ 솔 에르다 \d+ · 조각 \d+/);
  assert.match(보기().textContent, /심볼 · 츄츄 아일랜드 11 → 12 .*132개 모임/);
  assert.match(보기().textContent, /새 이벤트 · 패치 .*\[시험용\] 겨울 출석 이벤트 .*이벤트 · 12\/17 ~ 1\/6까지/);
  찾기(보기(), 'data-f', 'news 이벤트 3').누름();
  assert.doesNotMatch(보기().textContent, /겨울 출석/);
  assert.match(보기().textContent, /클라이언트 패치/);
});

test('낄 템: 지금 낀 것과 목표가 나란히, 맨 위에 다음에 바꿀 부위 하나. 목표를 바꾸면 따라 바뀐다', () => {
  창고.clear();
  const 보기 = () => 화면(묶음.템(더맥락())).textContent;
  assert.match(보기(), /다음에 바꿀 부위 · 방어구 → 도전자 장비/);
  assert.match(보기(), /지금 · 지어낸 메달 · 에픽 .*목표 · 첫 주는 공짜 블랙 보조/);
  저장.목표쓰기('ch');
  assert.match(보기(), /목표 · 레전드리 2줄/);
  // 장비가 없으면(길 쪽 · 못 받음) 목표만
  assert.doesNotMatch(화면(묶음.템(맥락())).textContent, /지금 ·|다음에 바꿀/);
});

// ── 랭킹 통계 ──
const 통계 = await (await createApp().fetch(new Request('https://x.test/api/stats?demo=1', { headers: { 'sec-fetch-site': 'same-origin' } }), {})).json();

test('랭킹 상위와 유튜버 루트가 주차마다 나란히, 낄 템 줄에는 맞춘 사람 수', () => {
  창고.clear();
  const 표 = 화면(묶음.랭킹칸({ 통계, 루트들, 내: { 주: 1, 레벨: 272 } }));
  assert.deepEqual(표.모두((e) => e.tag === 'th' && e.attrs.scope === 'col').map((e) => e.textContent), ['주차', '랭킹 상위 중앙값', '범위', '나', '지명 · 그랜드마스터', '지명 · 챌린저']);
  assert.match(표.textContent, /1주차 .*레벨 \(20명\) .*272레벨 274레벨 276레벨/);
  assert.match(표.textContent, /티어가 없어/);
  assert.doesNotMatch(표.textContent, /랭커/);
  assert.match(화면(묶음.템({ ...더맥락(), 통계 })).textContent, /랭킹 상위 20명 가운데 \d+명이 맞음/);
  assert.doesNotMatch(화면(묶음.템(더맥락())).textContent, /랭킹 상위/);
  assert.match(화면(묶음.랭킹칸({})).textContent, /받는 중/);
  assert.match(화면(묶음.랭킹칸({ 통계: null })).textContent, /받지 못했어요/);
  assert.match(화면(묶음.랭킹칸({ 통계: { 없음: true, 말: '시즌 첫 랭킹은 내일부터' } })).textContent, /내일부터/);
});

test('해방 「내 보스」: 고른 적이 없으면 보스 장부를 따르고, 직접 고르면 그 뒤로는 그 고름만 쓴다', async () => {
  창고.clear();
  const { 해방칸 } = await import('../web/genesis.js');
  const 보기 = (깬) => 화면(해방칸({ ...맥락(), s: 셈.상태(답, 깬), 루트들, 다시: () => {} }));
  const 고름 = (뿌리, 이름) => 찾기(뿌리, 'data-f', 'gn-' + 이름).모두((e) => e.tag === 'option' && 'selected' in e.attrs && e.attrs.selected !== 'false')[0]?.attrs.value ?? '';
  const 깬 = [{ 이름: '스우', 난이도: '노멀' }];

  assert.equal(고름(보기([]), '데미안'), '하드'); // 장부가 비었으면 챌린저 길
  assert.equal(찾기(보기([]), 'id', 'gn-from'), undefined);
  assert.deepEqual([고름(보기(깬), '스우'), 고름(보기(깬), '데미안')], ['노멀', '']);
  assert.match(찾기(보기(깬), 'id', 'gn-from').textContent, /보스 장부/);

  // 흔적만 적으면 보스는 계속 장부를 따른다
  const have = 찾기(보기(깬), 'data-f', 'gn-have'); have.value = '100'; have.바꿈();
  assert.equal(저장.해방(답.이름).보스, undefined);
  assert.equal(고름(보기([...깬, { 이름: '윌', 난이도: '하드' }]), '윌'), '하드');

  // 보스를 직접 고르면 남고, 장부가 늘어도 바뀌지 않는다
  const s = 찾기(보기(깬), 'data-f', 'gn-데미안'); s.value = '노멀'; s.바꿈();
  assert.deepEqual(저장.해방(답.이름).보스, { '스우': '노멀', '데미안': '노멀' });
  assert.equal(고름(보기([{ 이름: '윌', 난이도: '하드' }]), '윌'), '');
  assert.equal(찾기(보기(깬), 'id', 'gn-from'), undefined);
});

test('랭킹 칸: 못 받은 것과 아직 랭킹이 없는 것을 다르게 말한다', () => {
  const 오류 = 화면(묶음.랭킹칸({ 통계: null })).textContent;
  const 없음 = 화면(묶음.랭킹칸({ 통계: { 주: [], 덜: false } })).textContent;
  assert.match(오류, /받지 못했어요/);
  assert.match(없음, /아직/);
  assert.doesNotMatch(없음, /받지 못했/);
});

test('내게 맞는 길: 하루 시간 · 메소 두 칸을 적으면 길 하나와 까닭 · 영상 자리 · 드는 돈이 나오고, 근거가 둘뿐인 것이 늘 보인다', () => {
  창고.clear();
  let 다시 = 0;
  const 맥 = () => ({ ...맥락(), 루트들, 루트: 루트들.find((c) => c.id === 저장.루트(답.이름)) ?? null, 다시: () => { 다시++; } });
  const 보기 = () => 화면(묶음.맞춤칸(맥()));
  const 글 = (id) => 찾기(보기(), 'id', id)?.textContent ?? null;
  const 적기 = (id, 값) => { const i = 찾기(보기(), 'id', id); i.value = 값; i.바꿈(); };
  const 한계 = '하루 시간과 메소를 둘 다 말한 영상은 지금 2편뿐이에요(지명 · 그랜드마스터, 지명 · 챌린저 · 모두 지명 님 영상). 그래서 답이 거의 늘 같을 수 있어요.';

  // 아무것도 안 적음: 권하지 않는다. 근거가 얇다는 말과 견주지 못한 길은 보인다
  assert.equal(글('fit-say'), '하루 시간을 적으면 골라 드려요.');
  assert.equal(글('fit-limit'), 한계);
  assert.match(글('fit-rest'), /^대장메린이 · 히어로 세팅, 맑음 · 13주 최소컷 해방: 영상이 하루 시간이나 메소를 숫자로 말하지 않아 견주지 못했어요/);
  assert.equal(글('fit-why'), null);
  assert.equal(찾기(보기(), 'data-f', 'fit-go'), undefined);

  // 메소만 적음: 그래도 권하지 않는다
  적기('fit-meso', '500');
  assert.equal(글('fit-say'), '하루 시간을 적으면 골라 드려요.');
  assert.equal(저장.재화(답.이름).메소, '500'); // 「가진 재화」의 메소 칸과 같은 값
  assert.equal(찾기(화면(묶음.재화칸(맥())), 'id', 'g-메소').value, '500');

  // 30분 · 0억: 없다고 하고 모자란 만큼을 말한다
  적기('fit-min', '30'); 적기('fit-meso', '0');
  assert.equal(글('fit-say'), '맞는 길이 아직 없어요');
  assert.equal(글('fit-others'), '지명 · 그랜드마스터: 30분 모자람 지명 · 챌린저: 90분 · 300억 모자람');
  assert.equal(찾기(보기(), 'data-f', 'fit-go'), undefined);
  assert.equal(글('fit-limit'), 한계);

  // 120분 · 300억: 챌린저 길, 까닭 세 줄과 영상의 그 자리
  적기('fit-min', '120'); 적기('fit-meso', '300');
  assert.equal(저장.하루(답.이름), '120');
  assert.equal(글('fit-say'), '「지명 · 챌린저」 길을 권해요');
  const 왜 = 찾기(보기(), 'id', 'fit-why');
  assert.match(왜.textContent, /하루 120분 ≥ 영상 120분 · 「2시간\(4소재\)」/);
  assert.match(왜.textContent, /메소 300억 ≥ 영상 300억 · 「초기 300억, 시즌에 적어도 1,000억」/);
  assert.match(왜.textContent, /드는 돈 · 패스 모두 · 웰컴 · 모멘텀 패스 2종 × 2, MVP 실버/);
  assert.deepEqual(왜.모두((e) => e.tag === 'a').map((a) => [a.textContent, a.attrs.href]), [['영상 4:00', 'https://youtu.be/4Oeew0rcJOU?t=240'], ['영상 1:09', 'https://youtu.be/4Oeew0rcJOU?t=69'], ['영상 1:29', 'https://youtu.be/4Oeew0rcJOU?t=89']]);
  assert.match(글('fit-note'), /확인한 사실이 아니에요\. 이 영상은 시즌 28일차까지의 안내이고, 오늘은 시즌 \d+일차예요\./);
  assert.match(글('fit-others'), /지명 · 그랜드마스터: 이 길도 맞아요\(영상 60분 · 0억\)/); // 권한 길이 싫으면 고를 다른 길
  assert.match(보기().textContent, /이 차례는 오름길이 정한 것이라 근거가 없어요/);
  assert.equal(글('fit-limit'), 한계);

  // 「이 루트로 해 볼래요」: 그 길로 바뀌고 목표도 챌린저로. 다시 그리면 단추 대신 따르는 중이라고 한다
  const 전 = 다시;
  찾기(보기(), 'data-f', 'fit-go').누름();
  assert.equal(저장.루트(답.이름), 'jimyeong-ch');
  assert.equal(저장.목표(), 'ch');
  assert.ok(다시 > 전);
  assert.equal(찾기(보기(), 'data-f', 'fit-go'), undefined);
  assert.match(보기().textContent, /지금 이 길을 따르는 중이에요/);
  // 다른 맞는 길을 고를 수도 있다
  찾기(보기(), 'data-f', 'fit-go jimyeong-gm').누름();
  assert.equal(저장.루트(답.이름), 'jimyeong-gm');

  // 시간으로 적은 것 같으면(24보다 작으면) 분으로 적으라고 알리고, 숫자가 아니면 그렇게 말한다
  적기('fit-min', '2');
  assert.equal(글('fit-unit'), '시간이 아니라 분으로 적어요. 2시간이면 120이에요.');
  assert.equal(글('fit-say'), '맞는 길이 아직 없어요');
  적기('fit-min', '-5');
  assert.equal(글('fit-say'), '하루 시간은 숫자(분)로 적어 주세요.');
  assert.equal(글('fit-unit'), null);

  // 메소를 지우면 0억으로 보고, 메소가 드는 길에는 「필요(안 적음)」
  적기('fit-min', '180'); 적기('fit-meso', '');
  assert.equal(글('fit-say'), '「지명 · 그랜드마스터」 길을 권해요');
  assert.match(글('fit-why'), /메소 안 적음\(0억으로 봄\) ≥ 영상 0억/);
  assert.match(글('fit-why'), /사냥 1시간만 셈 · 일일 퀘스트 시간은 영상에 없음/);
  assert.equal(글('fit-others'), '지명 · 챌린저: 메소 300억 필요(안 적음)');
});

test('내게 맞는 길: 권한 길의 영상이 한 경고가 까닭 바로 아래에 그 자리 링크와 함께 나오고, 경고가 없는 길에는 빈 줄도 없다', () => {
  창고.clear();
  const 보기 = (분, 억, 길들 = 루트들) => { 저장.하루쓰기(답.이름, 분); 저장.재화쓰기(답.이름, { 메소: 억 }); return 화면(묶음.맞춤칸({ ...맥락(), 루트들: 길들, 루트: null })); };
  const 링크들 = (e) => e.모두((x) => x.tag === 'a').map((a) => [a.textContent, a.attrs.href]);

  // 120분 · 300억: 챌린저 길을 권하고, 까닭 바로 다음이 경고 한 줄
  const 챌 = 보기('120', '300'), 경고 = 찾기(챌, 'id', 'fit-warn');
  assert.equal(찾기(챌, 'id', 'fit-say').textContent, '「지명 · 챌린저」 길을 권해요');
  assert.equal(경고.kids.length, 1);
  assert.match(경고.textContent, /300억으로도 1주차 필수 장비를 다 사기 어렵다고 해요/);
  assert.deepEqual(링크들(경고), [['영상 9:13', 'https://youtu.be/4Oeew0rcJOU?t=553']]);
  assert.equal(챌.kids.indexOf(경고), 챌.kids.indexOf(찾기(챌, 'id', 'fit-why')) + 1);

  // 경고가 없는 길(그랜드마스터) · 권함이 없을 때 · 경고가 빈 목록일 때: 칸이 아예 없다
  const 그 = 보기('60', '0');
  assert.equal(찾기(그, 'id', 'fit-say').textContent, '「지명 · 그랜드마스터」 길을 권해요');
  assert.equal(찾기(그, 'id', 'fit-warn'), undefined);
  assert.equal(그.kids[그.kids.indexOf(찾기(그, 'id', 'fit-why')) + 1].attrs.id, 'fit-note');
  assert.equal(찾기(보기('30', '0'), 'id', 'fit-warn'), undefined);
  assert.equal(찾기(보기('120', '300', 루트들.map((c) => ({ ...c, 경고: [] }))), 'id', 'fit-warn'), undefined);

  // 카드 데이터로 나온다: 다른 카드에 경고가 생기면 같은 자리에 나온다
  const 더한 = 루트들.map((c) => (c.id === 'jimyeong-gm' ? { ...c, 경고: [{ 말: '지어낸 경고', 시각: '1:00' }] } : c));
  assert.match(찾기(보기('60', '0', 더한), 'id', 'fit-warn').textContent, /지어낸 경고/);
});

test('루트 카드 속: 경고가 있는 영상에만 그 글 그대로와 영상 자리가 나오고, 없는 영상에는 빈 줄도 없다', () => {
  창고.clear();
  const 있어야 = {
    'jimyeong-gm': [],
    'jimyeong-ch': [['300억으로도 1주차 필수 장비를 다 사기 어렵다고 해요', '영상 9:13', 'https://youtu.be/4Oeew0rcJOU?t=553']],
    'daejang-hero': [],
    'malgeum-genesis': [
      ['한 주라도 비면 못 해요: 13주 누적 6,582, 해방에 6,500', '영상 16:07', 'https://youtu.be/MQ7jssihsnE?t=967'],
      ['2인 이상 해방 퀘스트는 최종 데미지가 줄어요(테스트월드 211 · 본 서버 확인 전 · 공식이 이김)', '영상 14:49', 'https://youtu.be/MQ7jssihsnE?t=889'],
    ],
  };
  assert.deepEqual(루트들.map((c) => c.id), Object.keys(있어야));
  // 카드 속은 차례가 정해져 있다: 영상 줄 → (있으면) 경고 → 「하루 시간」으로 시작하는 전제
  const 속 = (길들, id, 읽기만) => 화면(묶음.루트카드들({ ...맥락(), 루트들: 길들, 루트: null, 읽기만 }))
    .모두((e) => e.tag === 'details' && e.kids[0].attrs['data-f'] === 'card ' + id)[0].kids[1].kids.filter((e) => e instanceof 칸);
  const 전제인가 = (e) => /^\s*하루 시간 · /.test(e.textContent);
  for (const 읽기만 of [false, true]) { // 캐릭터 쪽 · 시즌 길
    for (const [id, 줄들] of Object.entries(있어야)) {
      const 칸들 = 속(루트들, id, 읽기만);
      if (!줄들.length) { assert.ok(전제인가(칸들[1]), id); continue; }
      assert.deepEqual(칸들[1].kids.map((li) => { const a = li.모두((e) => e.tag === 'a'); return [li.모두((e) => e.tag === 'strong')[0]?.textContent.trim(), a[0]?.textContent, a[0]?.attrs.href]; }), 줄들, id);
      assert.ok(전제인가(칸들[2]), id);
    }
  }
  // 경고가 빈 목록이어도 빈 칸을 만들지 않는다
  assert.ok(전제인가(속(루트들.map((c) => ({ ...c, 경고: [] })), 'jimyeong-ch', false)[1]));
});

test('내게 맞는 길: 읽기만 하는 쪽과 카드를 못 받은 때에는 나오지 않고, 적은 것은 캐릭터마다 따로 남는다', () => {
  창고.clear();
  assert.deepEqual(묶음.맞춤칸({ ...맥락(), 루트들, 루트: null, 읽기만: true }), []);
  assert.deepEqual(묶음.맞춤칸({ ...맥락(), 루트들: [], 루트: null }), []);
  저장.하루쓰기('가', '90');
  assert.equal(저장.하루('가'), '90');
  assert.equal(저장.하루('나'), '');
  assert.deepEqual(Object.keys(JSON.parse(창고.get('oreum:day:v1'))), ['가']);
});

const 줄칸 = (e) => e.모두((x) => x.tag === 'details' && x.attrs.class === 'item');
const 첫줄 = (d) => d.모두((x) => x.attrs.class === 'what')[0].textContent;
test('뭘 하면 되나: 줄마다 첫 줄은 무엇을 · 언제쯤, 몇 편 · 몇 명은 그 아래 근거, 펼치면 영상 시각 링크', () => {
  const 전체 = 화면(묶음.할일칸(루트들, 2)), 줄들 = 줄칸(전체), 셈값 = 같이할일(루트들, 2);
  assert.match(전체.textContent, /영상 4편\(유튜버 3명\)/);
  assert.match(전체.kids[0].textContent, /내 목표와 같은 길의 때를 보세요/);
  assert.match(전체.textContent, /확인한 사실이 아니/);
  assert.match(전체.textContent, /초안이고, 아직 사람이 확인하지 않았어요/);
  assert.equal(줄들.length, 셈값.length);
  assert.ok(줄들.length > 3);
  줄들.forEach((d, i) => {
    assert.equal(첫줄(d), `${셈값[i].말} · ${셈값[i].언제}`);
    assert.match(첫줄(d), /기 · (\d+일차|\d+주차|때는 안 나와요|.+ 길은 .+ · .+ 길은 .+)$/);
    assert.doesNotMatch(첫줄(d), /편 가운데|유튜버/);
    assert.match(d.모두((x) => x.attrs.class === 'why-line')[0].textContent, /^근거 · 영상 4편 가운데 \d편 · 유튜버 \d명( · 때는 .+ 길 영상에만? 나와요)?( · 「.+」은 .+ 영상의 말이에요)?$/);
    const 링크들 = d.모두((e) => e.tag === 'a');
    assert.ok(링크들.length >= 2 && 링크들.every((a) => /^https:\/\/youtu\.be\/[\w-]{11}\?t=\d+$/.test(a.attrs.href)));
  });
  assert.deepEqual(전체.모두((e) => e.tag === 'details' && e.attrs.class === 'fold').map((d) => d.kids[0].textContent.trim()), [`다음 할 일 ${셈값.length - 3}가지 더`]);
});

test('뭘 하면 되나: Map.groupBy가 없는 옛 브라우저에서도 이 칸과 루트 카드가 그대로 나온다', () => {
  const 그리기 = () => [묶음.할일칸(루트들, 2), 묶음.루트카드들({ 루트들, 루트: null, 읽기만: true })].map((x) => 화면(x).textContent);
  const 있을때 = 그리기(), 둔것 = [[Map, Map.groupBy], [Object, Object.groupBy]];
  try {
    for (const [곳] of 둔것) delete 곳.groupBy;
    assert.equal(Map.groupBy, undefined);
    assert.deepEqual(그리기(), 있을때);
  } finally { for (const [곳, f] of 둔것) if (f) Object.defineProperty(곳, 'groupBy', { value: f, writable: true, configurable: true }); }
  assert.match(있을때[0], /챌린저 길의 때는 아직 「제네시스 무기 해방 끝내기」 한 줄에만 나와요/);
});

test('뭘 하면 되나: 몇 명부터를 바꾸면 줄과 화면 글이 같이 바뀐다', () => {
  assert.equal(화면(묶음.할일칸(루트들)).textContent, 화면(묶음.할일칸(루트들, 최소유튜버)).textContent);
  const 셋 = structuredClone(루트들);
  셋[3].표시.줄.push(structuredClone(셋[2].표시.줄.find((m) => m.할일 === 'hexa'))); // 셋째 유튜버도 말한 것으로
  const 칸3 = 화면(묶음.할일칸(셋, 3));
  assert.match(칸3.textContent, /유튜버 3명 이상이 같이/);
  assert.doesNotMatch(칸3.textContent, /유튜버 2명/);
  assert.deepEqual(줄칸(칸3).map(첫줄).map((x) => x.slice(0, 4)), ['HEXA']);
  assert.match(화면(묶음.할일칸(루트들, 3)).textContent, /유튜버 3명 이상이 같이 하라고 한 일이 아직 없어요/);
});

test('뭘 하면 되나: 표시 없는 카드는 세지 않고 없다고 알린다. 카드를 못 받은 것과 가려 말한다', () => {
  const 빠진 = structuredClone(루트들); delete 빠진[3].표시;
  const 글 = 화면(묶음.할일칸(빠진, 2)).textContent;
  assert.match(글, /세지 않은 영상 1편: 맑음 · 13주 최소컷 해방/);
  assert.match(글, /영상 3편 가운데 2편/);
  for (const c of 빠진) delete c.표시;
  const 다없음 = 화면(묶음.할일칸(빠진, 2)).textContent;
  assert.match(다없음, /세지 않은 영상 4편/);
  assert.match(다없음, /아직 없어요/);
  assert.match(화면(묶음.할일칸([])).textContent, /받지 못했어요/);
  assert.doesNotMatch(화면(묶음.할일칸(루트들, 2)).textContent, /세지 않은/);
});
