# 오름길 상황판

오름길이 살아 있는지, 배포가 무엇을 바꿨는지, 숫자가 평소와 다른지를 보는 **따로 된 Worker**(`oreum-gil-board`)다. 오름길이 멈춰도 상황판은 떠 있고, 상황판을 올려도 오름길은 바뀌지 않는다. 화면은 폰 한 화면에 지금 상태와 마지막 배포가 다 보이게 그렸다.

## 쉬운 말 세 줄

- **무엇이 어디에:** 작은 Worker 하나가 5분마다 깨어나 오름길을 불러 보고, 배포 목록과 통계를 읽어 자기 저장 장치(Durable Object)에 쌓는다.
- **누가 무엇을:** 보는 것은 긴 비밀번호를 아는 주인뿐이다(2026-12-22 고름). 비밀번호 없이는 어느 길로도 「잠겨 있어요.」 한 줄만 나간다. 상황판은 읽기만 되는 토큰을 써서 오름길을 바꾸지 못한다.
- **무엇이 깨질 수 있나:** 비밀번호를 안 넣었거나 20자가 안 되면 주인도 못 본다(아무것도 안 나간다). 비밀번호가 새면 그 사람도 본다: 누가 열었는지는 기록하지 않으니 샜다 싶으면 바로 바꾼다. 토큰이 끝나면 확인만 돌고 배포 · 통계가 멈춘다. 그때 화면은 지금 상태 바로 아래에 「토큰이 끝났거나 권한이 없어요 · …까지 본 값」이라고 적는다(「토큰 없음」 화면은 토큰을 아예 넣지 않았을 때만 나온다).

## 길

| 길 | 무엇 |
|---|---|
| `/` | 화면: 지금 상태 → 배포 기록(맨 위가 마지막 배포) → 통계 · 날마다. 줄을 누르면 자세히 |
| `/api/board` | 화면이 읽는 것 전부(JSON) |
| `/api/status` | 짧은 상태 `{상태: 정상 · 주의 · 멈춤 · 모름, 말, 까닭, 느림, 때, 연속실패, 화면, 서버}` |
| `/csv/checks.csv` | 확인 줄(최근 35일) |
| `/csv/deploys.csv` · `/csv/days.csv` | 배포마다 · 날마다 통계. 날마다에는 받은 때와 `complete`(그날이 끝난 뒤에 받았나)가 붙는다 |

`모름`은 16분 넘게 확인이 없었다는 뜻이다. 자동화는 `멈춤`과 함께 `모름`과 답 없음도 알려야 한다. `주의`는 방금 한 번 안 됐거나(`느림: false`), 답은 맞게 왔는데 확인 부름 하나가 3초 넘게 걸렸다는(`느림: true`, 어림 기준) 뜻이다.

## 화면

차례는 **지금 상태 → 배포 기록 → 통계**다. 폰(390) 첫 화면 하나에 지금 상태와 마지막 배포가 다 들어온다. 그림 속 숫자는 모두 지어낸 값이다(`node ops/local.mjs --꾸밈`).

| 폰 390 | 느림 | 멈춤 | 아직 모름 | 토큰 없음 | 토큰 끝남 |
|---|---|---|---|---|---|
| ![잘 됨](../docs/상황판/390.png) | ![느림](../docs/상황판/390_느림.png) | ![멈춤](../docs/상황판/390_멈춤.png) | ![아직 모름](../docs/상황판/390_모름.png) | ![토큰 없음](../docs/상황판/390_토큰없음.png) | ![토큰 끝남](../docs/상황판/390_토큰끝.png) |

태블릿 768: [`768.png`](../docs/상황판/768.png) · 컴퓨터 1440: [`1440.png`](../docs/상황판/1440.png)

