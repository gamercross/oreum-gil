# 오름길 (oreum-gil)

캐릭터 이름만 넣으면, 이번 챌린저스 시즌이 산길 한 장으로 그려진다.
지금 어디쯤인지, 이 속도면 다음 티어가 언제인지, 친구는 어디를 오르는지.

## 쪽

| 주소 | 무엇 |
|---|---|
| `/` | 산 하나와 이름 칸, 이번 시즌 한눈에. 이름을 넣으면 캐릭터 쪽으로 간다(여기에 결과를 띄우지 않는다) |
| `/c/<이름>` | 캐릭터 쪽. 맨 위 한 줄(목표까지 남은 레벨 · 점수 · 환산 + 다음 한 걸음) · 목표 버튼(그랜드마스터 · 챌린저) · 오늘 할 것(다음 강화 · 새 이벤트 · 패치 포함) · 산길 · 루트 고르기. 아래는 접힘: 1주차 하루마다 · 낄 템 · 템 세팅 때 · 환산 · 가진 재화(내 키를 넣으면 강화에 쓴 메소 · 횟수) · 성장판 |
| `/road` | 시즌 길: 1주차 · 13주 · 낄 템 · 루트 비교 · 다른 사람들의 과정 · 서로 다른 곳(공식이 이김) |
| `/calc` | 계산판: 환산 추정 · 무엇을 올리면 · 하이퍼 추천 · HEXA 차례 |
| `/about` | 왜 만들었나 · 받아 온 곳 |

**짧게 → 자세히 규칙:** ① 첫 화면은 한 줄과 할 것 셋. ② 줄은 세 줄: 무엇 / 언제 · 까닭 / 출처 이름. ③ 누르면 그 자리에서 펼친다(`<details>`). 새 화면 · 옆 칸 · 팝업을 쓰지 않고 다른 것은 닫히지 않는다. ④ 출처 이름은 짧게 보기에, 링크와 긴 까닭은 펼친 안에. ⑤ 폰 · 키보드도 같은 규칙(Enter · Space, 누르는 곳 44px 이상, 폰은 한 줄로 쌓고 접힌 채 시작).

## 루트 카드

공개 영상 한 편을 카드 한 장(`data/routes/<id>.json`)으로 줄인다. 캐릭터 쪽에서 「이 루트로 해 볼래요」를 누르면 「오늘 할 것」과 「다음」 줄이 그 루트 차례로 바뀌고, 영상이 적어 둔 날짜별 레벨이 있으면 앞섬 · 뒤짐을 한 줄로 보여 준다. 고른 루트는 브라우저에만 남는다.

- 칸은 `data/routes/route.schema.json`에 있고 `test/routes.test.js`가 카드마다 검사한다.
- 영상 내용을 옮겨 담지 않는다. 짧은 요약과 근거 시각(mm:ss)만 적는다.
- 공식과 다른 곳은 `다른곳`에 공식 주소와 함께 적는다. 공식이 이긴다.
- 카드를 더하려면 JSON을 넣고 `lib/routes.js`의 `루트번호`에 id를 더한다.

## 받아 오는 것

캐릭터 쪽의 주인공만 `/api/climb?name=…&more=1`로 묻는다. 같이 올린 이름은 산길만 받는다.

| 화면 | 넥슨 Open API (`/maplestory/v1/`) | 다시 묻는 간격 |
|---|---|---|
| 맨 위 한 줄 · 산길 | `id` · `character/basic` · `character/stat` | 15분 |
| 낄 템: 지금 낀 것과 목표, 다음에 바꿀 부위 | `character/item-equipment` | 15분 |
| 오늘 할 것: 다음 강화 | `character/hexamatrix` · `character/symbol-equipment` | 15분 |
| 오늘 할 것: 새 이벤트 · 패치(이레 안) | `notice` · `notice-update` · `notice-event` | 1시간, 모두가 같이 씀 |

- 응답 꼴은 넥슨 공개 OpenAPI 스펙의 칸 이름을 따른다. 시험용 가짜 응답은 `test/fixtures/`에 있다.
- 새 길이 막혀도 산길은 나온다. 챌린저스 캐릭터가 아니면 장비 · 심볼 · HEXA는 묻지 않는다.
- 낄 템은 장비 이름 · 별 · 잠재 등급으로 가린다(`lib/mine.js`). 진짜 응답으로는 아직 맞춰 보지 않았다.
- 환산은 사람이 적은 값만 컷에서 뺀다. 능력치로 낸 추정은 환산 사이트 값과 크기가 다르다.

