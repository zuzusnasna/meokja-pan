# 개발 안내

먹자판을 고치거나 직접 배포하려는 사람을 위한 문서입니다. 노는 방법은 [README](../README.md)에, 이렇게 만든 까닭은 [설계 문서](design.md)에 있습니다.

## 준비

Node.js 22.18 이상이 필요합니다.

```bash
npm ci
npm run dev
```

API 키가 없어도 저장해 둔 판(`data/boards.json.gz`)으로 모든 화면이 나옵니다. 가장 최근 측정을 GenRank.com API에서 확인하려면 `.env.example`을 `.env.local`로 복사하고 키를 적습니다. `.env.local`은 저장소에 올라가지 않습니다.

| 환경 변수 | 쓰임 |
|---|---|
| `GENRANK_API_KEY` | GenRank.com API 키. 서버에서만 읽습니다 |
| `SITE_URL` | 공유 그림과 사이트맵에 적을 주소. Vercel에서는 비워 두면 배포 주소를 씁니다 |

## GenRank.com API를 부르는 곳

| 경로 | 언제 | 무엇을 |
|---|---|---|
| `GET /api/v2/runs?scope=regional&weeks=1` | 3시간에 한 번 | 가장 최근에 끝난 측정 주 |
| `GET /api/v2/questions/results?slugs=…` | 동네마다 한 주에 한 번 | AI 여섯 곳의 답변 원문과 거기 나온 가게 |
| `GET /api/v2/questions/{질문}/results?week=…` | 지난 주를 한 번 채울 때 | 지난 측정 주의 같은 답. 네 주를 견주는 데 씁니다 |
| `GET /api/v2/regions` | 매주 저장할 판을 만들 때 | 동네 이름과 질문 목록 |

기준 주소는 `https://www.genrank.com/api/v2`이고 모든 호출에 `language=ko`를 붙입니다. 한 동네는 한 주에 한 번만 부르고, 오늘 남은 호출이 24건보다 적으면 더 부르지 않습니다. 부르는 코드는 [lib/genrank/client.ts](../lib/genrank/client.ts)에, 언제 부를지는 [lib/genrank/refresh.ts](../lib/genrank/refresh.ts)에 있습니다.