| 상태 | 화면의 말 | 모양 | 면의 색 |
|---|---|---|---|
| 잘 됨 (`정상`) | 지금 잘 돌아가요 | 동그라미 속 체크 | 연두 |
| 느림 (`주의`, `느림: true`) | 답은 오는데 느려요 | 세모 속 느낌표 | 연노랑 |
| 한 번 안 됨 (`주의`) | 방금 한 번 안 됐어요 | 세모 속 느낌표 | 연노랑 |
| 멈춤 | 지금 멈춰 있어요 | 채운 네모 속 가위표 | 연분홍 |
| 아직 모름 | 아직 몰라요 | 점선 동그라미 속 물음표 | 옅은 남빛 |

- **색만으로 말하지 않는다.** 상태는 말 · 모양 · 색 셋이 같이 서고, 판단할 수 없는 막대(요청 30번이 안 됨 · 확인 부름을 못 뺌)는 속이 빈 점선 막대와 「아직 모름」 글이 같이 선다. 나빠진 줄(앞 판보다 느려짐 · 오류 늘었음 · 검사 실패 · 평소와 다름)은 세모와 글로 적는다.
- **누르면 자세히.** 줄마다 `details`라서 스크립트가 없고, Tab으로 닿아 Enter · Space로 열린다. 묶음마다 셋까지 보이고 나머지는 「더」 속에 접힌다(배포는 서른까지, 그 앞은 CSV).
- **막대**는 그 판 · 그날의 느린 10%가 걸린 시간이고, 길이는 같은 목록에서 가장 큰 값을 100으로 한다.
- **글씨와 색:** 본문 16px, 작은 글씨 14px. 파스텔 바탕에 남색 글씨이고, 글자 · 바탕 짝의 대비는 가장 낮은 것이 4.6:1이다(`ops/test/view.test.js`가 짝마다 4.5를 지킨다). 글꼴은 기기에 있는 것을 쓴다(바깥에서 받지 않는다).
- **바깥에서 아무것도 받지 않는다.** 들머리의 CSP는 `default-src 'none'`이고, 화면에만 `<style>` 하나를 그 글의 지문(sha256)으로 연다. `style` 속성도 막혀 있어서 막대의 길이는 SVG의 `width` 속성으로 준다.
- 토큰이 없으면 지금 상태는 그대로 서고, 배포 · 통계 자리에는 무엇을 하면 되는지가 선다.
- **못 읽고 있으면 옛 값을 지금 값처럼 적지 않는다.** 배포 목록을 16분 넘게 못 읽거나, 통계를 방금 못 받았거나 46분 넘게 못 받으면 지금 상태 바로 아래에 「…까지 본 값이에요」 한 줄이 선다. 통계가 그러면 첫 칸의 터짐 수와 평소 견주기는 「모름」, 오류율은 「마지막으로 본 오류율」이 되고, 배포 목록이 그러면 맨 위 배포는 「마지막으로 본 배포」가 된다. 토큰이 막힌 것(401 · 403)이면 그렇다고 적는다. 확인까지 멈춘 것은 지금 상태 칸이 「아직 몰라요」로 말한다.
- 첫 칸의 **「터짐」**은 통계 칸의 오류와 같은 것(Worker가 터진 수)이다. 서버가 우리 말로 답한 502 · 503은 「서버 답」 칸에 나온다.

## 셈