## 랭킹 통계 (`GET /api/stats`)

챌린저스 월드 넷의 레벨 랭킹을 합쳐 위쪽 히어로 20명을 본다. 캐릭터 쪽 「랭킹 상위와 견주기」와 `/road`의 루트 비교에서 주차별 레벨(중앙값 · 범위)을 유튜버 루트와 나란히 놓고, 지금 낀 장비는 「몇 명이 맞음」으로 낸다.

- **랭킹에는 티어가 없다.** 그랜드마스터 · 챌린저 달성자를 가려낸 것이 아니라 랭킹 위쪽이다.
- 남의 캐릭터 이름과 식별자는 `server/stats.js` 안에서 잠깐 쓰고 버린다. 저장 · 기록 · 답에는 수만 있다. 뺀 이름(`REMOVED_NAMES`)은 표본에 넣지 않는다.
- 다섯 명이 안 되면 내지 않고, 장비 이름은 셋 이상이 같이 낀 것만 센다.
- **부름 수:** 하루 한 번 44번(랭킹 4 + 식별자 20 + 장비 20). 지난 주가 비어 있으면 주마다 4번 더. 하루 상한 60번(`STATS_DAILY_CALLS`)이고 조회의 하루 몫(`DAILY_BUDGET`)에도 같이 센다.
- 같은 날은 다시 부르지 않는다. 올린 곳에서는 통계와 부른 수만 Durable Object의 저장 장치에 두고 29일 안에 지운다.
- 그날 처음 연 사람이 모으므로 10초쯤 걸린다. 화면의 다른 부분은 먼저 그려진다.

## 내 강화 기록 (자기 넥슨 키)

「가진 재화」 칸에 자기 넥슨 Open API 키를 넣으면 최근 7일 · 30일의 스타포스 · 잠재 · 에디셔널 횟수와 메소, 큐브 수를 센다.

- **키는 오름길 서버에 가지 않는다.** 브라우저가 `open.api.nexon.com`을 바로 부르고(CSP의 `connect-src`에 그곳만 더함) 머리글에만 싣는다. 「기억하기」를 켠 때만 localStorage(`oreum:key:v1`)에 남는다.
- 부르는 곳: `history/starforce` · `history/potential` · `history/cube`(하루에 한 번씩), 장비 레벨이 모자라면 `id` · `character/item-equipment`. 30일이면 90번쯤이고 그 키의 한도에서 나간다.
- **넥슨 기록에는 메소가 없다.** 커뮤니티 위키의 비용식(`lib/history.js`)으로 셈한 추정치다. 이벤트 할인 · 파괴 방지는 넣고 MVP · PC방 할인 · 흔적 복구값은 뺀다. 장비 레벨을 모르는 강화는 「못 넣은 횟수」로 따로 적는다.
- 응답 칸의 글(성공 · 파괴 · 파괴 방지 · 주문서)은 진짜 응답으로 아직 맞춰 보지 않았다.
- `?demo=1`은 `web/history-demo.js`의 지어낸 기록으로 답하고 넥슨에 닿지 않는다.

## 켜기

Node 22 이상만 있으면 된다. 깔 것이 없다.

```sh
node server/local.mjs
```

`http://127.0.0.1:8787/` 을 연다. 기본은 **가짜 자료**라서 키도 인터넷도 필요 없다.
지어낸 캐릭터 넷으로 볼 수 있다: `가짜눈사람` · `시험용토끼` · `멈춘거북이` · `TestClimber`

| 말 | 뜻 |
|---|---|
| `--port=8787` | 다른 문으로 켠다 |
| `--오늘=2026-12-27` | 가짜 자료일 때의 「오늘」(기본은 시즌 11일차) |
| `--진짜` | 키 파일(`~/.config/nexon/api_key`, 또는 `NEXON_KEY_FILE`이 가리키는 파일)을 읽어 진짜 넥슨을 부른다. 하루 몫이 줄어든다 |

## 시험용 데이터로 보기 (`?demo=1`)

챌린저스 월드가 열리기 전이거나 키가 없어도, 지어낸 캐릭터 `오름길시험캐릭터` 하나로 화면을 끝까지 볼 수 있다. 넥슨은 부르지 않는다.

