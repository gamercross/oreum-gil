// 스펙 셈: 환산(추정) · 무엇을 올리면 몇 % · 크리티컬 확률 · 하이퍼 스탯. 성장 기록 도구의 순수 함수를 그대로 옮겼다.
// 파일 · 인터넷 · 화면을 건드리지 않는다. 결과는 모두 추정이고 공식 환산이 아니다.
import { 스펙표 as 기본표 } from './spec-table.js';
import { 주들 } from './guide.js';

const 있음 = (v) => v !== null && v !== undefined && !(typeof v === 'number' && Number.isNaN(v));

  // ── 스펙 올리기 셈 ──
  var 하이퍼누적기본 = [1, 3, 7, 15, 25, 40, 60, 85, 115, 150, 200, 265, 345, 440, 550];
  var 드링크누적기본 = [1, 4, 11, 25, 45, 70];
  var 드링크크확기본 = [5, 10, 15, 20, 25, 30];

  function 방무합(a, b) { return 1 - (1 - a) * (1 - b); }
  // 둘 다 비율로 받는다(100% = 1)
  function 평균크리(크확값, 크뎀값) {
    var cr = Number(크확값) || 0, cd = Number(크뎀값) || 0;
    var c = Math.min(Math.max(0, cr), 1);
    return c === 1 ? 1.35 + cd : 1 + c * (0.35 + cd);
  }
  function 드링크레벨(선인장, 스펙표) {
    var 누적 = (스펙표 && 스펙표.드링크 && 스펙표.드링크.누적비용) || 드링크누적기본;
    var 값표 = (스펙표 && 스펙표.드링크 && 스펙표.드링크.선인장종류 && 스펙표.드링크.선인장종류['크리티컬 확률'].값) || 드링크크확기본;
    var 가진 = Math.max(0, Number(선인장) || 0), lv = 0;
    for (var i = 0; i < 누적.length; i++) if (가진 >= 누적[i]) lv = i + 1;
    return { 레벨: lv, 값: lv ? 값표[lv - 1] : 0, 쓴선인장: lv ? 누적[lv - 1] : 0, 남은선인장: 가진 - (lv ? 누적[lv - 1] : 0) };
  }
  function 하이퍼총포인트(레벨) {
    var lv = Math.min(300, Math.floor(Number(레벨) || 0)); // 하이퍼 스탯 포인트는 300레벨까지만 준다(공식 818, 끝 레벨은 350). 큰 수가 와도 셈이 끝나게
    if (lv < 140) return 0;
    var 합pt = 0;
    for (var l = 140; l <= lv; l++) 합pt += Math.floor((l - 140) / 10) + 3;
    return 합pt;
  }
  function 하이퍼수치(스펙표, 종류이름, lv) {
    if (!lv || lv <= 0) return 0;
    var 종 = 스펙표 && 스펙표.하이퍼스탯 && 스펙표.하이퍼스탯.종류 && 스펙표.하이퍼스탯.종류[종류이름];
    if (종 && 종.값) return 종.값[Math.min(lv, 종.값.length) - 1] || 0;
    if (종류이름 === 'STR' || 종류이름 === 'DEX' || 종류이름 === 'INT' || 종류이름 === 'LUK') return 30 * lv;
    if (종류이름 === '크리티컬 확률' || 종류이름 === '상태 이상 내성') return lv <= 5 ? lv : 5 + 2 * (lv - 5);
    if (종류이름 === '크리티컬 데미지') return lv;
    if (종류이름 === '방어율 무시' || 종류이름 === '데미지' || 종류이름 === '공격력/마력') return 3 * lv;
    if (종류이름 === '보스 몬스터 공격 시 데미지 증가' || 종류이름 === '일반 몬스터 공격 시 데미지 증가') return lv <= 5 ? 3 * lv : 15 + 4 * (lv - 5);
    if (종류이름 === '획득 경험치') return lv <= 10 ? 0.5 * lv : 5 + (lv - 10);
    return 0;
  }
  function 하이퍼쓴포인트(프리셋, 스펙표) {
    var 누적 = (스펙표 && 스펙표.하이퍼스탯 && 스펙표.하이퍼스탯.누적비용) || 하이퍼누적기본;
    if (!프리셋) return 0;
    if (Array.isArray(프리셋)) return 프리셋.reduce(function (t, x) { var l = Number(x.stat_level || x.레벨) || 0; return t + (l > 0 ? 누적[l - 1] : 0); }, 0);
    return Object.keys(프리셋).reduce(function (t, k) { var l = Number(프리셋[k]) || 0; return t + (l > 0 ? 누적[l - 1] : 0); }, 0);
  }

  function 크확셈(상태, 스펙표) {
    var st = 상태 || {}, 직 = (스펙표 && 스펙표[st.직업 || '히어로']) || (스펙표 && 스펙표.히어로) || null;
    var 기본값 = (스펙표 && 스펙표.기본 && 스펙표.기본.기본크확 && 스펙표.기본.기본크확.값) || 5;
    var 버프표 = (스펙표 && 스펙표.기본 && 스펙표.기본.챌린저스버프) || {};
    var 챌버프 = st.챌섭 === false ? 0 : ((버프표.티어별크확 && 버프표.티어별크확[st.티어]) || 버프표.크확 || 30);
    var 패시브들 = (직 && 직.크확 && 직.크확.패시브) || [{ 이름: '웨폰 마스터리(2차 10레벨)', 값: 15 }, { 이름: '찬스 어택(3차 10레벨)', 값: 20 }];
    var 효과끝날 = ((스펙표 && 스펙표.드링크 && 스펙표.드링크.효과끝) || '2027-02-24T23:59').slice(0, 10);
    var 주번호 = null;
    if (있음(st.주)) { var wm = String(st.주).match(/(\d+)/); if (wm) 주번호 = Number(wm[1]); }
    var 주계획 = 주번호 && 스펙표 && 스펙표.드링크 && 스펙표.드링크.주별선인장계획 ? 스펙표.드링크.주별선인장계획[주번호 - 1] : null;
    var 드링크끝남 = false;
    if (st.날짜) {
      var dStr = String(st.날짜);
      드링크끝남 = dStr.length > 10 ? dStr > ((스펙표 && 스펙표.드링크 && 스펙표.드링크.효과끝) || '2027-02-24T23:59') : dStr.slice(0, 10) > 효과끝날;
    } else if (주계획) 드링크끝남 = !주계획.드링크켜짐;
    else if (주번호) 드링크끝남 = 주번호 >= 11;

    var 값표 = (스펙표 && 스펙표.드링크 && 스펙표.드링크.선인장종류 && 스펙표.드링크.선인장종류['크리티컬 확률'].값) || 드링크크확기본;
    var 드레벨 = 0, 드원래 = 0, 선인장정보 = null;
    if (있음(st.드링크레벨)) {
      드레벨 = Math.max(0, Math.min(6, Math.floor(Number(st.드링크레벨))));
      드원래 = 드레벨 ? 값표[드레벨 - 1] : 0;
    } else if (있음(st.선인장)) {
      선인장정보 = 드링크레벨(st.선인장, 스펙표);
      드레벨 = 선인장정보.레벨; 드원래 = 선인장정보.값;
    } else if (주계획) {
      선인장정보 = 드링크레벨(주계획.누적, 스펙표);
      드레벨 = 선인장정보.레벨; 드원래 = 선인장정보.값;
    } else if (주번호) {
      var 어림선 = 주번호 <= 3 ? 주번호 * 25 : 주번호 === 4 ? 75 : Math.min(200, (주번호 - 1) * 25);
      선인장정보 = 드링크레벨(어림선, 스펙표);
      드레벨 = 선인장정보.레벨; 드원래 = 선인장정보.값;
    }

    var 바탕줄 = [{ 이름: '기본', 값: 기본값 }];
    패시브들.forEach(function (p) { 바탕줄.push({ 이름: p.이름, 값: p.값 }); });
    if (챌버프) 바탕줄.push({ 이름: '챌린저스 월드 버프', 값: 챌버프 });
    if (st.샤프아이즈) 바탕줄.push({ 이름: '샤프 아이즈(파티)', 값: 20 });
    else if (st.쓸만한샤프) 바탕줄.push({ 이름: '쓸만한 샤프 아이즈(5차)', 값: 10 });
    if (st.도미네이터) 바탕줄.push({ 이름: '15성 도미네이터 펜던트(+6%는 확인 못 함)', 값: 6 });
    var 하이퍼값 = 있음(st.하이퍼) ? Number(st.하이퍼) : 있음(st.하이퍼레벨) ? 하이퍼수치(스펙표, '크리티컬 확률', Number(st.하이퍼레벨)) : 0;
    if (하이퍼값 > 0) 바탕줄.push({ 이름: '하이퍼 스탯' + (있음(st.하이퍼레벨) && st.하이퍼레벨 > 0 ? '(' + st.하이퍼레벨 + '레벨)' : ''), 값: 하이퍼값 });
    if (Number(st.어빌) > 0) 바탕줄.push({ 이름: '어빌리티', 값: Number(st.어빌) });
    if (Number(st.잠재) > 0) 바탕줄.push({ 이름: '장비 잠재능력', 값: Number(st.잠재) });
    if (Number(st.비약) > 0) 바탕줄.push({ 이름: '집중의 비약(소비)', 값: Number(st.비약) });
    if (Number(st.기타) > 0) 바탕줄.push({ 이름: '기타', 값: Number(st.기타) });

    var 바탕합 = 바탕줄.reduce(function (t, x) { return t + x.값; }, 0);
    var 드링크값 = 드링크끝남 ? 0 : 드원래;
    var 어디서 = 바탕줄.slice();
    if (드링크값 > 0) 어디서.push({ 이름: '스페셜 드링크(' + 드레벨 + '레벨)', 값: 드링크값 });
    var 맺음 = function (s) { return { 합: s, 적용: Math.min(100, s), 모자람: Math.max(0, 100 - s), 넘침: Math.max(0, s - 100) }; };
    var 지금맺 = 맺음(바탕합 + 드링크값);
    return {
      합: 지금맺.합, 적용: 지금맺.적용, 모자람: 지금맺.모자람, 넘침: 지금맺.넘침,
      드링크레벨: 드레벨, 드링크값: 드링크값, 드링크원래값: 드원래, 드링크끝남: 드링크끝남, 선인장정보: 선인장정보,
      어디서: 어디서, 바탕합: 바탕합, 전224: 맺음(바탕합 + 드원래), 뒤224: 맺음(바탕합)
    };
  }

  var 주스탯넷 = ['STR', 'DEX', 'INT', 'LUK'];
  function 스탯읽기(stat) {
    if (!stat) return null;
    if (Array.isArray(stat.final_stat)) {
      var sv = function (nm) { var f = stat.final_stat.find(function (s) { return s.stat_name === nm; }); return f && 있음(f.stat_value) && f.stat_value !== '' ? Number(f.stat_value) : null; };
      var map = {}; 주스탯넷.forEach(function (k) { map[k] = sv(k) || 0; });
      var 순 = 주스탯넷.slice().sort(function (x, y) { return map[y] - map[x]; });
      var 주 = 순[0], 부 = 순[1];
      return {
        주스탯이름: 주, 부스탯이름: 부, 주스탯: map[주], 부스탯: map[부], 스탯들: map,
        공마: 주 === 'INT' ? (sv('마력') || 0) : (sv('공격력') || 0), 공격력: sv('공격력') || 0, 마력: sv('마력') || 0,
        데미지: sv('데미지') || 0, 보공: sv('보스 몬스터 데미지') || 0, 일공: sv('일반 몬스터 데미지') || 0,
        크확: 있음(sv('크리티컬 확률')) ? sv('크리티컬 확률') : null, 크뎀: sv('크리티컬 데미지') || 0,
        방무: sv('방어율 무시') || 0, 최종: sv('최종 데미지') || 0, 공마퍼: 0, 주스탯퍼: 0
      };
    }
    var 주이름 = stat.주스탯이름 || 'STR', 부이름 = stat.부스탯이름 || (주이름 === 'DEX' ? 'STR' : 'DEX');
    var 주값 = Number(stat.주스탯 != null ? stat.주스탯 : stat[주이름]) || 0;
    var 부값 = Number(stat.부스탯 != null ? stat.부스탯 : stat[부이름]) || 0;
    var 스맵 = { STR: 0, DEX: 0, INT: 0, LUK: 0 }; 스맵[주이름] = 주값; 스맵[부이름] = 부값;
    var 공 = Number(주이름 === 'INT' ? (stat.마력 != null ? stat.마력 : stat.공마) : (stat.공격력 != null ? stat.공격력 : stat.공마)) || 0;
    return {
      주스탯이름: 주이름, 부스탯이름: 부이름, 주스탯: 주값, 부스탯: 부값, 스탯들: 스맵,
      공마: 공, 공격력: Number(stat.공격력 != null ? stat.공격력 : 공) || 0, 마력: Number(stat.마력 != null ? stat.마력 : 공) || 0,
      데미지: Number(stat.데미지) || 0, 보공: Number(stat['보스 데미지'] != null ? stat['보스 데미지'] : stat['보스 몬스터 데미지'] != null ? stat['보스 몬스터 데미지'] : stat.보공) || 0,
      일공: Number(stat['일반 몬스터 데미지'] != null ? stat['일반 몬스터 데미지'] : stat.일공) || 0,
      크확: 있음(stat['크리티컬 확률']) ? Number(stat['크리티컬 확률']) : 있음(stat.크확) ? Number(stat.크확) : null,
      크뎀: Number(stat['크리티컬 데미지'] != null ? stat['크리티컬 데미지'] : stat.크뎀) || 0,
      방무: Number(stat['방어율 무시'] != null ? stat['방어율 무시'] : stat.방무) || 0,
      최종: Number(stat['최종 데미지'] != null ? stat['최종 데미지'] : stat.최종) || 0,
      공마퍼: Number(stat.공마퍼) || 0, 주스탯퍼: Number(stat.주스탯퍼) || 0
    };
  }
  function 스탯API모양(stat) {
    if (stat && Array.isArray(stat.final_stat)) return stat;
    var s = 스탯읽기(stat); if (!s) return { final_stat: [] };
    var fs = [
      { stat_name: 'STR', stat_value: String(s.스탯들.STR) },
      { stat_name: 'DEX', stat_value: String(s.스탯들.DEX) },
      { stat_name: 'INT', stat_value: String(s.스탯들.INT) },
      { stat_name: 'LUK', stat_value: String(s.스탯들.LUK) },
      { stat_name: '공격력', stat_value: String(s.공격력) },
      { stat_name: '마력', stat_value: String(s.마력) },
      { stat_name: '데미지', stat_value: String(s.데미지) },
      { stat_name: '보스 몬스터 데미지', stat_value: String(s.보공) },
      { stat_name: '일반 몬스터 데미지', stat_value: String(s.일공) },
      { stat_name: '크리티컬 데미지', stat_value: String(s.크뎀) },
      { stat_name: '방어율 무시', stat_value: String(s.방무) },
      { stat_name: '최종 데미지', stat_value: String(s.최종) }
    ];
    if (있음(s.크확)) fs.push({ stat_name: '크리티컬 확률', stat_value: String(s.크확) });
    return { final_stat: fs };
  }
  function 기본환산폴백(apiStat, bossDef) {
    var bd = 있음(bossDef) ? bossDef : 1, s = 스탯읽기(apiStat);
    var defT = function (ig) { return Math.max(0, 1 - bd * (1 - ig / 100)); };
    var statTerm = 4 * s.주스탯 + s.부스탯, dmg = s.데미지 + s.보공;
    var K = statTerm * s.공마 * (1 + dmg / 100) * (1.35 + s.크뎀 / 100) * defT(s.방무) * (1 + s.최종 / 100);
    var refO = 1000 * 2 * 1.85 * defT(80) * 1;
    return { 주스탯: s.주스탯이름, 주스탯값: s.주스탯, 부스탯: s.부스탯이름, 부스탯값: s.부스탯, 공마: s.공마, 데미지합: dmg, 크뎀: s.크뎀, 방무: s.방무, 최종: s.최종, 방무항: defT(s.방무), K: K, 환산: refO > 0 ? K / refO / 4 : 0 };
  }
  function 환산셈(stat, 보스방어, 옵, hwansanFn) {
    var bd = 있음(보스방어) ? Number(보스방어) : 1, o = 옵 || {}, api = 스탯API모양(stat), s = 스탯읽기(stat);
    var 옛 = (hwansanFn || 기본환산폴백)(api, bd);
    var 크확퍼 = 있음(o.크확) ? Number(o.크확) : 있음(s && s.크확) ? s.크확 : 100;
    var cr = Math.min(Math.max(0, 크확퍼 / 100), 1), cd = 옛.크뎀 / 100;
    var 배율 = cr === 1 ? 1 : 평균크리(cr, cd) / (1.35 + cd);
    var 크확환산 = 배율 === 1 ? 옛.환산 : 옛.환산 * 배율;
    var 크확K = 배율 === 1 ? 옛.K : 옛.K * 배율;
    return {
      상태: '추정', 보스방어율: bd, 크확: 크확퍼, 크리배율: 배율,
      옛환산: 옛.환산, 크확환산: 크확환산, 환산: 옛.환산, 크확포함환산: 크확환산,
      옛K: 옛.K, 크확K: 크확K, 상세: 옛
    };
  }

  function 올리면셈(stat, 보스방어, 옵) {
    var o = 옵 || {};
    if (Array.isArray(보스방어)) {
      var 묶 = {}; 보스방어.forEach(function (b) { 묶[b] = 올리면셈(stat, b, o); }); return 묶;
    }
    var bd = 있음(보스방어) ? Number(보스방어) : 1, s = 스탯읽기(stat);
    if (!s || !s.주스탯 || !s.공마) return [];
    var cr = (있음(o.크확) ? Number(o.크확) : 있음(s.크확) ? s.크확 : 100) / 100;
    var cd = s.크뎀 / 100, statT = 4 * s.주스탯 + s.부스탯, dmgT = 1 + (s.데미지 + s.보공) / 100;
    var critT = 평균크리(cr, cd);
    var defT = function (ig) { return Math.max(0, 1 - bd * (1 - ig / 100)); };
    var d0 = defT(s.방무), 공퍼 = 있음(o.공마퍼) ? Number(o.공마퍼) : s.공마퍼, 주퍼 = 있음(o.주스탯퍼) ? Number(o.주스탯퍼) : s.주스탯퍼;
    var 새방무 = 방무합(s.방무 / 100, 0.10) * 100, d1 = defT(새방무);
    var 방무오름 = d0 > 0 ? (d1 / d0 - 1) * 100 : d1 > 0 ? Infinity : 0;
    var 목록 = [
      { id: '주스탯+100', 이름: '주스탯 +100', 오름퍼: (4 * 100 * (1 + 주퍼 / 100) / statT) * 100, 비고: 주퍼 ? '주스탯% +' + 주퍼 + '% 반영' : '스탯% 미적용 기준(심볼·하이퍼·헥사)' },
      { id: '공격력+10', 이름: (s.주스탯이름 === 'INT' ? '공격력(마력) +10' : '공격력 +10'), 오름퍼: (10 * (1 + 공퍼 / 100) / s.공마) * 100, 비고: 공퍼 ? '공마% +' + 공퍼 + '% 반영' : '총공마 기준(공마%가 있으면 그만큼 더 오름)' },
      { id: '공격력+1%', 이름: '공격력 +1%', 오름퍼: (1 / (100 + 공퍼)) * 100, 비고: 공퍼 ? '기존 공마% ' + 공퍼 + '% 기준' : '기존 공마% 0% 상한(30% 있으면 +0.77%)' },
      { id: '데미지+10%', 이름: '데미지 +10%', 오름퍼: (0.10 / dmgT) * 100, 비고: '사냥·보스 모두 적용(보공과 합연산)' },
      { id: '보공+10%', 이름: '보공 +10%', 오름퍼: (0.10 / dmgT) * 100, 비고: '보스에만 적용(데미지와 합연산)' },
      { id: '크뎀+1%', 이름: '크뎀 +1%', 오름퍼: (평균크리(cr, cd + 0.01) / critT - 1) * 100, 비고: '크확 ' + Math.round(Math.min(1, Math.max(0, cr)) * 100) + '% 반영' },
      { id: '방무+10%', 이름: '방무 +10%', 오름퍼: 방무오름, 앞방무: s.방무, 뒤방무: Math.round(새방무 * 100) / 100, 방무부족: d0 === 0, 비고: d0 === 0 ? (d1 > 0 ? '방무 부족으로 0이던 딜이 들어감' : '보스 방어율 ' + (bd * 100) + '%에서 여전히 방무 부족') : '곱연산(' + s.방무 + '% → ' + (Math.round(새방무 * 100) / 100) + '%), 보스 방어율 ' + Math.round(bd * 100) + '%' },
      { id: '최종데미지+5%', 이름: '최종 데미지 +5%', 오름퍼: 5, 비고: '곱연산이라 스펙과 무관하게 +5.00%' },
      { id: '크확+5%', 이름: '크확 +5%', 오름퍼: (평균크리(cr + 0.05, cd) / critT - 1) * 100, 비고: cr >= 1 ? '이미 크확 100%라 넘친 몫 버려짐(0%)' : '크확 ' + Math.round(cr * 100) + '% → ' + Math.round(Math.min(100, cr * 100 + 5)) + '%' }
    ];
    if (o.메아리) 목록.push({ id: '영웅의메아리+4%', 이름: '영웅의 메아리(공격력 +4%)', 오름퍼: (4 / (100 + 공퍼)) * 100, 비고: '40분 버프(쿨 5분, 커뮤니티)' });
    return 목록.sort(function (a, b) {
      if (a.오름퍼 === b.오름퍼) return 0;
      if (a.오름퍼 === Infinity) return -1;
      if (b.오름퍼 === Infinity) return 1;
      return b.오름퍼 - a.오름퍼;
    });
  }

  // 현재 스탯에서 이미 찍힌 하이퍼 스탯을 걷어내 바탕 스탯으로 되돌린다
  function 하이퍼빼기(stat, 현재프리셋, 스펙표) {
    var s = Object.assign({}, 스탯읽기(stat));
    if (!현재프리셋) return s;
    var 맵 = {};
    if (Array.isArray(현재프리셋)) 현재프리셋.forEach(function (x) { if ((x.stat_level || 0) > 0) 맵[x.stat_type] = Number(x.stat_level); });
    else Object.keys(현재프리셋).forEach(function (k) { if ((현재프리셋[k] || 0) > 0) 맵[k] = Number(현재프리셋[k]); });
    if (맵[s.주스탯이름]) s.주스탯 = Math.max(4, s.주스탯 - 하이퍼수치(스펙표, s.주스탯이름, 맵[s.주스탯이름]));
    if (맵[s.부스탯이름]) s.부스탯 = Math.max(4, s.부스탯 - 하이퍼수치(스펙표, s.부스탯이름, 맵[s.부스탯이름]));
    if (맵['공격력/마력']) { var da = 하이퍼수치(스펙표, '공격력/마력', 맵['공격력/마력']); s.공마 = Math.max(1, s.공마 - da); if (s.주스탯이름 === 'INT') s.마력 = s.공마; else s.공격력 = s.공마; }
    if (맵['데미지']) s.데미지 = Math.max(0, s.데미지 - 하이퍼수치(스펙표, '데미지', 맵['데미지']));
    if (맵['보스 몬스터 공격 시 데미지 증가']) s.보공 = Math.max(0, s.보공 - 하이퍼수치(스펙표, '보스 몬스터 공격 시 데미지 증가', 맵['보스 몬스터 공격 시 데미지 증가']));
    if (맵['일반 몬스터 공격 시 데미지 증가']) s.일공 = Math.max(0, s.일공 - 하이퍼수치(스펙표, '일반 몬스터 공격 시 데미지 증가', 맵['일반 몬스터 공격 시 데미지 증가']));
    if (맵['크리티컬 데미지']) s.크뎀 = Math.max(0, s.크뎀 - 하이퍼수치(스펙표, '크리티컬 데미지', 맵['크리티컬 데미지']));
    if (맵['크리티컬 확률'] && 있음(s.크확)) s.크확 = Math.max(5, s.크확 - 하이퍼수치(스펙표, '크리티컬 확률', 맵['크리티컬 확률']));
    if (맵['방어율 무시']) {
      var hi = 하이퍼수치(스펙표, '방어율 무시', 맵['방어율 무시']) / 100;
      if (hi < 1) s.방무 = Math.max(0, (1 - (1 - s.방무 / 100) / (1 - hi)) * 100);
    }
    s.스탯들 = Object.assign({}, s.스탯들); s.스탯들[s.주스탯이름] = s.주스탯; s.스탯들[s.부스탯이름] = s.부스탯;
    return s;
  }

  function 하이퍼평가(조합, 쓰임, stat, 옵, 스펙표) {
    var o = 옵 || {}, s = o.현재프리셋 ? 하이퍼빼기(stat, o.현재프리셋, 스펙표) : 스탯읽기(stat);
    var 사냥 = 쓰임 === '사냥';
    var bd = 있음(o.보스방어) ? Number(o.보스방어) : 사냥 ? ((스펙표 && 스펙표.기본 && 스펙표.기본.사냥방어율 && 스펙표.기본.사냥방어율.값) || 0.1) : 3;
    var 바탕크확 = 있음(o.바탕크확) ? Number(o.바탕크확) : 있음(o.크확모자람) ? Math.max(0, 100 - Number(o.크확모자람)) : 있음(s.크확) ? s.크확 : 100;
    var g = 조합 || {};
    var 주lv = Number(g[s.주스탯이름] != null ? g[s.주스탯이름] : g.주스탯) || 0;
    var 부lv = Number(g[s.부스탯이름] != null ? g[s.부스탯이름] : g.부스탯) || 0;
    var 공lv = Number(g['공격력/마력'] != null ? g['공격력/마력'] : g.공격력) || 0;
    var 뎀lv = Number(g['데미지']) || 0;
    var 보lv = Number(g['보스 몬스터 공격 시 데미지 증가'] != null ? g['보스 몬스터 공격 시 데미지 증가'] : g['보스 데미지']) || 0;
    var 일lv = Number(g['일반 몬스터 공격 시 데미지 증가'] != null ? g['일반 몬스터 공격 시 데미지 증가'] : g['일반 몬스터 데미지']) || 0;
    var 확lv = Number(g['크리티컬 확률']) || 0;
    var 크lv = Number(g['크리티컬 데미지']) || 0;
    var 방lv = Number(g['방어율 무시']) || 0;
    var 경lv = Number(g['획득 경험치']) || 0;

    var stat0 = 4 * s.주스탯 + s.부스탯;
    var stat1 = 4 * (s.주스탯 + 하이퍼수치(스펙표, s.주스탯이름, 주lv)) + (s.부스탯 + 하이퍼수치(스펙표, s.부스탯이름, 부lv));
    var att0 = s.공마, att1 = s.공마 + 하이퍼수치(스펙표, '공격력/마력', 공lv);
    var dmgBase = s.데미지 + (사냥 ? s.일공 : s.보공);
    var dmgAdd = 하이퍼수치(스펙표, '데미지', 뎀lv) + (사냥 ? 하이퍼수치(스펙표, '일반 몬스터 공격 시 데미지 증가', 일lv) : 하이퍼수치(스펙표, '보스 몬스터 공격 시 데미지 증가', 보lv));
    var dmg0 = 1 + dmgBase / 100, dmg1 = 1 + (dmgBase + dmgAdd) / 100;
    var cr0 = 바탕크확 / 100, cr1 = (바탕크확 + 하이퍼수치(스펙표, '크리티컬 확률', 확lv)) / 100;
    var cd0 = s.크뎀 / 100, cd1 = (s.크뎀 + 하이퍼수치(스펙표, '크리티컬 데미지', 크lv)) / 100;
    var crit0 = 평균크리(cr0, cd0), crit1 = 평균크리(cr1, cd1);
    var ied0 = s.방무 / 100, ied1 = 방무합(ied0, 하이퍼수치(스펙표, '방어율 무시', 방lv) / 100);
    var def0 = Math.max(0, 1 - bd * (1 - ied0)), def1 = Math.max(0, 1 - bd * (1 - ied1));
    var fin = 1 + s.최종 / 100;
    var K0 = stat0 * att0 * dmg0 * crit0 * def0 * fin;
    var K1 = stat1 * att1 * dmg1 * crit1 * def1 * fin;
    var 정규 = {};
    정규[s.주스탯이름] = 주lv; 정규[s.부스탯이름] = 부lv; 정규['공격력/마력'] = 공lv; 정규['데미지'] = 뎀lv;
    정규['보스 몬스터 공격 시 데미지 증가'] = 보lv; 정규['일반 몬스터 공격 시 데미지 증가'] = 일lv;
    정규['크리티컬 확률'] = 확lv; 정규['크리티컬 데미지'] = 크lv; 정규['방어율 무시'] = 방lv; 정규['획득 경험치'] = 경lv;
    var 쓴 = 하이퍼쓴포인트(정규, 스펙표);
    return {
      조합: 정규, 쓴포인트: 쓴, 바탕K: K0, K: K1, 배율: K0 > 0 ? K1 / K0 : (K1 > 0 ? Infinity : 1),
      오름퍼: K0 > 0 ? (K1 / K0 - 1) * 100 : 0, 최종크확: Math.min(100, cr1 * 100), 크확합: cr1 * 100, 최종방무: Math.round(ied1 * 10000) / 100,
      획득경험치퍼: 하이퍼수치(스펙표, '획득 경험치', 경lv)
    };
  }

  // 다중 선택 배낭 DP(로그 합 최대화)로 전역 최적 하이퍼 스탯 조합을 찾는다
  function 파레토추림(목록) {
    목록.sort(function (a, b) { return a.c !== b.c ? a.c - b.c : b.v - a.v; });
    var out = [], 최고 = -Infinity;
    for (var i = 0; i < 목록.length; i++) {
      if (목록[i].v > 최고 + 1e-13) {
        if (out.length && out[out.length - 1].c === 목록[i].c) out[out.length - 1] = 목록[i];
        else out.push(목록[i]);
        최고 = 목록[i].v;
      }
    }
    return out;
  }

  function 하이퍼배낭(예산, 바탕s, 바탕크확, 쓰임, bd, 최소묶음, 고정경험치lv, 스펙표) {
    var 누적 = (스펙표 && 스펙표.하이퍼스탯 && 스펙표.하이퍼스탯.누적비용) || 하이퍼누적기본;
    var 비용 = function (lv) { return lv > 0 ? 누적[lv - 1] : 0; };
    var 사냥 = 쓰임 === '사냥', 최 = 최소묶음 || {};
    var 부종 = 사냥 ? '일반 몬스터 공격 시 데미지 증가' : '보스 몬스터 공격 시 데미지 증가';
    var 고정종 = 사냥 ? '보스 몬스터 공격 시 데미지 증가' : '일반 몬스터 공격 시 데미지 증가';
    var 고정타비용 = 비용(고정경험치lv) + 비용(최[고정종] || 0) + 비용(최['HP'] || 0) + 비용(최['MP'] || 0) + 비용(최['DF/TF'] || 0) + 비용(최['상태 이상 내성'] || 0) + 비용(최['아케인포스'] || 0);
    if (고정타비용 > 예산) return null;
    var B = 예산 - 고정타비용;

    // 1) 주스탯 + 부스탯
    var g1 = [], minM = 최[바탕s.주스탯이름] || 0, minS = 최[바탕s.부스탯이름] || 0;
    for (var m = minM; m <= 15; m++) {
      var cm = 비용(m); if (cm > B) break;
      for (var sb = minS; sb <= 15; sb++) {
        var cs = cm + 비용(sb); if (cs > B) break;
        var stv = 4 * (바탕s.주스탯 + 하이퍼수치(스펙표, 바탕s.주스탯이름, m)) + (바탕s.부스탯 + 하이퍼수치(스펙표, 바탕s.부스탯이름, sb));
        g1.push({ c: cs, v: Math.log(stv), m: m, s: sb });
      }
    }
    g1 = 파레토추림(g1);

    // 2) 공격력/마력
    var g2 = [], minA = 최['공격력/마력'] || 0;
    for (var a = minA; a <= 15; a++) {
      var ca = 비용(a); if (ca > B) break;
      g2.push({ c: ca, v: Math.log(바탕s.공마 + 하이퍼수치(스펙표, '공격력/마력', a)), a: a });
    }

    // 3) 데미지 + 보공(또는 일공)
    var g3 = [], minD = 최['데미지'] || 0, minB = 최[부종] || 0, baseD = 바탕s.데미지 + (사냥 ? 바탕s.일공 : 바탕s.보공);
    for (var d = minD; d <= 15; d++) {
      var cdm = 비용(d); if (cdm > B) break;
      for (var bo = minB; bo <= 15; bo++) {
        var cdb = cdm + 비용(bo); if (cdb > B) break;
        var dv = 1 + (baseD + 하이퍼수치(스펙표, '데미지', d) + 하이퍼수치(스펙표, 부종, bo)) / 100;
        g3.push({ c: cdb, v: Math.log(dv), d: d, b: bo });
      }
    }
    g3 = 파레토추림(g3);

    // 4) 크확 + 크뎀
    var g4 = [], minCr = 최['크리티컬 확률'] || 0, minCd = 최['크리티컬 데미지'] || 0;
    for (var crl = minCr; crl <= 15; crl++) {
      var ccr = 비용(crl); if (ccr > B) break;
      var crVal = (바탕크확 + 하이퍼수치(스펙표, '크리티컬 확률', crl)) / 100;
      for (var cdl = minCd; cdl <= 15; cdl++) {
        var ccd = ccr + 비용(cdl); if (ccd > B) break;
        var cdVal = (바탕s.크뎀 + 하이퍼수치(스펙표, '크리티컬 데미지', cdl)) / 100;
        g4.push({ c: ccd, v: Math.log(평균크리(crVal, cdVal)), cr: crl, cd: cdl });
      }
    }
    g4 = 파레토추림(g4);

    // 5) 방어율 무시
    var g5 = [], minI = 최['방어율 무시'] || 0, anyPos = false;
    for (var il = minI; il <= 15; il++) {
      var ci = 비용(il); if (ci > B) break;
      var iedV = 방무합(바탕s.방무 / 100, 하이퍼수치(스펙표, '방어율 무시', il) / 100);
      var defV = Math.max(0, 1 - bd * (1 - iedV));
      if (defV > 0) anyPos = true;
      g5.push({ c: ci, v: defV > 0 ? Math.log(defV) : -1e9 + iedV, rawDef: defV, i: il });
    }
    if (anyPos) g5 = g5.filter(function (x) { return x.rawDef > 0; });
    g5 = 파레토추림(g5);

    var 집단들 = [g1, g2, g3, g4, g5];
    var dp = new Float64Array(B + 1);
    for (var w = 0; w <= B; w++) dp[w] = -1e18;
    dp[0] = 0;
    var 선택 = [];
    for (var gi = 0; gi < 집단들.length; gi++) {
      var grp = 집단들[gi], ndp = new Float64Array(B + 1), pick = new Int32Array(B + 1);
      for (w = 0; w <= B; w++) { ndp[w] = -1e18; pick[w] = -1; }
      for (w = 0; w <= B; w++) {
        if (dp[w] <= -1e17) continue;
        for (var oi = 0; oi < grp.length; oi++) {
          var nw = w + grp[oi].c;
          if (nw > B) break;
          var nv = dp[w] + grp[oi].v;
          if (nv > ndp[nw] + 1e-13) { ndp[nw] = nv; pick[nw] = oi; }
        }
      }
      dp = ndp; 선택.push(pick);
    }
    var bestW = -1, bestV = -1e18;
    for (w = 0; w <= B; w++) {
      if (dp[w] > bestV + 1e-13) { bestV = dp[w]; bestW = w; }
    }
    if (bestW < 0 || bestV <= -1e17) return null;
    var 고른 = new Array(5), cw = bestW;
    for (gi = 4; gi >= 0; gi--) {
      var idx = 선택[gi][cw];
      고른[gi] = 집단들[gi][idx];
      cw -= 집단들[gi][idx].c;
    }
    var 결과 = {};
    Object.keys(최).forEach(function (k) { if (최[k] > 0) 결과[k] = 최[k]; });
    결과[바탕s.주스탯이름] = 고른[0].m;
    결과[바탕s.부스탯이름] = 고른[0].s;
    결과['공격력/마력'] = 고른[1].a;
    결과['데미지'] = 고른[2].d;
    결과[부종] = 고른[2].b;
    결과[고정종] = 최[고정종] || 0;
    결과['크리티컬 확률'] = 고른[3].cr;
    결과['크리티컬 데미지'] = 고른[3].cd;
    결과['방어율 무시'] = 고른[4].i;
    결과['획득 경험치'] = 고정경험치lv;
    return 결과;
  }

  function 하이퍼셈(레벨, 크확모자람, 쓰임, stat, 옵, 스펙표) {
    var o = 옵 || {}, 총pt = 있음(o.총포인트) ? Number(o.총포인트) : 하이퍼총포인트(레벨);
    var 기본어림 = (스펙표 && 스펙표.히어로 && 스펙표.히어로.어림스펙 && (레벨 >= 280 ? 스펙표.히어로.어림스펙.후반_285 : 스펙표.히어로.어림스펙.중반_270)) || { 주스탯: 24000, 부스탯: 2200, 공격력: 2200, 데미지: 55, '보스 데미지': 190, '일반 몬스터 데미지': 180, '크리티컬 데미지': 68, '방어율 무시': 86, '최종 데미지': 110, '크리티컬 확률': 100 };
    var 바탕s = o.현재프리셋 ? 하이퍼빼기(stat || 기본어림, o.현재프리셋, 스펙표) : 스탯읽기(stat || 기본어림);
    var 사냥 = 쓰임 === '사냥';
    var bd = 있음(o.보스방어) ? Number(o.보스방어) : 사냥 ? ((스펙표 && 스펙표.기본 && 스펙표.기본.사냥방어율 && 스펙표.기본.사냥방어율.값) || 0.1) : 3;
    var 모자람 = 있음(크확모자람) ? Number(크확모자람) : (있음(바탕s.크확) ? Math.max(0, 100 - 바탕s.크확) : 0);
    if (모자람 > 0 && 모자람 < 1) 모자람 *= 100;
    모자람 = Math.max(0, 모자람);
    var 바탕크확 = 있음(o.바탕크확) ? Number(o.바탕크확) : Math.max(0, 100 - 모자람);
    var 누적 = (스펙표 && 스펙표.하이퍼스탯 && 스펙표.하이퍼스탯.누적비용) || 하이퍼누적기본;

    // 크확 모자람이 있으면 먼저 채운다
    var 최소크확lv = 0;
    if (모자람 > 0) {
      var 목표크확 = Math.min(25, 모자람);
      for (var l = 1; l <= 15; l++) {
        if (누적[l - 1] <= 총pt) 최소크확lv = l;
        if (하이퍼수치(스펙표, '크리티컬 확률', l) >= 목표크확 && 누적[l - 1] <= 총pt) { 최소크확lv = l; break; }
      }
    }
    var 경lv = 사냥 ? (있음(o.경험치고정) ? Number(o.경험치고정) : 15) : 0;
    while (경lv > 0 && 누적[경lv - 1] + (최소크확lv ? 누적[최소크확lv - 1] : 0) > 총pt) 경lv--;

    var 최소묶음 = { '크리티컬 확률': 최소크확lv };
    var 조합 = 하이퍼배낭(총pt, 바탕s, 바탕크확, 쓰임, bd, 최소묶음, 경lv, 스펙표);
    var 평 = 하이퍼평가(조합, 쓰임, 바탕s, { 보스방어: bd, 바탕크확: 바탕크확 }, 스펙표);
    return {
      레벨: 레벨, 쓰임: 쓰임, 보스방어율: bd, 총포인트: 총pt, 쓴포인트: 평.쓴포인트, 남은포인트: 총pt - 평.쓴포인트,
      크확모자람: 모자람, 최소크확레벨: 최소크확lv, 최종크확: 평.최종크확, 남은크확모자람: Math.max(0, 100 - 평.크확합),
      조합: 평.조합, 바탕K: 평.바탕K, K: 평.K, 배율: 평.배율, 오름퍼: 평.오름퍼, 획득경험치퍼: 평.획득경험치퍼
    };
  }

  function 하이퍼흐름(크확모자람, 쓰임, stat, 레벨들, 옵, 스펙표) {
    var lvs = 레벨들 || [260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285];
    var 표목록 = [], 바뀜 = [], 앞 = null;
    lvs.forEach(function (lv) {
      var r = 하이퍼셈(lv, 크확모자람, 쓰임, stat, 옵, 스펙표);
      표목록.push(r);
      if (앞) {
        var 변 = [];
        Object.keys(r.조합).forEach(function (k) { if ((앞.조합[k] || 0) !== (r.조합[k] || 0)) 변.push({ 종류: k, 앞: 앞.조합[k] || 0, 뒤: r.조합[k] || 0 }); });
        if (변.length) 바뀜.push({ 레벨: lv, 바뀜: 변, 남은포인트: r.남은포인트 });
      }
      앞 = r;
    });
    return { 표: 표목록, 바뀜: 바뀜 };
  }

  // 이미 찍어 둔 프리셋 위에 「남은 포인트」만 더 찍을 때 어디가 가장 많이 오르나 (API 원본과 기록 줄 모양 둘 다 지원)
  function 프리셋맵읽기(배열) {
    var 맵 = {};
    (배열 || []).forEach(function (x) {
      if (Array.isArray(x)) 맵[x[0]] = Number(x[1]) || 0;
      else if (x && x.stat_type) 맵[x.stat_type] = Number(x.stat_level) || 0;
    });
    return 맵;
  }
  function 남은하이퍼셈(hyperStat, stat, 옵, 스펙표) {
    var o = 옵 || {}, 누적 = (스펙표 && 스펙표.하이퍼스탯 && 스펙표.하이퍼스탯.누적비용) || 하이퍼누적기본;
    var 켜진번호 = String((hyperStat && (hyperStat.use_preset_no != null ? hyperStat.use_preset_no : hyperStat.프리셋)) || o.프리셋번호 || 1);
    var 번호 = String(o.프리셋번호 || 켜진번호);
    var 프찾기 = function (no) { return hyperStat && Array.isArray(hyperStat.프리셋들) ? hyperStat.프리셋들.find(function (p) { return String(p.번호) === String(no); }) : null; };
    var 고른프 = 프찾기(번호), 켜진프 = 프찾기(켜진번호);
    var 배열 = Array.isArray(hyperStat) ? hyperStat : 고른프 ? 고른프.줄 : (hyperStat && (hyperStat['hyper_stat_preset_' + 번호] || (번호 === 켜진번호 ? hyperStat.줄 : null))) || [];
    var 켜진배열 = Array.isArray(hyperStat) ? hyperStat : 켜진프 ? 켜진프.줄 : (hyperStat && (hyperStat['hyper_stat_preset_' + 켜진번호] || hyperStat.줄)) || 배열;
    var 남은pt = 있음(o.남은포인트) ? Number(o.남은포인트)
      : 고른프 && 있음(고른프.남음) ? Number(고른프.남음)
      : hyperStat && 있음(hyperStat['hyper_stat_preset_' + 번호 + '_remain_point']) ? Number(hyperStat['hyper_stat_preset_' + 번호 + '_remain_point'])
      : hyperStat && 번호 === 켜진번호 && 있음(hyperStat.남음) ? Number(hyperStat.남음) : 0;
    var 지금맵 = 프리셋맵읽기(배열), 켜진맵 = 프리셋맵읽기(켜진배열);
    var 지금쓴 = 하이퍼쓴포인트(지금맵, 스펙표), 총pt = 지금쓴 + 남은pt;
    var 사냥프리셋 = o.쓰임 ? o.쓰임 === '사냥' : ((지금맵['획득 경험치'] || 0) >= 10 || (지금맵['일반 몬스터 공격 시 데미지 증가'] || 0) >= 5);
    var 쓰임 = o.쓰임 || (사냥프리셋 ? '사냥' : '보스');
    var 바탕s = 하이퍼빼기(stat, 켜진맵, 스펙표);
    var 바탕크확 = 있음(바탕s.크확) ? 바탕s.크확 : 100;
    var 지금크확 = Math.min(100, 바탕크확 + 하이퍼수치(스펙표, '크리티컬 확률', 지금맵['크리티컬 확률'] || 0));
    var bd = 쓰임 === '사냥' ? (있음(o.사냥방어) ? Number(o.사냥방어) : ((스펙표 && 스펙표.기본 && 스펙표.기본.사냥방어율 && 스펙표.기본.사냥방어율.값) || 0.1)) : (있음(o.보스방어) ? Number(o.보스방어) : 3);
    var 경lv = 지금맵['획득 경험치'] || 0;

    // 지금 크확이 100 미만이고 먼저 채우기 옵션(기본 true)이면 남은 포인트 안에서 크확을 가능한 만큼 먼저 올림
    var 최소묶음 = Object.assign({}, 지금맵);
    if (o.크확먼저 !== false && 지금크확 < 100) {
      var 확lv = 지금맵['크리티컬 확률'] || 0;
      for (var l = 확lv + 1; l <= 15; l++) {
        var 더듦 = 누적[l - 1] - (확lv ? 누적[확lv - 1] : 0);
        if (더듦 > 남은pt) break;
        최소묶음['크리티컬 확률'] = l;
        if (바탕크확 + 하이퍼수치(스펙표, '크리티컬 확률', l) >= 100) break;
      }
    }
    var 새조합 = 하이퍼배낭(총pt, 바탕s, 바탕크확, 쓰임, bd, 최소묶음, 경lv, 스펙표) || 지금맵;
    var 앞평 = 하이퍼평가(지금맵, 쓰임, 바탕s, { 보스방어: bd, 바탕크확: 바탕크확 }, 스펙표);
    var 뒤평 = 하이퍼평가(새조합, 쓰임, 바탕s, { 보스방어: bd, 바탕크확: 바탕크확 }, 스펙표);
    var 올릴것 = [];
    Object.keys(새조합).forEach(function (k) {
      var a = 지금맵[k] || 0, z = 새조합[k] || 0;
      if (z > a) 올릴것.push({ 종류: k, 앞: a, 뒤: z, 들포인트: 누적[z - 1] - (a ? 누적[a - 1] : 0), 증가: 하이퍼수치(스펙표, k, z) - 하이퍼수치(스펙표, k, a) });
    });
    올릴것.sort(function (a, b) { return b.들포인트 - a.들포인트; });
    return {
      프리셋번호: Number(번호), 쓰임: 쓰임, 보스방어율: bd, 총포인트: 총pt, 지금쓴포인트: 지금쓴, 남은포인트: 남은pt,
      추가쓴포인트: 뒤평.쓴포인트 - 지금쓴, 추가뒤남은포인트: 총pt - 뒤평.쓴포인트,
      올릴것: 올릴것, 지금크확: 앞평.최종크확, 뒤크확: 뒤평.최종크확,
      딜오름퍼: 앞평.K > 0 ? (뒤평.K / 앞평.K - 1) * 100 : 0, 지금조합: 지금맵, 새조합: 뒤평.조합
    };
  }

  // 스페셜 드링크 선인장 200개(8주 × 25) 쓰는 차례와 효율 비교
  function 선인장차례(stat, 옵, 스펙표) {
    var o = 옵 || {}, bd = 있음(o.보스방어) ? Number(o.보스방어) : 3;
    var 기본어림 = (스펙표 && 스펙표.히어로 && 스펙표.히어로.어림스펙 && 스펙표.히어로.어림스펙.중반_270) || { 주스탯: 24000, 부스탯: 2200, 공격력: 2200, 공마퍼: 24, 데미지: 55, '보스 데미지': 190, '크리티컬 데미지': 68, '방어율 무시': 86, '최종 데미지': 110, '크리티컬 확률': 100 };
    var s = 스탯읽기(stat || 기본어림);
    var 종류들 = (스펙표 && 스펙표.드링크 && 스펙표.드링크.선인장종류) || {
      '보스 데미지': { 값: [5, 10, 15, 20, 30, 40] }, '방어율 무시': { 값: [5, 10, 15, 20, 30, 40] },
      '공격력/마력': { 값: [5, 10, 15, 20, 30, 40] }, '올스탯': { 값: [10, 20, 30, 40, 60, 80] }, '획득 경험치': { 값: [2.5, 5, 7.5, 10, 12.5, 15] }
    };
    var statT = 4 * s.주스탯 + s.부스탯, dmgT = 1 + (s.데미지 + s.보공) / 100, 공퍼 = s.공마퍼 || 0;
    var d0 = Math.max(0, 1 - bd * (1 - s.방무 / 100));
    var 후보 = ['보스 데미지', '방어율 무시', '공격력/마력', '올스탯'].map(function (이름) {
      var v6 = 종류들[이름].값[5], v4 = 종류들[이름].값[3], 오름6 = 0, 오름4 = 0;
      if (이름 === '보스 데미지') { 오름6 = (v6 / 100 / dmgT) * 100; 오름4 = (v4 / 100 / dmgT) * 100; }
      else if (이름 === '방어율 무시') {
        var d6 = Math.max(0, 1 - bd * (1 - 방무합(s.방무 / 100, v6 / 100))), d4 = Math.max(0, 1 - bd * (1 - 방무합(s.방무 / 100, v4 / 100)));
        오름6 = d0 > 0 ? (d6 / d0 - 1) * 100 : 0; 오름4 = d0 > 0 ? (d4 / d0 - 1) * 100 : 0;
      } else if (이름 === '공격력/마력') { 오름6 = (v6 * (1 + 공퍼 / 100) / s.공마) * 100; 오름4 = (v4 * (1 + 공퍼 / 100) / s.공마) * 100; }
      else if (이름 === '올스탯') { 오름6 = ((5 * v6) / statT) * 100; 오름4 = ((5 * v4) / statT) * 100; }
      return { 이름: 이름, 값4레벨: v4, 오름4퍼: 오름4, 값6레벨: v6, 오름6퍼: 오름6, 선인장70당오름퍼: 오름6 };
    }).sort(function (a, b) { return b.오름6퍼 - a.오름6퍼; });

    // 첫 두 주 견줌: 크확 4레벨(+20%, 25개)의 딜 상승 vs 획득 경험치 4레벨(+10%p, 25개)의 실효 경험치 상승(평소 경험치 배율 450~550% 합연산 기준)
    var 초반크확70배율 = 평균크리(0.90, s.크뎀 / 100) / 평균크리(0.70, s.크뎀 / 100) - 1;
    var 초반크확80배율 = 평균크리(1.00, s.크뎀 / 100) / 평균크리(0.80, s.크뎀 / 100) - 1;
    var 평소경험치배율퍼 = o.평소경험치배율퍼 || 500; // 기본100 + 챌버프50 + 패스/버닝40 + 하이퍼10 + 홀심/정펜50 + 3~4배쿠폰250 = 약 500%
    var 경4실효퍼 = (10 / 평소경험치배율퍼) * 100;
    var 경6실효퍼 = (15 / 평소경험치배율퍼) * 100;
    return {
      총선인장: 200, 활동주수: 8, 보스방어율: bd, 딜순서: 후보,
      첫두주견줌: {
        크확4레벨_25개_딜오름퍼_쓸샵없음: 초반크확70배율 * 100,
        크확4레벨_25개_딜오름퍼_쓸샵있음: 초반크확80배율 * 100,
        획득경험치4레벨_25개_실효경험치퍼: 경4실효퍼,
        획득경험치6레벨_70개_실효경험치퍼: 경6실효퍼,
        판단: '1주차 25개는 크확 4레벨(+20%, 딜 약 +' + (초반크확80배율 * 100).toFixed(1) + '%)이 획득 경험치 4레벨(+10%p, 쿠폰 합연산 실효 +' + 경4실효퍼.toFixed(1) + '%)보다 훨씬 큼. 쓸만한 샤프 아이즈(+10%)를 꼈으면 크확 4레벨에서 이미 100%라 2주차 25개를 바로 획득 경험치 4레벨에 쓸 수 있음'
      }
    };
  }

  var 스펙묶음 = {
    방무합: 방무합, 평균크리: 평균크리, 드링크레벨: 드링크레벨, 하이퍼총포인트: 하이퍼총포인트, 하이퍼수치: 하이퍼수치, 하이퍼쓴포인트: 하이퍼쓴포인트,
    크확: 크확셈, 스탯읽기: 스탯읽기, 스탯API모양: 스탯API모양, 환산: 환산셈, 올리면: 올리면셈,
    하이퍼빼기: 하이퍼빼기, 하이퍼평가: 하이퍼평가, 하이퍼: 하이퍼셈, 하이퍼흐름: 하이퍼흐름, 남은하이퍼: 남은하이퍼셈, 선인장차례: 선인장차례
  };