- **확인:** `/` = 200, 이름 없는 `/api/climb` = 400 (`.github/workflows/watch.yml`과 같다. 넥슨을 부르지 않는다). 두 번 이어서 안 되면 `멈춤`.
- **요청 · 걸린 시간:** Cloudflare GraphQL `workersInvocationsAdaptive`를 초 · 판마다 받는다. 상황판 자신의 확인 부름(하루 288번)은 보낸 때를 알고 있어 **뺀다**. 절반도 못 찾으면 그 줄에 세모와 「속도를 믿기 어려움」을 적고 속도를 판단하지 않는다.
- **가운데값 · 느린 10%:** 뺀 뒤 남은 부름에서 곧게 잇는 백분위. 한 초에 여럿이 겹치면 근사다.
- **오류율:** 95% 범위. 0번이면 위 끝 3/n, 아니면 Wilson. 「오류」는 Worker가 터진 것이고, 서버가 우리 말로 답한 502 · 503은 안 센다.
- **30번:** 안 되면 「아직 모름」.
- **평소와 다름:** 바로 앞 7일의 가운데값 ± 3 × 1.4826 × MAD. 최소 차이(요청 10번, 오류율 2%p, 가운데값 0.2초, 느린 10% 1초)를 함께 넘어야 한다. 7일이 안 차면 「아직 모름」. 요청 수는 **다 받은 날끼리만** 견준다: 오늘과, 받다가 멈춘 날(그날이 끝나고 30분이 지나기 전에 받은 것)은 견주지도, 평소에 넣지도 않는다. 오늘을 아직 못 견주면(요청 30번 전) 어제를 보여 준다.
- **배포 앞뒤:** 되돌릴 판(바로 앞의 다른 판)과 견준다. 오류는 범위가 겹치지 않을 때, 속도는 느린 10%가 1.5배 · 0.2초를 함께 넘을 때만 달라졌다고 한다.
- **커밋:** 배포 말에 커밋 id나 제목이 있으면 그것. 없으면 올린 때 바로 앞의 main 커밋을 **「짐작」**이라고 붙여 적는다(말이 없으면 「이름 없음」). 되돌림 · 비밀 값 바꿈은 때로 짐작하지 않고 그 코드의 커밋을 물려받는다.

## 저장하는 칸 (이것뿐)

| 저장 이름 | 칸 |
|---|---|
| `c/<날>` 확인 | 때, 화면 상태 번호, 화면 걸린 시간, 서버 상태 번호, 서버 걸린 시간 |
| `state` | 연속실패, 처음실패, 멈춤부터, 마지막 |
| `deploys` | id, 때, 판, 까닭, 이름(배포 말: 메일 · IP는 지움), 커밋, 커밋짐작, 커밋제목, pr, 검사, 되돌릴판, 되돌릴판키, 할일, 시도, 다음 |
| `q/<날>` 통계 | 날, 받은때, 판마다 {n, 오류, ms(걸린 시간들)}, 뺀확인, 확인수, 잘림 |
| `meta` | 배포오류, 배포막힘, 배포본때(배포 목록을 마지막으로 읽은 때), 통계때, 통계오류, 통계막힘, 통계본때(오늘 통계를 마지막으로 받은 때) |

캐릭터 이름 · 넥슨 식별자 · IP · 메일 · 토큰은 저장하지 않는다(`ops/test/board.test.js`가 칸 목록을 고정한다). 지우는 일은 없다.

## 무료 몫 (2026-12-18에 공식 문서를 봄)

