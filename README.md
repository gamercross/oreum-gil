# 오름길 (oreum-gil)

캐릭터 이름만 넣으면, 이번 챌린저스 시즌이 산길 한 장으로 그려진다.
지금 어디쯤인지, 이 속도면 다음 티어가 언제인지, 친구는 어디를 오르는지.

지금은 **② 얼굴**까지다: 키 없이 켜지는 서버와 산길 셈 위에, 첫 화면이 눈 산 하나로 그려진다.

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

## 시험

```sh
node --test
```

넥슨은 가짜이고 시계도 가짜라서 인터넷과 기다림 없이 돈다(`test/local.test.js`만 진짜로 127.0.0.1에 켠다).
어느 시험도 벽시계를 보지 않는다. 127.0.0.1에 켜는 시험은 정해 둔 때에서 시작하는 시계를 서버에 넣는다. 다른 때로 돌려 보려면:

```sh
OREUM_TEST_START=2026-06-01T23:59:58.500+09:00 node --test   # 분과 날이 바뀌는 순간
```

## 올리기 (Cloudflare Workers 무료)

`wrangler`와 Cloudflare 로그인이 필요하다. 키는 명령 줄에 적지 않고 파일에서 표준 입력으로만 넣는다.

```sh
wrangler login                                                                 # 브라우저에서 Allow
wrangler deploy                                                                # dist/를 만들고 올린다
head -n1 ~/.config/nexon/oreum_key | tr -d '\r\n' | wrangler secret put NEXON_API_KEY
```

끄기: `wrangler delete`(Worker · 비밀 값 · 저장 칸이 함께 지워진다). 앞 판으로 되돌리기: `wrangler rollback`.

## 어디에 무엇이

| 곳 | 무엇 |
|---|---|
| `server/worker.js` | 서버. `GET /api/climb?name=` 한 길. Cloudflare Workers에 그대로 올라가는 꼴 |
| `server/cloudflare.js` · `server/build.mjs` · `wrangler.jsonc` | Cloudflare에 올릴 때의 들머리와 화면 파일 모으기 |
| `server/nexon.js` | 넥슨 Open API를 부르는 유일한 곳 |
| `server/limit.js` · `server/cache.js` | 한도와 저장 |
| `server/local.mjs` | 이 컴퓨터에서 켜는 껍데기(127.0.0.1만) |
| `lib/` | 산길 셈과 점수표. 서버와 화면이 같이 쓴다 |
| `web/` | 첫 화면(`index.html` · `style.css` · `app.js`)과 공유 그림 · 파비콘. 바로 아래 파일만 올라간다 |
| `web/config.js` | 화면 설정 한 곳. `후원주소`가 비어 있으면 후원 칸이 나오지 않는다 |
| `web/_시안/` | 고르지 않은 얼굴 시안(가 `a` · 다 `c`)과 글자만 있던 옛 화면(`뼈대`). 올라가지 않고, 이 컴퓨터에서만 `/_시안/a/index.html`처럼 연다 |
| `test/` | 시험과 가짜 넥슨 |
| `과정/` | 걸음마다 정한 것 · 버린 것 · 잰 숫자 |

## 지키는 것

- 키는 서버의 `env`에만 둔다. 저장소 · 화면 · 기록에 없다.
- 식별자(ocid)를 화면 · 기록 · 주소 · 저장 이름에 내보내지 않는다.
- 서버는 우리 화면에서 온 부름에만 답한다.
- 보스 체크는 브라우저에만, 같이 오르기 이름은 주소의 `#` 뒤에만 둔다.
- 바깥 패키지를 쓰지 않는다(`package.json`에 dependencies 없음).
- 화면의 그림은 모두 직접 그린 것이다. 글꼴은 받아 오지 않고 기기에 있는 것을 쓴다.
- 공유 태그(`og:url` · `og:image`)에는 올린 주소가 그대로 적혀 있다. 주소가 바뀌면 `web/index.html`의 그 줄들을 같이 바꾼다(`test/deploy.test.js`가 서로 맞는지 본다).

데이터 출처: 넥슨 Open API · 넥슨 공식 사이트가 아님 · Data based on NEXON Open API