// ── 밖에서 쓰는 이름 (표는 spec-table.js의 것을 끼운다) ──
export { 방무합, 평균크리 };
export const 읽은스탯 = (stat) => 스탯읽기(stat);
export const 환산 = (stat, 보스방어) => 환산셈(stat, 보스방어);
export const 올리면 = (stat, 보스방어) => 올리면셈(stat, 보스방어);
// 티어 = 챌린저스 버프가 티어마다 다르다. 안 적고 주만 적으면 13주 계획의 그 주 티어로 센다
export const 크확 = (상태 = {}) => 크확셈({ ...상태, 티어: 상태.티어 ?? 주들[(parseInt(String(상태.주 ?? '').replace(/^\D+/, ''), 10) || 0) - 1]?.티어 }, 기본표);
export const 드링크 = (선인장) => 드링크레벨(선인장, 기본표);
export const 하이퍼총 = (레벨) => 하이퍼총포인트(레벨);
export const 하이퍼값 = (종류, lv) => 하이퍼수치(기본표, 종류, lv);
export const 하이퍼쓴 = (조합) => 하이퍼쓴포인트(조합, 기본표);
export const 하이퍼추천 = (레벨, 크확모자람, 쓰임) => 하이퍼셈(레벨, 크확모자람, 쓰임, null, {}, 기본표);
export const 선인장순서 = () => 선인장차례(undefined, {}, 기본표);
