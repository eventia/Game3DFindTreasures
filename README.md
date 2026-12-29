# 사라진 국보를 찾아서

서울 곳곳에 숨겨진 국보를 전파탐지기로 찾아 박물관에 돌려주는 3D 웹 게임입니다. 지금은 광화문~청계천 시험판입니다.

**플레이:** https://eventia.github.io/Game3DFindTreasures/

## 실행

Node.js 24 이상이 필요합니다.

```
npm install
npm run dev
```

같은 와이파이의 휴대폰에서 보려면 `npm run dev -- --host`로 실행하고, 표시되는 Network 주소를 엽니다.

- 주소 끝에 `?perf`를 붙이면 프레임과 그리기 호출 수가 표시됩니다.
- `?seed=5`처럼 숫자를 붙이면 국보 위치가 고정됩니다.

## 검사

`npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` (e2e는 build 다음에 실행하며 Chrome이 필요합니다)

## 문서

[PRD](docs/PRD.md) · [TRD](docs/TRD.md) · [TASK](docs/TASK.md) · [LOG](docs/LOG.md) · [스토리보드](docs/STORYBOARD.md)