```text
<사이트 주소>/?demo=1                        # 첫 화면. 이름 칸이 채워져 있어 「산길 보기」만 누르면 된다
<사이트 주소>/c/오름길시험캐릭터?demo=1       # 바로 캐릭터 쪽
```

머리말 아래에 「시험용 데이터」가 붙고, 메뉴로 옮겨 다녀도 `?demo=1`이 따라간다. 「오늘」은 늘 2026-12-21(시즌 5일차)이고, 다른 이름을 넣으면 「찾지 못했어요」가 나온다.
자료는 `server/demo.js`에 넥슨 Open API 응답 꼴로 있다. 게임의 이름은 한글 6자까지라서 8자인 이 이름은 실제 캐릭터와 겹치지 않는다.

## 시험

```sh
node --test
```

넥슨은 가짜이고 시계도 가짜라서 인터넷과 기다림 없이 돈다(`test/local.test.js`만 진짜로 127.0.0.1에 켠다).
어느 시험도 벽시계를 보지 않는다. 127.0.0.1에 켜는 시험은 정해 둔 때에서 시작하는 시계를 서버에 넣는다. 다른 때로 돌려 보려면:

```sh
OREUM_TEST_START=2026-06-01T23:59:58.500+09:00 node --test   # 분과 날이 바뀌는 순간
```

PR과 main에 올린 커밋마다 GitHub Actions(`.github/workflows/test.yml`)가 문법 검사와 `node --test`를 돌린다. 키를 쓰지 않고, 올리기는 하지 않는다.

## 올리기 (Cloudflare Workers 무료)

`wrangler`가 필요하다. 올리기 · 되돌리기 · 비밀 값 넣기는 **이 Worker 하나만 만질 수 있는 API 토큰**으로 한다.
`wrangler login`은 계정의 결제 · 메일 · 인증서까지 쓸 수 있어 올리기에는 넘친다.

### 토큰 (한 번만)

1. Cloudflare 대시보드 → **Manage account** → **Account API tokens** → **Create token**
2. 이름 `oreum-gil-deploy`, **Start from scratch**
3. 범위(scope) **Specified Workers** → `oreum-gil` 하나, 권한 **Editor**
4. 만료 90일 → **Review token** → **Create token** → 값 복사(한 번만 보인다)
5. 맥 키체인에 넣는다. 명령을 치면 값을 물어보니 거기에 붙여 넣는다(명령 기록에 남지 않는다).

```sh
security add-generic-password -U -a "$USER" -s oreum-gil-deploy -w
```

### 올리기

`<계정 ID>`는 대시보드의 Workers & Pages 화면에 있는 Account ID다.

```sh
export CLOUDFLARE_ACCOUNT_ID=<계정 ID>
export CLOUDFLARE_API_TOKEN="$(security find-generic-password -s oreum-gil-deploy -w)"
wrangler deploy                                                                # dist/를 만들고 올린다
```

비밀 값(넥슨 키)은 판을 따라간다. 처음 올릴 때와 키를 바꿀 때만 넣고, 명령 줄에 적지 않고 파일에서 표준 입력으로 넣는다.

```sh
head -n1 ~/.config/nexon/oreum_key | tr -d '\r\n' | wrangler secret put NEXON_API_KEY
```

토큰으로 올리기가 되는 것을 본 뒤 `wrangler logout`으로 넓은 로그인을 지운다(`CLOUDFLARE_API_TOKEN`을 비운 터미널에서).
Worker를 처음 만들거나 지우는 일은 이 토큰으로 안 된다. 그때만 `wrangler login`을 다시 한다.

끄기: `wrangler delete`(Worker · 비밀 값 · 저장 칸이 함께 지워진다).

### 되돌리기

**판 id를 꼭 적는다.** 비밀 값을 넣으면 판이 하나 더 생겨서, 그냥 `wrangler rollback`은 키를 넣기 전 판으로 갈 수 있다.

```sh
wrangler deployments list --name oreum-gil                  # 판 id 보기
wrangler versions view <판-id> --name oreum-gil             # 「Secrets: NEXON_API_KEY」가 보여야 한다
wrangler rollback <판-id> --name oreum-gil -m "까닭"        # 되돌리기
```

