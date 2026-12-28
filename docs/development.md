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
| `GET /api/v2/regions` | 매주 저장할 판을 만들 때 | 동네 이름과 질문 목록 |

한 동네는 한 주에 한 번만 부르고, 오늘 남은 호출이 24건보다 적으면 더 부르지 않습니다. 부르는 코드는 [lib/genrank/client.ts](../lib/genrank/client.ts)에 모여 있습니다.

## 먹자판 API

브라우저는 GenRank.com을 직접 부르지 않고 먹자판 서버의 `GET /api/board/{동네}?menu=bap|coffee`만 부릅니다. 명세는 [meokja-pan.vercel.app/docs](https://meokja-pan.vercel.app/docs)에서 Swagger로 열어 동네를 골라 바로 불러 볼 수 있습니다. 원본은 [public/openapi.json](../public/openapi.json)(OpenAPI 3.1)이고, 실제 답이 명세와 맞는지 동네 75곳의 두 판을 모두 검사합니다.

## 느리거나 멈췄을 때

GenRank.com이 답하지 않아도 게임은 멈추지 않습니다. 첫 화면은 저장해 둔 판으로 바로 열리고, 확인은 뒤에서 합니다.

| 상황 | 화면에 나오는 말 | 하는 일 |
|---|---|---|
| 확인하는 중 | 새 측정이 나왔는지 확인하는 중 | 기다리지 않고 시작할 수 있습니다 |
| 확인됨 | 가장 최근 측정입니다 | 새 주의 판이면 가게를 바꿉니다 |
| 실패, 시간 초과, 한도 초과 | 지금은 GenRank.com에서 확인하지 못해 저장해 둔 판입니다 | 저장해 둔 판으로 놉니다. 5분 뒤, 한도에 닿았으면 안내받은 시간 뒤에 다시 확인합니다 |
| 없는 동네 | 404와 동네 목록 | 다른 동네로 갑니다 |

## 코드 지도

| 폴더 | 하는 일 |
|---|---|
| `lib/genrank` | GenRank.com API 호출. 시간 제한, 다시 부르기, 한도 |
| `lib/board` | 답변에서 가게를 모아 같은 집을 합치고, 땅값을 매기고, 소개 문장을 고릅니다 |
| `lib/game` | 규칙과 AI 상대. 화면과 떨어진 순수 함수입니다 |
| `lib/server` | 새 판과 저장해 둔 판을 고르는 곳, 신문 기사, 공유 그림 |
| `components`, `app` | 화면. 판, 말, 주사위는 그림 파일 없이 코드로 그립니다 |
| `scripts` | 매주 판 만들기(`snapshot.ts`), 규칙 균형 재기(`simulate.ts`) |

## 검사

```bash
npm run typecheck
npm test                        # 판 만들기, 규칙, API 호출, 명세
npm run build && npm run e2e    # 휴대폰과 컴퓨터 크기에서 한 판을 끝까지 두고, 접근성을 잽니다
```

올릴 때마다 GitHub Actions가 모두 돌립니다. E2E를 처음 돌릴 때는 `npx playwright install chromium`이 필요합니다.

## 배포와 매주 새 판

[meokja-pan.vercel.app](https://meokja-pan.vercel.app)은 `main`에 올릴 때마다 Vercel이 새로 배포합니다. 따로 배포하려면 Vercel에서 이 저장소를 가져온 뒤 환경 변수 `GENRANK_API_KEY`를 넣으면 됩니다. 다른 설정은 없습니다.

GenRank.com의 지역 측정은 일요일에 끝납니다. 월요일 아침 [GitHub Actions](../.github/workflows/weekly.yml)가 저장해 둔 판과 신문을 새로 만들어 검사하고 올립니다. 저장소 비밀 값에 `GENRANK_API_KEY`가 있을 때만 돕니다.