새 측정 주를 확인해 다시 저장하는 순서는 [README](../README.md#새-측정이-나오면-판을-다시-만드는-코드)에 적었습니다. 저장하는 곳은 둘입니다.

| 저장하는 곳 | 무엇을 | 얼마나 |
|---|---|---|
| Next.js 데이터 캐시 | 동네와 주마다 만든 판. 키는 `board:{동네}:{주}` | 8일. 주가 바뀌면 키가 바뀌어 새로 만듭니다 |
| `data/boards.json.gz` | 75곳의 비상용 판, 네 주의 맨 먼저 댄 집, 신문 기사 | 월요일 아침마다 새로 만듭니다 |

## 먹자판 API

브라우저는 GenRank.com을 직접 부르지 않고 먹자판 서버의 `GET /api/board/{동네}?menu=bap|coffee`만 부릅니다. 명세는 [meokja-pan.vercel.app/docs](https://meokja-pan.vercel.app/docs)에서 Swagger로 열어 동네를 골라 바로 불러 볼 수 있습니다. 원본은 [public/openapi.json](../public/openapi.json)(OpenAPI 3.1)이고, 실제 답이 명세와 맞는지 동네 75곳의 두 판을 모두 검사합니다.

## 느리거나 멈췄을 때

GenRank.com이 답하지 않아도 게임은 멈추지 않습니다. 첫 화면은 저장해 둔 판으로 바로 열리고, 확인은 뒤에서 합니다.

서버는 왜 저장해 둔 판을 주는지 `why`로 알려 주고, 화면은 까닭마다 다른 팻말을 답니다. 문구는 [lib/notice.ts](../lib/notice.ts) 한 곳에 있습니다.

| `why` 또는 화면이 아는 까닭 | 언제 | 다시 확인하는 때 |
|---|---|---|
| `slow` | 2.5초가 지나도 답이 없음 | 계속 기다리다 답이 오면 판을 바꿉니다 |
| `late` | 12초가 지나도 답이 없음 | `다시 확인`을 누를 때 |
| `offline` | 휴대폰의 인터넷이 끊김 | 인터넷이 이어지면 바로 |
| `down` | 연결 실패, 서버 오류, 틀린 키 | 서버는 5분 뒤, 화면은 `다시 확인`을 누를 때 |
| `limit` | 한도에 닿음, 오늘 남은 호출이 24건 미만 | 안내받은 시간 뒤, 또는 다음 날 0시 |
| `early` | 새 주가 끝났는데 그 동네의 답이 아직 없음 | 서버는 1시간 뒤 |
| `few` | 이번 주 답에 가게가 열두 곳이 안 됨 | 다음 주 |

없는 동네와 판에 없는 가게는 404로 답하고 동네 목록을 보여 줍니다. 화면을 그리다 멈추면 `app/error.tsx`가 `다시 펴기`를 보여 줍니다.

## 코드 지도

| 폴더 | 하는 일 |
|---|---|
| `lib/genrank` | GenRank.com API 호출(`client.ts`: 시간 제한, 다시 부르기, 한도)과 새 측정이 나오면 판을 다시 만드는 순서(`refresh.ts`) |
| `lib/board` | 답변에서 가게를 모아 같은 집을 합치고, 땅값을 매기고, 소개 문장을 고릅니다. 네 주를 견주는 `repeats.ts`, AI를 둘씩 견주는 `pairs.ts`, 질문 하나에 AI마다 한 답을 모으는 `answers.ts`, AI마다 통에 들어갈 쪽지를 세고 뽑는 `slips.ts`도 여기 있습니다 |
| `lib/game` | 규칙과 AI 상대. 화면과 떨어진 순수 함수입니다. 오늘의 판은 동네와 날짜로 정한 씨앗으로 깝니다(`table.ts`). AI 여섯이 먼저 두는 대국과 기보는 `match.ts`, 전국 리그는 `league.ts`입니다 |
| `lib/server` | 저장해 둔 판, 신문 기사, 쪽마다의 제목과 설명, 공유 그림 |
| `lib` | 팻말 문구(`notice.ts`), 발도장(`visits.ts`), 기록장(`ledger.ts`), 내일 쏠 AI 찍기(`guess.ts`), 동네 찾기(`find.ts`) |
| `components`, `app` | 화면. 판, 간판, 땅문서, 각서는 SVG와 CSS로 그리고, 통조림과 말은 `art`에서 찍은 사진(`public/pieces`)을 씁니다. 가게 쪽은 `app/[region]/[shop]`, 질문 쪽은 `app/[region]/ask`, 대국 기보는 `app/[region]/match`입니다 |
| `art` | 통조림과 먹을거리 말. 라벨을 그리고(`prints.tsx`), Blender로 세워 찍고(`render.py`), 화면에 쓸 크기로 다듬습니다(`finish.ts`). 공유 그림에는 WebP를 쓸 수 없어 PNG도 `assets/pieces`에 만듭니다. 모양을 바꿨을 때만 `pip install bpy` 다음에 `npm run art`로 다시 찍습니다 |
| `scripts` | 매주 판 만들기(`snapshot.ts`), 규칙 균형 재기(`simulate.ts`) |

## 검사

```bash
npm run typecheck
npm test                        # 판 만들기, 규칙, API 호출, 명세
npm run build && npm run e2e    # 휴대폰과 컴퓨터 크기에서 한 판을 끝까지 두고, 접근성을 잽니다
```

| `npm test`에서 | 보는 것 |
|---|---|
| `boards.test.ts`, `client.test.ts` | 3시간마다 새 주를 묻는지, 새 주가 나오면 판을 다시 만드는지, 한도에서 멈추는지 |
| `slips.test.ts`, `engine.test.ts` | 댄 횟수만큼 쪽지가 들고 그 비율로 나오는지, 놀이 규칙 |
| `match.test.ts`, `league.test.ts` | 오늘의 AI 대국과 전국 리그 |
| `style.test.ts` | 글자 크기 일곱 단계, 4px 배수의 여백, 정해 둔 색 한 벌 |
| `readme.test.ts` | README에 적은 명령, API 경로, 환경 변수, 옮겨 적은 코드가 실제와 같은지 |

| 브라우저 시험 | 보는 것 |
|---|---|
| `play.spec.ts`, `finale.spec.ts` | 첫 물음부터 각서까지, 고른 AI가 댄 집에만 확률이 적히는지, 그 숫자에서 GenRank.com의 답변으로 가는 링크, 두던 판 이어 하기, 자판만으로 AI를 고르고 묻기 |
| `match.spec.ts` | 오늘의 AI 대국: 스크립트 없이도 읽히는 결과, 끝까지 다시 보기, 각서, 내일 쏠 AI 찍기, 기보와 전국 리그 |
| `phone.spec.ts` | 320×568부터 820×1106까지 여섯 크기에서 첫 화면의 단추, 옆으로 넘침, 13px보다 작은 글자, 44px보다 작은 단추. 글꼴이 늦게 올 때 화면이 밀리는지 |
| `data.spec.ts` | 늦은 답, 끊긴 연결, 한도, 모자란 답, 화면이 멈춘 때 나오는 말 |
| `shop.spec.ts` | 가게마다 다른 주소, 발도장, 0시에 바뀌는 오늘의 판, 동네 찾기 |
| `pages.spec.ts` | 쪽마다 오류, 접근성(WCAG 2.1 AA), 공유 그림, 네 번 물은 표와 근거 링크 |

올릴 때마다 GitHub Actions가 모두 돌립니다. E2E를 처음 돌릴 때는 `npx playwright install chromium`이 필요합니다.

## 배포와 매주 새 판

[meokja-pan.vercel.app](https://meokja-pan.vercel.app)은 `main`에 올릴 때마다 Vercel이 새로 배포합니다. 따로 배포하려면 Vercel에서 이 저장소를 가져온 뒤 환경 변수 `GENRANK_API_KEY`를 넣으면 됩니다. 다른 설정은 없습니다.

오늘의 판과 AI 대국은 한국 시간 0시에 바뀝니다. 날마다 바뀌는 쪽은 5분 동안 저장해 두고 쓰므로, 0시 6분에 [GitHub Actions](../.github/workflows/daily.yml)가 동네 판과 기보를 먼저 한 번씩 열어 오늘 것으로 바꿔 둡니다. 그 주의 답을 아직 받지 않은 동네는 이때 한 번 받습니다. 월요일에는 아래 작업이 판을 통째로 바꾸므로 쉽니다.

GenRank.com의 지역 측정은 일요일에 끝납니다. 월요일 아침 [GitHub Actions](../.github/workflows/weekly.yml)가 저장해 둔 판과 신문을 새로 만들어 검사하고 올립니다. 저장소 비밀 값에 `GENRANK_API_KEY`가 있을 때만 돕니다.