| 무엇 | 무료 몫 | 상황판이 쓰는 것(하루, 어림) | 문서 |
|---|---|---|---|
| Workers 요청 | 하루 100,000 (계정 전체, UTC 0시에 새로) | 깨우기 288 + 오름길에 확인 288 + 화면 열기 | [limits](https://developers.cloudflare.com/workers/platform/limits/) |
| CPU 시간 | 부름 · 깨우기마다 10ms | 들머리는 잠금만 보고, 셈 · 그리기는 Durable Object | [limits](https://developers.cloudflare.com/workers/platform/limits/) |
| 한 부름의 바깥 부름 | 50 | 한 번 깨면 많아야 15쯤 | [limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Cron Trigger | 계정에 5개 | 1개 (`*/5 * * * *`) | [limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Durable Object 요청 | 하루 100,000 | 288 + 화면 열기, 오름길 확인 288 | [pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Durable Object 시간 | 하루 13,000 GB-s | 깰 때 3초로 잡아도 약 110 | [pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| 저장 읽기 · 쓰기 | 하루 5,000,000 · 100,000줄, 5GB | 읽기 수천 · 쓰기 1,200쯤, 한 해 몇 MB | [pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| GraphQL | 5분에 300번, 자료는 적어도 31일 | 하루 100번쯤(처음 2시간은 지난 30일을 받느라 조금 더) | [limits](https://developers.cloudflare.com/analytics/graphql-api/limits/) |
| Cloudflare API | 5분에 1,200번 | 5분에 1 ~ 4번 | [limits](https://developers.cloudflare.com/fundamentals/api/reference/limits/) |

넘을 것은 없다. 줄여야 하면 깨우기를 10분으로 바꾸면 반이 된다. GitHub는 토큰 없이 한 시간에 60번(주소 기준)인데 새 배포 때만 부르고, 막히면 한 시간 뒤에 다시 한다.

## 처음 켜기

**잠금 · 읽기 토큰 · 올리기 「예」** 셋이 다 되기 전에는 올리지 않는다.

### 1. 잠금: 긴 비밀번호 (2026-12-22 고름)

Cloudflare Access는 무료 요금제라도 처음 켤 때 **결제 수단을 넣어야 해서**([문서](https://developers.cloudflare.com/cloudflare-one/setup/)) 쓰지 않기로 했다. 그 길은 아래 「다른 길: Cloudflare Access」에 남겨 둔다.

비밀번호는 사람이 짓지 않고 기계가 만든다(32글자). 값은 키체인에만 두고 화면 · 저장소 · 채팅 어디에도 적지 않는다. `wrangler secret put`은 넘겨받은 값 끝의 줄바꿈을 떼고 넣는다(wrangler 4.173.1의 코드를 봄).

```sh
security add-generic-password -U -a "$USER" -s oreum-gil-board-password -w "$(openssl rand -base64 24)"   # 만들어서 키체인에 넣는다(화면에 안 나옴)
```

- **20자보다 짧으면 잠긴 채다.** 맞는 비밀번호를 쳐도 안 열린다(창도 안 뜬다).
- **`ACCESS_*`를 하나라도 넣으면 비밀번호로는 안 열린다.** 비밀번호 길에서는 넷 다 비워 둔다.
- **https로만 받는다.** `http://`로 오면 비밀번호를 묻지 않고 잠근다.
- **틀리면:** 한 주소에서 10분에 열 번 틀리면 그 10분이 끝날 때까지 맞는 비밀번호도 안 받는다(「잠겨 있어요.」만 나오고 창이 안 뜬다. 10분 기다린다). 세는 것은 Worker의 기억에만 있어서 Worker가 새로 뜨면 다시 센다. 어림으로 늦추는 것이고, 막는 힘은 비밀번호의 길이에서 나온다. 그래서 꼭 위에서 만든 값을 쓴다.

### 2. 읽기만 되는 토큰

대시보드 → **Manage account** → **Account API tokens** → **Create token** → 이름 `oreum-gil-board-read` → 계정 권한 **Workers Scripts: Read**, **Account Analytics: Read** 둘만 → 만료 90일 → 값 복사.

```sh
security add-generic-password -U -a "$USER" -s oreum-gil-board-read -w   # 물으면 붙여 넣는다
```

### 3. 올리기 (「예」 뒤에)

새 Worker를 처음 만드는 일은 `oreum-gil-deploy` 토큰(오름길 하나만)으로 안 된다. `CLOUDFLARE_API_TOKEN`을 비운 터미널에서 `wrangler login` 뒤에 올리고 `wrangler logout` 한다. **올리자마자는 모든 길이 잠겨 있다.** 확인(5분마다)은 바로 돈다.

```sh
cd ops
wrangler deploy
security find-generic-password -s oreum-gil-board-password -w | wrangler secret put BOARD_PASSWORD   # 이 줄 뒤부터 비밀번호로 열린다
security find-generic-password -s oreum-gil-board-read -w | wrangler secret put CF_API_TOKEN
wrangler secret put CF_ACCOUNT_ID    # 물으면 Workers & Pages 화면의 Account ID
```

올린 뒤 볼 것 셋(1분): ① 시크릿 창으로 주소를 열어 **취소**를 누르면 「잠겨 있어요.」만 보인다 ② 비밀번호를 넣으면 화면이 뜬다 ③ 폰에서도 ① ②가 같다.

### 4. 비밀번호 쓰는 법 · 샜을 때

- **여는 법:** 주소를 열면 브라우저가 이름 · 비밀번호 창을 띄운다. 이름 칸은 아무거나(`me`), 비밀번호 칸에 붙여 넣는다. Mac에서 꺼내기: `security find-generic-password -s oreum-gil-board-password -w | tr -d '\n' | pbcopy` (붙여 넣은 뒤 다른 것을 한 번 복사해 지운다).
- **폰:** Mac에서 복사하면 같은 Apple 계정의 아이폰에 붙여 넣을 수 있다(공통 클립보드, 핸드오프가 켜져 있을 때). 메신저 · 메모로 보내지 않는다.
- **새는 길 셋과 막는 법**
  - 주소에 넣기(`https://이름:비밀번호@…`): 방문 기록과 공유한 링크에 남는다. **쓰지 않는다.**
  - 브라우저에 저장하기: 저장하면 그 기기를 여는 사람이 상황판도 연다. 저장할 거면 내 기기에만, 남과 같이 쓰는 기기에서는 「저장 안 함」.
  - 기기가 늘수록 새는 곳도 는다. 폰 하나 · 컴퓨터 하나까지만 쓴다.
- **닫는 법:** 로그아웃 단추는 없다. 브라우저를 완전히 끄면(시크릿 창이면 그 창을 닫으면) 다시 묻는다.
- **샜다 싶으면 · 기기를 잃어버렸으면 바로 바꾼다.** 아래 두 줄을 치면 새 값이 올라가고 옛 비밀번호는 안 열린다(올린 적이 없어 바뀌는 데 걸리는 시간은 못 쟀다). 누가 열었는지는 기록하지 않아서 알 수 없다.

```sh
security add-generic-password -U -a "$USER" -s oreum-gil-board-password -w "$(openssl rand -base64 24)"
cd ops && security find-generic-password -s oreum-gil-board-password -w | wrangler secret put BOARD_PASSWORD
```

- **자동화는 상태를 못 읽는다.** 비밀번호 길에는 「상태 길만 여는 표」가 없다(비밀번호를 주면 모든 길이 열린다). 오름길이 멈췄는지는 지금처럼 `.github/workflows/watch.yml`이 오름길을 직접 확인한다.

### 다른 길: Cloudflare Access (쓰지 않기로 함)

결제 수단을 넣어도 될 때의 길이다. 이 길을 쓰면 비밀번호로는 안 열린다(`BOARD_PASSWORD`를 지운다: `wrangler secret delete BOARD_PASSWORD`).

1. **Workers & Pages** → `oreum-gil-board` → **Access** 탭 → **Protect this Worker behind Access** → **All traffic** → 정책에 내 메일 하나 → **Apply Access**
2. **Zero Trust** → **Access controls** → **Applications** → 그 앱 **Edit** → **Additional settings** → **Application Audience (AUD) Tag** 복사
3. **Zero Trust** → **Settings**에서 팀 이름 확인
4. `ops/`에서 값 셋을 넣는다(값은 물으면 붙여 넣는다).

```sh
wrangler secret put ACCESS_TEAM_DOMAIN   # https://<팀이름>.cloudflareaccess.com
wrangler secret put ACCESS_AUD
wrangler secret put ACCESS_EMAIL
```

**자동화가 상태를 읽게 (Access를 쓸 때만):** **Zero Trust** → **Access controls** → **Service credentials** → **Service Tokens**에서 만들고, 위 앱의 정책에 **Service Auth**로 더한다. Client ID를 `wrangler secret put ACCESS_SERVICE_ID`. 이 표로는 `/api/status`만 열린다. 부를 때 머리글 `CF-Access-Client-Id` · `CF-Access-Client-Secret`.

## 토큰이 끝났을 때

읽기 토큰은 90일 뒤에 끝난다. 그날부터 확인(5분마다)은 그대로 돌고, 배포 · 통계만 멈춘다.

- **화면이 하는 말:** 지금 상태 바로 아래에 「Cloudflare 토큰이 끝났거나 권한이 없어요. 아래 배포 기록과 통계는 …까지 본 값이에요.」 첫 칸의 터짐 수는 「모름」이 된다. 「토큰 없음」 화면은 나오지 않는다(그것은 토큰을 아예 안 넣었을 때다).
- **할 일:** 「처음 켜기」 2처럼 새 토큰을 만들어 키체인에 넣고, 아래 한 줄. 15분쯤 뒤에 알림이 사라진다.

```sh
cd ops
security find-generic-password -s oreum-gil-board-read -w | wrangler secret put CF_API_TOKEN
```

- **빈 날:** 멈춰 있던 날은 다시 받아 채운다(지난 30일까지, 한 번에 나흘씩). 그보다 오래 멈춰 있었으면 그 앞의 날은 비고, 받다가 멈춘 날은 「…까지만 받음」으로 남는다. 배포 기록은 Cloudflare가 목록에 남겨 둔 만큼만 돌아온다.
- 상황판은 만료일을 미리 알리지 않는다(끝난 뒤에야 말한다). 끝나기 전에 바꾸려면 달력에 만료일을 적어 둔다.

## 올리지 않고 보기

```sh
node ops/local.mjs --꾸밈                                  # 지어낸 값, http://127.0.0.1:8790/
node ops/local.mjs --꾸밈=멈춤                             # 상태를 골라서: 잘됨 · 느림 · 한번 · 멈춤 · 모름 · 토큰없음 · 토큰끝 · 처음
node server/local.mjs &                                    # 가짜 자료 오름길
node ops/local.mjs --대상=http://127.0.0.1:8787 --주기=5    # 그것을 진짜로 확인
cd ops && wrangler dev --local --test-scheduled            # Workers 그대로(잠겨 있다)
BOARD_PASSWORD="$(security find-generic-password -s oreum-gil-board-password -w)" node ops/local.mjs --꾸밈 --잠금   # 올린 곳과 같은 잠금을 거쳐서(비밀번호 창을 미리 본다)
```

`--잠금`은 올린 곳의 들머리(`src/worker.js`)를 그대로 거친다. 이 컴퓨터는 https가 아니라서 여기서만 평문을 받는다. 비밀번호를 안 넘기면 올린 곳처럼 모두 잠긴다.

## 아직 못 본 것

올린 적이 없어 다음은 문서와 가짜 답으로만 확인했다. 올린 뒤 화면에서 본다.

- GraphQL의 `wallTimeP50` · `wallTimeP99` 칸 이름과 단위(마이크로초). 틀리면 화면에 `통계를 못 읽었어요`가 뜨거나 시간이 1,000배 어긋난다. 대시보드의 Wall time과 한 번 견준다.
- 통계의 초와 상황판 시계가 맞아 확인 부름이 빠지는지(안 맞으면 날 줄에 「속도를 믿기 어려움」이 뜬다).
- `global_fetch_strictly_public`로 같은 계정의 `workers.dev`를 부르는 것(이 설정은 이 컴퓨터에서는 아무 일도 안 한다). 안 되면 처음부터 `멈춤`이다.
- Access가 붙여 주는 진짜 표, 배포 · 판 API의 진짜 답.
- **진짜 폰의 비밀번호 창.** 잠금은 이 Mac의 크롬 · WebKit(컴퓨터 · 폰 크기)으로 이 컴퓨터에서만 봤다. 아이폰 사파리 · 안드로이드 크롬이 창을 띄우고 CSV 링크까지 여는지는 올린 뒤에 본다.
- `workers.dev`가 `http://`를 어떻게 다루는지(https로 넘기는지, 그대로 Worker에 주는지). 그대로 줘도 잠금이 비밀번호를 묻지 않고 잠근다.
- 틀린 비밀번호를 세는 기억이 진짜 Worker에서 얼마나 오래 남는지(Worker가 새로 뜨면 다시 센다).
- 계정에 Cron Trigger 자리가 남아 있는지.
- 끝난 토큰에 Cloudflare가 주는 진짜 답. 401 · 403(과 GraphQL의 권한 글)이면 「토큰이 끝났거나 권한이 없어요」라고 적고, 다른 꼴로 오면 「못 읽고 있어요 · …까지 본 값」으로 적는다(어느 쪽이든 옛 값을 지금 값처럼 적지는 않는다).