키가 없는 판: `8b89e5fb-a79d-4365-a270-91d359718d2a` — 여기로는 되돌리지 않는다.
키가 없는 판이 돌면 조회가 500 「서버 설정에 문제가 있어요」로 답한다.

## 「내 캐릭터 빼 주세요」

GitHub 이슈 「캐릭터 빼기 요청」이 오면 사람이 보고 처리한다. 목록은 **저장소 밖 파일**(한 줄에 이름 하나)에 두고, 파일 전체를 비밀 칸에 넣는다.

```sh
# ~/.config/nexon/oreum_removed 에 이름을 더하고
wrangler secret put REMOVED_NAMES < ~/.config/nexon/oreum_removed
```

- 넣으면 새 판이 올라가면서 기억에 있던 값도 사라진다. 사이트에서 그 이름을 찾아 「보여 주지 않는 캐릭터」가 나오는지 본 뒤 답하고 닫는다. 글을 지워 달라고 했으면 지운다.
- 다시 보이게 하려면 그 줄을 지우고 다시 넣는다. 목록이 비면 `wrangler secret delete REMOVED_NAMES`.
- 비밀 값은 판을 따라간다. **되돌렸으면 다시 넣는다.**
- 파일을 잃으면 비밀 칸에서 다시 읽어 올 수 없다.

## 고장 보기

- **기록:** 대시보드 → Workers & Pages → `oreum-gil` → **Observability**. 무료 몫은 하루 0.5GB · 7일 보관이고, 넘으면 돈이 아니라 그날 기록이 멈춘다.
  부름마다의 기록은 끄고 서버가 적는 줄만 남긴다. 주소의 `?` 뒤는 지우게 해 두었다.
- **손님 주소 · 캐릭터 이름:** 기록 줄에는 그 부름의 주소와 머리글이 통째로 따라붙고 본문은 남지 않는다. 그래서 들머리(`server/cloudflare.js`)는 아무 줄도 적지 않고,
  책상(Durable Object)에는 이름 없는 주소로 머리글 없이 보내며 필요한 칸만 본문에 담는다. 들머리에 `console.log`를 넣으면 손님 주소가 남는다.
- **「이상」의 기준:** 기록에 `NEXON_API_KEY가 없다` · `넥슨 … OPENAPI00002/5/6`(키 · 권한) · `하루 몫 끝` · `서버 오류`가 뜨면 이상이다. 책상이 통째로 안 되면 줄은 안 남고 지켜보기가 502로 알아챈다.
- **알림:** `.github/workflows/watch.yml`이 세 시간마다 첫 화면과 이름 없는 조회를 보고(넥슨은 부르지 않는다), 실패하면 GitHub이 메일을 보낸다.
  GitHub → Settings → Notifications → Actions의 메일 알림이 켜져 있어야 온다. 키가 틀렸거나 하루 몫이 끝난 것은 이 길로는 모른다.
  `17 */3 * * *`의 시간은 늦어질 수 있고, 비공개 저장소의 Actions 무료 분을 한 달에 250분쯤 쓴다.

## 거르는 것

`server/cloudflare.js`가 엉뚱한 길 · GET이 아닌 방법 · 우리 화면이 아닌 부름 · 이상한 이름 · 너무 잦은 부름을 책상(Durable Object)과 넥슨에 가기 전에 우리 말 JSON(`{ 오류, 말 }`)으로 돌려보낸다.
Worker에 닿은 부름은 거르더라도 Cloudflare 무료 하루 100,000건에는 든다. 그 몫이 끝나면 Cloudflare의 오류 쪽(1027)이 나온다.

화면이 아닌 없는 주소는 우리 말 JSON, 브라우저로 연 없는 주소는 `web/404.html`이 나온다(올린 곳 기준).

## 어디에 무엇이

| 곳 | 무엇 |
|---|---|
| `server/worker.js` | 서버. `GET /api/climb?name=` · `GET /api/stats` 두 길. Cloudflare Workers에 그대로 올라가는 꼴 |
| `server/cloudflare.js` · `server/build.mjs` · `wrangler.jsonc` | Cloudflare에 올릴 때의 들머리와 화면 파일 모으기 |
| `server/nexon.js` | 넥슨 Open API를 부르는 유일한 곳 |
| `server/stats.js` | 랭킹 통계를 모으는 곳(하루 상한 · 캐시) |
| `server/demo.js` | `?demo=1`의 지어낸 캐릭터. 넥슨 자리에 끼우며 밖으로 나가지 않는다 |
| `server/limit.js` · `server/cache.js` | 한도와 저장 |
| `server/local.mjs` | 이 컴퓨터에서 켜는 껍데기(127.0.0.1만) |
| `lib/` | 산길 셈과 점수표(`climb` · `table` · `share`, 서버와 화면이 같이 쓴다), 다음 할 것(`next`) · 길 안내와 출처(`guide`) · 계획(`plan`), 환산 · 하이퍼 셈(`spec` · `spec-table`), HEXA 차례(`hexa-table`), 루트 카드 셈(`routes`), 받아 온 장비 · HEXA · 심볼 · 소식 셈(`mine`), 랭킹 통계 셈(`stats`), 내 강화 기록 셈(`history`) |
| `data/routes/` | 루트 카드(JSON)와 칸 정의. 카드만 `dist`에 올라간다 |
| `web/` | 쪽마다 HTML 하나와 스크립트 하나(`index`·`home`, `character`, `road`, `calc`, `about`·`page`), 같이 쓰는 `nav` · `view` · `sections` · `mountain` · `climb-data` · `history`(`-data` · `-demo`), `style.css`, 공유 그림 · 파비콘. 바로 아래 파일만 올라간다 |
| `web/privacy.html` · `terms.html` · `404.html` | 개인정보처리방침 · 이용약관 · 없는 주소 쪽. 한국어 + 영어 |
| `.github/ISSUE_TEMPLATE/` | 「캐릭터 빼기 요청」 양식 |
| `web/config.js` | 화면 설정 한 곳. `후원주소`가 비어 있으면 후원 칸이 나오지 않는다 |
| `web/_시안/` | 고르지 않은 얼굴 시안(가 `a` · 다 `c`)과 글자만 있던 옛 화면(`뼈대`). 올라가지 않고, 이 컴퓨터에서만 `/_시안/a/index.html`처럼 연다 |
| `test/` | 시험과 가짜 넥슨 |
| `과정/` | 걸음마다 정한 것 · 버린 것 · 잰 숫자 |
| `docs/` | 만들기 전에 정하는 한 장. `화면_원칙.md`는 받아 온 내용 · 의견 · 추천을 첫 화면에 들일 때의 요구 열 줄과 목업(`화면_원칙/목업.html`). 올라가지 않는다 |

## 지키는 것

- 서버의 넥슨 키는 서버의 `env`에만 둔다. 저장소 · 화면 · 기록에 없다.
- 사용자가 넣는 자기 키는 그 브라우저에만 있고 넥슨으로만 간다. 서버는 받지 않는다.
- 식별자(ocid)를 화면 · 기록 · 주소 · 저장 이름에 내보내지 않는다.
- 서버는 우리 화면에서 온 부름에만 답한다.
- 목표 · 고른 루트 · 「했어요」 · 보스 체크 · 적은 재화는 브라우저(localStorage)에만 둔다. 서버로 보내지 않는다.
- 캐릭터 이름은 쪽 주소 `/c/<이름>`에, 같이 오르기 이름은 `#` 뒤에 둔다. `/c/` 쪽은 검색에 담지 않고(noindex), 들머리는 아무 줄도 적지 않는다.
- 받아 온 말에는 출처를 붙이고, 영상의 말은 확인한 사실이 아니라고 적는다. 공식과 다르면 공식을 따른다.
- 받는 것 · 두는 기한 · 보내는 곳이 바뀌면 처리방침과 약관을 같이 고치고 시행일을 새로 적는다.
- 바깥 패키지를 쓰지 않는다(`package.json`에 dependencies 없음).
- 화면의 그림은 모두 직접 그린 것이다. 글꼴은 받아 오지 않고 기기에 있는 것을 쓴다.
- 공유 그림(`web/og.png`, 1200×630)은 이 사이트 첫 화면(예시 한 명)을 캡처한 것이다. 생성 AI 그림을 쓰지 않는다. 화면 모양이 바뀌면 다시 찍는다.
- 공유 태그(`og:url` · `og:image`)에는 올린 주소가 그대로 적혀 있다. 주소가 바뀌면 `web/index.html`의 그 줄들을 같이 바꾼다(`test/deploy.test.js`가 서로 맞는지 본다).

데이터 출처: 넥슨 Open API · 넥슨 공식 사이트가 아님 · Data based on NEXON Open API
